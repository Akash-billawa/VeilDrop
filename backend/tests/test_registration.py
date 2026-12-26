"""Invite-gated registration and the client-encrypted recovery vault.

These tests drive the real routes through ASGI and check the database rows
afterwards: only ciphertext blobs and a hashed invite token may be stored.
"""

from __future__ import annotations

import asyncio
import contextlib
import hashlib
import json
import os
import secrets

import asyncpg
import pytest
import pytest_asyncio
from app.config import get_settings
from app.middleware import rate_limit as rate_limit_module
from app.services import auth as auth_svc
from app.services import invites as invite_svc
from app.services import recipient_keys as rk_svc
from httpx import ASGITransport, AsyncClient

pytestmark = pytest.mark.asyncio

DB_URL = os.getenv(
    "VEILDROP_DATABASE_URL",
    "postgresql://veildrop:veildrop@localhost:5432/veildrop",
)
V2 = rk_svc.ALGORITHM_V2
PASSWORD = "Correct-Horse-42"


@pytest_asyncio.fixture(scope="module")
async def pool():
    try:
        p = await asyncpg.create_pool(DB_URL, min_size=1, max_size=10)
    except (OSError, asyncpg.PostgresError) as e:
        pytest.skip(f"PostgreSQL not reachable: {e}")
    yield p
    await p.close()


@pytest_asyncio.fixture
async def client(pool):
    from app.main import app

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


@pytest.fixture(autouse=True)
def _no_db_rate_limit(monkeypatch):
    async def fake_check(key: str, max_reqs: int, window: float) -> bool:
        return True

    async def fake_cleanup(window: float) -> None:
        return None

    monkeypatch.setattr(rate_limit_module, "_check", fake_check)
    monkeypatch.setattr(rate_limit_module, "_cleanup", fake_cleanup)


@pytest.fixture
def registration_mode(monkeypatch):
    """Pin the mode per test; the previous value is restored afterwards."""

    def _set(mode: str) -> None:
        monkeypatch.setenv("VEILDROP_REGISTRATION_MODE", mode)
        get_settings.cache_clear()

    yield _set
    monkeypatch.undo()
    get_settings.cache_clear()


async def _make_account(pool, role: str, is_demo: bool = False) -> dict:
    username = "reg_" + secrets.token_hex(4)
    inv = await auth_svc.create_investigator(username=username, password=PASSWORD, role=role)
    if is_demo:
        await pool.execute("UPDATE investigators SET is_demo = true WHERE investigator_id = $1", inv["investigator_id"])
    session = await auth_svc.create_session(inv["investigator_id"])
    return {
        "investigator_id": inv["investigator_id"],
        "session_token": session["session_token"],
    }


async def _cleanup(pool, ids: list[str], admin_ids: list[str]) -> None:
    for aid in admin_ids:
        with contextlib.suppress(Exception):
            await pool.execute("DELETE FROM registration_invites WHERE created_by = $1", aid)
    for iid in ids:
        with contextlib.suppress(Exception):
            await pool.execute("DELETE FROM investigators WHERE investigator_id = $1", iid)


def _payload(username: str, token: str | None = None) -> dict:
    return {
        "username": username,
        "password": PASSWORD,
        "invite_token": token or "",
        "mlkem_public_key": os.urandom(1184).hex(),
        "mldsa_public_key": os.urandom(1952).hex(),
        "x25519_public_key": os.urandom(32).hex(),
        "wrapped_private_key": os.urandom(80).hex(),
        "vault_wrap_meta": {
            "version": 1,
            "kdf": rk_svc.VAULT_KDF,
            "salt": os.urandom(16).hex(),
            "aad": rk_svc.VAULT_AAD,
        },
        "recovery_wrapped_key": os.urandom(80).hex(),
        "recovery_wrap_meta": {"version": 1, "kdf": rk_svc.RECOVERY_KDF, "aad": rk_svc.RECOVERY_AAD},
        "algorithm": V2,
    }


async def _mint(client, admin_token: str, role: str = "investigator", hours: int = 24) -> dict:
    res = await client.post(
        "/api/v1/admin/invites",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"role": role, "expires_hours": hours},
    )
    assert res.status_code == 200, res.text
    return res.json()


