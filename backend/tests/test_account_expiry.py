from __future__ import annotations

import json
import os
import secrets
import uuid
from datetime import UTC, datetime, timedelta
from types import SimpleNamespace

import asyncpg
import pytest
import pytest_asyncio
import webauthn
from app.crypto import get_provider
from app.main import app
from app.middleware import rate_limit as rate_limit_module
from app.services import auth as auth_svc
from app.services import case as case_svc
from httpx import ASGITransport, AsyncClient
from webauthn.helpers import bytes_to_base64url

pytestmark = pytest.mark.asyncio

DB_URL = os.getenv(
    "VEILDROP_DATABASE_URL",
    "postgresql://veildrop:veildrop@localhost:5432/veildrop",
)

ACCOUNT_FIELDS = {
    "investigator_id",
    "username",
    "display_name",
    "role",
    "active",
    "is_demo",
    "is_owner",
    "expires_at",
    "expired",
    "created_at",
    "last_login_at",
}

# Single source of truth for session-protected investigator endpoints.
# auth/logout is placed last so positive passes do not revoke the token early.
SESSION_PROTECTED_ENDPOINTS: list[tuple[str, str, dict | None]] = [
    ("GET", "/api/v1/investigator/session", None),
    ("GET", "/api/v1/investigator/passkeys", None),
    ("DELETE", "/api/v1/investigator/passkeys/x", None),
    ("POST", "/api/v1/investigator/auth/passkey/register/options", None),
    ("POST", "/api/v1/investigator/auth/passkey/register/verify", {}),
    ("GET", "/api/v1/investigator/cases", None),
    ("GET", "/api/v1/investigator/audit", None),
    ("GET", "/api/v1/investigator/policy", None),
    ("GET", "/api/v1/investigator/cases/VEIL-000000000000", None),
    (
        "GET",
        "/api/v1/investigator/cases/VEIL-000000000000/evidence/00000000-0000-0000-0000-000000000000",
        None,
    ),
    ("POST", "/api/v1/investigator/keys/recipient", {}),
    ("GET", "/api/v1/investigator/keys/recipient", None),
    ("GET", "/api/v1/investigator/keys/recipient/recovery", None),
    ("POST", "/api/v1/investigator/keys/recipient/recover", {}),
    ("POST", "/api/v1/investigator/cases/VEIL-000000000000/messages", {}),
    (
        "POST",
        "/api/v1/investigator/cases/VEIL-000000000000/messages/00000000-0000-0000-0000-000000000000/consume",
        None,
    ),
    ("POST", "/api/v1/investigator/auth/logout", None),
]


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
    expires_at: datetime | None = None,
    password: str = "correct horse battery staple",
) -> tuple[str, str, str]:
    username = "test_" + secrets.token_hex(4)
    inv = await auth_svc.create_investigator(username=username, password=password, role=role)
    inv_id = inv["investigator_id"]
    if is_demo:
        await pool.execute("UPDATE investigators SET is_demo = true WHERE investigator_id = $1", inv_id)
    if not active:
        await pool.execute("UPDATE investigators SET active = false WHERE investigator_id = $1", inv_id)
    if expires_at is not None:
        await pool.execute("UPDATE investigators SET expires_at = $2 WHERE investigator_id = $1", inv_id, expires_at)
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


async def _auth_headers(inv_id: str) -> dict[str, str]:
    sess = await auth_svc.create_session(inv_id)
    return {"Authorization": f"Bearer {sess['session_token']}"}


async def _cleanup(pool, investigator_ids: list[str], case_ids: list[str] | None = None) -> None:
    async with pool.acquire() as conn:
        for cid in case_ids or []:
            await conn.execute("DELETE FROM security_events WHERE case_id = $1", cid)
            await conn.execute("DELETE FROM case_assignments WHERE case_id = $1", cid)
            await conn.execute("DELETE FROM cases WHERE case_id = $1", cid)
        for iid in investigator_ids:
            await conn.execute("DELETE FROM security_events WHERE investigator_id = $1::uuid", iid)
            await conn.execute("DELETE FROM recipient_keys WHERE investigator_id = $1::uuid", iid)
            await conn.execute("DELETE FROM case_assignments WHERE investigator_id = $1::uuid", iid)
            await conn.execute("DELETE FROM investigators WHERE investigator_id = $1::uuid", iid)


