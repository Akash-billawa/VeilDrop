"""Bounded inputs: login field lengths, report category and priority labels."""

from __future__ import annotations

import httpx
import pytest
from app.main import app
from app.middleware import rate_limit as rl
from app.routers import reporter as reporter_router
from app.services import case as case_svc


@pytest.fixture(autouse=True)
def _no_rate_limit(monkeypatch):
    async def fake_check(key: str, max_reqs: int, window: float) -> bool:
        return True

    async def fake_cleanup(window: float) -> None:
        return None

    async def fake_locked(username: str) -> bool:
        return False

    async def fake_register(username: str) -> bool:
        return False

    async def fake_clear(username: str) -> None:
        return None

    monkeypatch.setattr(rl, "_check", fake_check)
    monkeypatch.setattr(rl, "_cleanup", fake_cleanup)
    monkeypatch.setattr(reporter_router, "rate_limit", lambda *_a, **_k: lambda fn: fn)
    import app.routers.investigator as inv_router

    monkeypatch.setattr(inv_router, "login_locked", fake_locked)
    monkeypatch.setattr(inv_router, "register_login_failure", fake_register)
    monkeypatch.setattr(inv_router, "clear_login_failures", fake_clear)


def _form(**extra: str) -> dict[str, str]:
    data = {
        "ciphertext": "00112233445566778899aabbccddeeff",
        "nonce": "00112233445566778899aabb",
        "tag": "00112233445566778899aabbccddeeff",
        "wrapped_dek": "00112233445566778899aabbccddeeff0011223344556677",
        "reporter_proof": "a" * 64,
    }
    data.update(extra)
    return data


@pytest.mark.asyncio
async def test_login_username_and_password_have_max_length():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/api/v1/investigator/auth/login",
            json={"username": "u" * 129, "password": "pw"},
        )
        assert res.status_code == 422
        res = await client.post(
            "/api/v1/investigator/auth/login",
            json={"username": "alice", "password": "p" * 1025},
        )
        assert res.status_code == 422


@pytest.mark.asyncio
async def test_report_category_rejects_unknown_or_long_values(monkeypatch):
    called = {"create": False}

    async def fake_create(**kwargs):
        called["create"] = True
        raise AssertionError("create_case must not run for invalid metadata")

    monkeypatch.setattr(case_svc, "create_case", fake_create)

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        for category in ("<script>alert(1)</script>", "x" * 5000, "Fraud & finance "):
            res = await client.post(
                "/api/v1/reporter/cases",
                data=_form(category=category),
            )
            assert res.status_code == 400, category[:40]
            assert res.json()["detail"] == "Unknown report category"
        assert called["create"] is False


@pytest.mark.asyncio
async def test_report_priority_rejects_unknown_or_long_values(monkeypatch):
    async def fake_create(**kwargs):
        raise AssertionError("create_case must not run for invalid metadata")

    monkeypatch.setattr(case_svc, "create_case", fake_create)

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        for priority in ("asap", "p" * 5000, "urgent"):
            res = await client.post(
                "/api/v1/reporter/cases",
                data=_form(priority=priority),
            )
            assert res.status_code == 400, priority[:40]
            assert res.json()["detail"] == "Unknown report priority"


def test_valid_metadata_is_normalized():
    assert reporter_router._parse_reporter_meta("Fraud & finance", "HIGH") == {
        "category": "Fraud & finance",
        "priority": "high",
    }
    assert reporter_router._parse_reporter_meta(None, None) == {}
