"""Post-quantum hybrid signatures: Ed25519 + ML-DSA-65 (FIPS 204).

New receipts/audit events carry a packed dual signature. Both halves must
verify. Legacy 64-byte Ed25519 signatures keep verifying. A quantum
attacker who can forge Ed25519 still cannot forge the ML-DSA half.
"""

from __future__ import annotations

import pytest
from app.crypto import get_provider
from app.crypto.provider import CryptoProvider, CryptoVersion
from app.crypto.signing import (
    HYBRID_SIG_SIZE,
    HYBRID_SIG_MAGIC,
    MLDSA65_PUBLIC_SIZE,
    MLDSA65_SIG_SIZE,
    SigningEngine,
)
from app.services.receipt import canonical_receipt, verify_hybrid_receipt

V2 = CryptoVersion.V2_HYBRID_MLKEM768_X25519


@pytest.fixture(scope="module")
def engine() -> SigningEngine:
    return SigningEngine()


@pytest.fixture(scope="module")
def hybrid_keys(engine: SigningEngine):
    return engine.generate_hybrid_key_pair()


class TestHybridPacking:
    def test_sizes(self, engine: SigningEngine) -> None:
        assert MLDSA65_SIG_SIZE == 3309
        assert MLDSA65_PUBLIC_SIZE == 1952
        assert HYBRID_SIG_SIZE == len(HYBRID_SIG_MAGIC) + 64 + MLDSA65_SIG_SIZE

    def test_pack_unpack_roundtrip(self, engine: SigningEngine) -> None:
        ed = b"e" * 64
        pq = b"p" * MLDSA65_SIG_SIZE
        packed = engine.pack_hybrid(ed, pq)
        assert packed.startswith(HYBRID_SIG_MAGIC)
        assert engine.unpack_hybrid(packed) == (ed, pq)

    def test_pack_rejects_bad_sizes(self, engine: SigningEngine) -> None:
        with pytest.raises(ValueError):
            engine.pack_hybrid(b"short", b"p" * MLDSA65_SIG_SIZE)
        with pytest.raises(ValueError):
            engine.pack_hybrid(b"e" * 64, b"short")

    def test_unpack_rejects_legacy_and_garbage(self, engine: SigningEngine) -> None:
        assert engine.unpack_hybrid(b"e" * 64) is None
        assert engine.unpack_hybrid(HYBRID_SIG_MAGIC + b"x" * 10) is None
        assert engine.unpack_hybrid(b"") is None


class TestHybridSignVerify:
    def test_roundtrip_both_halves(self, engine: SigningEngine, hybrid_keys) -> None:
        ed_sk, ed_pk, pq_sk, pq_pk = hybrid_keys
        data = b"case_id=VEIL-X&crypto_ver=2"
        packed = engine.sign_hybrid(ed_sk, pq_sk, data)
        assert len(packed) == HYBRID_SIG_SIZE
        assert engine.verify_hybrid(ed_pk, pq_pk, data, packed) is True

    def test_tampered_data_fails(self, engine: SigningEngine, hybrid_keys) -> None:
        ed_sk, ed_pk, pq_sk, pq_pk = hybrid_keys
        packed = engine.sign_hybrid(ed_sk, pq_sk, b"original")
        assert engine.verify_hybrid(ed_pk, pq_pk, b"tampered", packed) is False

    def test_tampered_pq_half_fails(self, engine: SigningEngine, hybrid_keys) -> None:
        ed_sk, ed_pk, pq_sk, pq_pk = hybrid_keys
        bad = bytearray(engine.sign_hybrid(ed_sk, pq_sk, b"data"))
        bad[-1] ^= 0x01
        assert engine.verify_hybrid(ed_pk, pq_pk, b"data", bytes(bad)) is False

    def test_tampered_ed_half_fails(self, engine: SigningEngine, hybrid_keys) -> None:
        ed_sk, ed_pk, pq_sk, pq_pk = hybrid_keys
        bad = bytearray(engine.sign_hybrid(ed_sk, pq_sk, b"data"))
        bad[len(HYBRID_SIG_MAGIC)] ^= 0x01
        assert engine.verify_hybrid(ed_pk, pq_pk, b"data", bytes(bad)) is False

    def test_wrong_pq_key_fails(self, engine: SigningEngine, hybrid_keys) -> None:
        ed_sk, ed_pk, pq_sk, _pq_pk = hybrid_keys
        _, other_pq_pk = engine.generate_mldsa_key_pair()
        packed = engine.sign_hybrid(ed_sk, pq_sk, b"data")
        assert engine.verify_hybrid(ed_pk, other_pq_pk, b"data", packed) is False

    def test_wrong_ed_key_fails(self, engine: SigningEngine, hybrid_keys) -> None:
        ed_sk, _ed_pk, pq_sk, pq_pk = hybrid_keys
        _, other_ed_pk = engine.generate_key_pair()
        packed = engine.sign_hybrid(ed_sk, pq_sk, b"data")
        assert engine.verify_hybrid(other_ed_pk, pq_pk, b"data", packed) is False

    def test_seed_rebuilds_same_public_key(self, engine: SigningEngine) -> None:
        seed1, pk1 = engine.generate_mldsa_key_pair()
        seed2, pk2 = engine.generate_mldsa_key_pair()
        assert len(seed1) == 32 and len(pk1) == MLDSA65_PUBLIC_SIZE
        # Signing with the seed again is deterministic in key, not signature.
        sig = engine.sign_pq(seed1, b"msg")
        assert len(sig) == MLDSA65_SIG_SIZE
        assert engine.verify_pq(pk1, b"msg", sig) is True
        assert engine.verify_pq(pk2, b"msg", sig) is False


