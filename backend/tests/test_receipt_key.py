"""One stable hybrid receipt signing keypair, published for verification.

New receipts are signed with Ed25519 + ML-DSA-65 (post-quantum). The
Ed25519 half keeps its legacy file and behaviour; the ML-DSA half lives
in the sibling *_mldsa.pem files. Both halves must verify.
"""

from __future__ import annotations

import os

import asyncpg
import pytest
import pytest_asyncio
from app.config import get_settings
from app.services import receipt
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives.asymmetric.mldsa import MLDSA65PrivateKey, MLDSA65PublicKey
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat

DB_URL = os.getenv(
    "VEILDROP_DATABASE_URL",
    "postgresql://veildrop:veildrop@localhost:5432/veildrop",
)


@pytest_asyncio.fixture(scope="session")
async def pool():
    try:
        p = await asyncpg.create_pool(DB_URL, min_size=1, max_size=4)
    except (OSError, asyncpg.PostgresError) as e:
        pytest.skip(f"PostgreSQL not reachable: {e}")
    yield p
    await p.close()


class TestSigningKeyFile:
    def test_key_is_created_once_and_reused(self, tmp_path, monkeypatch):
        monkeypatch.setenv("VEILDROP_RECEIPT_KEY_PATH", str(tmp_path / "signing.pem"))
        monkeypatch.setenv("VEILDROP_RECEIPT_VERIFY_KEY_PATH", str(tmp_path / "verify.pem"))
        get_settings.cache_clear()
        receipt.reset_signing_key_cache()
        try:
            ed_first, edpk_first, pq_first, pqpk_first = receipt.load_signing_key()
            receipt.reset_signing_key_cache()
            ed_second, edpk_second, pq_second, pqpk_second = receipt.load_signing_key()
        finally:
            get_settings.cache_clear()
            receipt.reset_signing_key_cache()

        assert ed_first == ed_second
        assert edpk_first == edpk_second
        assert pq_first == pq_second
        assert pqpk_first == pqpk_second
        assert len(edpk_first) == 32 and len(pqpk_first) == 1952
        assert (tmp_path / "signing.pem").exists()
        assert (tmp_path / "verify.pem").exists()
        assert (tmp_path / "signing_mldsa.pem").exists()
        assert (tmp_path / "verify_mldsa.pem").exists()

    def test_private_key_file_is_owner_only(self, tmp_path, monkeypatch):
        monkeypatch.setenv("VEILDROP_RECEIPT_KEY_PATH", str(tmp_path / "signing.pem"))
        monkeypatch.setenv("VEILDROP_RECEIPT_VERIFY_KEY_PATH", str(tmp_path / "verify.pem"))
        get_settings.cache_clear()
        receipt.reset_signing_key_cache()
        try:
            receipt.load_signing_key()
        finally:
            get_settings.cache_clear()
            receipt.reset_signing_key_cache()
        mode = (tmp_path / "signing.pem").stat().st_mode & 0o777
        if os.name == "posix":
            assert mode == 0o600


class TestOfflineRoot:
    def test_root_signature_is_published_and_verifies(self, tmp_path, monkeypatch):
        root = MLDSA65PrivateKey.generate()
        ed = Ed25519PrivateKey.generate().public_key()
        pq = root.public_key()  # any ML-DSA-65 receipt key for this check
        ed_pk = ed.public_bytes(Encoding.Raw, PublicFormat.Raw)
        pq_pk = pq.public_bytes_raw()
        canonical = receipt.canonical_receipt_key_bytes(ed_pk, pq_pk)
        sig = root.sign(canonical)
        sig_path = tmp_path / "receipt_rootsig.sig"
        sig_path.write_bytes(sig)
        monkeypatch.setenv("VEILDROP_RECEIPT_ROOT_PUBLIC_KEY", root.public_key().public_bytes_raw().hex())
        monkeypatch.setenv("VEILDROP_RECEIPT_ROOT_SIG_PATH", str(sig_path))
        get_settings.cache_clear()
        try:
            info = receipt.root_signature_info()
        finally:
            get_settings.cache_clear()
        assert info is not None
        assert info["root_signature"] == sig.hex()
        root_pub = MLDSA65PublicKey.from_public_bytes(bytes.fromhex(info["root_public_key"]))
        root_pub.verify(bytes.fromhex(info["root_signature"]), canonical)

    def test_no_root_config_returns_none(self, monkeypatch):
        monkeypatch.delenv("VEILDROP_RECEIPT_ROOT_PUBLIC_KEY", raising=False)
        monkeypatch.delenv("VEILDROP_RECEIPT_ROOT_SIG_PATH", raising=False)
        get_settings.cache_clear()
        try:
            assert receipt.root_signature_info() is None
        finally:
            get_settings.cache_clear()


