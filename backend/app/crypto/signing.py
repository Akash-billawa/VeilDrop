from __future__ import annotations

from cryptography.hazmat.primitives.asymmetric.ed25519 import (
    Ed25519PrivateKey,
    Ed25519PublicKey,
)
from cryptography.hazmat.primitives.asymmetric.mldsa import (
    MLDSA65PrivateKey,
    MLDSA65PublicKey,
)
from cryptography.hazmat.primitives.serialization import (
    Encoding,
    NoEncryption,
    PrivateFormat,
    PublicFormat,
)

# Hybrid signature packing: MAGIC || Ed25519 sig (64 B) || ML-DSA-65 sig (3309 B).
# ML-DSA-65 is the NIST FIPS 204 post-quantum signature scheme. The classical
# Ed25519 half keeps every existing verifier working; the ML-DSA half stays
# valid even against a quantum adversary who can forge Ed25519.
HYBRID_SIG_MAGIC = b"VDHS1"
ED25519_SIG_SIZE = 64
MLDSA65_SIG_SIZE = 3309
MLDSA65_PUBLIC_SIZE = 1952
MLDSA65_SEED_SIZE = 32
HYBRID_SIG_SIZE = len(HYBRID_SIG_MAGIC) + ED25519_SIG_SIZE + MLDSA65_SIG_SIZE


class SigningEngine:
    # -- legacy Ed25519 (unchanged wire behaviour) -------------------------
    def generate_key_pair(self) -> tuple[bytes, bytes]:
        private_key = Ed25519PrivateKey.generate()
        public_key = private_key.public_key()
        return (
            private_key.private_bytes(Encoding.Raw, PrivateFormat.Raw, NoEncryption()),
            public_key.public_bytes(Encoding.Raw, PublicFormat.Raw),
        )

    def sign(self, private_key_bytes: bytes, data: bytes) -> bytes:
        private_key = Ed25519PrivateKey.from_private_bytes(private_key_bytes)
        return private_key.sign(data)

    def verify(self, public_key_bytes: bytes, data: bytes, signature: bytes) -> bool:
        try:
            public_key = Ed25519PublicKey.from_public_bytes(public_key_bytes)
            public_key.verify(signature, data)
            return True
        except Exception:
            return False

    # -- post-quantum ML-DSA-65 --------------------------------------------
    def generate_mldsa_key_pair(self) -> tuple[bytes, bytes]:
        """Return (seed, raw public key). The 32-byte seed is the private key."""
        private_key = MLDSA65PrivateKey.generate()
        return private_key.private_bytes_raw(), private_key.public_key().public_bytes_raw()

    def sign_pq(self, seed_bytes: bytes, data: bytes) -> bytes:
        private_key = MLDSA65PrivateKey.from_seed_bytes(seed_bytes)
        return private_key.sign(data)

    def verify_pq(self, public_key_bytes: bytes, data: bytes, signature: bytes) -> bool:
        try:
            public_key = MLDSA65PublicKey.from_public_bytes(public_key_bytes)
            public_key.verify(signature, data)
            return True
        except Exception:
            return False

    # -- hybrid (dual) signatures -------------------------------------------
    def generate_hybrid_key_pair(self) -> tuple[bytes, bytes, bytes, bytes]:
        """Return (ed25519_seed, ed25519_pk, mldsa_seed, mldsa_pk)."""
        ed_sk, ed_pk = self.generate_key_pair()
        pq_sk, pq_pk = self.generate_mldsa_key_pair()
        return ed_sk, ed_pk, pq_sk, pq_pk

    def pack_hybrid(self, ed_signature: bytes, pq_signature: bytes) -> bytes:
        if len(ed_signature) != ED25519_SIG_SIZE:
            raise ValueError("Ed25519 signature must be 64 bytes")
        if len(pq_signature) != MLDSA65_SIG_SIZE:
            raise ValueError(f"ML-DSA-65 signature must be {MLDSA65_SIG_SIZE} bytes")
        return HYBRID_SIG_MAGIC + ed_signature + pq_signature

    def unpack_hybrid(self, packed: bytes) -> tuple[bytes, bytes] | None:
        if len(packed) != HYBRID_SIG_SIZE or not packed.startswith(HYBRID_SIG_MAGIC):
            return None
        off = len(HYBRID_SIG_MAGIC)
        return packed[off : off + ED25519_SIG_SIZE], packed[off + ED25519_SIG_SIZE :]

    def sign_hybrid(self, ed_sk: bytes, pq_sk: bytes, data: bytes) -> bytes:
        return self.pack_hybrid(self.sign(ed_sk, data), self.sign_pq(pq_sk, data))

    def verify_hybrid(
        self,
        ed_pk: bytes,
        pq_pk: bytes,
        data: bytes,
        packed_signature: bytes,
    ) -> bool:
        """True only when BOTH halves verify. A quantum attacker can forge
        the Ed25519 half but not the ML-DSA half, so both are required."""
        parts = self.unpack_hybrid(packed_signature)
        if parts is None:
            return False
        ed_sig, pq_sig = parts
        return self.verify(ed_pk, data, ed_sig) and self.verify_pq(pq_pk, data, pq_sig)

    def verify_any(
        self,
        public_key_bytes: bytes,
        data: bytes,
        signature: bytes,
        pq_public_key_bytes: bytes | None = None,
    ) -> bool:
        """Accept a hybrid packed signature when a PQ key is known, else
        fall back to the legacy Ed25519-only signature (pre-upgrade data)."""
        if self.unpack_hybrid(signature) is not None:
            if pq_public_key_bytes is None:
                return False
            return self.verify_hybrid(public_key_bytes, pq_public_key_bytes, data, signature)
        return self.verify(public_key_bytes, data, signature)
