from __future__ import annotations

import json
import os
import secrets
import uuid
from pathlib import Path

import asyncpg
import pytest
import pytest_asyncio
from app.config import get_settings
from app.crypto import get_provider
from app.main import app
from app.middleware import rate_limit as rate_limit_module
from app.services import auth as auth_svc
from app.services import case as case_svc
from app.services import evidence as ev_svc
from app.services import message as msg_svc
from httpx import ASGITransport, AsyncClient

pytestmark = pytest.mark.asyncio

DB_URL = os.getenv(
    "VEILDROP_DATABASE_URL",
    "postgresql://veildrop:veildrop@localhost:5432/veildrop",
)

HYBRID_ALGORITHM = "hybrid-mlkem768-x25519-aes256gcm-v1"


@pytest_asyncio.fixture(scope="module")
async def pool():
    try:
        p = await asyncpg.create_pool(DB_URL, min_size=1, max_size=10)
    except (OSError, asyncpg.PostgresError) as e:
        pytest.skip(f"PostgreSQL not reachable: {e}")
    yield p
    await p.close()


@pytest.fixture(autouse=True)
def _no_db_rate_limit(monkeypatch: pytest.MonkeyPatch) -> None:
    """Avoid exhausting the shared 10/min auth bucket across repeated runs."""

    async def fake_check(key: str, max_reqs: int, window: float) -> bool:
        return True

    async def fake_cleanup(window: float) -> None:
        return None

    monkeypatch.setattr(rate_limit_module, "_check", fake_check)
    monkeypatch.setattr(rate_limit_module, "_cleanup", fake_cleanup)


@pytest.fixture
def _isolated_upload_dir(monkeypatch: pytest.MonkeyPatch, tmp_path: Path):
    upload_dir = tmp_path / "uploads"
    monkeypatch.setenv("VEILDROP_UPLOAD_DIR", str(upload_dir))
    get_settings.cache_clear()
    try:
        yield upload_dir
    finally:
        get_settings.cache_clear()


def _wrap(provider, kek: bytes, dek: bytes) -> bytes:
    ct, nonce, tag = provider.encrypt_symmetric(kek, dek)
    return nonce + ct + tag


def _envelope_json() -> str:
    return json.dumps(
        {
            "version": 1,
            "suite_id": "veildrop-hpke-x25519-aes256gcm",
            "nonce": os.urandom(12).hex(),
            "tag": os.urandom(16).hex(),
            "ciphertext": os.urandom(16).hex(),
            "aad": "",
            "crypto_version": 1,
        }
    )


async def _make_investigator(
    pool: asyncpg.Pool,
    role: str = "investigator",
    password: str = "correct horse battery staple",
) -> tuple[str, str, str]:
    username = "test_" + secrets.token_hex(4)
    inv = await auth_svc.create_investigator(username=username, password=password, role=role)
    return inv["investigator_id"], username, password


async def _make_case() -> str:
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
    )
    return case["case_id"]


async def _cleanup_investigators(pool: asyncpg.Pool, ids: list[str]) -> None:
    async with pool.acquire() as conn:
        for iid in ids:
            await conn.execute("DELETE FROM investigators WHERE investigator_id = $1", iid)


async def _cleanup_case(pool: asyncpg.Pool, case_id: str) -> None:
    async with pool.acquire() as conn:
        await conn.execute("DELETE FROM cases WHERE case_id = $1", case_id)


async def _auth_headers(inv_id: str) -> dict[str, str]:
    sess = await auth_svc.create_session(inv_id)
    return {"Authorization": f"Bearer {sess['session_token']}"}


async def _assert_refused(
    client: AsyncClient,
    pool: asyncpg.Pool,
    case_id: str,
    inv_id: str,
    inv_headers: dict[str, str],
    evidence_id: str,
    burn_id: str,
    envelope_json: str,
) -> None:
    detail = await client.get(f"/api/v1/investigator/cases/{case_id}", headers=inv_headers)
    assert detail.status_code == 403, detail.text
    assert detail.json()["detail"] == "Access denied: case not assigned"
    detail_lower = detail.text.lower()
    assert "wrapped" not in detail_lower
    assert "envelope" not in detail_lower

    ev_resp = await client.get(
        f"/api/v1/investigator/cases/{case_id}/evidence/{evidence_id}",
        headers=inv_headers,
    )
    assert ev_resp.status_code == 403, ev_resp.text
    assert ev_resp.json()["detail"] == "Access denied"

    before_count = await pool.fetchval(
        "SELECT COUNT(*) FROM encrypted_messages WHERE case_id = $1",
        case_id,
    )
    send_resp = await client.post(
        f"/api/v1/investigator/cases/{case_id}/messages",
        headers=inv_headers,
        data={"envelope": envelope_json},
    )
    assert send_resp.status_code == 403, send_resp.text
    assert send_resp.json()["detail"] == "Case not assigned"
    after_count = await pool.fetchval(
        "SELECT COUNT(*) FROM encrypted_messages WHERE case_id = $1",
        case_id,
    )
    assert after_count == before_count

    consume_resp = await client.post(
        f"/api/v1/investigator/cases/{case_id}/messages/{burn_id}/consume",
        headers=inv_headers,
    )
    assert consume_resp.status_code == 403, consume_resp.text
    assert consume_resp.json()["detail"] == "Case not assigned"
    consumed_at = await pool.fetchval(
        "SELECT consumed_at FROM encrypted_messages WHERE message_id = $1",
        uuid.UUID(burn_id),
    )
    assert consumed_at is None

    cases_resp = await client.get("/api/v1/investigator/cases", headers=inv_headers)
    assert cases_resp.status_code == 200, cases_resp.text
    assert case_id not in [c["case_id"] for c in cases_resp.json()["cases"]]

    admin_list = await client.get(f"/api/v1/admin/cases/{case_id}/assignments", headers=inv_headers)
    assert admin_list.status_code == 403, admin_list.text

    admin_seal = await client.post(
        "/api/v1/admin/envelopes",
        headers=inv_headers,
        json={
            "case_id": case_id,
            "investigator_id": inv_id,
            "wrapped_dek": os.urandom(48).hex(),
            "algorithm": HYBRID_ALGORITHM,
        },
    )
    assert admin_seal.status_code == 403, admin_seal.text


