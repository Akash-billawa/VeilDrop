from __future__ import annotations

import hashlib
import hmac
import ipaddress
import logging
import time
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from functools import wraps

from fastapi import HTTPException, Request

from ..config import get_settings
from ..database import get_pool

logger = logging.getLogger(__name__)

_CLEANUP_INTERVAL = 60.0
_last_cleanup_at: float = 0.0


def _valid_ip(value: str | None) -> str | None:
    """Return a canonical IP string, or None when the value is not an IP.

    Canonical form keeps one bucket per address (IPv6 spellings differ).
    Rejecting junk stops a caller from inventing unlimited bucket keys.
    """
    if not value:
        return None
    candidate = value.strip()
    if candidate.startswith("[") and "]" in candidate:
        candidate = candidate[1 : candidate.index("]")]
    elif candidate.count(":") == 1 and "." in candidate:
        candidate = candidate.split(":", 1)[0]
    try:
        return ipaddress.ip_address(candidate).compressed
    except ValueError:
        return None


def client_ip(request: Request) -> str:
    """The address a rate-limit bucket is keyed on.

    Forwarded headers are only read when VEILDROP_TRUST_PROXY=1, because a
    direct client can send any header. Behind a proxy:

    * Prefer the configured single-value header (CF-Connecting-IP behind
      Cloudflare). Cloudflare overwrites it and rejects requests where the
      client supplies it, so the value is the real client.
    * Otherwise use the rightmost X-Forwarded-For entry. Each proxy appends
      the hop it saw, so the rightmost entry is added by the trusted proxy
      nearest the app. Entries on the left come from the client and can be
      forged, so the leftmost entry is never trusted.

    Values must parse as an IP address. Without a valid forwarded address,
    fall back to the socket peer.
    """
    settings = get_settings()
    if settings.trust_proxy:
        header_name = settings.trusted_client_ip_header.strip()
        if header_name:
            value = _valid_ip(request.headers.get(header_name))
            if value:
                return value
        forwarded = request.headers.get("x-forwarded-for", "")
        if forwarded:
            for part in reversed(forwarded.split(",")):
                value = _valid_ip(part)
                if value:
                    return value
    return request.client.host if request.client else "unknown"


def _hashed_key(prefix: str, raw: str) -> str:
    salt = get_settings().rate_limit_salt or get_settings().session_secret
    digest = hmac.new(salt.encode(), f"{prefix}:{raw}".encode(), hashlib.sha256).hexdigest()
    return f"{prefix}:{digest[:32]}"


def bucket_key(limit_type: str, request: Request | None) -> str:
    """HMAC-hashed bucket key. Raw IPs are never stored or logged.

    Old raw-IP keys in the DB expire by cleanup and are never reused.
    """
    raw_ip = client_ip(request) if request else "unknown"
    return _hashed_key(limit_type, raw_ip)


def _login_key(username: str) -> str:
    """HMAC-hashed per-username key; the raw name is never stored."""
    return _hashed_key("login_user", username.strip().lower())


def _login_window_seconds() -> float:
    return float(max(get_settings().login_lockout_minutes, 1) * 60)


async def login_locked(username: str) -> bool:
    """True when this username is in a lockout window after too many failures."""
    settings = get_settings()
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            "SELECT window_start, request_count FROM rate_limit_buckets WHERE bucket_key = $1",
            _login_key(username),
        )
    if row is None:
        return False
    if datetime.now(UTC) - row["window_start"] >= timedelta(seconds=_login_window_seconds()):
        return False
    return row["request_count"] >= settings.login_failure_limit


async def register_login_failure(username: str) -> bool:
    """Record one failed login for this username. True when now locked."""
    settings = get_settings()
    window = _login_window_seconds()
    key = _login_key(username)
    pool = await get_pool()
    async with pool.acquire() as conn, conn.transaction():
        row = await conn.fetchrow(
            "SELECT window_start, request_count FROM rate_limit_buckets WHERE bucket_key = $1 FOR UPDATE",
            key,
        )
        now = datetime.now(UTC)
        if row is None:
            await conn.execute(
                "INSERT INTO rate_limit_buckets (bucket_key, window_start, request_count) VALUES ($1, $2, 1)",
                key,
                now,
            )
            count = 1
        elif now - row["window_start"] >= timedelta(seconds=window):
            await conn.execute(
                "UPDATE rate_limit_buckets SET window_start = $1, request_count = 1 WHERE bucket_key = $2",
                now,
                key,
            )
            count = 1
        else:
            count = row["request_count"] + 1
            await conn.execute(
                "UPDATE rate_limit_buckets SET request_count = $2 WHERE bucket_key = $1",
                key,
                count,
            )
    return count >= settings.login_failure_limit


async def clear_login_failures(username: str) -> None:
    """A successful sign-in resets the failure counter for that username."""
    pool = await get_pool()
    async with pool.acquire() as conn:
        await conn.execute("DELETE FROM rate_limit_buckets WHERE bucket_key = $1", _login_key(username))


async def _check(key: str, max_reqs: int, window: float) -> bool:
    pool = await get_pool()
    async with pool.acquire() as conn, conn.transaction():
        row = await conn.fetchrow(
            "SELECT window_start, request_count FROM rate_limit_buckets WHERE bucket_key = $1 FOR UPDATE",
            key,
        )
        now = datetime.now(UTC)

        if row is None:
            await conn.execute(
                "INSERT INTO rate_limit_buckets (bucket_key, window_start, request_count) VALUES ($1, $2, 1)",
                key,
                now,
            )
            return True

        if now - row["window_start"] >= timedelta(seconds=window):
            await conn.execute(
                "UPDATE rate_limit_buckets SET window_start = $1, request_count = 1 WHERE bucket_key = $2",
                now,
                key,
            )
            return True

        if row["request_count"] >= max_reqs:
            return False

        await conn.execute(
            "UPDATE rate_limit_buckets SET request_count = request_count + 1 WHERE bucket_key = $1",
            key,
        )
        return True


async def _cleanup(window: float) -> None:
    global _last_cleanup_at
    now = time.monotonic()
    if now - _last_cleanup_at < _CLEANUP_INTERVAL:
        return
    _last_cleanup_at = now

    cutoff = timedelta(seconds=max(window * 4, _login_window_seconds(), 300.0))
    pool = await get_pool()
    async with pool.acquire() as conn:
        await conn.execute(
            "DELETE FROM rate_limit_buckets WHERE window_start < now() - $1::interval",
            cutoff,
        )


def rate_limit(limit_type: str):
    s = get_settings()

    limits = {
        "case_creation": (s.rate_limit_case_per_min, 60.0),
        "auth": (s.rate_limit_auth_per_min, 60.0),
        "investigator_message": (30, 60.0),
        "evidence_download": (30, 60.0),
        "burn_consume": (20, 60.0),
    }

    def decorator(func: Callable):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            request = None
            for arg in args:
                if isinstance(arg, Request):
                    request = arg
                    break
            if not request:
                for _, v in kwargs.items():
                    if isinstance(v, Request):
                        request = v
                        break

            max_reqs, window = limits.get(limit_type, (30, 60.0))

            client_key = bucket_key(limit_type, request)

            await _cleanup(window)

            if not await _check(client_key, max_reqs, window):
                logger.warning("Rate limit exceeded for type %s", limit_type)
                raise HTTPException(status_code=429, detail="Too many requests. Please wait.")

            return await func(*args, **kwargs)

        return wrapper

    return decorator
