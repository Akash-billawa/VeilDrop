from __future__ import annotations

import logging
import os
from datetime import UTC, datetime
from pathlib import Path

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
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

# Cached (private, public) raw Ed25519 bytes. The key is read once per process.
_signing_key: tuple[bytes, bytes] | None = None


def _resolve(path_str: str) -> Path:
    path = Path(path_str)
    return path if path.is_absolute() else _BACKEND_DIR / path


def reset_signing_key_cache() -> None:
    """Drop the cached keypair. Tests use this after changing the key path."""
    global _signing_key
    _signing_key = None


def load_signing_key() -> tuple[bytes, bytes]:
    """Return the receipt signing keypair as (private_raw, public_raw).

    One key signs every receipt, so a verifier only needs the published key.
    The key is created on first use and written to the configured paths. For a
    real deployment, generate it once and keep the files on persistent storage
    with owner-only permissions; a key that changes means old receipts can no
    longer be checked against a well-known key.
    """
    global _signing_key
    if _signing_key is not None:
        return _signing_key

    settings = get_settings()
    sk_path = _resolve(settings.receipt_key_path)
    pk_path = _resolve(settings.receipt_verify_key_path)

    if sk_path.exists():
        private_obj = load_pem_private_key(sk_path.read_bytes(), password=None)
        if not isinstance(private_obj, Ed25519PrivateKey):
            raise RuntimeError(f"{sk_path} is not an Ed25519 private key")
        _signing_key = (
            private_obj.private_bytes(Encoding.Raw, PrivateFormat.Raw, NoEncryption()),
            private_obj.public_key().public_bytes(Encoding.Raw, PublicFormat.Raw),
        )
        return _signing_key

    crypto = get_provider()
    sk_raw, pk_raw = crypto.generate_signing_key()
    private_obj = Ed25519PrivateKey.from_private_bytes(sk_raw)
    sk_path.parent.mkdir(parents=True, exist_ok=True)
    pk_path.parent.mkdir(parents=True, exist_ok=True)

    try:
        fd = os.open(sk_path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    except FileExistsError:
        # Another process created the key between the check and the open.
        return load_signing_key()

    with os.fdopen(fd, "wb") as handle:
        handle.write(private_obj.private_bytes(Encoding.PEM, PrivateFormat.PKCS8, NoEncryption()))
    pk_path.write_bytes(private_obj.public_key().public_bytes(Encoding.PEM, PublicFormat.SubjectPublicKeyInfo))

    logger.warning(
        "Generated a new receipt signing key at %s. Keep this file: without it, existing receipts "
        "cannot be tied to the published key.",
        sk_path,
    )
    _signing_key = (sk_raw, pk_raw)
    return _signing_key


def canonical_receipt(case_id: str, ciphertext_hash: str, crypto_version: int, timestamp: str) -> str:
    return f"case_id={case_id}&ciphertext_hash={ciphertext_hash}&crypto_ver={crypto_version}&ts={timestamp}"


async def _key_id(conn, public_key: bytes) -> str:
    """Return the receipt_keys id for this public key, creating the row once."""
    row = await conn.fetchrow(
        """
        INSERT INTO receipt_keys (public_key, algorithm, active) VALUES ($1, $2, true)
        ON CONFLICT (public_key) DO NOTHING
        RETURNING key_id
        """,
        public_key,
        "Ed25519",
    )
    if row is not None:
        return str(row["key_id"])
    existing = require_row(
        await conn.fetchrow("SELECT key_id FROM receipt_keys WHERE public_key = $1", public_key),
        "select receipt key",
    )
    return str(existing["key_id"])


async def issue(case_id: str, ciphertext_hash: str, crypto_version: int = 1) -> dict:
    pool = await get_pool()
    crypto = get_provider()

    sk, pk = load_signing_key()
    created_at = datetime.now(UTC)
    timestamp = created_at.isoformat()
    canonical = canonical_receipt(case_id, ciphertext_hash, crypto_version, timestamp)
    signature = crypto.sign(sk, canonical.encode())

    async with pool.acquire() as conn, conn.transaction():
        key_id = await _key_id(conn, pk)
        await conn.execute(
            """
            INSERT INTO signed_receipts (case_id, ciphertext_hash, signature, signing_key_id, created_at)
            VALUES ($1, $2, $3, $4, $5)
            """,
            case_id,
            ciphertext_hash,
            signature,
            key_id,
            created_at,
        )

    return {
        "case_id": case_id,
        "ciphertext_hash": ciphertext_hash,
        "crypto_version": crypto_version,
        "timestamp": timestamp,
        "created_at": timestamp,
        "signature": signature.hex(),
        "verification_key": pk.hex(),
        "key_id": key_id,
    }


async def verify_receipt(
    case_id: str,
    ciphertext_hash: str,
    crypto_version: int,
    timestamp: str,
    signature_hex: str,
    verification_key_hex: str,
) -> bool:
    crypto = get_provider()
    try:
        pk = bytes.fromhex(verification_key_hex)
        signature = bytes.fromhex(signature_hex)
    except ValueError:
        return False

    canonical = canonical_receipt(case_id, ciphertext_hash, crypto_version, timestamp)
    return crypto.verify(pk, canonical.encode(), signature)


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
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            SELECT sr.case_id, sr.ciphertext_hash, sr.signature, sr.created_at,
                   rk.public_key as verification_key, c.crypto_version
            FROM signed_receipts sr
            JOIN receipt_keys rk ON sr.signing_key_id = rk.key_id
            LEFT JOIN cases c ON sr.case_id = c.case_id
            WHERE sr.case_id = $1
            ORDER BY sr.created_at DESC LIMIT 1
            """,
            case_id,
        )
        if not row:
            return None
        return {
            "case_id": row["case_id"],
            "ciphertext_hash": row["ciphertext_hash"],
            "crypto_version": row["crypto_version"] or 1,
            "timestamp": row["created_at"].isoformat(),
            "created_at": row["created_at"].isoformat(),
            "signature": bytes(row["signature"]).hex(),
            "verification_key": bytes(row["verification_key"]).hex(),
        }
