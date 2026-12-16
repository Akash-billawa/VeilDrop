from __future__ import annotations

import logging
import os
from datetime import UTC, datetime
from pathlib import Path

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives.asymmetric.mldsa import (
    MLDSA65PrivateKey,
)
from cryptography.hazmat.primitives.serialization import (
    Encoding,
    NoEncryption,
    PrivateFormat,
    PublicFormat,
    load_pem_private_key,
)

from ..config import get_settings
from ..crypto import get_provider
from ..database import get_pool, require_row

logger = logging.getLogger(__name__)

# Paths in settings are relative to the backend directory, which is where
# .env lives and where the operator runs uvicorn from.
_BACKEND_DIR = Path(__file__).resolve().parents[2]

ALG_ED25519 = "Ed25519"
ALG_MLDSA65 = "ML-DSA-65"

# Cached hybrid keypair: (ed_sk, ed_pk, pq_seed, pq_pk) as raw bytes.
_signing_key: tuple[bytes, bytes, bytes, bytes] | None = None


def _resolve(path_str: str) -> Path:
    path = Path(path_str)
    return path if path.is_absolute() else _BACKEND_DIR / path


def _pq_paths() -> tuple[Path, Path]:
    """ML-DSA key paths sit next to the Ed25519 paths (new suffix, same dir)."""
    settings = get_settings()
    sk = _resolve(settings.receipt_key_path)
    pk = _resolve(settings.receipt_verify_key_path)
    return (
        sk.with_name(sk.stem + "_mldsa" + sk.suffix),
        pk.with_name(pk.stem + "_mldsa" + pk.suffix),
    )


def reset_signing_key_cache() -> None:
    """Drop the cached keypair. Tests use this after changing the key path."""
    global _signing_key
    _signing_key = None


