from __future__ import annotations

import json
import os
import secrets

import asyncpg
import pytest
import pytest_asyncio
from app.crypto import get_provider
from app.main import app
from app.middleware import rate_limit as rate_limit_module
from app.services import auth as auth_svc
from app.services import case as case_svc
from httpx import ASGITransport, AsyncClient

pytestmark = pytest.mark.asyncio

DB_URL = os.getenv(
    "VEILDROP_DATABASE_URL",
    "postgresql://veildrop:veildrop@localhost:5432/veildrop",
)

MISSING_UUID = "00000000-0000-0000-0000-000000000099"
SAFE_FIELDS = {
    "investigator_id",
    "username",
    "display_name",
    "role",
    "active",
    "is_demo",
    "has_pq_key",
    "has_case_envelope",
}


@pytest_asyncio.fixture(scope="module")
async def pool():
    try:
        p = await asyncpg.create_pool(DB_URL, min_size=1, max_size=10)
    except (OSError, asyncpg.PostgresError) as e:
        pytest.skip(f"PostgreSQL not reachable: {e}")
    yield p
    await p.close()


@pytest.fixture(autouse=True)
def _no_db_rate_limit(monkeypatch):
    """Avoid exhausting the shared 10/min auth bucket across repeated runs."""

    async def fake_check(key: str, max_reqs: int, window: float) -> bool:
        return True

    async def fake_cleanup(window: float) -> None:
        return None

    monkeypatch.setattr(rate_limit_module, "_check", fake_check)
    monkeypatch.setattr(rate_limit_module, "_cleanup", fake_cleanup)


def _wrap(provider, kek: bytes, dek: bytes) -> bytes:
    ct, nonce, tag = provider.encrypt_symmetric(kek, dek)
    return nonce + ct + tag


async def _make_investigator(
    pool,
    role: str = "investigator",
    is_demo: bool = False,
    active: bool = True,
    password: str = "correct horse battery staple",
):
    username = "test_" + secrets.token_hex(4)
    inv = await auth_svc.create_investigator(username=username, password=password, role=role)
    inv_id = inv["investigator_id"]
    if is_demo:
        await pool.execute("UPDATE investigators SET is_demo = true WHERE investigator_id = $1", inv_id)
    if not active:
        await pool.execute("UPDATE investigators SET active = false WHERE investigator_id = $1", inv_id)
    return inv_id, username, password


async def _make_case(reporter_meta: dict | None = None) -> str:
    provider = get_provider()
    kek, dek = os.urandom(32), os.urandom(32)
    case = await case_svc.create_case(
        ciphertext=os.urandom(24),
        nonce=os.urandom(12),
        tag=os.urandom(16),
        aad=b"veildrop:report:msg-test:v1",
        wrapped_dek=_wrap(provider, kek, dek),
        envelope_algorithm="hpke-dhkem-x25519-hkdf-sha256-aes256gcm",
        crypto_version=1,
        reporter_meta=reporter_meta,
    )
    return case["case_id"]


async def _cleanup_investigators(pool, ids: list[str]) -> None:
    async with pool.acquire() as conn:
        for iid in ids:
            await conn.execute("DELETE FROM investigators WHERE investigator_id = $1", iid)


async def _cleanup_case(pool, case_id: str) -> None:
    async with pool.acquire() as conn:
        await conn.execute("DELETE FROM cases WHERE case_id = $1", case_id)


async def _auth_headers(inv_id: str) -> dict[str, str]:
    sess = await auth_svc.create_session(inv_id)
    return {"Authorization": f"Bearer {sess['session_token']}"}


async def _insert_envelope(pool, case_id: str, inv_id: str) -> None:
    await pool.execute(
        """
        INSERT INTO case_envelopes (case_id, recipient_id, recipient_type, wrapped_dek, key_version, algorithm)
        VALUES ($1, $2::text, 'investigator', $3, 1, 'hpke-dhkem-x25519-hkdf-sha256-aes256gcm')
        """,
        case_id,
        inv_id,
        os.urandom(48),
    )


def _decode_details(raw) -> dict:
    if isinstance(raw, str):
        return json.loads(raw)
    return dict(raw) if raw is not None else {}


