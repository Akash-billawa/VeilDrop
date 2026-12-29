from __future__ import annotations

import hashlib
import logging
import os
import secrets
from datetime import UTC, datetime, timedelta
from functools import lru_cache

import asyncpg
from argon2 import PasswordHasher

from ..config import get_settings
from ..database import get_pool, require_row

logger = logging.getLogger(__name__)


@lru_cache(maxsize=1)
def _get_hasher() -> PasswordHasher:
    s = get_settings()
    return PasswordHasher(
        time_cost=s.argon2_time_cost,
        memory_cost=s.argon2_memory_cost,
        parallelism=s.argon2_parallelism,
    )


def hash_password(password: str) -> str:
    return _get_hasher().hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return _get_hasher().verify(password_hash, password)
    except Exception:
        return False


@lru_cache(maxsize=1)
def _dummy_hash() -> str:
    """One real Argon2id hash used to equalise unknown-user login timing.

    Built with the active hasher parameters, so a verify against it costs the
    same as a verify against a real account. It never matches a real password.
    """
    return _get_hasher().hash("veildrop-timing-equaliser-not-a-password")


async def create_investigator(
    username: str,
    password: str | None = None,
    role: str = "investigator",
    display_name: str | None = None,
) -> dict:
    pool = await get_pool()
    pw_hash = hash_password(password) if password else None
    async with pool.acquire() as conn:
        taken = await conn.fetchval(
            "SELECT 1 FROM investigators WHERE lower(username) = lower($1) LIMIT 1",
            username,
        )
        if taken:
            raise ValueError("Investigator already exists")
        try:
            row = require_row(
                await conn.fetchrow(
                    """
                    INSERT INTO investigators (username, display_name, password_hash, role)
                    VALUES ($1, $2, $3, $4)
                    RETURNING investigator_id, created_at
                    """,
                    username,
                    display_name,
                    pw_hash,
                    role,
                ),
                "insert investigator",
            )
            return {"investigator_id": str(row["investigator_id"]), "created_at": row["created_at"].isoformat()}
        except asyncpg.UniqueViolationError:
            raise ValueError("Investigator already exists") from None


def effective_role(role: str | None, is_demo: bool | None) -> str:
    """A demo account is always a plain investigator, whatever its stored role."""
    return "investigator" if is_demo else (role or "investigator")


def owner_username() -> str:
    """Username of the protected owner account, or "" when none is protected.

    Read from VEILDROP_OWNER_USERNAME on every call. Empty means no account is
    protected. The match is exact and case-sensitive: a username that differs
    only by letter case is a different account, not the owner.
    """
    return os.getenv("VEILDROP_OWNER_USERNAME", "").strip()


def is_owner_account(username: str | None) -> bool:
    """True only for the configured owner account (exact username match)."""
    owner = owner_username()
    return bool(owner) and isinstance(username, str) and username == owner


def account_is_expired(expires_at: datetime | None) -> bool:
    """True when an account expiry timestamp has passed."""
    return expires_at is not None and expires_at <= datetime.now(UTC)


async def authenticate_password(username: str, password: str) -> dict | None:
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            "SELECT investigator_id, password_hash, role, active, is_demo, expires_at "
            "FROM investigators WHERE username = $1",
            username,
        )
        if not row or not row["password_hash"]:
            # Unknown account: do the same Argon2id work as a real verify so
            # response time does not reveal whether the username exists.
            verify_password(password, _dummy_hash())
            return None
        if not row["active"]:
            verify_password(password, _dummy_hash())
            return None
        if account_is_expired(row.get("expires_at")):
            verify_password(password, _dummy_hash())
            return None
        if not verify_password(password, row["password_hash"]):
            return None
        is_demo = bool(row.get("is_demo"))
        return {
            "investigator_id": str(row["investigator_id"]),
            "username": username,
            "role": effective_role(row["role"], row.get("is_demo")),
            "is_demo": is_demo,
        }


async def is_active_demo_account(username: str) -> bool:
    """True only for an existing, active account flagged is_demo.

    The viewer demo box and the per-username sign-in lockout exemption both
    depend on this: a configured username that names a normal account, an
    inactive account, or no account at all must never be published or
    exempted.
    """
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            "SELECT is_demo, active FROM investigators WHERE username = $1",
            username,
        )
    return bool(row and row["is_demo"] and row["active"])