def _decode_details(raw) -> dict:
    if isinstance(raw, str):
        return json.loads(raw)
    return dict(raw) if raw is not None else {}


def _credential(credential_id: bytes = b"cred-1", challenge: bytes = b"challenge-bytes") -> dict:
    client_data = {
        "type": "webauthn.get",
        "challenge": bytes_to_base64url(challenge),
        "origin": "http://test",
        "crossOrigin": False,
    }
    return {
        "id": bytes_to_base64url(credential_id),
        "rawId": bytes_to_base64url(credential_id),
        "type": "public-key",
        "response": {
            "clientDataJSON": bytes_to_base64url(json.dumps(client_data).encode()),
            "authenticatorData": bytes_to_base64url(b"auth-data"),
            "signature": bytes_to_base64url(b"sig"),
            "userHandle": None,
        },
    }


def _stored(investigator_id: str, sign_count: int = 0, credential_id: bytes = b"cred-1") -> dict:
    return {
        "credential_id": credential_id,
        "investigator_id": investigator_id,
        "public_key": b"stored-public-key",
        "sign_count": sign_count,
    }


async def test_migration_adds_nullable_timestamptz_expires_at(pool) -> None:
    inv_id, _, _ = await _make_investigator(pool)
    try:
        col = await pool.fetchrow(
            """
            SELECT data_type, is_nullable
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'investigators'
              AND column_name = 'expires_at'
            """
        )
        assert col is not None
        assert col["data_type"] == "timestamp with time zone"
        assert col["is_nullable"] == "YES"

        expires_at = await pool.fetchval(
            "SELECT expires_at FROM investigators WHERE investigator_id = $1::uuid", inv_id
        )
        assert expires_at is None
    finally:
        await _cleanup(pool, [inv_id])


async def test_password_login_expiry_behavior_and_generic_error(pool) -> None:
    now = datetime.now(UTC)
    expired_id, expired_user, expired_pw = await _make_investigator(pool, expires_at=now - timedelta(minutes=5))
    null_id, null_user, null_pw = await _make_investigator(pool, expires_at=None)
    future_id, future_user, future_pw = await _make_investigator(pool, expires_at=now + timedelta(days=1))
    created = [expired_id, null_id, future_id]
    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            expired_ok_pw = await client.post(
                "/api/v1/investigator/auth/login",
                json={"username": expired_user, "password": expired_pw},
            )
            expired_bad_pw = await client.post(
                "/api/v1/investigator/auth/login",
                json={"username": expired_user, "password": "wrong password entirely"},
            )
            assert expired_ok_pw.status_code == 401, expired_ok_pw.text
            assert expired_bad_pw.status_code == 401, expired_bad_pw.text
            assert expired_ok_pw.json()["detail"].encode() == expired_bad_pw.json()["detail"].encode()
            assert "expired" not in expired_ok_pw.text.lower()

            null_resp = await client.post(
                "/api/v1/investigator/auth/login",
                json={"username": null_user, "password": null_pw},
            )
            assert null_resp.status_code == 200, null_resp.text

            future_resp = await client.post(
                "/api/v1/investigator/auth/login",
                json={"username": future_user, "password": future_pw},
            )
            assert future_resp.status_code == 200, future_resp.text
    finally:
        for uname in (expired_user, null_user, future_user):
            await rate_limit_module.clear_login_failures(uname)
        await _cleanup(pool, created)