async def test_admin_lists_only_active_non_demo_investigators_with_safe_fields(pool) -> None:
    admin_id, admin_user, _ = await _make_investigator(pool, role="security_admin")
    senior_id, senior_user, _ = await _make_investigator(pool, role="senior_investigator")
    plain_id, plain_user, _ = await _make_investigator(pool, role="investigator")
    inactive_id, inactive_user, _ = await _make_investigator(pool, role="investigator", active=False)
    demo_id, demo_user, _ = await _make_investigator(pool, role="investigator", is_demo=True)
    demo_admin_id, demo_admin_user, _ = await _make_investigator(pool, role="security_admin", is_demo=True)
    case_id = await _make_case()
    created_ids = [admin_id, senior_id, plain_id, inactive_id, demo_id, demo_admin_id]
    try:
        headers = await _auth_headers(admin_id)
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.get("/api/v1/admin/investigators", headers=headers)
            assert resp.status_code == 200, resp.text
            rows = resp.json()["investigators"]
            for row in rows:
                assert set(row.keys()) == SAFE_FIELDS
                assert row["active"] is True
                assert row["is_demo"] is False
            lower_text = resp.text.lower()
            assert "password" not in lower_text
            assert "private" not in lower_text
            assert "wrapped" not in lower_text

            by_user = {r["username"]: r for r in rows}
            assert admin_user in by_user
            assert senior_user in by_user
            assert plain_user in by_user
            assert inactive_user not in by_user
            assert demo_user not in by_user
            assert demo_admin_user not in by_user
            assert by_user[admin_user]["role"] == "security_admin"
            assert by_user[senior_user]["role"] == "senior_investigator"
            assert by_user[plain_user]["role"] == "investigator"
            for uname in (admin_user, senior_user, plain_user):
                assert by_user[uname]["has_pq_key"] is False
                assert by_user[uname]["has_case_envelope"] is False

            await pool.execute(
                """
                INSERT INTO recipient_keys (
                    investigator_id, mlkem_public_key, mldsa_public_key,
                    x25519_public_key, wrapped_private_key, root_signature, algorithm
                )
                VALUES ($1, $2, $3, $4, $5, $6, 'test')
                """,
                plain_id,
                os.urandom(1184),
                os.urandom(1952),
                os.urandom(32),
                b"x",
                os.urandom(3309),
            )

            resp2 = await client.get(f"/api/v1/admin/investigators?case_id={case_id}", headers=headers)
            assert resp2.status_code == 200, resp2.text
            by_user2 = {r["username"]: r for r in resp2.json()["investigators"]}
            assert by_user2[plain_user]["has_pq_key"] is True
            assert by_user2[admin_user]["has_pq_key"] is False
            assert by_user2[senior_user]["has_pq_key"] is False
            for uname in (admin_user, senior_user, plain_user):
                assert by_user2[uname]["has_case_envelope"] is False

            await _insert_envelope(pool, case_id, senior_id)

            resp3 = await client.get(f"/api/v1/admin/investigators?case_id={case_id}", headers=headers)
            assert resp3.status_code == 200, resp3.text
            by_user3 = {r["username"]: r for r in resp3.json()["investigators"]}
            assert by_user3[senior_user]["has_case_envelope"] is True
            assert by_user3[plain_user]["has_case_envelope"] is False

            bad = await client.get("/api/v1/admin/investigators?case_id=" + "x" * 80, headers=headers)
            assert bad.status_code == 422, bad.text
    finally:
        await _cleanup_case(pool, case_id)
        await _cleanup_investigators(pool, created_ids)


async def test_assign_senior_envelope_state_rls_and_audit(pool) -> None:
    admin_id, _, _ = await _make_investigator(pool, role="security_admin")
    senior_id, senior_user, _ = await _make_investigator(pool, role="senior_investigator")
    other_id, other_user, _ = await _make_investigator(pool, role="investigator")
    case_id = await _make_case()
    created_ids = [admin_id, senior_id, other_id]
    try:
        await _insert_envelope(pool, case_id, senior_id)
        admin_headers = await _auth_headers(admin_id)
        senior_headers = await _auth_headers(senior_id)
        other_headers = await _auth_headers(other_id)

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            assign_resp = await client.post(
                "/api/v1/admin/assignments",
                headers=admin_headers,
                json={"case_id": case_id, "investigator_id": senior_id, "permission": "write"},
            )
            assert assign_resp.status_code == 200, assign_resp.text
            assert isinstance(assign_resp.json()["assignment_id"], str)

            dir_resp = await client.get(f"/api/v1/admin/investigators?case_id={case_id}", headers=admin_headers)
            assert dir_resp.status_code == 200, dir_resp.text
            by_user = {r["username"]: r for r in dir_resp.json()["investigators"]}
            assert by_user[senior_user]["has_case_envelope"] is True
            assert by_user[other_user]["has_case_envelope"] is False

            list_resp = await client.get(f"/api/v1/admin/cases/{case_id}/assignments", headers=admin_headers)
            assert list_resp.status_code == 200, list_resp.text
            list_body = list_resp.json()
            assert list_body["case_id"] == case_id
            assert len(list_body["assignments"]) == 1
            row = list_body["assignments"][0]
            assert row["investigator_id"] == senior_id
            assert row["username"] == senior_user
            assert row["permission"] == "write"
            assert row["has_case_envelope"] is True
            assert row["assigned_at"]

            senior_cases = await client.get("/api/v1/investigator/cases", headers=senior_headers)
            assert senior_cases.status_code == 200, senior_cases.text
            assert case_id in [c["case_id"] for c in senior_cases.json()["cases"]]

            other_cases = await client.get("/api/v1/investigator/cases", headers=other_headers)
            assert other_cases.status_code == 200, other_cases.text
            assert case_id not in [c["case_id"] for c in other_cases.json()["cases"]]

            audit_row = await pool.fetchrow(
                """
                SELECT investigator_id, details FROM security_events
                WHERE case_id = $1 AND event_type = 'case_assigned'
                ORDER BY created_at DESC LIMIT 1
                """,
                case_id,
            )
            assert audit_row is not None
            assert str(audit_row["investigator_id"]) == senior_id
            details = _decode_details(audit_row["details"])
            assert details["actor_id"] == admin_id
            assert details["permission"] == "write"
    finally:
        await _cleanup_case(pool, case_id)
        await _cleanup_investigators(pool, created_ids)