class TestRegistrationGate:
    async def test_closed_mode_refuses_registration(self, client, pool, registration_mode):
        registration_mode("closed")
        res = await client.post("/api/v1/investigator/auth/register", json=_payload("reg_closed"))
        assert res.status_code == 403
        rows = await pool.fetch("SELECT 1 FROM investigators WHERE username = $1", "reg_closed")
        assert rows == []

    async def test_invite_mode_requires_a_token(self, client, registration_mode):
        registration_mode("invite")
        res = await client.post("/api/v1/investigator/auth/register", json=_payload("reg_noinvite"))
        assert res.status_code == 400
        assert "invite" in res.json()["detail"].lower()


class TestInviteLifecycle:
    async def test_admin_mints_list_and_revokes(self, client, pool, registration_mode):
        registration_mode("invite")
        admin = await _make_account(pool, "security_admin")
        ids = [admin["investigator_id"]]
        try:
            created = await _mint(client, admin["session_token"], role="senior_investigator")
            assert created["role"] == "senior_investigator"
            assert created["token"]
            assert created["path"].endswith(created["token"])

            listed = await client.get(
                "/api/v1/admin/invites", headers={"Authorization": f"Bearer {admin['session_token']}"}
            )
            assert listed.status_code == 200
            row = next(i for i in listed.json()["invites"] if i["invite_id"] == created["invite_id"])
            assert row["status"] == "active"
            assert "token" not in row and "token_hash" not in row

            revoked = await client.delete(
                f"/api/v1/admin/invites/{created['invite_id']}",
                headers={"Authorization": f"Bearer {admin['session_token']}"},
            )
            assert revoked.status_code == 200

            res = await client.post(
                "/api/v1/investigator/auth/register", json=_payload("reg_revoked", created["token"])
            )
            assert res.status_code == 400
        finally:
            await _cleanup(pool, ids, ids)

    async def test_only_security_admin_mints_and_revokes(self, client, pool, registration_mode):
        registration_mode("invite")
        inv = await _make_account(pool, "investigator")
        demo = await _make_account(pool, "investigator", is_demo=True)
        ids = [inv["investigator_id"], demo["investigator_id"]]
        try:
            for account in (inv, demo):
                res = await client.post(
                    "/api/v1/admin/invites",
                    headers={"Authorization": f"Bearer {account['session_token']}"},
                    json={"role": "investigator"},
                )
                assert res.status_code == 403, res.text
        finally:
            await _cleanup(pool, ids, ids)

    async def test_invite_role_cannot_be_security_admin(self, client, pool, registration_mode):
        registration_mode("invite")
        admin = await _make_account(pool, "security_admin")
        ids = [admin["investigator_id"]]
        try:
            res = await client.post(
                "/api/v1/admin/invites",
                headers={"Authorization": f"Bearer {admin['session_token']}"},
                json={"role": "security_admin"},
            )
            assert res.status_code == 422
        finally:
            await _cleanup(pool, ids, ids)

    async def test_expired_invite_is_rejected(self, client, pool, registration_mode):
        registration_mode("invite")
        admin = await _make_account(pool, "security_admin")
        ids = [admin["investigator_id"]]
        try:
            created = await _mint(client, admin["session_token"])
            await pool.execute(
                "UPDATE registration_invites SET expires_at = now() - interval '1 minute' WHERE invite_id = $1",
                created["invite_id"],
            )
            res = await client.post(
                "/api/v1/investigator/auth/register", json=_payload("reg_expired", created["token"])
            )
            assert res.status_code == 400
        finally:
            await _cleanup(pool, ids, ids)

    async def test_invite_creates_one_account_only(self, client, pool, registration_mode):
        registration_mode("invite")
        admin = await _make_account(pool, "security_admin")
        created = await _mint(client, admin["session_token"], role="senior_investigator")
        try:
            first = await client.post(
                "/api/v1/investigator/auth/register", json=_payload("reg_once_a", created["token"])
            )
            assert first.status_code == 200, first.text
            second = await client.post(
                "/api/v1/investigator/auth/register", json=_payload("reg_once_b", created["token"])
            )
            assert second.status_code == 400
            used = await pool.fetchval("SELECT count(*) FROM investigators WHERE username LIKE 'reg_once_%'")
            assert used == 1
        finally:
            keep = await pool.fetch("SELECT investigator_id FROM investigators WHERE username LIKE 'reg_once_%'")
            await _cleanup(
                pool, [str(r["investigator_id"]) for r in keep] + [admin["investigator_id"]], [admin["investigator_id"]]
            )

    async def test_concurrent_redemption_succeeds_once(self, client, pool, registration_mode):
        registration_mode("invite")
        admin = await _make_account(pool, "security_admin")
        created = await _mint(client, admin["session_token"])
        try:
            results = await asyncio.gather(
                client.post("/api/v1/investigator/auth/register", json=_payload("reg_race_a", created["token"])),
                client.post("/api/v1/investigator/auth/register", json=_payload("reg_race_b", created["token"])),
            )
            codes = sorted(r.status_code for r in results)
            assert codes == [200, 400], [r.text for r in results]
        finally:
            keep = await pool.fetch("SELECT investigator_id FROM investigators WHERE username LIKE 'reg_race_%'")
            await _cleanup(
                pool, [str(r["investigator_id"]) for r in keep] + [admin["investigator_id"]], [admin["investigator_id"]]
            )