async def create_session(investigator_id: str) -> dict:
    s = get_settings()
    pool = await get_pool()
    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode()).digest()
    now = datetime.now(UTC)
    expires_at = now + timedelta(minutes=s.session_expire_minutes)
    idle_deadline = now + timedelta(minutes=s.session_idle_minutes)

    async with pool.acquire() as conn:
        row = require_row(
            await conn.fetchrow(
                """
                INSERT INTO investigator_sessions (investigator_id, token_hash, expires_at, idle_deadline)
                VALUES ($1, $2, $3, $4)
                RETURNING session_id
                """,
                investigator_id,
                token_hash,
                expires_at,
                idle_deadline,
            ),
            "insert investigator session",
        )
        return {"session_token": token, "session_id": str(row["session_id"]), "expires_at": expires_at.isoformat()}


async def validate_session(token: str) -> dict | None:
    pool = await get_pool()
    token_hash = hashlib.sha256(token.encode()).digest()
    now = datetime.now(UTC)

    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            SELECT s.session_id, s.investigator_id, s.expires_at, s.idle_deadline,
                   s.revoked_at, i.role, i.active, i.username, i.is_demo,
                   i.expires_at AS account_expires_at
            FROM investigator_sessions s
            JOIN investigators i ON s.investigator_id = i.investigator_id
            WHERE s.token_hash = $1
            """,
            token_hash,
        )
        if not row or row["revoked_at"] or row["expires_at"] < now or not row["active"]:
            return None
        if account_is_expired(row.get("account_expires_at")):
            await conn.execute(
                "UPDATE investigator_sessions SET revoked_at = now() WHERE investigator_id = $1 AND revoked_at IS NULL",
                row["investigator_id"],
            )
            return None
        if row["idle_deadline"] < now:
            await conn.execute(
                "UPDATE investigator_sessions SET revoked_at = now() WHERE session_id = $1",
                row["session_id"],
            )
            return None
        new_idle = now + timedelta(minutes=get_settings().session_idle_minutes)
        await conn.execute(
            "UPDATE investigator_sessions SET idle_deadline = $1 WHERE session_id = $2",
            new_idle,
            row["session_id"],
        )
        return {
            "session_id": str(row["session_id"]),
            "investigator_id": str(row["investigator_id"]),
            "role": effective_role(row["role"], row.get("is_demo")),
            "username": row["username"],
            "is_demo": bool(row.get("is_demo")),
        }


async def revoke_session(session_id: str) -> None:
    pool = await get_pool()
    async with pool.acquire() as conn:
        await conn.execute(
            "UPDATE investigator_sessions SET revoked_at = now() WHERE session_id = $1 AND revoked_at IS NULL",
            session_id,
        )


async def revoke_all_sessions(investigator_id: str) -> None:
    pool = await get_pool()
    async with pool.acquire() as conn:
        await conn.execute(
            "UPDATE investigator_sessions SET revoked_at = now() WHERE investigator_id = $1 AND revoked_at IS NULL",
            investigator_id,
        )


async def store_webauthn_credential(
    investigator_id: str,
    credential_id: bytes,
    public_key: bytes,
    credential_type: str,
    transports: list[str] | None = None,
) -> None:
    pool = await get_pool()
    async with pool.acquire() as conn:
        await conn.execute(
            """
            INSERT INTO webauthn_credentials
                (credential_id, investigator_id, public_key, credential_type, transports)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (credential_id) DO UPDATE SET last_used_at = now(), transports = $5
            """,
            credential_id,
            investigator_id,
            public_key,
            credential_type,
            transports,
        )


async def get_investigator(investigator_id: str) -> dict | None:
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            "SELECT investigator_id, username, display_name, role, active, is_demo, expires_at "
            "FROM investigators WHERE investigator_id = $1",
            investigator_id,
        )
        return dict(row) if row else None


async def list_accounts() -> list[dict]:
    pool = await get_pool()
    async with pool.acquire() as conn:
        rows = await conn.fetch(
            "SELECT investigator_id, username, display_name, role, active, is_demo, "
            "created_at, last_login_at, expires_at, "
            "(expires_at IS NOT NULL AND expires_at <= now()) AS expired "
            "FROM investigators ORDER BY username ASC"
        )
        return [dict(r) for r in rows]


async def set_account_expiry(investigator_id: str, expires_at: datetime | None) -> dict | None:
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            "UPDATE investigators SET expires_at = $2 WHERE investigator_id = $1::uuid "
            "RETURNING investigator_id, username, display_name, role, active, is_demo, "
            "created_at, last_login_at, expires_at, "
            "(expires_at IS NOT NULL AND expires_at <= now()) AS expired",
            investigator_id,
            expires_at,
        )
        return dict(row) if row else None


# -- WebAuthn (passkeys) ----------------------------------------------------
# Challenges live in the database (migration 002), one row per ceremony.
# They expire after 5 minutes and are deleted on any verify attempt, win
# or lose, so a captured response can never be replayed.

WEBAUTHN_CHALLENGE_TTL_MINUTES = 5


def sign_count_is_fresh(stored: int, presented: int) -> bool:
    """Clone detection. Authenticators without a counter always send 0;
    when both sides are 0 there is nothing to compare. Otherwise the
    presented count must strictly increase."""
    return presented > stored or (stored == 0 and presented == 0)


async def create_webauthn_challenge(challenge: bytes, purpose: str, investigator_id: str | None = None) -> None:
    pool = await get_pool()
    expires_at = datetime.now(UTC) + timedelta(minutes=WEBAUTHN_CHALLENGE_TTL_MINUTES)
    async with pool.acquire() as conn:
        await conn.execute("DELETE FROM webauthn_challenges WHERE expires_at < now()")
        await conn.execute(
            "INSERT INTO webauthn_challenges (challenge, investigator_id, purpose, expires_at) VALUES ($1, $2, $3, $4)",
            challenge,
            investigator_id,
            purpose,
            expires_at,
        )


async def consume_webauthn_challenge(
    challenge: bytes,
    purpose: str,
    investigator_id: str | None = None,
) -> bytes | None:
    """Take a challenge out of the store in one atomic step.

    Returns it only when the row exists, matches the purpose and owner, and
    has not expired. The matching row is deleted, so a challenge is single
    use. A wrong guess or an expired row does not delete anything else.
    """
    pool = await get_pool()
    async with pool.acquire() as conn:
        if investigator_id is None:
            row = await conn.fetchrow(
                """
                DELETE FROM webauthn_challenges
                WHERE challenge = $1 AND purpose = $2 AND expires_at > now()
                  AND investigator_id IS NULL
                RETURNING challenge
                """,
                challenge,
                purpose,
            )
        else:
            try:
                row = await conn.fetchrow(
                    """
                    DELETE FROM webauthn_challenges
                    WHERE challenge = $1 AND purpose = $2 AND expires_at > now()
                      AND investigator_id = $3::uuid
                    RETURNING challenge
                    """,
                    challenge,
                    purpose,
                    investigator_id,
                )
            except asyncpg.DataError:
                return None
        if row is None:
            return None
        return bytes(row["challenge"])


async def list_webauthn_credentials(investigator_id: str) -> list[dict]:
    pool = await get_pool()
    async with pool.acquire() as conn:
        rows = await conn.fetch(
            "SELECT credential_id, transports, credential_type, created_at, last_used_at "
            "FROM webauthn_credentials WHERE investigator_id = $1 ORDER BY created_at ASC",
            investigator_id,
        )
        return [dict(r) for r in rows]


async def delete_webauthn_credential(investigator_id: str, credential_id: bytes) -> bool:
    pool = await get_pool()
    async with pool.acquire() as conn:
        result = await conn.execute(
            "DELETE FROM webauthn_credentials WHERE investigator_id = $1 AND credential_id = $2",
            investigator_id,
            credential_id,
        )
    return result != "DELETE 0"


async def get_webauthn_credential(credential_id: bytes) -> dict | None:
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            "SELECT credential_id, investigator_id, public_key, sign_count "
            "FROM webauthn_credentials WHERE credential_id = $1",
            credential_id,
        )
        return dict(row) if row else None


async def update_webauthn_sign_count(credential_id: bytes, sign_count: int) -> None:
    pool = await get_pool()
    async with pool.acquire() as conn:
        await conn.execute(
            "UPDATE webauthn_credentials SET sign_count = $2, last_used_at = now() WHERE credential_id = $1",
            credential_id,
            sign_count,
        )
