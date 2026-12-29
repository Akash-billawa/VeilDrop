"""Invite account-access policies, expiry-while-signed-in revocation, and owner guard."""

from __future__ import annotations

import contextlib
import json
import os
import secrets
from datetime import UTC, datetime, timedelta

import asyncpg
import pytest
import pytest_asyncio
from app.config import get_settings
from app.main import app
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


@pytest.fixture(autouse=True)
def _no_db_rate_limit(monkeypatch):
    """Avoid exhausting the shared 10/min auth bucket across repeated runs."""

    async def fake_check(key: str, max_reqs: int, window: float) -> bool:
        return True

    async def fake_cleanup(window: float) -> None:
        return None

    monkeypatch.setattr(rate_limit_module, "_check", fake_check)
    monkeypatch.setattr(rate_limit_module, "_cleanup", fake_cleanup)


@pytest.fixture
def registration_mode(monkeypatch):
    """Pin the registration mode per test; restore the previous value afterwards."""

    def _set(mode: str) -> None:
        monkeypatch.setenv("VEILDROP_REGISTRATION_MODE", mode)
        get_settings.cache_clear()

    yield _set
    monkeypatch.undo()
    get_settings.cache_clear()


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


def _decode_details(raw) -> dict:
    if isinstance(raw, str):
        return json.loads(raw)
    return dict(raw) if raw is not None else {}


async def _make_account(
    pool,
    role: str = "investigator",
    *,
    username: str | None = None,
    expires_at: datetime | None = None,
    password: str = PASSWORD,
) -> tuple[str, str, str]:
    uname = username or ("iaa_" + secrets.token_hex(4))
    inv = await auth_svc.create_investigator(username=uname, password=password, role=role)
    inv_id = inv["investigator_id"]
    if expires_at is not None:
        await pool.execute(
            "UPDATE investigators SET expires_at = $2 WHERE investigator_id = $1::uuid",
            inv_id,
            expires_at,
        )
    return inv_id, uname, password


async def _auth_headers(inv_id: str) -> dict[str, str]:
    sess = await auth_svc.create_session(inv_id)
    return {"Authorization": f"Bearer {sess['session_token']}"}


async def _cleanup(
    pool,
    investigator_ids: list[str],
    invite_ids: list[str] | None = None,
    case_ids: list[str] | None = None,
) -> None:
    async with pool.acquire() as conn:
        for cid in case_ids or []:
            with contextlib.suppress(Exception):
                await conn.execute("DELETE FROM security_events WHERE case_id = $1", cid)
                await conn.execute("DELETE FROM case_assignments WHERE case_id = $1", cid)
                await conn.execute("DELETE FROM cases WHERE case_id = $1", cid)
        for inv_id in invite_ids or []:
            with contextlib.suppress(Exception):
                await conn.execute("DELETE FROM registration_invites WHERE invite_id = $1::uuid", inv_id)
        for iid in investigator_ids:
            with contextlib.suppress(Exception):
                await conn.execute("DELETE FROM registration_invites WHERE created_by = $1::uuid", iid)
                await conn.execute("DELETE FROM security_events WHERE investigator_id = $1::uuid", iid)
                await conn.execute("DELETE FROM recipient_keys WHERE investigator_id = $1::uuid", iid)
                await conn.execute("DELETE FROM case_assignments WHERE investigator_id = $1::uuid", iid)
                await conn.execute("DELETE FROM investigators WHERE investigator_id = $1::uuid", iid)