async def test_assignment_lifecycle_gates_investigator_case_routes(
    pool: asyncpg.Pool,
    _isolated_upload_dir: Path,
) -> None:
    admin_id, _, _ = await _make_investigator(pool, role="security_admin")
    inv_id, _, _ = await _make_investigator(pool, role="investigator")
    case_id = await _make_case()
    created_ids = [admin_id, inv_id]
    evidence_bytes = os.urandom(256)
    envelope_json = _envelope_json()
    try:
        stored = await ev_svc.store(
            case_id=case_id,
            encrypted_data=evidence_bytes,
            crypto_metadata={"algorithm": "AES-256-GCM", "version": 4, "file_id": "file-test"},
            original_size=128,
            content_type="application/octet-stream",
        )
        evidence_id = stored["evidence_id"]

        burn_assigned = await msg_svc.store(
            case_id=case_id,
            sender_type="reporter",
            ciphertext=os.urandom(8),
            nonce=os.urandom(12),
            tag=os.urandom(16),
            aad=b"",
            crypto_version=1,
            burn_after_read=True,
        )
        burn_assigned_id = burn_assigned["message_id"]

        burn_unassigned = await msg_svc.store(
            case_id=case_id,
            sender_type="reporter",
            ciphertext=os.urandom(8),
            nonce=os.urandom(12),
            tag=os.urandom(16),
            aad=b"",
            crypto_version=1,
            burn_after_read=True,
        )
        burn_unassigned_id = burn_unassigned["message_id"]

        admin_headers = await _auth_headers(admin_id)
        inv_headers = await _auth_headers(inv_id)

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Phase A: before any assignment.
            await _assert_refused(
                client,
                pool,
                case_id,
                inv_id,
                inv_headers,
                evidence_id,
                burn_assigned_id,
                envelope_json,
            )

            # Phase B: admin assigns write + seals envelope.
            assign_resp = await client.post(
                "/api/v1/admin/assignments",
                headers=admin_headers,
                json={"case_id": case_id, "investigator_id": inv_id, "permission": "write"},
            )
            assert assign_resp.status_code == 200, assign_resp.text

            wrapped_hex = os.urandom(48).hex()
            seal_resp = await client.post(
                "/api/v1/admin/envelopes",
                headers=admin_headers,
                json={
                    "case_id": case_id,
                    "investigator_id": inv_id,
                    "wrapped_dek": wrapped_hex,
                    "algorithm": HYBRID_ALGORITHM,
                },
            )
            assert seal_resp.status_code == 200, seal_resp.text
            assert seal_resp.json().get("envelope_id")

            detail_resp = await client.get(f"/api/v1/investigator/cases/{case_id}", headers=inv_headers)
            assert detail_resp.status_code == 200, detail_resp.text
            detail_body = detail_resp.json()
            assert detail_body["permission"] == "write"
            assert detail_body["envelope"]["wrapped_dek"] == wrapped_hex
            assert detail_body["envelope"]["algorithm"] == HYBRID_ALGORITHM
            assert detail_body["reporter_envelope"] is not None
            message_ids = {str(m["message_id"]) for m in detail_body["messages"]}
            assert burn_assigned_id in message_ids
            assert burn_unassigned_id in message_ids
            evidence_ids = {str(e["evidence_id"]) for e in detail_body["evidence"]}
            assert evidence_id in evidence_ids

            ev_resp = await client.get(
                f"/api/v1/investigator/cases/{case_id}/evidence/{evidence_id}",
                headers=inv_headers,
            )
            assert ev_resp.status_code == 200, ev_resp.text
            ev_body = ev_resp.json()
            assert ev_body["encrypted_data"] == evidence_bytes.hex()
            # ev_svc.store() pads original_size up via size_bucket() (128 -> 1024).
            assert ev_body["original_size"] == 1024
            assert ev_body["crypto_metadata"]["file_id"] == "file-test"

            send_resp = await client.post(
                f"/api/v1/investigator/cases/{case_id}/messages",
                headers=inv_headers,
                data={"envelope": envelope_json},
            )
            assert send_resp.status_code == 200, send_resp.text
            assert send_resp.json().get("message_id")
            inv_msg_count = await pool.fetchval(
                "SELECT COUNT(*) FROM encrypted_messages WHERE case_id = $1 AND sender_type = 'investigator'",
                case_id,
            )
            assert inv_msg_count == 1

            consume_resp = await client.post(
                f"/api/v1/investigator/cases/{case_id}/messages/{burn_assigned_id}/consume",
                headers=inv_headers,
            )
            assert consume_resp.status_code == 200, consume_resp.text
            assert consume_resp.json()["sender_type"] == "reporter"
            consumed_at = await pool.fetchval(
                "SELECT consumed_at FROM encrypted_messages WHERE message_id = $1",
                uuid.UUID(burn_assigned_id),
            )
            assert consumed_at is not None

            cases_resp = await client.get("/api/v1/investigator/cases", headers=inv_headers)
            assert cases_resp.status_code == 200, cases_resp.text
            assert case_id in [c["case_id"] for c in cases_resp.json()["cases"]]

            # Phase C: admin unassigns.
            unassign_resp = await client.delete(
                f"/api/v1/admin/cases/{case_id}/assignments/{inv_id}",
                headers=admin_headers,
            )
            assert unassign_resp.status_code == 200, unassign_resp.text
            assert unassign_resp.json()["status"] == "unassigned"

            await _assert_refused(
                client,
                pool,
                case_id,
                inv_id,
                inv_headers,
                evidence_id,
                burn_unassigned_id,
                envelope_json,
            )
    finally:
        await _cleanup_case(pool, case_id)
        await _cleanup_investigators(pool, created_ids)


