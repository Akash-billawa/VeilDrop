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


async def _make_account(*, is_demo: bool, active: bool = True) -> tuple[str, str]:
    """Create a throwaway investigator; return (investigator_id, username)."""
    username = "lockout_" + secrets.token_hex(4)
    passphrase = "Lockout-Test-Passphrase-99!"
    inv = await auth_svc.create_investigator(username=username, password=passphrase, role="investigator")
    pool = await get_pool()
    await pool.execute(
        "UPDATE investigators SET is_demo = $2, active = $3 WHERE investigator_id = $1",
        inv["investigator_id"],
        is_demo,
        active,
    )
    return inv["investigator_id"], username


async def _drop_account(investigator_id: str) -> None:
    pool = await get_pool()
    await pool.execute("DELETE FROM investigators WHERE investigator_id = $1", investigator_id)


async def _always_wrong(username: str, password: str):
    return None


async def _no_audit(*args, **kwargs):
    return None


async def _login_codes(client, username: str, attempts: int) -> list[int]:
    codes = []
    for _ in range(attempts):
        res = await client.post(
            "/api/v1/investigator/auth/login",
            json={"username": username, "password": "wrong-password"},
        )
        codes.append(res.status_code)
    return codes


@pytest.mark.asyncio
async def test_demo_viewer_account_is_exempt_from_the_username_lockout(monkeypatch):
    inv_id, username = await _make_account(is_demo=True)
    try:
        monkeypatch.setenv("VEILDROP_DEMO_VIEWER_USERNAME", username)
        monkeypatch.setenv("VEILDROP_DEMO_VIEWER_PASSWORD", "dummy-viewer-pass-not-real")
        get_settings.cache_clear()
        monkeypatch.setattr(auth_svc, "authenticate_password", _always_wrong)
        monkeypatch.setattr(inv_router, "_audit_safe", _no_audit)

        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            # The lockout limit is 3 in this module; five failures must stay 401.
            assert await _login_codes(client, username, 5) == [401, 401, 401, 401, 401]
            # A case/whitespace variant maps to the same lockout bucket and must not lock either.
            variant = await client.post(
                "/api/v1/investigator/auth/login",
                json={"username": "  " + username.upper() + " ", "password": "wrong-password"},
            )
            assert variant.status_code == 401, variant.text
        assert await rl.login_locked(username) is False
    finally:
        await rl.clear_login_failures(username)
        await _drop_account(inv_id)


@pytest.mark.asyncio
async def test_demo_viewer_signs_in_despite_a_stale_lockout_bucket(monkeypatch):
    inv_id, username = await _make_account(is_demo=True)
    try:
        monkeypatch.setenv("VEILDROP_DEMO_VIEWER_USERNAME", username)
        monkeypatch.setenv("VEILDROP_DEMO_VIEWER_PASSWORD", "dummy-viewer-pass-not-real")
        get_settings.cache_clear()
        for _ in range(3):
            await rl.register_login_failure(username)
        assert await rl.login_locked(username) is True
        monkeypatch.setattr(inv_router, "_audit_safe", _no_audit)

        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            res = await client.post(
                "/api/v1/investigator/auth/login",
                json={"username": username, "password": "Lockout-Test-Passphrase-99!"},
            )
            assert res.status_code == 200, res.text
            assert res.json()["is_demo"] is True
        assert await rl.login_locked(username) is False
    finally:
        await rl.clear_login_failures(username)
        await _drop_account(inv_id)


@pytest.mark.asyncio
async def test_non_demo_account_is_never_exempt_even_when_configured(monkeypatch):
    inv_id, username = await _make_account(is_demo=False)
    try:
        monkeypatch.setenv("VEILDROP_DEMO_VIEWER_USERNAME", username)
        monkeypatch.setenv("VEILDROP_DEMO_VIEWER_PASSWORD", "dummy-viewer-pass-not-real")
        get_settings.cache_clear()
        monkeypatch.setattr(auth_svc, "authenticate_password", _always_wrong)
        monkeypatch.setattr(inv_router, "_audit_safe", _no_audit)

        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            assert await _login_codes(client, username, 4) == [401, 401, 429, 429]
        assert await rl.login_locked(username) is True
    finally:
        await rl.clear_login_failures(username)
        await _drop_account(inv_id)


@pytest.mark.asyncio
async def test_demo_account_not_named_in_the_setting_is_not_exempt(monkeypatch):
    inv_id, username = await _make_account(is_demo=True)
    try:
        monkeypatch.setenv("VEILDROP_DEMO_VIEWER_USERNAME", "someone-else-" + secrets.token_hex(4))
        monkeypatch.setenv("VEILDROP_DEMO_VIEWER_PASSWORD", "dummy-viewer-pass-not-real")
        get_settings.cache_clear()
        monkeypatch.setattr(auth_svc, "authenticate_password", _always_wrong)
        monkeypatch.setattr(inv_router, "_audit_safe", _no_audit)

        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            assert await _login_codes(client, username, 4) == [401, 401, 429, 429]
        assert await rl.login_locked(username) is True
    finally:
        await rl.clear_login_failures(username)
        await _drop_account(inv_id)


@pytest.mark.asyncio
async def test_inactive_demo_account_is_not_exempt(monkeypatch):
    inv_id, username = await _make_account(is_demo=True, active=False)
    try:
        monkeypatch.setenv("VEILDROP_DEMO_VIEWER_USERNAME", username)
        monkeypatch.setenv("VEILDROP_DEMO_VIEWER_PASSWORD", "dummy-viewer-pass-not-real")
        get_settings.cache_clear()
        monkeypatch.setattr(auth_svc, "authenticate_password", _always_wrong)
        monkeypatch.setattr(inv_router, "_audit_safe", _no_audit)

        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            assert await _login_codes(client, username, 4) == [401, 401, 429, 429]
    finally:
        await rl.clear_login_failures(username)
        await _drop_account(inv_id)


@pytest.mark.asyncio
async def test_demo_exemption_keeps_the_per_ip_login_limit(monkeypatch):
    inv_id, username = await _make_account(is_demo=True)
    try:
        monkeypatch.setenv("VEILDROP_DEMO_VIEWER_USERNAME", username)
        monkeypatch.setenv("VEILDROP_DEMO_VIEWER_PASSWORD", "dummy-viewer-pass-not-real")
        get_settings.cache_clear()

        async def deny(key: str, max_reqs: int, window: float) -> bool:
            return False

        monkeypatch.setattr(rl, "_check", deny)

        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            res = await client.post(
                "/api/v1/investigator/auth/login",
                json={"username": username, "password": "wrong-password"},
            )
            assert res.status_code == 429, res.text
            assert "Too many requests" in res.json()["detail"]
    finally:
        await _drop_account(inv_id)