def _write_key_once(sk_path: Path, pk_path: Path, private_obj) -> bool:
    """Write PKCS8 private + SPKI public PEM once. False if it already exists."""
    sk_path.parent.mkdir(parents=True, exist_ok=True)
    pk_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        fd = os.open(sk_path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    except FileExistsError:
        return False
    with os.fdopen(fd, "wb") as handle:
        handle.write(private_obj.private_bytes(Encoding.PEM, PrivateFormat.PKCS8, NoEncryption()))
    pk_path.write_bytes(private_obj.public_key().public_bytes(Encoding.PEM, PublicFormat.SubjectPublicKeyInfo))
    return True


def load_signing_key() -> tuple[bytes, bytes, bytes, bytes]:
    """Return the hybrid receipt keypair (ed_sk, ed_pk, pq_seed, pq_pk), raw bytes.

    One keypair signs every receipt, so a verifier only needs the published
    keys. Each half is created on first use next to the other and then kept
    stable. An existing Ed25519-only key file is loaded as-is (old receipts
    keep verifying); the ML-DSA half is created alongside it. For a real
    deployment, generate the keys once and keep the files on persistent
    storage with owner-only permissions; a key that changes means old
    receipts can no longer be checked against a well-known key.
    """
    global _signing_key
    if _signing_key is not None:
        return _signing_key

    settings = get_settings()
    sk_path = _resolve(settings.receipt_key_path)
    pk_path = _resolve(settings.receipt_verify_key_path)
    pq_sk_path, pq_pk_path = _pq_paths()

    # --- Ed25519 half (legacy path, unchanged behaviour) ---
    if sk_path.exists():
        private_obj = load_pem_private_key(sk_path.read_bytes(), password=None)
        if not isinstance(private_obj, Ed25519PrivateKey):
            raise RuntimeError(f"{sk_path} is not an Ed25519 private key")
        ed_sk = private_obj.private_bytes(Encoding.Raw, PrivateFormat.Raw, NoEncryption())
        ed_pk = private_obj.public_key().public_bytes(Encoding.Raw, PublicFormat.Raw)
    else:
        crypto = get_provider()
        ed_sk, ed_pk = crypto.generate_signing_key()
        created = _write_key_once(sk_path, pk_path, Ed25519PrivateKey.from_private_bytes(ed_sk))
        if not created:
            return load_signing_key()
        logger.warning(
            "Generated a new receipt signing key at %s. Keep this file: without it, existing receipts "
            "cannot be tied to the published key.",
            sk_path,
        )

    # --- ML-DSA-65 half (post-quantum) ---
    if pq_sk_path.exists():
        pq_obj = load_pem_private_key(pq_sk_path.read_bytes(), password=None)
        if not isinstance(pq_obj, MLDSA65PrivateKey):
            raise RuntimeError(f"{pq_sk_path} is not an ML-DSA-65 private key")
        pq_seed = pq_obj.private_bytes_raw()
        pq_pk = pq_obj.public_key().public_bytes_raw()
    else:
        pq_obj = MLDSA65PrivateKey.generate()
        if _write_key_once(pq_sk_path, pq_pk_path, pq_obj):
            logger.warning(
                "Generated a new ML-DSA-65 receipt signing key at %s (post-quantum half). "
                "Keep this file with the Ed25519 key.",
                pq_sk_path,
            )
            pq_seed = pq_obj.private_bytes_raw()
            pq_pk = pq_obj.public_key().public_bytes_raw()
        else:
            # Another process won the race. Use ITS key, not ours, so the
            # published key and the signing key stay the same.
            raced = load_pem_private_key(pq_sk_path.read_bytes(), password=None)
            if not isinstance(raced, MLDSA65PrivateKey):
                raise RuntimeError(f"{pq_sk_path} is not an ML-DSA-65 private key")
            pq_seed = raced.private_bytes_raw()
            pq_pk = raced.public_key().public_bytes_raw()

    _signing_key = (ed_sk, ed_pk, pq_seed, pq_pk)
    return _signing_key


def canonical_receipt(case_id: str, ciphertext_hash: str, crypto_version: int, timestamp: str) -> str:
    return f"case_id={case_id}&ciphertext_hash={ciphertext_hash}&crypto_ver={crypto_version}&ts={timestamp}"


def canonical_receipt_key_bytes(ed_pk: bytes, pq_pk: bytes) -> bytes:
    """Bytes an offline root signs to endorse a receipt key pair."""
    return b"veildrop-receipt-key|v1|" + ed_pk.hex().encode() + b"|" + pq_pk.hex().encode()


def root_signature_info() -> dict | None:
    """Public offline-root endorsement of the current receipt key pair.

    The server holds only the signature file and the root public key hex.
    Returns None when no root signature is configured.
    """
    settings = get_settings()
    root_pk = settings.receipt_root_public_key.strip().lower()
    if not root_pk:
        return None
    sig_path = Path(settings.receipt_root_sig_path) if settings.receipt_root_sig_path else None
    if sig_path is None:
        pk_path = _resolve(settings.receipt_verify_key_path)
        sig_path = pk_path.with_name(pk_path.stem + "_rootsig.sig")
    elif not sig_path.is_absolute():
        sig_path = _BACKEND_DIR / sig_path
    if not sig_path.exists():
        return None
    sig = sig_path.read_bytes()
    if len(sig) != 3309:
        logger.warning("Receipt root signature file has an unexpected size: %s", sig_path)
        return None
    try:
        bytes.fromhex(root_pk)
    except ValueError:
        logger.warning("Receipt root public key is not valid hex")
        return None
    return {"root_public_key": root_pk, "root_signature": sig.hex()}


async def _key_id(conn, public_key: bytes, algorithm: str) -> str:
    """Return the receipt_keys id for this public key, creating the row once."""
    row = await conn.fetchrow(
        """
        INSERT INTO receipt_keys (public_key, algorithm, active) VALUES ($1, $2, true)
        ON CONFLICT (public_key) DO NOTHING
        RETURNING key_id
        """,
        public_key,
        algorithm,
    )
    if row is not None:
        return str(row["key_id"])
    existing = require_row(
        await conn.fetchrow("SELECT key_id FROM receipt_keys WHERE public_key = $1", public_key),
        "select receipt key",
    )
    return str(existing["key_id"])


async def issue(case_id: str, ciphertext_hash: str, crypto_version: int = 1) -> dict:
    """Sign a receipt with BOTH halves (hybrid). The signature column holds
    MAGIC||Ed25519||ML-DSA-65. Both public keys are registered in receipt_keys
    (Ed25519 row keeps the signing_key_id FK for backward compatibility)."""
    pool = await get_pool()
    crypto = get_provider()

    ed_sk, ed_pk, pq_seed, pq_pk = load_signing_key()
    created_at = datetime.now(UTC)
    timestamp = created_at.isoformat()
    canonical = canonical_receipt(case_id, ciphertext_hash, crypto_version, timestamp)
    signature = crypto.sign_hybrid(ed_sk, pq_seed, canonical.encode())

    async with pool.acquire() as conn, conn.transaction():
        key_id = await _key_id(conn, ed_pk, ALG_ED25519)
        pq_key_id = await _key_id(conn, pq_pk, ALG_MLDSA65)
        await conn.execute(
            """
            INSERT INTO signed_receipts
                (case_id, ciphertext_hash, signature, signing_key_id, pq_signing_key_id, created_at)
            VALUES ($1, $2, $3, $4, $5, $6)
            """,
            case_id,
            ciphertext_hash,
            signature,
            key_id,
            pq_key_id,
            created_at,
        )

    return {
        "case_id": case_id,
        "ciphertext_hash": ciphertext_hash,
        "crypto_version": crypto_version,
        "timestamp": timestamp,
        "created_at": timestamp,
        "signature": signature.hex(),
        "verification_key": ed_pk.hex(),
        "pq_verification_key": pq_pk.hex(),
        "key_id": key_id,
    }


def verify_hybrid_receipt(
    case_id: str,
    ciphertext_hash: str,
    crypto_version: int,
    timestamp: str,
    signature_hex: str,
    verification_key_hex: str,
    pq_verification_key_hex: str | None = None,
) -> bool:
    """Sync core of verify_receipt. Hybrid signatures need BOTH keys and both
    halves must verify. Legacy 64-byte Ed25519 signatures verify as before."""
    crypto = get_provider()
    try:
        pk = bytes.fromhex(verification_key_hex)
        signature = bytes.fromhex(signature_hex)
        pq_pk = bytes.fromhex(pq_verification_key_hex) if pq_verification_key_hex else None
    except ValueError:
        return False

    canonical = canonical_receipt(case_id, ciphertext_hash, crypto_version, timestamp)
    return crypto.verify_any(pk, canonical.encode(), signature, pq_pk)


async def verify_receipt(
    case_id: str,
    ciphertext_hash: str,
    crypto_version: int,
    timestamp: str,
    signature_hex: str,
    verification_key_hex: str,
    pq_verification_key_hex: str | None = None,
) -> bool:
    return verify_hybrid_receipt(
        case_id,
        ciphertext_hash,
        crypto_version,
        timestamp,
        signature_hex,
        verification_key_hex,
        pq_verification_key_hex,
    )


async def public_keys() -> list[dict]:
    """Every receipt key we have signed with, so a third party can verify."""
    pool = await get_pool()
    async with pool.acquire() as conn:
        rows = await conn.fetch(
            "SELECT key_id, public_key, algorithm, active, created_at, retired_at "
            "FROM receipt_keys ORDER BY created_at ASC"
        )
    return [
        {
            "key_id": str(row["key_id"]),
            "public_key": bytes(row["public_key"]).hex(),
            "algorithm": row["algorithm"],
            "active": row["active"],
            "created_at": row["created_at"].isoformat(),
            "retired_at": row["retired_at"].isoformat() if row["retired_at"] else None,
        }
        for row in rows
    ]


async def get_receipt(case_id: str) -> dict | None:
    """Latest receipt plus BOTH verification keys when the ML-DSA key that
    signed it is registered. Paired by creation order in receipt_keys: the
    ML-DSA key created with the Ed25519 signing key. Pre-upgrade receipts
    return pq keys as None and still verify classically."""
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            SELECT sr.case_id, sr.ciphertext_hash, sr.signature, sr.created_at,
                   sr.pq_signing_key_id,
                   rk.public_key as verification_key, rk.algorithm as key_algorithm,
                   pq.public_key as pq_verification_key,
                   c.crypto_version
            FROM signed_receipts sr
            JOIN receipt_keys rk ON sr.signing_key_id = rk.key_id
            LEFT JOIN receipt_keys pq ON sr.pq_signing_key_id = pq.key_id
            LEFT JOIN cases c ON sr.case_id = c.case_id
            WHERE sr.case_id = $1
            ORDER BY sr.created_at DESC LIMIT 1
            """,
            case_id,
        )
        if not row:
            return None
        pq_pk_hex: str | None = None
        if row["pq_verification_key"] is not None:
            pq_pk_hex = bytes(row["pq_verification_key"]).hex()
        elif row["pq_signing_key_id"] is None:
            # Legacy receipts signed before the PQ key binding existed.
            pq_row = await conn.fetchrow(
                """
                SELECT public_key FROM receipt_keys
                WHERE algorithm = $1 ORDER BY created_at ASC LIMIT 1
                """,
                ALG_MLDSA65,
            )
            if pq_row is not None:
                pq_pk_hex = bytes(pq_row["public_key"]).hex()
        return {
            "case_id": row["case_id"],
            "ciphertext_hash": row["ciphertext_hash"],
            "crypto_version": row["crypto_version"] or 1,
            "timestamp": row["created_at"].isoformat(),
            "created_at": row["created_at"].isoformat(),
            "signature": bytes(row["signature"]).hex(),
            "verification_key": bytes(row["verification_key"]).hex(),
            "pq_verification_key": pq_pk_hex,
            "key_algorithm": row["key_algorithm"],
        }