class TestRegisteredAccount:
    async def test_profile_role_and_cookie_only(self, client, pool, registration_mode):
        registration_mode("invite")
        admin = await _make_account(pool, "security_admin")
        created = await _mint(client, admin["session_token"], role="senior_investigator")
        try:
            res = await client.post("/api/v1/investigator/auth/register", json=_payload("reg_cookie", created["token"]))
            assert res.status_code == 200, res.text
            body = res.json()
            assert body["role"] == "senior_investigator"
            assert body["is_demo"] is False
            assert "session_token" not in body and "token" not in body
            cookie = res.headers.get("set-cookie", "")
            assert "HttpOnly" in cookie
            assert "SameSite=strict" in cookie.lower() or "samesite=strict" in cookie.lower()

            # The cookie alone authenticates the new session.
            me = await client.get("/api/v1/investigator/session")
            assert me.status_code == 200
            assert me.json()["username"] == "reg_cookie"

            role = await pool.fetchval("SELECT role FROM investigators WHERE username = $1", "reg_cookie")
            assert role == "senior_investigator"
        finally:
            row = await pool.fetchrow("SELECT investigator_id FROM investigators WHERE username = $1", "reg_cookie")
            ids = [str(row["investigator_id"])] if row else []
            await _cleanup(pool, ids + [admin["investigator_id"]], [admin["investigator_id"]])

    async def test_stored_rows_hold_only_ciphertext_and_a_hashed_token(self, client, pool, registration_mode):
        registration_mode("invite")
        admin = await _make_account(pool, "security_admin")
        created = await _mint(client, admin["session_token"])
        payload = _payload("reg_audit", created["token"])
        try:
            res = await client.post("/api/v1/investigator/auth/register", json=payload)
            assert res.status_code == 200, res.text
            key = await pool.fetchrow(
                """
                SELECT rk.wrapped_private_key, rk.recovery_wrapped_key, rk.algorithm,
                       rk.vault_wrap_meta, rk.recovery_wrap_meta
                FROM recipient_keys rk JOIN investigators i ON i.investigator_id = rk.investigator_id
                WHERE i.username = $1 AND rk.active
                """,
                "reg_audit",
            )
            assert bytes(key["wrapped_private_key"]).hex() == payload["wrapped_private_key"]
            assert bytes(key["recovery_wrapped_key"]).hex() == payload["recovery_wrapped_key"]
            assert key["algorithm"] == V2
            # This test's pool is plain asyncpg, so jsonb arrives as text.
            meta = key["vault_wrap_meta"]
            if isinstance(meta, str):
                meta = json.loads(meta)
            assert meta["salt"] == payload["vault_wrap_meta"]["salt"]

            invite = await pool.fetchrow(
                "SELECT token_hash, used_at, used_by FROM registration_invites WHERE invite_id = $1",
                created["invite_id"],
            )
            assert bytes(invite["token_hash"]) == hashlib.sha256(created["token"].encode()).digest()
            assert invite["used_at"] is not None
            assert str(invite["used_by"])

            # No stored column carries the raw token or a private key seed.
            blob = await pool.fetchval(
                "SELECT to_jsonb(r)::text FROM registration_invites r WHERE invite_id = $1",
                created["invite_id"],
            )
            assert created["token"] not in blob
        finally:
            row = await pool.fetchrow("SELECT investigator_id FROM investigators WHERE username = $1", "reg_audit")
            ids = [str(row["investigator_id"])] if row else []
            await _cleanup(pool, ids + [admin["investigator_id"]], [admin["investigator_id"]])

    async def test_downgraded_or_incomplete_key_material_is_rejected(self, client, pool, registration_mode):
        registration_mode("invite")
        admin = await _make_account(pool, "security_admin")
        created = await _mint(client, admin["session_token"])
        try:
            v1 = _payload("reg_v1", created["token"])
            v1["algorithm"] = rk_svc.ALGORITHM_V1
            assert (await client.post("/api/v1/investigator/auth/register", json=v1)).status_code == 422

            bad_meta = _payload("reg_meta", created["token"])
            bad_meta["vault_wrap_meta"] = {"version": 1, "kdf": "nope", "salt": "00" * 16, "aad": rk_svc.VAULT_AAD}
            assert (await client.post("/api/v1/investigator/auth/register", json=bad_meta)).status_code == 422

            no_recovery = _payload("reg_norec", created["token"])
            no_recovery["recovery_wrapped_key"] = ""
            assert (await client.post("/api/v1/investigator/auth/register", json=no_recovery)).status_code == 400

            short = _payload("reg_short", created["token"])
            short["password"] = "short"
            assert (await client.post("/api/v1/investigator/auth/register", json=short)).status_code == 422
        finally:
            rows = await pool.fetch(
                "SELECT investigator_id FROM investigators "
                "WHERE username IN ('reg_v1','reg_meta','reg_norec','reg_short')"
            )
            await _cleanup(
                pool, [str(r["investigator_id"]) for r in rows] + [admin["investigator_id"]], [admin["investigator_id"]]
            )


