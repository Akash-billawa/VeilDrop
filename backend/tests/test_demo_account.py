from __future__ import annotations

import json
import os
import secrets
import uuid

import asyncpg
import pytest
import pytest_asyncio
from app.crypto import get_provider
from app.main import app
from app.middleware import rate_limit as rate_limit_module
from app.routers.investigator import DEMO_VIEW_ONLY_DETAIL
from app.services import auth as auth_svc
from app.services import case as case_svc
from app.services import message as msg_svc
from httpx import ASGITransport, AsyncClient
from webauthn.helpers import bytes_to_base64url

pytestmark = pytest.mark.asyncio

DB_URL = os.getenv(
    "VEILDROP_DATABASE_URL",
    "postgresql://veildrop:veildrop@localhost:5432/veildrop",
)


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
    """Avoid exhausting the shared 10/min auth bucket across repeated runs.

    Same pattern as test_webauthn.py; rate-limit wiring itself is covered by
    test_rate_limit.py.
    """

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
    password: str = "correct horse battery staple",
):
    username = "test_" + secrets.token_hex(4)
    inv = await auth_svc.create_investigator(username=username, password=password, role=role)
    inv_id = inv["investigator_id"]
    if is_demo:
        await pool.execute("UPDATE investigators SET is_demo = true WHERE investigator_id = $1", inv_id)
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


def _valid_pq_key_payload() -> dict:
    return {
        "mlkem_public_key": os.urandom(1184).hex(),
        "mldsa_public_key": os.urandom(1952).hex(),
        "x25519_public_key": os.urandom(32).hex(),
        "wrapped_private_key": b"wrapped-blob-demo-test".hex(),
    }


async def test_demo_admin_clamped_and_locked(pool) -> None:
    inv_id, username, password = await _make_investigator(pool, role="security_admin", is_demo=True)
    created_ids = [inv_id]
    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            login = await client.post(
                "/api/v1/investigator/auth/login",
                json={"username": username, "password": password},
            )
            assert login.status_code == 200, login.text
            login_body = login.json()
            assert login_body["role"] == "investigator"
            assert login_body["is_demo"] is True

            # The login body carries no token: the HttpOnly cookie authenticates.
            assert "session_token" not in login_body
            headers = {}
            sess = await client.get("/api/v1/investigator/session", headers=headers)
            assert sess.status_code == 200, sess.text
            assert sess.json()["role"] == "investigator"
            assert sess.json()["is_demo"] is True

            target_uuid = str(uuid.uuid4())
            forbidden_calls = [
                ("GET", "/api/v1/admin/cases", None),
                (
                    "POST",
                    "/api/v1/admin/investigators",
                    {
                        "username": "blocked_" + secrets.token_hex(4),
                        "password": "Demo-Check-Passphrase-99!",
                        "role": "investigator",
                    },
                ),
                (
                    "POST",
                    "/api/v1/admin/assignments",
                    {"case_id": "VEIL-000000000000", "investigator_id": target_uuid, "permission": "read"},
                ),
                (
                    "POST",
                    "/api/v1/admin/envelopes",
                    {"case_id": "VEIL-000000000000", "investigator_id": target_uuid, "wrapped_dek": "aa" * 32},
                ),
                ("POST", "/api/v1/investigator/auth/passkey/register/options", None),
                ("POST", "/api/v1/investigator/auth/passkey/register/verify", {"credential": {}}),
                ("POST", "/api/v1/investigator/keys/recipient", _valid_pq_key_payload()),
                ("DELETE", "/api/v1/investigator/passkeys/AAAA", None),
            ]
            for method, path, body in forbidden_calls:
                resp = await client.request(method, path, headers=headers, json=body)
                print(f"{method} {path} -> {resp.status_code} {resp.text}")
                assert resp.status_code == 403, f"{method} {path}: expected 403, got {resp.status_code} ({resp.text})"

            cases = await client.get("/api/v1/investigator/cases", headers=headers)
            assert cases.status_code == 200, cases.text

            policy = await client.get("/api/v1/investigator/policy", headers=headers)
            assert policy.status_code == 200, policy.text

            passkeys = await client.get("/api/v1/investigator/passkeys", headers=headers)
            assert passkeys.status_code == 200, passkeys.text
            assert passkeys.json()["is_demo"] is True

            logout = await client.post("/api/v1/investigator/auth/logout", headers=headers)
            assert logout.status_code == 200, logout.text
    finally:
        await _cleanup_investigators(pool, created_ids)