async def test_expired_account_rejected_by_every_session_endpoint(pool) -> None:
    assert len(SESSION_PROTECTED_ENDPOINTS) >= 17
    inv_id, _, _ = await _make_investigator(pool, expires_at=None)
    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # While expires_at is NULL, every endpoint accepts the session (status != 401).
            null_headers = await _auth_headers(inv_id)
            for method, path, body in SESSION_PROTECTED_ENDPOINTS:
                resp = await client.request(method, path, headers=null_headers, json=body)
                assert resp.status_code != 401, f"NULL expiry rejected on {method} {path}: {resp.text}"

            # While expires_at is in the future, every endpoint accepts the session.
            await pool.execute(
                "UPDATE investigators SET expires_at = $2 WHERE investigator_id = $1::uuid",
                inv_id,
                datetime.now(UTC) + timedelta(days=1),
            )
            future_headers = await _auth_headers(inv_id)
            for method, path, body in SESSION_PROTECTED_ENDPOINTS:
                resp = await client.request(method, path, headers=future_headers, json=body)
                assert resp.status_code != 401, f"Future expiry rejected on {method} {path}: {resp.text}"

            # Once expires_at passes, the SAME live session token is rejected with 401 everywhere.
            expired_headers = await _auth_headers(inv_id)
            await pool.execute(
                "UPDATE investigators SET expires_at = now() - interval '1 minute' WHERE investigator_id = $1::uuid",
                inv_id,
            )
            for method, path, body in SESSION_PROTECTED_ENDPOINTS:
                resp = await client.request(method, path, headers=expired_headers, json=body)
                assert resp.status_code == 401, (
                    f"Expired account got {resp.status_code} on {method} {path}: {resp.text}"
                )
    finally:
        await _cleanup(pool, [inv_id])


async def test_passkey_login_verify_rejects_expired_account(pool, monkeypatch) -> None:
    inv_id, username, _ = await _make_investigator(pool, expires_at=datetime.now(UTC) - timedelta(minutes=5))
    created_session = False
    try:

        async def fake_consume(challenge, purpose, investigator_id=None):
            return challenge

        async def fake_get(credential_id):
            return _stored(investigator_id=inv_id, sign_count=3)

        async def fake_get_investigator(investigator_id):
            return {
                "investigator_id": investigator_id,
                "username": username,
                "role": "investigator",
                "active": True,
                "is_demo": False,
                "expires_at": datetime.now(UTC) - timedelta(minutes=5),
            }

        async def fake_create_session(investigator_id):
            nonlocal created_session
            created_session = True
            return {"session_token": "tok-should-not-exist", "session_id": "s1", "expires_at": "2099-01-01T00:00:00Z"}

        def fake_verify(**kwargs):
            return SimpleNamespace(new_sign_count=4, credential_id=b"cred-1")

        monkeypatch.setattr(auth_svc, "consume_webauthn_challenge", fake_consume)
        monkeypatch.setattr(auth_svc, "get_webauthn_credential", fake_get)
        monkeypatch.setattr(auth_svc, "get_investigator", fake_get_investigator)
        monkeypatch.setattr(auth_svc, "create_session", fake_create_session)
        monkeypatch.setattr(webauthn, "verify_authentication_response", fake_verify)

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.post(
                "/api/v1/investigator/auth/passkey/login/verify",
                json={"credential": _credential()},
            )
            assert resp.status_code == 401, resp.text
            assert resp.json()["detail"] == "Passkey sign-in failed"
            assert "veildrop_session" not in resp.headers.get("set-cookie", "")
            assert "session_token" not in resp.text
            assert created_session is False

        audit_row = await pool.fetchrow(
            """
            SELECT details FROM security_events
            WHERE event_type = 'auth_failure' AND investigator_id = $1::uuid
            ORDER BY created_at DESC LIMIT 1
            """,
            inv_id,
        )
        assert audit_row is not None
        details = _decode_details(audit_row["details"])
        assert details.get("reason") == "account_expired"
    finally:
        await _cleanup(pool, [inv_id])