async def test_t1_migration_adds_nullable_account_access_columns(pool) -> None:
    admin_id, _, _ = await _make_account(pool, role="security_admin")
    created_invites: list[str] = []
    try:
        cols = await pool.fetch(
            """
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'registration_invites'
              AND column_name IN ('account_access_hours', 'account_access_until')
            """
        )
        by_name = {r["column_name"]: r for r in cols}
        assert set(by_name.keys()) == {"account_access_hours", "account_access_until"}
        assert by_name["account_access_hours"]["data_type"] == "integer"
        assert by_name["account_access_hours"]["is_nullable"] == "YES"
        assert by_name["account_access_until"]["data_type"] == "timestamp with time zone"
        assert by_name["account_access_until"]["is_nullable"] == "YES"

        invite = await invite_svc.create_invite(admin_id, "investigator")
        created_invites.append(invite["invite_id"])
        row = await pool.fetchrow(
            "SELECT account_access_hours, account_access_until FROM registration_invites WHERE invite_id = $1::uuid",
            invite["invite_id"],
        )
        assert row is not None
        assert row["account_access_hours"] is None
        assert row["account_access_until"] is None
    finally:
        await _cleanup(pool, [admin_id], created_invites)


async def test_t2_create_invite_account_access_policies_and_validation(pool) -> None:
    admin_id, _, _ = await _make_account(pool, role="security_admin")
    created_invites: list[str] = []
    try:
        headers = await _auth_headers(admin_id)
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Default: {role, expires_hours} only -> account_access "none", DB NULL/NULL.
            resp_default = await client.post(
                "/api/v1/admin/invites",
                headers=headers,
                json={"role": "investigator", "expires_hours": 24},
            )
            assert resp_default.status_code == 200, resp_default.text
            body_default = resp_default.json()
            created_invites.append(body_default["invite_id"])
            assert body_default["account_access"] == "none"
            assert body_default["account_access_hours"] is None
            assert body_default["account_access_until"] is None
            row_default = await pool.fetchrow(
                "SELECT account_access_hours, account_access_until "
                "FROM registration_invites WHERE invite_id = $1::uuid",
                body_default["invite_id"],
            )
            assert row_default["account_access_hours"] is None
            assert row_default["account_access_until"] is None

            # Preset durations: 24h, 7d, 30d.
            for option, expected_hours in (("24h", 24), ("7d", 168), ("30d", 720)):
                resp = await client.post(
                    "/api/v1/admin/invites",
                    headers=headers,
                    json={"role": "investigator", "expires_hours": 24, "account_access": option},
                )
                assert resp.status_code == 200, resp.text
                body = resp.json()
                created_invites.append(body["invite_id"])
                assert body["account_access"] == option
                assert body["account_access_hours"] == expected_hours
                assert body["account_access_until"] is None
                row = await pool.fetchrow(
                    "SELECT account_access_hours, account_access_until "
                    "FROM registration_invites WHERE invite_id = $1::uuid",
                    body["invite_id"],
                )
                assert row["account_access_hours"] == expected_hours
                assert row["account_access_until"] is None

            # Custom aware future datetime.
            future_until = (datetime.now(UTC) + timedelta(days=10)).replace(microsecond=0)
            resp_custom = await client.post(
                "/api/v1/admin/invites",
                headers=headers,
                json={
                    "role": "senior_investigator",
                    "expires_hours": 24,
                    "account_access": "custom",
                    "account_access_until": future_until.isoformat(),
                },
            )
            assert resp_custom.status_code == 200, resp_custom.text
            body_custom = resp_custom.json()
            created_invites.append(body_custom["invite_id"])
            assert body_custom["account_access"] == "custom"
            assert body_custom["account_access_hours"] is None
            assert body_custom["account_access_until"] == future_until.isoformat()
            row_custom = await pool.fetchrow(
                "SELECT account_access_hours, account_access_until "
                "FROM registration_invites WHERE invite_id = $1::uuid",
                body_custom["invite_id"],
            )
            assert row_custom["account_access_hours"] is None
            assert row_custom["account_access_until"] == future_until

            # Invalid payloads -> 422.
            past_until = (datetime.now(UTC) - timedelta(hours=1)).replace(microsecond=0).isoformat()
            naive_until = (datetime.now(UTC) + timedelta(days=2)).replace(tzinfo=None, microsecond=0).isoformat()
            invalid_cases = [
                {"role": "investigator", "account_access": "forever"},
                {"role": "investigator", "account_access": "custom"},
                {"role": "investigator", "account_access": "custom", "account_access_until": naive_until},
                {"role": "investigator", "account_access": "custom", "account_access_until": past_until},
                {
                    "role": "investigator",
                    "account_access": "24h",
                    "account_access_until": future_until.isoformat(),
                },
            ]
            for payload in invalid_cases:
                bad = await client.post("/api/v1/admin/invites", headers=headers, json=payload)
                assert bad.status_code == 422, f"Expected 422 for {payload}, got {bad.status_code}: {bad.text}"
    finally:
        await _cleanup(pool, [admin_id], created_invites)