class TestVerifyAny:
    def test_legacy_ed25519_still_verifies(self, engine: SigningEngine) -> None:
        sk, pk = engine.generate_key_pair()
        sig = engine.sign(sk, b"old receipt")
        assert engine.verify_any(pk, b"old receipt", sig) is True
        assert engine.verify_any(pk, b"old receipt", sig, b"p" * MLDSA65_PUBLIC_SIZE) is True

    def test_hybrid_needs_pq_key(self, engine: SigningEngine, hybrid_keys) -> None:
        ed_sk, ed_pk, pq_sk, pq_pk = hybrid_keys
        packed = engine.sign_hybrid(ed_sk, pq_sk, b"data")
        assert engine.verify_any(ed_pk, b"data", packed) is False
        assert engine.verify_any(ed_pk, b"data", packed, pq_pk) is True

    def test_forged_ed_half_alone_fails(self, engine: SigningEngine, hybrid_keys) -> None:
        """Quantum-forgery model: attacker re-signs Ed25519 half only."""
        ed_sk, ed_pk, pq_sk, pq_pk = hybrid_keys
        data = b"forged id"
        real = engine.sign_hybrid(ed_sk, pq_sk, data)
        _ed, pq = engine.unpack_hybrid(real)
        # Attacker does not know pq_sk; reuse of the real pq half cannot
        # survive a data change, and a fresh ed-only forgery has no pq half.
        forged = engine.pack_hybrid(engine.sign(ed_sk, data + b"!"), pq)
        assert engine.verify_any(ed_pk, data + b"!", forged, pq_pk) is False


class TestProviderAndDefaults:
    def test_v2_suite_names_dual_signing(self) -> None:
        md = CryptoProvider().get_suite(V2).metadata()
        assert md["signing"] == "Ed25519+ML-DSA-65"
        assert md["hpke_kem"] == "HYBRID(MLKEM-768 + DHKEM-X25519)"

    def test_v1_suite_unchanged(self) -> None:
        md = CryptoProvider().get_suite(1).metadata()
        assert md["signing"] == "Ed25519"
        assert md["hpke_kem"] == "DHKEM(X25519)"

    def test_provider_hybrid_roundtrip(self) -> None:
        crypto = CryptoProvider()
        ed_sk, ed_pk, pq_sk, pq_pk = crypto.generate_hybrid_signing_key()
        packed = crypto.sign_hybrid(ed_sk, pq_sk, b"payload")
        assert crypto.verify_hybrid(ed_pk, pq_pk, b"payload", packed) is True
        assert crypto.verify_any(ed_pk, b"payload", packed, pq_pk) is True

    def test_active_provider_is_v2(self) -> None:
        assert get_provider().active_version == 2


class TestReceiptVerificationCompat:
    """verify_receipt keeps its old call shape; both formats verify."""

    def test_hybrid_receipt_roundtrip(self, hybrid_keys) -> None:
        ed_sk, ed_pk, pq_sk, pq_pk = hybrid_keys
        ts = "2026-12-15T00:00:00+00:00"
        canonical = canonical_receipt("VEIL-PQ", "hash1", 2, ts)
        packed = get_provider().sign_hybrid(ed_sk, pq_sk, canonical.encode())
        ok = verify_hybrid_receipt(
            "VEIL-PQ", "hash1", 2, ts, packed.hex(), ed_pk.hex(), pq_pk.hex()
        )
        assert ok is True

    def test_hybrid_receipt_without_pq_key_fails(self, hybrid_keys) -> None:
        ed_sk, ed_pk, pq_sk, _pq_pk = hybrid_keys
        ts = "2026-12-15T00:00:00+00:00"
        canonical = canonical_receipt("VEIL-PQ", "hash1", 2, ts)
        packed = get_provider().sign_hybrid(ed_sk, pq_sk, canonical.encode())
        assert verify_hybrid_receipt("VEIL-PQ", "hash1", 2, ts, packed.hex(), ed_pk.hex()) is False

    def test_legacy_receipt_still_verifies(self, engine: SigningEngine) -> None:
        sk, pk = engine.generate_key_pair()
        ts = "2026-08-06T12:00:00+00:00"
        canonical = canonical_receipt("VEIL-OLD", "abc123", 1, ts)
        sig = engine.sign(sk, canonical.encode())
        assert (
            verify_hybrid_receipt("VEIL-OLD", "abc123", 1, ts, sig.hex(), pk.hex()) is True
        )
        assert (
            verify_hybrid_receipt("VEIL-OLD", "abc124", 1, ts, sig.hex(), pk.hex()) is False
        )