async def test_picker_excludes_expired_and_assign_rejects_expired(pool) -> None:
    admin_id, _, _ = await _make_investigator(pool, role="security_admin")
    active_id, active_user, _ = await _make_investigator(pool, role="investigator")
    expired_id, expired_user, _ = await _make_investigator(
        pool, role="investigator", expires_at=datetime.now(UTC) - timedelta(minutes=5)
    )
    case_id = await _make_case()
    created = [admin_id, active_id, expired_id]
    try:
        headers = await _auth_headers(admin_id)
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            picker = await client.get("/api/v1/admin/investigators", headers=headers)
            assert picker.status_code == 200, picker.text
            usernames = {r["username"] for r in picker.json()["investigators"]}
            assert active_user in usernames
            assert expired_user not in usernames

            bad_assign = await client.post(
                "/api/v1/admin/assignments",
                headers=headers,
                json={"case_id": case_id, "investigator_id": expired_id},
            )
            assert bad_assign.status_code == 400, bad_assign.text
            assert bad_assign.json()["detail"] == "Investigator account has expired"

            count = await pool.fetchval(
                "SELECT count(*) FROM case_assignments WHERE case_id = $1 AND investigator_id = $2::uuid",
                case_id,
                expired_id,
            )
            assert count == 0

            ok_assign = await client.post(
                "/api/v1/admin/assignments",
                headers=headers,
                json={"case_id": case_id, "investigator_id": active_id},
            )
            assert ok_assign.status_code == 200, ok_assign.text
    finally:
        await _cleanup(pool, created, [case_id])


async def test_envelope_target_rejects_expired_and_inactive(pool) -> None:
    admin_id, _, _ = await _make_investigator(pool, role="security_admin")
    active_id, _, _ = await _make_investigator(pool, role="investigator")
    expired_id, _, _ = await _make_investigator(
        pool, role="investigator", expires_at=datetime.now(UTC) - timedelta(minutes=5)
    )
    inactive_id, _, _ = await _make_investigator(pool, role="investigator", active=False)
    case_id = await _make_case()
    created = [admin_id, active_id, expired_id, inactive_id]
    try:
        headers = await _auth_headers(admin_id)
        wrapped_dek = os.urandom(48).hex()
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            bad_expired = await client.post(
                "/api/v1/admin/envelopes",
                headers=headers,
                json={"case_id": case_id, "investigator_id": expired_id, "wrapped_dek": wrapped_dek},
            )
            assert bad_expired.status_code == 400, bad_expired.text
            assert bad_expired.json()["detail"] == "Investigator account has expired"
            expired_count = await pool.fetchval(
                "SELECT count(*) FROM case_envelopes WHERE case_id = $1 AND recipient_id = $2",
                case_id,
                expired_id,
            )
            assert expired_count == 0

            bad_inactive = await client.post(
                "/api/v1/admin/envelopes",
                headers=headers,
                json={"case_id": case_id, "investigator_id": inactive_id, "wrapped_dek": wrapped_dek},
            )
            assert bad_inactive.status_code == 400, bad_inactive.text
            assert bad_inactive.json()["detail"] == "Investigator is not active"
            inactive_count = await pool.fetchval(
                "SELECT count(*) FROM case_envelopes WHERE case_id = $1 AND recipient_id = $2",
                case_id,
                inactive_id,
            )
            assert inactive_count == 0

            bad_missing = await client.post(
                "/api/v1/admin/envelopes",
                headers=headers,
                json={
                    "case_id": case_id,
                    "investigator_id": "00000000-0000-0000-0000-000000000000",
                    "wrapped_dek": wrapped_dek,
                },
            )
            assert bad_missing.status_code == 409, bad_missing.text
            assert bad_missing.json()["detail"] == "Case or investigator not found"

            ok_env = await client.post(
                "/api/v1/admin/envelopes",
                headers=headers,
                json={"case_id": case_id, "investigator_id": active_id, "wrapped_dek": wrapped_dek},
            )
            assert ok_env.status_code == 200, ok_env.text
            assert "envelope_id" in ok_env.json()
    finally:
        await _cleanup(pool, created, [case_id])