async def test_t3_registration_applies_invite_account_access_policy(pool, registration_mode) -> None:
    registration_mode("invite")
    admin_id, _, _ = await _make_account(pool, role="security_admin")
    created_investigators = [admin_id]
    created_invites: list[str] = []
    suffix = secrets.token_hex(3)
    try:
        headers = await _auth_headers(admin_id)
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # 24h invite -> expires_at within 120s of now + 24h, used_by and used_by_username set.
            inv_24h = (
                await client.post(
                    "/api/v1/admin/invites",
                    headers=headers,
                    json={"role": "investigator", "expires_hours": 24, "account_access": "24h"},
                )
            ).json()
            created_invites.append(inv_24h["invite_id"])
            u_24h = f"iaa_24h_{suffix}"
            before_24h = datetime.now(UTC)
            reg_24h = await client.post("/api/v1/investigator/auth/register", json=_payload(u_24h, inv_24h["token"]))
            assert reg_24h.status_code == 200, reg_24h.text
            id_24h = reg_24h.json()["investigator_id"]
            created_investigators.append(id_24h)
            exp_24h = await pool.fetchval(
                "SELECT expires_at FROM investigators WHERE investigator_id = $1::uuid",
                id_24h,
            )
            assert exp_24h is not None
            expected_24h = before_24h + timedelta(hours=24)
            assert abs((exp_24h - expected_24h).total_seconds()) <= 120
            used_by = await pool.fetchval(
                "SELECT used_by FROM registration_invites WHERE invite_id = $1::uuid",
                inv_24h["invite_id"],
            )
            assert str(used_by) == id_24h
            listed = await client.get("/api/v1/admin/invites", headers=headers)
            assert listed.status_code == 200, listed.text
            row_24h = next(i for i in listed.json()["invites"] if i["invite_id"] == inv_24h["invite_id"])
            assert row_24h["used_by_username"] == u_24h

            # Custom until -> expires_at == until exactly.
            custom_until = (datetime.now(UTC) + timedelta(days=5)).replace(microsecond=0)
            inv_custom = (
                await client.post(
                    "/api/v1/admin/invites",
                    headers=headers,
                    json={
                        "role": "investigator",
                        "expires_hours": 24,
                        "account_access": "custom",
                        "account_access_until": custom_until.isoformat(),
                    },
                )
            ).json()
            created_invites.append(inv_custom["invite_id"])
            u_custom = f"iaa_custom_{suffix}"
            reg_custom = await client.post(
                "/api/v1/investigator/auth/register", json=_payload(u_custom, inv_custom["token"])
            )
            assert reg_custom.status_code == 200, reg_custom.text
            id_custom = reg_custom.json()["investigator_id"]
            created_investigators.append(id_custom)
            exp_custom = await pool.fetchval(
                "SELECT expires_at FROM investigators WHERE investigator_id = $1::uuid",
                id_custom,
            )
            assert exp_custom == custom_until

            # None invite -> expires_at IS NULL.
            inv_none = (
                await client.post(
                    "/api/v1/admin/invites",
                    headers=headers,
                    json={"role": "investigator", "expires_hours": 24, "account_access": "none"},
                )
            ).json()
            created_invites.append(inv_none["invite_id"])
            u_none = f"iaa_none_{suffix}"
            reg_none = await client.post("/api/v1/investigator/auth/register", json=_payload(u_none, inv_none["token"]))
            assert reg_none.status_code == 200, reg_none.text
            id_none = reg_none.json()["investigator_id"]
            created_investigators.append(id_none)
            exp_none = await pool.fetchval(
                "SELECT expires_at FROM investigators WHERE investigator_id = $1::uuid",
                id_none,
            )
            assert exp_none is None

            # None invite + extra expiry fields in register payload -> still expires_at IS NULL.
            inv_extra = (
                await client.post(
                    "/api/v1/admin/invites",
                    headers=headers,
                    json={"role": "investigator", "expires_hours": 24, "account_access": "none"},
                )
            ).json()
            created_invites.append(inv_extra["invite_id"])
            u_extra = f"iaa_extra_{suffix}"
            extra_payload = _payload(u_extra, inv_extra["token"])
            extra_payload["expires_at"] = "2099-01-01T00:00:00+00:00"
            extra_payload["account_access"] = "7d"
            reg_extra = await client.post("/api/v1/investigator/auth/register", json=extra_payload)
            assert reg_extra.status_code == 200, reg_extra.text
            id_extra = reg_extra.json()["investigator_id"]
            created_investigators.append(id_extra)
            exp_extra = await pool.fetchval(
                "SELECT expires_at FROM investigators WHERE investigator_id = $1::uuid",
                id_extra,
            )
            assert exp_extra is None

            # Custom invite whose until has passed before registration -> 400, rolled back.
            inv_stale = (
                await client.post(
                    "/api/v1/admin/invites",
                    headers=headers,
                    json={
                        "role": "investigator",
                        "expires_hours": 24,
                        "account_access": "custom",
                        "account_access_until": (datetime.now(UTC) + timedelta(hours=1))
                        .replace(microsecond=0)
                        .isoformat(),
                    },
                )
            ).json()
            created_invites.append(inv_stale["invite_id"])
            await pool.execute(
                "UPDATE registration_invites SET account_access_until = now() - interval '1 minute' "
                "WHERE invite_id = $1::uuid",
                inv_stale["invite_id"],
            )
            u_stale = f"iaa_stale_{suffix}"
            reg_stale = await client.post(
                "/api/v1/investigator/auth/register", json=_payload(u_stale, inv_stale["token"])
            )
            assert reg_stale.status_code == 400, reg_stale.text
            stale_inv_row = await pool.fetchrow(
                "SELECT investigator_id FROM investigators WHERE username = $1",
                u_stale,
            )
            assert stale_inv_row is None
            stale_invite_row = await pool.fetchrow(
                "SELECT used_at, used_by FROM registration_invites WHERE invite_id = $1::uuid",
                inv_stale["invite_id"],
            )
            assert stale_invite_row["used_at"] is None
            assert stale_invite_row["used_by"] is None
    finally:
        await _cleanup(pool, created_investigators, created_invites)