async def test_assignment_does_not_create_envelope_until_admin_seals(pool: asyncpg.Pool) -> None:
    admin_id, _, _ = await _make_investigator(pool, role="security_admin")
    inv_id, _, _ = await _make_investigator(pool, role="investigator")
    case_id = await _make_case()
    created_ids = [admin_id, inv_id]
    try:
        admin_headers = await _auth_headers(admin_id)
        inv_headers = await _auth_headers(inv_id)

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            assign_resp = await client.post(
                "/api/v1/admin/assignments",
                headers=admin_headers,
                json={"case_id": case_id, "investigator_id": inv_id, "permission": "read"},
            )
            assert assign_resp.status_code == 200, assign_resp.text

            detail_before = await client.get(f"/api/v1/investigator/cases/{case_id}", headers=inv_headers)
            assert detail_before.status_code == 200, detail_before.text
            before_body = detail_before.json()
            assert before_body["envelope"] is None
            assert before_body["reporter_envelope"] is not None

            dir_before = await client.get(
                f"/api/v1/admin/investigators?case_id={case_id}",
                headers=admin_headers,
            )
            assert dir_before.status_code == 200, dir_before.text
            dir_row_before = next(
                r for r in dir_before.json()["investigators"] if r["investigator_id"] == inv_id
            )
            assert dir_row_before["has_pq_key"] is False
            assert dir_row_before["has_case_envelope"] is False

            list_before = await client.get(
                f"/api/v1/admin/cases/{case_id}/assignments",
                headers=admin_headers,
            )
            assert list_before.status_code == 200, list_before.text
            assign_row_before = next(
                r for r in list_before.json()["assignments"] if r["investigator_id"] == inv_id
            )
            assert assign_row_before["has_case_envelope"] is False

            wrapped_hex = os.urandom(48).hex()
            seal_resp = await client.post(
                "/api/v1/admin/envelopes",
                headers=admin_headers,
                json={
                    "case_id": case_id,
                    "investigator_id": inv_id,
                    "wrapped_dek": wrapped_hex,
                    "algorithm": HYBRID_ALGORITHM,
                },
            )
            assert seal_resp.status_code == 200, seal_resp.text

            detail_after = await client.get(f"/api/v1/investigator/cases/{case_id}", headers=inv_headers)
            assert detail_after.status_code == 200, detail_after.text
            assert detail_after.json()["envelope"]["wrapped_dek"] == wrapped_hex

            dir_after = await client.get(
                f"/api/v1/admin/investigators?case_id={case_id}",
                headers=admin_headers,
            )
            assert dir_after.status_code == 200, dir_after.text
            dir_row_after = next(
                r for r in dir_after.json()["investigators"] if r["investigator_id"] == inv_id
            )
            assert dir_row_after["has_case_envelope"] is True

            list_after = await client.get(
                f"/api/v1/admin/cases/{case_id}/assignments",
                headers=admin_headers,
            )
            assert list_after.status_code == 200, list_after.text
            assign_row_after = next(
                r for r in list_after.json()["assignments"] if r["investigator_id"] == inv_id
            )
            assert assign_row_after["has_case_envelope"] is True
    finally:
        await _cleanup_case(pool, case_id)
        await _cleanup_investigators(pool, created_ids)