async def test_owner_control_keeps_admin_privileges(pool) -> None:
    owner_id, owner_user, owner_pw = await _make_investigator(pool, role="security_admin", is_demo=False)
    created_ids = [owner_id]
    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            login = await client.post(
                "/api/v1/investigator/auth/login",
                json={"username": owner_user, "password": owner_pw},
            )
            assert login.status_code == 200, login.text
            login_body = login.json()
            assert login_body["role"] == "security_admin"
            assert login_body["is_demo"] is False

            assert "session_token" not in login_body
            headers = {}
            admin_cases = await client.get("/api/v1/admin/cases", headers=headers)
            assert admin_cases.status_code == 200, admin_cases.text

            new_user = "test_" + secrets.token_hex(4)
            created = await client.post(
                "/api/v1/admin/investigators",
                headers=headers,
                json={
                    "username": new_user,
                    "password": "Owner-Created-Passphrase-99!",
                    "role": "investigator",
                },
            )
            assert created.status_code == 200, created.text
            created_ids.append(created.json()["investigator_id"])
    finally:
        await _cleanup_investigators(pool, created_ids)


async def test_no_credential_change_surface() -> None:
    # The vault exposes no username, password, or role change route. Hiding UI
    # controls is not the security boundary; the control is the server-side
    # role clamp plus the demo guard.
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        pw_change = await client.put("/api/v1/investigator/auth/password", json={"password": "x" * 20})
        assert pw_change.status_code in (404, 405), f"unexpected {pw_change.status_code}: {pw_change.text}"

        role_change = await client.patch("/api/v1/investigator/session", json={"role": "security_admin"})
        assert role_change.status_code in (404, 405), f"unexpected {role_change.status_code}: {role_change.text}"


async def test_passkey_list_and_delete_owner_scoped(pool) -> None:
    owner_id, _, _ = await _make_investigator(pool, role="investigator", is_demo=False)
    other_id, _, _ = await _make_investigator(pool, role="investigator", is_demo=False)
    cred_bytes = b"cred-1"
    cred_b64 = bytes_to_base64url(cred_bytes)
    try:
        await auth_svc.store_webauthn_credential(owner_id, cred_bytes, b"pub", "public-key", None)
        owner_sess = await auth_svc.create_session(owner_id)
        other_sess = await auth_svc.create_session(other_id)
        owner_headers = {"Authorization": f"Bearer {owner_sess['session_token']}"}
        other_headers = {"Authorization": f"Bearer {other_sess['session_token']}"}

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            listed = await client.get("/api/v1/investigator/passkeys", headers=owner_headers)
            assert listed.status_code == 200, listed.text
            body = listed.json()
            assert body["is_demo"] is False
            match = [p for p in body["passkeys"] if p["id"] == cred_b64]
            assert len(match) == 1
            assert match[0]["created_at"] is not None

            other_del = await client.delete(f"/api/v1/investigator/passkeys/{cred_b64}", headers=other_headers)
            assert other_del.status_code == 404, other_del.text
            still_there = await auth_svc.get_webauthn_credential(cred_bytes)
            assert still_there is not None

            owner_del = await client.delete(f"/api/v1/investigator/passkeys/{cred_b64}", headers=owner_headers)
            assert owner_del.status_code == 200, owner_del.text

            second_del = await client.delete(f"/api/v1/investigator/passkeys/{cred_b64}", headers=owner_headers)
            assert second_del.status_code == 404, second_del.text
    finally:
        await _cleanup_investigators(pool, [owner_id, other_id])


async def test_policy_reports_active_crypto_suite(pool) -> None:
    inv_id, _, _ = await _make_investigator(pool, role="investigator", is_demo=False)
    try:
        sess = await auth_svc.create_session(inv_id)
        headers = {"Authorization": f"Bearer {sess['session_token']}"}
        expected_suite = get_provider().get_suite().name
        assert expected_suite
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.get("/api/v1/investigator/policy", headers=headers)
            assert resp.status_code == 200, resp.text
            assert resp.json()["crypto_active_suite"] == expected_suite
    finally:
        await _cleanup_investigators(pool, [inv_id])