async def test_t4_expiry_while_signed_in_revokes_sessions_and_audits_restore(pool) -> None:
    admin_id, _, _ = await _make_account(pool, role="security_admin")
    user_id, username, password = await _make_account(
        pool,
        role="investigator",
        expires_at=datetime.now(UTC) + timedelta(days=1),
    )
    created = [admin_id, user_id]
    try:
        admin_headers = await _auth_headers(admin_id)
        user_headers = await _auth_headers(user_id)
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            before = await client.get("/api/v1/investigator/cases", headers=user_headers)
            assert before.status_code != 401, before.text

            await pool.execute(
                "UPDATE investigators SET expires_at = now() - interval '1 minute' WHERE investigator_id = $1::uuid",
                user_id,
            )

            expired_checks = [
                ("GET", "/api/v1/investigator/cases", None),
                ("GET", "/api/v1/investigator/cases/VEIL-000000000000", None),
                (
                    "GET",
                    "/api/v1/investigator/cases/VEIL-000000000000/evidence/00000000-0000-0000-0000-000000000000",
                    None,
                ),
                ("POST", "/api/v1/investigator/cases/VEIL-000000000000/messages", {}),
                ("GET", "/api/v1/investigator/session", None),
            ]
            for method, path, body in expired_checks:
                resp = await client.request(method, path, headers=user_headers, json=body)
                assert resp.status_code == 401, f"Expected 401 on {method} {path}, got {resp.status_code}: {resp.text}"

            live_sessions = await pool.fetchval(
                "SELECT count(*) FROM investigator_sessions WHERE investigator_id = $1::uuid AND revoked_at IS NULL",
                user_id,
            )
            assert live_sessions == 0

            bad_login = await client.post(
                "/api/v1/investigator/auth/login",
                json={"username": username, "password": password},
            )
            assert bad_login.status_code == 401, bad_login.text
            assert "expired" not in bad_login.text.lower()

            restored_before = await pool.fetchval(
                "SELECT count(*) FROM security_events "
                "WHERE event_type = 'account_access_restored' AND investigator_id = $1::uuid",
                user_id,
            )
            assert restored_before == 0

            restore = await client.patch(
                f"/api/v1/admin/accounts/{user_id}",
                headers=admin_headers,
                json={"expires_at": None},
            )
            assert restore.status_code == 200, restore.text
            restore_body = restore.json()
            assert restore_body["expired"] is False
            assert restore_body["is_owner"] is False

            # Old revoked session stays 401; fresh login works.
            old_sess = await client.get("/api/v1/investigator/session", headers=user_headers)
            assert old_sess.status_code == 401, old_sess.text

            fresh_login = await client.post(
                "/api/v1/investigator/auth/login",
                json={"username": username, "password": password},
            )
            assert fresh_login.status_code == 200, fresh_login.text

            updated_audit = await pool.fetchrow(
                "SELECT details FROM security_events "
                "WHERE event_type = 'account_expiry_updated' AND investigator_id = $1::uuid "
                "ORDER BY created_at DESC LIMIT 1",
                user_id,
            )
            assert updated_audit is not None
            updated_details = _decode_details(updated_audit["details"])
            assert updated_details["changed_by"] == admin_id

            restored_audit = await pool.fetchrow(
                "SELECT details FROM security_events "
                "WHERE event_type = 'account_access_restored' AND investigator_id = $1::uuid "
                "ORDER BY created_at DESC LIMIT 1",
                user_id,
            )
            assert restored_audit is not None
            restored_details = _decode_details(restored_audit["details"])
            assert restored_details["restored_by"] == admin_id
            assert restored_details["expires_at"] is None
            assert restored_details["previous_expires_at"] is not None
    finally:
        await rate_limit_module.clear_login_failures(username)
        await _cleanup(pool, created)


