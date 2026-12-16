from __future__ import annotations

import hashlib
import hmac

# Header the reporter client sends on every case-scoped request. The value is
# a client-derived proof (never the case code itself). The server stores only
# its SHA-256 hash in cases.reporter_proof_hash.
PROOF_HEADER = "X-Reporter-Proof"


def parse_proof(proof: str | None) -> bytes:
    if not proof or not isinstance(proof, str):
        raise ValueError("reporter proof is required")
    raw_hex = proof.strip()
    if len(raw_hex) != 64:
        raise ValueError("reporter proof has an invalid length")
    try:
        return bytes.fromhex(raw_hex)
    except ValueError:
        raise ValueError("reporter proof is not valid hex") from None


def proof_hash(proof: str | None) -> bytes:
    return hashlib.sha256(parse_proof(proof)).digest()


def verify_proof(stored_hash: bytes | None, proof: str | None) -> bool:
    if stored_hash is None or not proof:
        return False
    try:
        presented = proof_hash(proof)
    except ValueError:
        return False
    return hmac.compare_digest(presented, bytes(stored_hash))
