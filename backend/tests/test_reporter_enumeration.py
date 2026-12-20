"""Reporter routes must not reveal whether a case ID exists."""

from __future__ import annotations

import httpx
import pytest
from app.main import app
from app.middleware import rate_limit as rl
from app.services import case as case_svc

EXISTING = "VEIL-EXISTS00000001"
MISSING = "VEIL-MISSING000001"
WRONG_PROOF = "b" * 64


@pytest.fixture(autouse=True)
def _no_rate_limit(monkeypatch):
    async def fake_check(key: str, max_reqs: int, window: float) -> bool:
        return True

    async def fake_cleanup(window: float) -> None:
        return None

    monkeypatch.setattr(rl, "_check", fake_check)
    monkeypatch.setattr(rl, "_cleanup", fake_cleanup)


@pytest.fixture(autouse=True)
def _fake_case(monkeypatch):
    async def fake_get_case(case_id: str):
        if case_id == EXISTING:
            return {
                "case_id": EXISTING,
                "status": "open",
                "reporter_proof_hash": b"\x01" * 32,
            }
        return None

    monkeypatch.setattr(case_svc, "get_case", fake_get_case)


@pytest.mark.asyncio
async def test_all_case_routes_answer_unknown_and_wrong_proof_the_same():
    routes = [
        ("GET", ""),
        ("POST", "/messages"),
        ("POST", "/messages/00000000-0000-0000-0000-000000000000/consume"),
        ("POST", "/evidence"),
        ("GET", "/evidence/00000000-0000-0000-0000-000000000000"),
    ]
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        for method, suffix in routes:
            missing = await client.request(method, f"/api/v1/reporter/cases/{MISSING}{suffix}")
            wrong = await client.request(
                method,
                f"/api/v1/reporter/cases/{EXISTING}{suffix}",
                headers={"X-Reporter-Proof": WRONG_PROOF},
            )
            assert missing.status_code == 403, (method, suffix)
            assert wrong.status_code == 403, (method, suffix)
            assert missing.json() == wrong.json() == {"detail": "Reporter credentials required"}