async def test_t5_invite_list_reports_all_four_statuses_and_metadata(pool, registration_mode) -> None:
    registration_mode("invite")
    admin_id, _, _ = await _make_account(pool, role="security_admin")
    created_investigators = [admin_id]
    created_invites: list[str] = []
    used_username = "iaa_used_" + secrets.token_hex(4)
    try:
        headers = await _auth_headers(admin_id)
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            active_inv = (
                await client.post(
                    "/api/v1/admin/invites",
                    headers=headers,
                    json={"role": "investigator", "expires_hours": 24, "account_access": "7d"},
                )
            ).json()
            expired_inv = (
                await client.post(
                    "/api/v1/admin/invites",
                    headers=headers,
                    json={"role": "investigator", "expires_hours": 24},
                )
            ).json()
            used_inv = (
                await client.post(
                    "/api/v1/admin/invites",
                    headers=headers,
                    json={"role": "investigator", "expires_hours": 24, "account_access": "24h"},
                )
            ).json()
            revoked_inv = (
                await client.post(
                    "/api/v1/admin/invites",
                    headers=headers,
                    json={"role": "investigator", "expires_hours": 24},
                )
            ).json()
            created_invites.extend(
                [active_inv["invite_id"], expired_inv["invite_id"], used_inv["invite_id"], revoked_inv["invite_id"]]
            )

            await pool.execute(
                "UPDATE registration_invites SET expires_at = now() - interval '1 minute' WHERE invite_id = $1::uuid",
                expired_inv["invite_id"],
            )

            reg = await client.post(
                "/api/v1/investigator/auth/register", json=_payload(used_username, used_inv["token"])
            )
            assert reg.status_code == 200, reg.text
            used_user_id = reg.json()["investigator_id"]
            created_investigators.append(used_user_id)

            rev = await client.delete(f"/api/v1/admin/invites/{revoked_inv['invite_id']}", headers=headers)
            assert rev.status_code == 200, rev.text

            listed = await client.get("/api/v1/admin/invites", headers=headers)
            assert listed.status_code == 200, listed.text
            by_id = {i["invite_id"]: i for i in listed.json()["invites"]}

            for iid, expected_status in (
                (active_inv["invite_id"], "active"),
                (expired_inv["invite_id"], "expired"),
                (used_inv["invite_id"], "used"),
                (revoked_inv["invite_id"], "revoked"),
            ):
                assert iid in by_id
                row = by_id[iid]
                assert row["status"] == expected_status
                assert "account_access_hours" in row
                assert "account_access_until" in row
                assert "token" not in row
                assert "token_hash" not in row

            used_row = by_id[used_inv["invite_id"]]
            assert used_row["used_by"] == used_user_id
            assert used_row["used_by_username"] == used_username
            assert used_row["used_at"] is not None
    finally:
        await _cleanup(pool, created_investigators, created_invites)