class TestIssuedReceipts:
    async def test_two_receipts_share_one_key(self, pool):
        case_id = "TEST-RECEIPT-KEY"
        try:
            async with pool.acquire() as conn:
                await conn.execute("DELETE FROM cases WHERE case_id = $1", case_id)
                await conn.execute(
                    "INSERT INTO cases (case_id, status, expires_at) VALUES ($1, 'open', now() + interval '1 day')",
                    case_id,
                )

            first = await receipt.issue(case_id, "hash-one", 1)
            second = await receipt.issue(case_id, "hash-two", 1)

            assert first["verification_key"] == second["verification_key"]
            assert first["pq_verification_key"] == second["pq_verification_key"]
            assert first["key_id"] == second["key_id"]

            async with pool.acquire() as conn:
                key_count = await conn.fetchval(
                    "SELECT count(*) FROM receipt_keys WHERE public_key = $1",
                    bytes.fromhex(first["verification_key"]),
                )
                pq_count = await conn.fetchval(
                    "SELECT count(*) FROM receipt_keys WHERE public_key = $1",
                    bytes.fromhex(first["pq_verification_key"]),
                )
                pq_alg = await conn.fetchval(
                    "SELECT algorithm FROM receipt_keys WHERE public_key = $1",
                    bytes.fromhex(first["pq_verification_key"]),
                )
            assert key_count == 1
            assert pq_count == 1
            assert pq_alg == "ML-DSA-65"
        finally:
            async with pool.acquire() as conn:
                await conn.execute("DELETE FROM cases WHERE case_id = $1", case_id)

    async def test_stored_receipt_verifies_and_forgery_fails(self, pool):
        case_id = "TEST-RECEIPT-VERIFY"
        try:
            async with pool.acquire() as conn:
                await conn.execute("DELETE FROM cases WHERE case_id = $1", case_id)
                await conn.execute(
                    "INSERT INTO cases (case_id, status, expires_at) VALUES ($1, 'open', now() + interval '1 day')",
                    case_id,
                )

            await receipt.issue(case_id, "hash-verify", 1)
            stored = await receipt.get_receipt(case_id)
            assert stored is not None

            verified = await receipt.verify_receipt(
                stored["case_id"],
                stored["ciphertext_hash"],
                stored["crypto_version"],
                stored["timestamp"],
                stored["signature"],
                stored["verification_key"],
                stored["pq_verification_key"],
            )
            assert verified is True

            # A hybrid receipt must NOT verify without its ML-DSA-65 key:
            # the Ed25519 half alone is forgeable by a quantum adversary.
            unverified = await receipt.verify_receipt(
                stored["case_id"],
                stored["ciphertext_hash"],
                stored["crypto_version"],
                stored["timestamp"],
                stored["signature"],
                stored["verification_key"],
            )
            assert unverified is False

            # A receipt must not verify under a key that did not sign it.
            other = await receipt.issue(case_id, "hash-other", 1)
            tampered = await receipt.verify_receipt(
                stored["case_id"],
                stored["ciphertext_hash"],
                stored["crypto_version"],
                stored["timestamp"],
                stored["signature"],
                other["verification_key"],
                other["pq_verification_key"],
            )
            if other["verification_key"] != stored["verification_key"]:
                assert tampered is False
        finally:
            async with pool.acquire() as conn:
                await conn.execute("DELETE FROM cases WHERE case_id = $1", case_id)