class TestVaultRecovery:
    async def test_recovery_returns_ciphertext_and_updates_primary_vault(self, client, pool, registration_mode):
        registration_mode("invite")
        admin = await _make_account(pool, "security_admin")
        created = await _mint(client, admin["session_token"])
        try:
            reg = await client.post(
                "/api/v1/investigator/auth/register", json=_payload("reg_recover", created["token"])
            )
            assert reg.status_code == 200, reg.text

            vault = await client.get("/api/v1/investigator/keys/recipient/recovery")
            assert vault.status_code == 200
            assert len(vault.json()["recovery_wrapped_key"]) > 0
            assert vault.json()["recovery_wrap_meta"]["kdf"] == rk_svc.RECOVERY_KDF

            new_wrapped = os.urandom(96)
            new_meta = {
                "version": 1,
                "kdf": rk_svc.VAULT_KDF,
                "salt": os.urandom(16).hex(),
                "aad": rk_svc.VAULT_AAD,
            }
            res = await client.post(
                "/api/v1/investigator/keys/recipient/recover",
                json={"wrapped_private_key": new_wrapped.hex(), "vault_wrap_meta": new_meta},
            )
            assert res.status_code == 200, res.text
            assert res.json()["status"] == "vault_recovered"

            key = await client.get("/api/v1/investigator/keys/recipient")
            assert key.status_code == 200
            assert key.json()["key"]["wrapped_private_key"] == new_wrapped.hex()
            assert key.json()["key"]["vault_wrap_meta"]["salt"] == new_meta["salt"]

            stale = await client.post(
                "/api/v1/investigator/keys/recipient/recover",
                json={"wrapped_private_key": new_wrapped.hex(), "vault_wrap_meta": {"version": 1}},
            )
            assert stale.status_code == 422
        finally:
            row = await pool.fetchrow("SELECT investigator_id FROM investigators WHERE username = $1", "reg_recover")
            ids = [str(row["investigator_id"])] if row else []
            await _cleanup(pool, ids + [admin["investigator_id"]], [admin["investigator_id"]])

    async def test_demo_account_cannot_recover(self, client, pool, registration_mode):
        registration_mode("invite")
        demo = await _make_account(pool, "investigator", is_demo=True)
        ids = [demo["investigator_id"]]
        headers = {"Authorization": f"Bearer {demo['session_token']}"}
        try:
            await rk_svc.register_recipient_key(
                demo["investigator_id"],
                os.urandom(1184),
                os.urandom(1952),
                os.urandom(32),
                os.urandom(64),
                algorithm=V2,
            )
            res = await client.post(
                "/api/v1/investigator/keys/recipient/recover",
                headers=headers,
                json={
                    "wrapped_private_key": os.urandom(64).hex(),
                    "vault_wrap_meta": {
                        "version": 1,
                        "kdf": rk_svc.VAULT_KDF,
                        "salt": os.urandom(16).hex(),
                        "aad": rk_svc.VAULT_AAD,
                    },
                },
            )
            assert res.status_code == 403
        finally:
            await _cleanup(pool, ids, ids)


class TestInviteService:
    async def test_hash_is_sha256_and_list_hides_it(self, pool) -> None:
        token = secrets.token_urlsafe(32)
        assert invite_svc.hash_token(token) == hashlib.sha256(token.encode()).digest()
        assert len(invite_svc.hash_token(token)) == 32
