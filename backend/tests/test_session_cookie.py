"""Session tokens travel in an HttpOnly cookie, not in JS storage.

These tests monkeypatch the auth service, so they need no database. They
check the Set-Cookie flags, cookie-only auth, and logout clearing.
"""

from __future__ import annotations

import httpx
import pytest
from app.main import app
from app.middleware import rate_limit as rate_limit_module
from app.services import auth as auth_svc


@pytest.fixture(autouse=True)
def _no_rate_limit(monkeypatch):
    async def fake_check(key: str, max_reqs: int, window: float) -> bool:
        return True

    async def fake_cleanup(window: float) -> None:
        return None

    monkeypatch.setattr(rate_limit_module, "_check", fake_check)
    monkeypatch.setattr(rate_limit_module, "_cleanup", fake_cleanup)

    async def fake_locked(username: str) -> bool:
        return False

    async def fake_failure(username: str) -> bool:
        return False

    async def fake_clear(username: str) -> None:
        return None

    import app.routers.investigator as inv_router

    monkeypatch.setattr(inv_router, "login_locked", fake_locked)
    monkeypatch.setattr(inv_router, "register_login_failure", fake_failure)
    monkeypatch.setattr(inv_router, "clear_login_failures", fake_clear)


async def test_login_sets_httponly_cookie_and_cookie_authenticates(monkeypatch):
    async def fake_auth(username: str, password: str):
        return {"investigator_id": "inv-1", "username": username, "role": "investigator"}

    async def fake_create(investigator_id: str):
        return {"session_token": "tok-123", "session_id": "sess-1", "expires_at": "2099-01-01T00:00:00+00:00"}

    async def fake_validate(token: str):
        if token == "tok-123":
            return {
                "session_id": "sess-1",
                "investigator_id": "inv-1",
                "role": "investigator",
                "username": "alice",
            }
        return None

    revoked = {}

    async def fake_revoke(session_id: str):
        revoked["id"] = session_id

    monkeypatch.setattr(auth_svc, "authenticate_password", fake_auth)
    monkeypatch.setattr(auth_svc, "create_session", fake_create)
    monkeypatch.setattr(auth_svc, "validate_session", fake_validate)
    monkeypatch.setattr(auth_svc, "revoke_session", fake_revoke)

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post("/api/v1/investigator/auth/login", json={"username": "alice", "password": "pw"})
        assert res.status_code == 200
        # The raw token is cookie-only: script code cannot read it from the body.
        assert "session_token" not in res.json()
        assert "tok-123" not in res.text
        assert res.json()["investigator_id"] == "inv-1"
        set_cookie = res.headers.get("set-cookie", "")
        assert "veildrop_session=tok-123" in set_cookie
        assert "HttpOnly" in set_cookie
        assert "samesite=strict" in set_cookie.lower()

        # Cookie alone authenticates; no Authorization header is sent.
        session_res = await client.get("/api/v1/investigator/session")
        assert session_res.status_code == 200
        assert session_res.json()["investigator_id"] == "inv-1"

        out = await client.post("/api/v1/investigator/auth/logout")
        assert out.status_code == 200
        assert revoked["id"] == "sess-1"
        cleared = out.headers.get("set-cookie", "")
        assert "veildrop_session=" in cleared and "Max-Age=0" in cleared


async def test_no_header_and_no_cookie_is_rejected():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.get("/api/v1/investigator/session")
        assert res.status_code == 401


def _cookie_for(monkeypatch, *, trust_proxy: bool, forwarded_proto: str | None) -> str:
    """Run the cookie setter against a fake request and return Set-Cookie."""
    from types import SimpleNamespace

    import app.routers.investigator as inv_router
    from starlette.requests import Request
    from starlette.responses import Response

    monkeypatch.setattr(
        inv_router,
        "get_settings",
        lambda: SimpleNamespace(trust_proxy=trust_proxy, session_expire_minutes=60),
    )
    headers = [] if forwarded_proto is None else [(b"x-forwarded-proto", forwarded_proto.encode())]
    request = Request(
        {
            "type": "http",
            "scheme": "http",
            "method": "GET",
            "path": "/",
            "query_string": b"",
            "headers": headers,
            "server": ("test", 80),
            "client": ("127.0.0.1", 1234),
        }
    )
    response = Response()
    inv_router._set_session_cookie(response, request, "tok-secure")
    return response.headers["set-cookie"]


def test_cookie_is_secure_behind_a_trusted_https_proxy(monkeypatch) -> None:
    cookie = _cookie_for(monkeypatch, trust_proxy=True, forwarded_proto="https")
    assert "Secure" in cookie
    assert "HttpOnly" in cookie
    assert "Path=/" in cookie
    assert "samesite=strict" in cookie.lower()


def test_forwarded_proto_is_ignored_when_proxy_is_not_trusted(monkeypatch) -> None:
    cookie = _cookie_for(monkeypatch, trust_proxy=False, forwarded_proto="https")
    assert "Secure" not in cookie
