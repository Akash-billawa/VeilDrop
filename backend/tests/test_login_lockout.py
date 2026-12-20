"""Per-username login lockout: works across IPs and does not reveal accounts."""

from __future__ import annotations

import secrets

import httpx
import pytest
from app.config import get_settings
from app.database import get_pool
from app.main import app
from app.middleware import rate_limit as rl
from app.routers import investigator as inv_router
from app.services import auth as auth_svc


@pytest.fixture(autouse=True)
def _lockout_env(monkeypatch):
    monkeypatch.setenv("VEILDROP_LOGIN_FAILURE_LIMIT", "3")
    monkeypatch.setenv("VEILDROP_LOGIN_LOCKOUT_MIN", "15")
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture(autouse=True)
def _no_ip_rate_limit(monkeypatch):
    async def fake_check(key: str, max_reqs: int, window: float) -> bool:
        return True

    async def fake_cleanup(window: float) -> None:
        return None

    monkeypatch.setattr(rl, "_check", fake_check)
    monkeypatch.setattr(rl, "_cleanup", fake_cleanup)


@pytest.mark.asyncio
async def test_username_locks_after_limit_and_success_clears():
    username = "lockout_" + secrets.token_hex(4)
    try:
        assert await rl.login_locked(username) is False
        assert await rl.register_login_failure(username) is False
        assert await rl.register_login_failure(username) is False
        assert await rl.register_login_failure(username) is True
        assert await rl.login_locked(username) is True
        # Case and stray whitespace map to the same account bucket.
        assert await rl.login_locked("  " + username.upper() + " ") is True
        await rl.clear_login_failures(username)
        assert await rl.login_locked(username) is False
    finally:
        await rl.clear_login_failures(username)


@pytest.mark.asyncio
async def test_lockout_expires_after_window():
    username = "lockout_" + secrets.token_hex(4)
    try:
        for _ in range(3):
            await rl.register_login_failure(username)
        assert await rl.login_locked(username) is True
        pool = await get_pool()
        async with pool.acquire() as conn:
            await conn.execute(
                "UPDATE rate_limit_buckets SET window_start = window_start - interval '1 day' WHERE bucket_key = $1",
                rl._login_key(username),
            )
        assert await rl.login_locked(username) is False
        assert await rl.register_login_failure(username) is False
    finally:
        await rl.clear_login_failures(username)


@pytest.mark.asyncio
async def test_login_route_returns_429_after_limit(monkeypatch):
    async def always_wrong(username: str, password: str):
        return None

    async def no_audit(*args, **kwargs):
        return None

    monkeypatch.setattr(auth_svc, "authenticate_password", always_wrong)
    monkeypatch.setattr(inv_router, "_audit_safe", no_audit)

    username = "lockout_" + secrets.token_hex(4)
    try:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            codes = []
            for _ in range(4):
                res = await client.post(
                    "/api/v1/investigator/auth/login",
                    json={"username": username, "password": "wrong-password"},
                )
                codes.append(res.status_code)
            assert codes == [401, 401, 429, 429]
            assert "Too many sign-in attempts" in res.json()["detail"]
    finally:
        await rl.clear_login_failures(username)
