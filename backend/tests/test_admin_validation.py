"""Admin route input bounds and database error handling."""

from __future__ import annotations

import httpx
import pytest_asyncio
from app.database import set_db_context
from app.main import app
from app.routers.investigator import require_session

ADMIN_ID = "00000000-0000-0000-0000-000000000001"
MISSING_UUID = "00000000-0000-0000-0000-000000000099"


@pytest_asyncio.fixture
async def admin_client():
    async def fake_session():
        set_db_context(ADMIN_ID, "security_admin")
        return {
            "session_id": "test-admin-session",
            "investigator_id": ADMIN_ID,
            "role": "security_admin",
            "username": "admin",
        }

    app.dependency_overrides[require_session] = fake_session
    transport = httpx.ASGITransport(app=app, raise_app_exceptions=False)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        yield client
    app.dependency_overrides.clear()


class TestAdminValidation:
    async def test_create_investigator_rejects_bad_text(self, admin_client) -> None:
        for payload in (
            {"username": "user\x00x", "password": "Strong-Pass!2026"},
            {"username": "userx", "password": "Strong-Pass!2026", "display_name": "name\x00x"},
        ):
            res = await admin_client.post("/api/v1/admin/investigators", json=payload)
            assert res.status_code == 422, payload

        res = await admin_client.post(
            "/api/v1/admin/investigators",
            content=b'{"username":"userx","password":"Strong-Pass!2026","display_name":"name\\ud800"}',
            headers={"Content-Type": "application/json"},
        )
        assert res.status_code == 422

    async def test_assign_case_requires_valid_identifiers(self, admin_client) -> None:
        res = await admin_client.post(
            "/api/v1/admin/assignments",
            json={"case_id": "VEIL-000000000000", "investigator_id": "not-a-uuid"},
        )
        assert res.status_code == 422
        res = await admin_client.post(
            "/api/v1/admin/assignments",
            json={"case_id": "x" * 500, "investigator_id": MISSING_UUID},
        )
        assert res.status_code == 422

    async def test_assign_envelope_bounds_key_and_algorithm(self, admin_client) -> None:
        res = await admin_client.post(
            "/api/v1/admin/envelopes",
            json={
                "case_id": "VEIL-000000000000",
                "investigator_id": ADMIN_ID,
                "wrapped_dek": "00" * (16_384 + 1),
            },
        )
        assert res.status_code == 422
        res = await admin_client.post(
            "/api/v1/admin/envelopes",
            json={
                "case_id": "VEIL-000000000000",
                "investigator_id": ADMIN_ID,
                "wrapped_dek": "00",
                "algorithm": "a" * 500,
            },
        )
        assert res.status_code == 422
        res = await admin_client.post(
            "/api/v1/admin/envelopes",
            json={
                "case_id": "VEIL-000000000000",
                "investigator_id": ADMIN_ID,
                "wrapped_dek": "zz",
            },
        )
        assert res.status_code == 400

    async def test_missing_case_is_a_conflict_not_a_server_error(self, admin_client) -> None:
        res = await admin_client.post(
            "/api/v1/admin/assignments",
            json={"case_id": "VEIL-NO-SUCH-CASE", "investigator_id": MISSING_UUID},
        )
        assert res.status_code == 409
        res = await admin_client.post(
            "/api/v1/admin/envelopes",
            json={
                "case_id": "VEIL-NO-SUCH-CASE",
                "investigator_id": MISSING_UUID,
                "wrapped_dek": "00" * 48,
            },
        )
        assert res.status_code == 409

    async def test_path_ids_must_be_uuids(self, admin_client) -> None:
        res = await admin_client.post("/api/v1/admin/investigators/not-a-uuid/revoke-sessions")
        assert res.status_code == 422
        res = await admin_client.post(
            "/api/v1/admin/investigators/not-a-uuid/keys",
            json={"public_key": "00" * 32, "algorithm": "ed25519"},
        )
        assert res.status_code == 422

    async def test_investigator_key_bounds_and_missing_owner(self, admin_client) -> None:
        res = await admin_client.post(
            f"/api/v1/admin/investigators/{ADMIN_ID}/keys",
            json={"public_key": "00" * (16_384 + 1), "algorithm": "ed25519"},
        )
        assert res.status_code == 422
        res = await admin_client.post(
            f"/api/v1/admin/investigators/{ADMIN_ID}/keys",
            json={"public_key": "00" * 32, "algorithm": "a" * 500},
        )
        assert res.status_code == 422
        res = await admin_client.post(
            f"/api/v1/admin/investigators/{MISSING_UUID}/keys",
            json={"public_key": "00" * 32, "algorithm": "ed25519"},
        )
        assert res.status_code == 404