async def test_t6_owner_account_cannot_expire_or_be_modified(pool, monkeypatch) -> None:
    owner_name = "iaa_owner_" + secrets.token_hex(4)
    monkeypatch.setenv("VEILDROP_OWNER_USERNAME", owner_name)
    owner_id, _, _ = await _make_account(pool, role="security_admin", username=owner_name)
    other_admin_id, _, _ = await _make_account(pool, role="security_admin")
    created = [owner_id, other_admin_id]
    try:
        owner_headers = await _auth_headers(owner_id)
        other_headers = await _auth_headers(other_admin_id)
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            listed = await client.get("/api/v1/admin/accounts", headers=other_headers)
            assert listed.status_code == 200, listed.text
            by_id = {a["investigator_id"]: a for a in listed.json()["accounts"]}
            assert by_id[owner_id]["is_owner"] is True
            assert by_id[other_admin_id]["is_owner"] is False

            future_dt = (datetime.now(UTC) + timedelta(days=7)).replace(microsecond=0).isoformat()
            patch_future = await client.patch(
                f"/api/v1/admin/accounts/{owner_id}",
                headers=other_headers,
                json={"expires_at": future_dt},
            )
            assert patch_future.status_code == 403, patch_future.text
            assert patch_future.json()["detail"] == "The owner account cannot expire."
            db_expires = await pool.fetchval(
                "SELECT expires_at FROM investigators WHERE investigator_id = $1::uuid",
                owner_id,
            )
            assert db_expires is None

            patch_null = await client.patch(
                f"/api/v1/admin/accounts/{owner_id}",
                headers=other_headers,
                json={"expires_at": None},
            )
            assert patch_null.status_code == 403, patch_null.text
            assert patch_null.json()["detail"] == "The owner account cannot expire."

            # Owner check runs before the self check.
            patch_self = await client.patch(
                f"/api/v1/admin/accounts/{owner_id}",
                headers=owner_headers,
                json={"expires_at": future_dt},
            )
            assert patch_self.status_code == 403, patch_self.text
            assert patch_self.json()["detail"] == "The owner account cannot expire."
    finally:
        await _cleanup(pool, created)