async def test_public_recipient_keys_exclude_expired_accounts(pool) -> None:
    active_id, _, _ = await _make_investigator(pool, role="investigator")
    expired_id, _, _ = await _make_investigator(
        pool, role="investigator", expires_at=datetime.now(UTC) - timedelta(minutes=5)
    )
    created = [active_id, expired_id]
    try:
        active_key_id = str(
            await pool.fetchval(
                """
                INSERT INTO recipient_keys (
                    investigator_id, mlkem_public_key, mldsa_public_key,
                    x25519_public_key, wrapped_private_key, root_signature, algorithm
                )
                VALUES ($1, $2, $3, $4, $5, $6, 'test')
                RETURNING key_id
                """,
                active_id,
                os.urandom(1184),
                os.urandom(1952),
                os.urandom(32),
                b"x",
                os.urandom(3309),
            )
        )
        expired_key_id = str(
            await pool.fetchval(
                """
                INSERT INTO recipient_keys (
                    investigator_id, mlkem_public_key, mldsa_public_key,
                    x25519_public_key, wrapped_private_key, root_signature, algorithm
                )
                VALUES ($1, $2, $3, $4, $5, $6, 'test')
                RETURNING key_id
                """,
                expired_id,
                os.urandom(1184),
                os.urandom(1952),
                os.urandom(32),
                b"x",
                os.urandom(3309),
            )
        )

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.get("/api/v1/recipient-keys")
            assert resp.status_code == 200, resp.text
            key_ids = {k["key_id"] for k in resp.json()["keys"]}
            assert active_key_id in key_ids
            assert expired_key_id not in key_ids
    finally:
        await _cleanup(pool, created)