async def test_admin_listing_reports_envelope_state(pool) -> None:
    owner_id, _, _ = await _make_investigator(pool, role="security_admin", is_demo=False)
    case_id = await _make_case(reporter_meta={"category": "demo-check"})
    try:
        sess = await auth_svc.create_session(owner_id)
        headers = {"Authorization": f"Bearer {sess['session_token']}"}
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.get("/api/v1/admin/cases", headers=headers)
            assert resp.status_code == 200, resp.text
            cases = resp.json()["cases"]
            assert any(c["case_id"] == case_id for c in cases)
            for row in cases:
                assert row["envelope_known"] is True
                assert "envelope_any" in row
    finally:
        await _cleanup_case(pool, case_id)
        await _cleanup_investigators(pool, [owner_id])


async def test_demo_is_view_only_for_messages_and_burn(pool) -> None:
    demo_id, demo_user, demo_pw = await _make_investigator(pool, role="investigator", is_demo=True)
    other_id, other_user, other_pw = await _make_investigator(pool, role="investigator", is_demo=False)
    case_id = await _make_case()
    created_ids = [demo_id, other_id]
    envelope_json = json.dumps(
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
    try:
        await case_svc.assign_case(case_id, demo_id, "write")
        await case_svc.assign_case(case_id, other_id, "write")
        burn_msg = await msg_svc.store(
            case_id=case_id,
            sender_type="reporter",
            ciphertext=os.urandom(8),
            nonce=os.urandom(12),
            tag=os.urandom(16),
            aad=b"",
            crypto_version=1,
            burn_after_read=True,
        )
        burn_message_id = burn_msg["message_id"]
        initial_msgs = await msg_svc.list_for_case(case_id)
        assert any(str(m["message_id"]) == burn_message_id for m in initial_msgs)

        # One client per account: each one keeps its own session cookie.
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            demo_login = await client.post(
                "/api/v1/investigator/auth/login",
                json={"username": demo_user, "password": demo_pw},
            )
            assert demo_login.status_code == 200, demo_login.text
            assert "session_token" not in demo_login.json()
            demo_headers: dict[str, str] = {}

            case_resp = await client.get(f"/api/v1/investigator/cases/{case_id}", headers=demo_headers)
            assert case_resp.status_code == 200, case_resp.text
            assert case_resp.json()["permission"] == "write"

            send_resp = await client.post(
                f"/api/v1/investigator/cases/{case_id}/messages",
                headers=demo_headers,
                data={"envelope": envelope_json},
            )
            assert send_resp.status_code == 403, send_resp.text
            assert send_resp.json()["detail"] == DEMO_VIEW_ONLY_DETAIL
            assert len(await msg_svc.list_for_case(case_id)) == len(initial_msgs)

            burn_resp = await client.post(
                f"/api/v1/investigator/cases/{case_id}/messages/{burn_message_id}/consume",
                headers=demo_headers,
            )
            assert burn_resp.status_code == 403, burn_resp.text
            assert burn_resp.json()["detail"] == DEMO_VIEW_ONLY_DETAIL
            after_demo_msgs = await msg_svc.list_for_case(case_id)
            assert len(after_demo_msgs) == len(initial_msgs)
            burn_row = next((m for m in after_demo_msgs if str(m["message_id"]) == burn_message_id), None)
            assert burn_row is not None
            assert burn_row["consumed_at"] is None

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as other:
            other_login = await other.post(
                "/api/v1/investigator/auth/login",
                json={"username": other_user, "password": other_pw},
            )
            assert other_login.status_code == 200, other_login.text
            other_headers: dict[str, str] = {}

            ok_send = await other.post(
                f"/api/v1/investigator/cases/{case_id}/messages",
                headers=other_headers,
                data={"envelope": envelope_json},
            )
            assert ok_send.status_code == 200, ok_send.text

            ok_burn = await other.post(
                f"/api/v1/investigator/cases/{case_id}/messages/{burn_message_id}/consume",
                headers=other_headers,
            )
            assert ok_burn.status_code == 200, ok_burn.text
            consumed_at = await pool.fetchval(
                "SELECT consumed_at FROM encrypted_messages WHERE message_id = $1",
                uuid.UUID(burn_message_id),
            )
            assert consumed_at is not None
    finally:
        await _cleanup_case(pool, case_id)
        await _cleanup_investigators(pool, created_ids)