async def test_t7_owner_username_from_env_exact_match_and_unset(pool, monkeypatch) -> None:
    created: list[str] = []
    try:
        # Unset protects no account.
        monkeypatch.delenv("VEILDROP_OWNER_USERNAME", raising=False)
        assert auth_svc.owner_username() == ""
        assert auth_svc.is_owner_account("akash-owner") is False
        assert auth_svc.is_owner_account("") is False
        assert auth_svc.is_owner_account(None) is False

        # Empty and whitespace-only values also protect no account.
        monkeypatch.setenv("VEILDROP_OWNER_USERNAME", "")
        assert auth_svc.owner_username() == ""
        assert auth_svc.is_owner_account("akash-owner") is False
        monkeypatch.setenv("VEILDROP_OWNER_USERNAME", "   ")
        assert auth_svc.owner_username() == ""
        assert auth_svc.is_owner_account("akash-owner") is False

        # Unset protects nobody through the API.
        monkeypatch.delenv("VEILDROP_OWNER_USERNAME", raising=False)
        unset_admin_id, _, _ = await _make_account(pool, role="security_admin")
        created.append(unset_admin_id)
        target_id, _, _ = await _make_account(pool, role="investigator")
        created.append(target_id)
        unset_headers = await _auth_headers(unset_admin_id)
        future_dt = (datetime.now(UTC) + timedelta(days=3)).replace(microsecond=0).isoformat()
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            patch_set = await client.patch(
                f"/api/v1/admin/accounts/{target_id}",
                headers=unset_headers,
                json={"expires_at": future_dt},
            )
            assert patch_set.status_code == 200, patch_set.text
            body_set = patch_set.json()
            assert body_set["is_owner"] is False
            assert body_set["expired"] is False

            patch_clear = await client.patch(
                f"/api/v1/admin/accounts/{target_id}",
                headers=unset_headers,
                json={"expires_at": None},
            )
            assert patch_clear.status_code == 200, patch_clear.text

        # Exact case-sensitive match.
        owner_name = "IaaOwner_" + secrets.token_hex(4)
        monkeypatch.setenv("VEILDROP_OWNER_USERNAME", owner_name)
        owner_id, _, _ = await _make_account(pool, role="security_admin", username=owner_name)
        created.append(owner_id)
        other_admin_id, _, _ = await _make_account(pool, role="security_admin")
        created.append(other_admin_id)

        assert auth_svc.is_owner_account(owner_name) is True
        assert auth_svc.is_owner_account(owner_name.lower()) is False
        assert auth_svc.is_owner_account(owner_name.upper()) is False
        assert auth_svc.is_owner_account(owner_name + " ") is False
        assert auth_svc.is_owner_account(owner_name + "x") is False

        # Simulate a pre-existing lookalike row that the old code allowed.
        lookalike_id = str(
            await pool.fetchval(
                "INSERT INTO investigators (username, display_name, password_hash, role) "
                "VALUES (lower($1), lower($1), NULL, 'investigator') RETURNING investigator_id",
                owner_name,
            )
        )
        created.append(lookalike_id)

        other_headers = await _auth_headers(other_admin_id)
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            listed = await client.get("/api/v1/admin/accounts", headers=other_headers)
            assert listed.status_code == 200, listed.text
            by_id = {a["investigator_id"]: a for a in listed.json()["accounts"]}
            assert by_id[owner_id]["is_owner"] is True
            assert by_id[lookalike_id]["is_owner"] is False

            owner_patch = await client.patch(
                f"/api/v1/admin/accounts/{owner_id}",
                headers=other_headers,
                json={"expires_at": future_dt},
            )
            assert owner_patch.status_code == 403, owner_patch.text
            assert owner_patch.json()["detail"] == "The owner account cannot expire."

            lookalike_patch = await client.patch(
                f"/api/v1/admin/accounts/{lookalike_id}",
                headers=other_headers,
                json={"expires_at": future_dt},
            )
            assert lookalike_patch.status_code == 200, lookalike_patch.text
            lookalike_body = lookalike_patch.json()
            assert lookalike_body["is_owner"] is False
            assert lookalike_body["expired"] is False
            assert lookalike_body["expires_at"] is not None

            lookalike_clear = await client.patch(
                f"/api/v1/admin/accounts/{lookalike_id}",
                headers=other_headers,
                json={"expires_at": None},
            )
            assert lookalike_clear.status_code == 200, lookalike_clear.text
    finally:
        await _cleanup(pool, created)