async def test_admin_accounts_api_list_update_revoke_audit_and_guards(pool) -> None:
    now = datetime.now(UTC)
    admin_id, admin_user, _ = await _make_investigator(pool, role="security_admin")
    senior_id, _, _ = await _make_investigator(pool, role="senior_investigator")
    plain_id, plain_user, plain_pw = await _make_investigator(pool, role="investigator")
    inactive_id, inactive_user, _ = await _make_investigator(pool, role="investigator", active=False)
    expired_id, expired_user, _ = await _make_investigator(
        pool, role="investigator", expires_at=now - timedelta(minutes=10)
    )
    demo_id, demo_user, _ = await _make_investigator(pool, role="investigator", is_demo=True)
    demo_admin_id, _, _ = await _make_investigator(pool, role="security_admin", is_demo=True)
    created = [admin_id, senior_id, plain_id, inactive_id, expired_id, demo_id, demo_admin_id]
    try:
        admin_headers = await _auth_headers(admin_id)
        senior_headers = await _auth_headers(senior_id)
        plain_headers = await _auth_headers(plain_id)
        demo_admin_headers = await _auth_headers(demo_admin_id)

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # GET /accounts lists all accounts with exact safe fields.
            listed = await client.get("/api/v1/admin/accounts", headers=admin_headers)
            assert listed.status_code == 200, listed.text
            lower_text = listed.text.lower()
            assert "password" not in lower_text
            assert "private" not in lower_text
            assert "wrapped" not in lower_text
            accounts = listed.json()["accounts"]
            for item in accounts:
                assert set(item.keys()) == ACCOUNT_FIELDS
            by_user = {a["username"]: a for a in accounts}
            for uname in (admin_user, plain_user, inactive_user, expired_user, demo_user):
                assert uname in by_user
            assert by_user[expired_user]["expired"] is True
            assert by_user[plain_user]["expired"] is False
            assert by_user[inactive_user]["expired"] is False
            assert by_user[demo_user]["expired"] is False
            assert by_user[admin_user]["expired"] is False

            # Authorization checks for non-admins and demo admins.
            for h in (plain_headers, senior_headers, demo_admin_headers):
                assert (await client.get("/api/v1/admin/accounts", headers=h)).status_code == 403
                assert (
                    await client.patch(
                        f"/api/v1/admin/accounts/{plain_id}",
                        headers=h,
                        json={"expires_at": None},
                    )
                ).status_code == 403

            # PATCH future expiry.
            future_dt = (now + timedelta(days=7)).replace(microsecond=0)
            future_patch = await client.patch(
                f"/api/v1/admin/accounts/{plain_id}",
                headers=admin_headers,
                json={"expires_at": future_dt.isoformat()},
            )
            assert future_patch.status_code == 200, future_patch.text
            future_body = future_patch.json()
            assert set(future_body.keys()) == ACCOUNT_FIELDS
            assert datetime.fromisoformat(future_body["expires_at"]) == future_dt
            assert future_body["expired"] is False

            # PATCH past expiry revokes live sessions immediately.
            target_session_headers = await _auth_headers(plain_id)
            before_sess = await client.get("/api/v1/investigator/session", headers=target_session_headers)
            assert before_sess.status_code == 200, before_sess.text

            past_dt = (now - timedelta(minutes=2)).replace(microsecond=0)
            past_patch = await client.patch(
                f"/api/v1/admin/accounts/{plain_id}",
                headers=admin_headers,
                json={"expires_at": past_dt.isoformat()},
            )
            assert past_patch.status_code == 200, past_patch.text
            past_body = past_patch.json()
            assert past_body["expired"] is True
            assert datetime.fromisoformat(past_body["expires_at"]) == past_dt

            after_sess = await client.get("/api/v1/investigator/session", headers=target_session_headers)
            assert after_sess.status_code == 401, after_sess.text

            unrevoked = await pool.fetchval(
                "SELECT count(*) FROM investigator_sessions WHERE investigator_id = $1::uuid AND revoked_at IS NULL",
                plain_id,
            )
            assert unrevoked == 0

            # Audit row recorded for account_expiry_updated.
            audit_row = await pool.fetchrow(
                """
                SELECT details FROM security_events
                WHERE event_type = 'account_expiry_updated' AND investigator_id = $1::uuid
                ORDER BY created_at DESC LIMIT 1
                """,
                plain_id,
            )
            assert audit_row is not None
            details = _decode_details(audit_row["details"])
            assert datetime.fromisoformat(details["expires_at"]) == past_dt
            assert details["changed_by"] == admin_id

            # PATCH expires_at null restores login access.
            clear_patch = await client.patch(
                f"/api/v1/admin/accounts/{plain_id}",
                headers=admin_headers,
                json={"expires_at": None},
            )
            assert clear_patch.status_code == 200, clear_patch.text
            assert clear_patch.json()["expires_at"] is None
            assert clear_patch.json()["expired"] is False

            relogin = await client.post(
                "/api/v1/investigator/auth/login",
                json={"username": plain_user, "password": plain_pw},
            )
            assert relogin.status_code == 200, relogin.text

            # Guards.
            self_patch = await client.patch(
                f"/api/v1/admin/accounts/{admin_id}",
                headers=admin_headers,
                json={"expires_at": None},
            )
            assert self_patch.status_code == 403, self_patch.text

            demo_patch = await client.patch(
                f"/api/v1/admin/accounts/{demo_id}",
                headers=admin_headers,
                json={"expires_at": None},
            )
            assert demo_patch.status_code == 403, demo_patch.text

            missing_patch = await client.patch(
                f"/api/v1/admin/accounts/{uuid.uuid4()}",
                headers=admin_headers,
                json={"expires_at": None},
            )
            assert missing_patch.status_code == 404, missing_patch.text

            bad_uuid = await client.patch(
                "/api/v1/admin/accounts/not-a-uuid",
                headers=admin_headers,
                json={"expires_at": None},
            )
            assert bad_uuid.status_code == 422, bad_uuid.text

            naive_dt = await client.patch(
                f"/api/v1/admin/accounts/{plain_id}",
                headers=admin_headers,
                json={"expires_at": "2026-12-31T00:00:00"},
            )
            assert naive_dt.status_code == 422, naive_dt.text

            garbage_dt = await client.patch(
                f"/api/v1/admin/accounts/{plain_id}",
                headers=admin_headers,
                json={"expires_at": "garbage"},
            )
            assert garbage_dt.status_code == 422, garbage_dt.text

            missing_body = await client.patch(
                f"/api/v1/admin/accounts/{plain_id}",
                headers=admin_headers,
                json={},
            )
            assert missing_body.status_code == 422, missing_body.text
    finally:
        await rate_limit_module.clear_login_failures(plain_user)
        await _cleanup(pool, created)