async def test_assign_defaults_to_calling_admin_and_rejects_duplicates(pool) -> None:
    admin_id, _, _ = await _make_investigator(pool, role="security_admin")
    case_id = await _make_case()
    try:
        headers = await _auth_headers(admin_id)
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            first = await client.post("/api/v1/admin/assignments", headers=headers, json={"case_id": case_id})
            assert first.status_code == 200, first.text

            listed = await client.get(f"/api/v1/admin/cases/{case_id}/assignments", headers=headers)
            assert listed.status_code == 200, listed.text
            assignments = listed.json()["assignments"]
            assert len(assignments) == 1
            assert assignments[0]["investigator_id"] == admin_id
            assert assignments[0]["permission"] == "read"

            dup_same = await client.post("/api/v1/admin/assignments", headers=headers, json={"case_id": case_id})
            assert dup_same.status_code == 409, dup_same.text

            dup_diff_perm = await client.post(
                "/api/v1/admin/assignments",
                headers=headers,
                json={"case_id": case_id, "investigator_id": admin_id, "permission": "write"},
            )
            assert dup_diff_perm.status_code == 409, dup_diff_perm.text

            missing = await client.post(
                "/api/v1/admin/assignments",
                headers=headers,
                json={"case_id": case_id, "investigator_id": MISSING_UUID},
            )
            assert missing.status_code == 409, missing.text

            bad_uuid = await client.post(
                "/api/v1/admin/assignments",
                headers=headers,
                json={"case_id": case_id, "investigator_id": "not-a-uuid"},
            )
            assert bad_uuid.status_code == 422, bad_uuid.text
    finally:
        await _cleanup_case(pool, case_id)
        await _cleanup_investigators(pool, [admin_id])


async def test_unassign_revokes_access_audits_and_allows_reassign(pool) -> None:
    admin_id, _, _ = await _make_investigator(pool, role="security_admin")
    senior_id, _, _ = await _make_investigator(pool, role="senior_investigator")
    case_id = await _make_case()
    created_ids = [admin_id, senior_id]
    try:
        admin_headers = await _auth_headers(admin_id)
        senior_headers = await _auth_headers(senior_id)
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            assign = await client.post(
                "/api/v1/admin/assignments",
                headers=admin_headers,
                json={"case_id": case_id, "investigator_id": senior_id},
            )
            assert assign.status_code == 200, assign.text

            removed = await client.delete(
                f"/api/v1/admin/cases/{case_id}/assignments/{senior_id}",
                headers=admin_headers,
            )
            assert removed.status_code == 200, removed.text
            assert removed.json()["status"] == "unassigned"

            listed = await client.get(f"/api/v1/admin/cases/{case_id}/assignments", headers=admin_headers)
            assert listed.status_code == 200, listed.text
            assert listed.json()["assignments"] == []

            senior_cases = await client.get("/api/v1/investigator/cases", headers=senior_headers)
            assert senior_cases.status_code == 200, senior_cases.text
            assert case_id not in [c["case_id"] for c in senior_cases.json()["cases"]]

            removed_again = await client.delete(
                f"/api/v1/admin/cases/{case_id}/assignments/{senior_id}",
                headers=admin_headers,
            )
            assert removed_again.status_code == 404, removed_again.text

            bad_uuid = await client.delete(
                f"/api/v1/admin/cases/{case_id}/assignments/not-a-uuid",
                headers=admin_headers,
            )
            assert bad_uuid.status_code == 422, bad_uuid.text

            audit_row = await pool.fetchrow(
                """
                SELECT investigator_id, details FROM security_events
                WHERE case_id = $1 AND event_type = 'case_unassigned'
                ORDER BY created_at DESC LIMIT 1
                """,
                case_id,
            )
            assert audit_row is not None
            assert str(audit_row["investigator_id"]) == senior_id
            details = _decode_details(audit_row["details"])
            assert details["actor_id"] == admin_id

            reassign = await client.post(
                "/api/v1/admin/assignments",
                headers=admin_headers,
                json={"case_id": case_id, "investigator_id": senior_id},
            )
            assert reassign.status_code == 200, reassign.text

            after = await client.get(f"/api/v1/admin/cases/{case_id}/assignments", headers=admin_headers)
            assert after.status_code == 200, after.text
            after_rows = after.json()["assignments"]
            assert len(after_rows) == 1
            assert after_rows[0]["investigator_id"] == senior_id
    finally:
        await _cleanup_case(pool, case_id)
        await _cleanup_investigators(pool, created_ids)


