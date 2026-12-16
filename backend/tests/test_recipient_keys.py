from __future__ import annotations

import contextlib
import os
import secrets

import asyncpg
import pytest
import pytest_asyncio
from app.services import auth as auth_svc
from app.services import recipient_keys as rk_svc
from cryptography.hazmat.primitives.asymmetric.mldsa import MLDSA65PublicKey
from cryptography.hazmat.primitives.asymmetric.mlkem import MLKEM768PrivateKey
from httpx import ASGITransport, AsyncClient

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


async def _make_investigator(password: str = "correct horse battery staple"):
    username = "test_" + secrets.token_hex(4)
    inv = await auth_svc.create_investigator(username=username, password=password, role="investigator")
    return inv["investigator_id"], username, password


async def _cleanup_investigators(pool, ids: list[str]) -> None:
    for iid in ids:
        with contextlib.suppress(Exception):
            await pool.execute("DELETE FROM investigators WHERE investigator_id = $1", iid)


def _key_material():
    kem = MLKEM768PrivateKey.generate()
    return (
        kem.public_key().public_bytes_raw(),
        os.urandom(1952),
        os.urandom(32),
        b"wrapped-blob-not-the-seeds",
    )


class TestRecipientKeyService:
    async def test_register_and_read_back(self, pool):
        inv_id, _, _ = await _make_investigator()
        try:
            mlkem, mldsa, x25519, wrapped = _key_material()
            result = await rk_svc.register_recipient_key(inv_id, mlkem, mldsa, x25519, wrapped)
            assert result["algorithm"] == rk_svc.ALGORITHM
            assert len(bytes.fromhex(result["root_signature"])) == 3309
            assert len(bytes.fromhex(result["root_public_key"])) == 1952

            stored = await rk_svc.get_active_recipient_key(inv_id)
            assert stored is not None
            assert stored["mlkem_public_key"] == mlkem.hex()
            assert stored["mldsa_public_key"] == mldsa.hex()
            assert stored["x25519_public_key"] == x25519.hex()
            assert stored["wrapped_private_key"] == wrapped.hex()

            # The root signature verifies against the canonical bytes.
            _, root_pub = rk_svc.load_root_key()
            MLDSA65PublicKey.from_public_bytes(root_pub).verify(
                bytes.fromhex(result["root_signature"]),
                rk_svc.canonical_key_bytes(inv_id, mlkem, mldsa, x25519),
            )
        finally:
            await _cleanup_investigators(pool, [inv_id])

    async def test_reregister_replaces_active(self, pool):
        inv_id, _, _ = await _make_investigator()
        try:
            first = _key_material()
            second = _key_material()
            await rk_svc.register_recipient_key(inv_id, *first)
            await rk_svc.register_recipient_key(inv_id, *second)
            stored = await rk_svc.get_active_recipient_key(inv_id)
            assert stored["mlkem_public_key"] == second[0].hex()
            rows = await pool.fetch("SELECT active FROM recipient_keys WHERE investigator_id = $1", inv_id)
            assert sum(1 for r in rows if r["active"]) == 1
        finally:
            await _cleanup_investigators(pool, [inv_id])

    async def test_bad_sizes_rejected(self, pool):
        inv_id, _, _ = await _make_investigator()
        try:
            with pytest.raises(ValueError):
                await rk_svc.register_recipient_key(inv_id, b"short", os.urandom(1952), os.urandom(32), b"w")
            with pytest.raises(ValueError):
                await rk_svc.register_recipient_key(inv_id, os.urandom(1184), b"short", os.urandom(32), b"w")
            with pytest.raises(ValueError):
                await rk_svc.register_recipient_key(inv_id, os.urandom(1184), os.urandom(1952), b"short", b"w")
            with pytest.raises(ValueError):
                await rk_svc.register_recipient_key(inv_id, os.urandom(1184), os.urandom(1952), os.urandom(32), b"")
        finally:
            await _cleanup_investigators(pool, [inv_id])


class TestRecipientKeyRoutes:
    async def test_register_get_root_and_auth(self, pool):
        from app.main import app

        inv_id, _, password = await _make_investigator()
        try:
            session = await auth_svc.create_session(inv_id)
            headers = {"Authorization": f"Bearer {session['session_token']}"}
            mlkem, mldsa, x25519, wrapped = _key_material()
            app_obj = app
            async with AsyncClient(transport=ASGITransport(app=app_obj), base_url="http://test") as client:
                unauth = await client.get("/api/v1/investigator/keys/recipient")
                assert unauth.status_code == 401

                before = await client.get("/api/v1/investigator/keys/recipient", headers=headers)
                assert before.status_code == 200
                assert before.json()["key"] is None

                res = await client.post(
                    "/api/v1/investigator/keys/recipient",
                    headers=headers,
                    json={
                        "mlkem_public_key": mlkem.hex(),
                        "mldsa_public_key": mldsa.hex(),
                        "x25519_public_key": x25519.hex(),
                        "wrapped_private_key": wrapped.hex(),
                    },
                )
                assert res.status_code == 200, res.text
                body = res.json()
                assert body["algorithm"] == rk_svc.ALGORITHM
                assert len(bytes.fromhex(body["root_signature"])) == 3309

                got = await client.get("/api/v1/investigator/keys/recipient", headers=headers)
                assert got.status_code == 200
                assert got.json()["key"]["mlkem_public_key"] == mlkem.hex()
                assert got.json()["root_public_key"] == body["root_public_key"]

                root = await client.get("/api/v1/investigator/keys/recipient/root")
                assert root.status_code == 200
                assert root.json()["root_public_key"] == body["root_public_key"]

                bad = await client.post(
                    "/api/v1/investigator/keys/recipient",
                    headers=headers,
                    json={
                        "mlkem_public_key": "zz",
                        "mldsa_public_key": mldsa.hex(),
                        "x25519_public_key": x25519.hex(),
                        "wrapped_private_key": wrapped.hex(),
                    },
                )
                assert bad.status_code == 400
        finally:
            await _cleanup_investigators(pool, [inv_id])