async def test_t8_case_variant_usernames_rejected(pool, registration_mode, monkeypatch) -> None:
    registration_mode("invite")
    monkeypatch.delenv("VEILDROP_OWNER_USERNAME", raising=False)
    base = "CaseDup" + secrets.token_hex(3)
    admin_id, _, _ = await _make_account(pool, role="security_admin")
    created_investigators = [admin_id]
    created_invites: list[str] = []
    try:
        headers = await _auth_headers(admin_id)
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            # Admin creation path.
            created_resp = await client.post(
                "/api/v1/admin/investigators",
                headers=headers,
                json={"username": base, "password": PASSWORD, "role": "investigator"},
            )
            assert created_resp.status_code == 200, created_resp.text
            created_investigators.append(created_resp.json()["investigator_id"])

            dup_lower = await client.post(
                "/api/v1/admin/investigators",
                headers=headers,
                json={"username": base.lower(), "password": PASSWORD, "role": "investigator"},
            )
            assert dup_lower.status_code == 409, dup_lower.text
            assert dup_lower.json()["detail"] == "Investigator already exists"

            dup_upper = await client.post(
                "/api/v1/admin/investigators",
                headers=headers,
                json={"username": base.upper(), "password": PASSWORD, "role": "investigator"},
            )
            assert dup_upper.status_code == 409, dup_upper.text

            count = await pool.fetchval(
                "SELECT count(*) FROM investigators WHERE lower(username) = lower($1)",
                base,
            )
            assert count == 1

            with pytest.raises(ValueError):
                await auth_svc.create_investigator(
                    username=base.lower(),
                    password=PASSWORD,
                    role="investigator",
                )

            # Invite registration path.
            inv_resp = await client.post(
                "/api/v1/admin/invites",
                headers=headers,
                json={"role": "investigator"},
            )
            assert inv_resp.status_code == 200, inv_resp.text
            invite = inv_resp.json()
            created_invites.append(invite["invite_id"])
            token = invite["token"]

            reg_dup = await client.post(
                "/api/v1/investigator/auth/register",
                json=_payload(base.lower(), token),
            )
            assert reg_dup.status_code == 409, reg_dup.text
            assert reg_dup.json()["detail"] == "That handle is already taken."

            inv_row = await pool.fetchrow(
                "SELECT used_by, used_at FROM registration_invites WHERE invite_id = $1::uuid",
                invite["invite_id"],
            )
            assert inv_row["used_by"] is None
            assert inv_row["used_at"] is None

            count_after = await pool.fetchval(
                "SELECT count(*) FROM investigators WHERE lower(username) = lower($1)",
                base,
            )
            assert count_after == 1

            reg_ok = await client.post(
                "/api/v1/investigator/auth/register",
                json=_payload("iaa_ok_" + secrets.token_hex(4), token),
            )
            assert reg_ok.status_code == 200, reg_ok.text
            created_investigators.append(reg_ok.json()["investigator_id"])
    finally:
        await _cleanup(pool, created_investigators, created_invites)