async def test_non_admins_and_demo_sessions_get_403_on_assignment_endpoints(pool) -> None:
    admin_id, _, _ = await _make_investigator(pool, role="security_admin")
    senior_id, _, _ = await _make_investigator(pool, role="senior_investigator")
    plain_id, _, _ = await _make_investigator(pool, role="investigator")
    demo_id, _, _ = await _make_investigator(pool, role="security_admin", is_demo=True)
    case_id = await _make_case()
    created_ids = [admin_id, senior_id, plain_id, demo_id]
    try:
        admin_headers = await _auth_headers(admin_id)
        non_admin_headers = [
            await _auth_headers(senior_id),
            await _auth_headers(plain_id),
            await _auth_headers(demo_id),
        ]
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            seed = await client.post(
                "/api/v1/admin/assignments",
                headers=admin_headers,
                json={"case_id": case_id, "investigator_id": plain_id},
            )
            assert seed.status_code == 200, seed.text

            for headers in non_admin_headers:
                assert (await client.get("/api/v1/admin/investigators", headers=headers)).status_code == 403
                assert (
                    await client.get(f"/api/v1/admin/cases/{case_id}/assignments", headers=headers)
                ).status_code == 403
                assert (
                    await client.post(
                        "/api/v1/admin/assignments",
                        headers=headers,
                        json={"case_id": case_id, "investigator_id": senior_id},
                    )
                ).status_code == 403
                assert (
                    await client.delete(
                        f"/api/v1/admin/cases/{case_id}/assignments/{plain_id}",
                        headers=headers,
                    )
                ).status_code == 403

            listed = await client.get(f"/api/v1/admin/cases/{case_id}/assignments", headers=admin_headers)
            assert listed.status_code == 200, listed.text
            rows = listed.json()["assignments"]
            assert len(rows) == 1
            assert rows[0]["investigator_id"] == plain_id
    finally:
        await _cleanup_case(pool, case_id)
        await _cleanup_investigators(pool, created_ids)


async def test_assign_target_validation(pool) -> None:
    admin_id, _, _ = await _make_investigator(pool, role="security_admin")
    demo_id, _, _ = await _make_investigator(pool, role="security_admin", is_demo=True)
    inactive_id, _, _ = await _make_investigator(pool, role="investigator", active=False)
    case_id = await _make_case()
    created_ids = [admin_id, demo_id, inactive_id]
    try:
        headers = await _auth_headers(admin_id)
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            demo_resp = await client.post(
                "/api/v1/admin/assignments",
                headers=headers,
                json={"case_id": case_id, "investigator_id": demo_id},
            )
            assert demo_resp.status_code == 403, demo_resp.text
            assert "demo" in demo_resp.text.lower()

            inactive_resp = await client.post(
                "/api/v1/admin/assignments",
                headers=headers,
                json={"case_id": case_id, "investigator_id": inactive_id},
            )
            assert inactive_resp.status_code == 400, inactive_resp.text

            missing_resp = await client.post(
                "/api/v1/admin/assignments",
                headers=headers,
                json={"case_id": case_id, "investigator_id": MISSING_UUID},
            )
            assert missing_resp.status_code == 409, missing_resp.text

            listed = await client.get(f"/api/v1/admin/cases/{case_id}/assignments", headers=headers)
            assert listed.status_code == 200, listed.text
            assert listed.json()["assignments"] == []

            unknown_case = await client.get("/api/v1/admin/cases/VEIL-NOSUCHCASE/assignments", headers=headers)
            assert unknown_case.status_code == 404, unknown_case.text
    finally:
        await _cleanup_case(pool, case_id)
        await _cleanup_investigators(pool, created_ids)
