"""Rate-limit coverage on investigator writes and burn-consume errors."""

from __future__ import annotations

import httpx
import pytest
import pytest_asyncio
from app.main import app
from app.middleware import rate_limit as rl
from app.routers import investigator as inv_router
from app.routers import reporter as reporter_router
from app.routers.investigator import require_session
from app.services.reporter_auth import proof_hash

INV_ID = "00000000-0000-0000-0000-000000000001"
PROOF = "a" * 64


@pytest_asyncio.fixture
async def client():
    async def fake_session():
        return {
            "session_id": "test-session",
            "investigator_id": INV_ID,
            "role": "investigator",
            "username": "inv",
        }

    app.dependency_overrides[require_session] = fake_session
    transport = httpx.ASGITransport(app=app, raise_app_exceptions=False)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as http:
        yield http
    app.dependency_overrides.clear()


@pytest.fixture(autouse=True)
def _allow_rate_limit(monkeypatch):
    async def fake_check(*args, **kwargs) -> bool:
        return True

    async def fake_cleanup(*args, **kwargs) -> None:
        return None

    monkeypatch.setattr(rl, "_check", fake_check)
    monkeypatch.setattr(rl, "_cleanup", fake_cleanup)


class TestRateLimitCoverage:
    async def test_investigator_write_routes_are_rate_limited(self, client, monkeypatch) -> None:
        async def reject(*args, **kwargs) -> bool:
            return False

        monkeypatch.setattr(rl, "_check", reject)
        cases = [
            ("post", "/api/v1/investigator/cases/VEIL-TEST/messages", None),
            ("get", "/api/v1/investigator/cases/VEIL-TEST/evidence/abc", None),
            ("post", "/api/v1/investigator/cases/VEIL-TEST/messages/id/consume", None),
        ]
        for method, url, body in cases:
            if method == "post":
                res = await client.post(url, data=body or {})
            else:
                res = await client.get(url)
            assert res.status_code == 429, url


class TestBurnConsumeIds:
    async def test_reporter_consume_rejects_non_uuid_as_gone(self, client, monkeypatch) -> None:
        async def fake_get_case(case_id):
            return {"case_id": case_id, "status": "open", "reporter_proof_hash": proof_hash(PROOF)}

        monkeypatch.setattr(reporter_router.case_svc, "get_case", fake_get_case)
        res = await client.post(
            "/api/v1/reporter/cases/VEIL-TEST/messages/not-a-uuid/consume",
            headers={"X-Reporter-Proof": PROOF},
        )
        assert res.status_code == 410

    async def test_investigator_consume_rejects_non_uuid_as_gone(self, client, monkeypatch) -> None:
        async def fake_access(case_id, investigator_id):
            return "write"

        async def fake_get_case(case_id):
            return {"case_id": case_id, "status": "open"}

        monkeypatch.setattr(inv_router.case_svc, "check_access", fake_access)
        monkeypatch.setattr(inv_router.case_svc, "get_case", fake_get_case)
        res = await client.post("/api/v1/investigator/cases/VEIL-TEST/messages/not-a-uuid/consume")
        assert res.status_code == 410
