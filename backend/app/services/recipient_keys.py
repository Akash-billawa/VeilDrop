from __future__ import annotations

import hashlib
import logging
import os
from pathlib import Path

from cryptography.hazmat.primitives.asymmetric.mldsa import MLDSA65PrivateKey
from cryptography.hazmat.primitives.serialization import (
    Encoding,
    NoEncryption,
    PrivateFormat,
    load_pem_private_key,
)

from ..config import get_settings
from ..crypto.signing import MLDSA65_PUBLIC_SIZE, MLDSA65_SIG_SIZE
from ..database import get_pool, require_row
from .audit import record as audit_record

logger = logging.getLogger(__name__)

_BACKEND_DIR = Path(__file__).resolve().parents[2]

# v1 is the original custom combiner. v2 is IETF X-Wing (ML-KEM-768 +
# X25519) from @noble/post-quantum/hybrid.js, which binds the X25519
# ciphertext and public key into the final hash. Existing v1 keys and cases
# keep working: the browser dispatches on the algorithm stored with the key.
ALGORITHM_V1 = "hybrid-mlkem768-x25519-mldsa65-v1"
ALGORITHM_V2 = "hybrid-xwing-mlkem768-x25519-mldsa65-v2"
ALGORITHM = ALGORITHM_V1
SUPPORTED_ALGORITHMS = frozenset({ALGORITHM_V1, ALGORITHM_V2})
MLKEM_PUBLIC_SIZE = 1184
X25519_PUBLIC_SIZE = 32
ROOT_DOMAIN = "veildrop-recipient-key|v1"
ROOT_DOMAIN_V2 = "veildrop-recipient-key|v2"

# Client-side vault metadata. The browser derives the primary wrap key from a
# vault passphrase with Argon2id over a random 16-byte salt, and the recovery
# wrap key from a 256-bit offline recovery key. Both labels are fixed so the
# same build can always re-derive the keys; the salt is stored per key.
VAULT_KDF = "argon2id-vault|v1"
RECOVERY_KDF = "hkdf-sha256-recovery|v1"
VAULT_AAD = "veildrop-vault|v1"
RECOVERY_AAD = "veildrop-recovery|v1"
VAULT_META_FIELDS = frozenset({"version", "kdf", "salt", "aad"})
RECOVERY_META_FIELDS = frozenset({"version", "kdf", "aad"})

_root_key: tuple[bytes, bytes] | None = None


def reset_root_key_cache() -> None:
    global _root_key
    _root_key = None


def _root_path() -> Path:
    configured = get_settings().org_root_key_path
    if configured:
        p = Path(configured)
        return p if p.is_absolute() else _BACKEND_DIR / p
    return _BACKEND_DIR / "config" / "org_root_mldsa.pem"


def load_root_key() -> tuple[bytes, bytes]:
    """Return (seed, raw public key) for the org root ML-DSA key.

    Generated once next to the receipt keys when no file exists. In
    production point VEILDROP_ORG_ROOT_KEY_PATH at an offline root and
    publish only its public key; the server code path is identical.

    When VEILDROP_ORG_ROOT_PUBLIC_KEY is set, the loaded key must match it.
    That pins the server to the same root the browser pins in
    trust-anchor.js: a server that generated or swapped in its own root would
    otherwise sign recipient keys the client silently refuses, and the failure
    would show up as an unexplained "no envelopes" rather than an error here.
    """
    global _root_key
    if _root_key is not None:
        return _root_key
    path = _root_path()
    if get_settings().org_root_key_path and not path.exists():
        logger.warning(
            "Org root key file %s is not readable; generating a new root instead. Check the path and file permissions.",
            path,
        )
    if path.exists():
        obj = load_pem_private_key(path.read_bytes(), password=None)
        if not isinstance(obj, MLDSA65PrivateKey):
            raise ValueError("org root key is not ML-DSA-65")
        seed = obj.private_bytes_raw()
        pub = obj.public_key().public_bytes_raw()
        _check_pinned_root(pub)
        _root_key = (seed, pub)
        return _root_key
    path.parent.mkdir(parents=True, exist_ok=True)
    private_key = MLDSA65PrivateKey.generate()
    try:
        fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    except FileExistsError:
        return load_root_key()
    with os.fdopen(fd, "wb") as handle:
        handle.write(private_key.private_bytes(Encoding.PEM, PrivateFormat.PKCS8, NoEncryption()))
    pub = private_key.public_key().public_bytes_raw()
    _check_pinned_root(pub)
    _root_key = (private_key.private_bytes_raw(), pub)
    return _root_key


def _check_pinned_root(public_key: bytes) -> None:
    """Refuse to use a root that does not match the configured public half."""
    pinned = get_settings().org_root_public_key
    if pinned and public_key.hex() != pinned:
        raise RuntimeError(
            "Org root key does not match VEILDROP_ORG_ROOT_PUBLIC_KEY. The server "
            "must sign recipient keys with the same root the browser pins in "
            "frontend/js-src/trust-anchor.js. Point VEILDROP_ORG_ROOT_KEY_PATH at "
            "the offline root, or clear VEILDROP_ORG_ROOT_PUBLIC_KEY for local dev."
        )


def canonical_key_bytes(
    investigator_id: str,
    mlkem_pub: bytes,
    mldsa_pub: bytes,
    x25519_pub: bytes,
    algorithm: str = ALGORITHM_V1,
) -> bytes:
    if algorithm not in SUPPORTED_ALGORITHMS:
        raise ValueError(f"unsupported recipient key algorithm: {algorithm!r}")
    domain = ROOT_DOMAIN_V2 if algorithm == ALGORITHM_V2 else ROOT_DOMAIN
    return b"|".join(
        [
            domain.encode(),
            investigator_id.encode(),
            mlkem_pub,
            mldsa_pub,
            x25519_pub,
        ]
    )


def sign_recipient_key(
    investigator_id: str,
    mlkem_pub: bytes,
    mldsa_pub: bytes,
    x25519_pub: bytes,
    algorithm: str = ALGORITHM_V1,
) -> bytes:
    if algorithm not in SUPPORTED_ALGORITHMS:
        raise ValueError(f"unsupported recipient key algorithm: {algorithm!r}")
    seed, _ = load_root_key()
    root = MLDSA65PrivateKey.from_seed_bytes(seed)
    return root.sign(canonical_key_bytes(investigator_id, mlkem_pub, mldsa_pub, x25519_pub, algorithm))


def root_public_key_hex() -> str:
    _, pub = load_root_key()
    return pub.hex()


def validate_key_material(mlkem_pub: bytes, mldsa_pub: bytes, x25519_pub: bytes) -> None:
    if len(mlkem_pub) != MLKEM_PUBLIC_SIZE:
        raise ValueError(f"ML-KEM-768 public key must be {MLKEM_PUBLIC_SIZE} bytes")
    if len(mldsa_pub) != MLDSA65_PUBLIC_SIZE:
        raise ValueError(f"ML-DSA-65 public key must be {MLDSA65_PUBLIC_SIZE} bytes")
    if len(x25519_pub) != X25519_PUBLIC_SIZE:
        raise ValueError(f"X25519 public key must be {X25519_PUBLIC_SIZE} bytes")


class RecipientKeyAlreadyRegistered(Exception):
    pass


class RecipientKeyMissing(Exception):
    pass


def _is_hex(text: object, length: int) -> bool:
    if not isinstance(text, str) or len(text) != length:
        return False
    try:
        bytes.fromhex(text)
    except ValueError:
        return False
    return True


def validate_vault_meta(meta: dict | None) -> dict:
    """Accept only a known primary-vault derivation description.

    An empty object means a legacy key wrapped directly with the sign-in
    password; those rows keep working and are never rewritten.
    """
    if not meta:
        return {}
    if not isinstance(meta, dict) or set(meta) - VAULT_META_FIELDS:
        raise ValueError("unsupported vault metadata")
    if meta.get("version") != 1 or meta.get("kdf") != VAULT_KDF or meta.get("aad") != VAULT_AAD:
        raise ValueError("unsupported vault key derivation")
    if not _is_hex(meta.get("salt"), 32):
        raise ValueError("vault salt must be 16 bytes of hex")
    return dict(meta)


def validate_recovery_meta(meta: dict | None) -> dict:
    if not meta:
        raise ValueError("recovery vault metadata is required")
    if not isinstance(meta, dict) or set(meta) - RECOVERY_META_FIELDS:
        raise ValueError("unsupported recovery metadata")
    if meta.get("version") != 1 or meta.get("kdf") != RECOVERY_KDF or meta.get("aad") != RECOVERY_AAD:
        raise ValueError("unsupported recovery key derivation")
    return dict(meta)


async def register_recipient_key(
    investigator_id: str,
    mlkem_pub: bytes,
    mldsa_pub: bytes,
    x25519_pub: bytes,
    wrapped_private_key: bytes,
    allow_replace: bool = False,
    algorithm: str = ALGORITHM_V1,
    vault_wrap_meta: dict | None = None,
    recovery_wrapped_key: bytes | None = None,
    recovery_wrap_meta: dict | None = None,
) -> dict:
    validate_key_material(mlkem_pub, mldsa_pub, x25519_pub)
    if algorithm not in SUPPORTED_ALGORITHMS:
        raise ValueError("unsupported recipient key algorithm")
    if not wrapped_private_key:
        raise ValueError("wrapped private key blob is required")
    if len(wrapped_private_key) > 4096:
        raise ValueError("wrapped private key blob is too large")
    vault_meta = validate_vault_meta(vault_wrap_meta)
    if recovery_wrapped_key is not None:
        if not recovery_wrapped_key or len(recovery_wrapped_key) > 4096:
            raise ValueError("recovery key vault must be 1 to 4096 bytes")
        recovery_meta = validate_recovery_meta(recovery_wrap_meta)
    else:
        recovery_meta = None
    signature = sign_recipient_key(investigator_id, mlkem_pub, mldsa_pub, x25519_pub, algorithm)
    if len(signature) != MLDSA65_SIG_SIZE:
        raise ValueError("unexpected root signature size")
    pool = await get_pool()
    async with pool.acquire() as conn, conn.transaction():
        if not allow_replace:
            active = await conn.fetchval(
                "SELECT key_id FROM recipient_keys WHERE investigator_id = $1 AND active LIMIT 1",
                investigator_id,
            )
            if active:
                raise RecipientKeyAlreadyRegistered(
                    "A recipient key is already registered. Replacing it retires the current key; "
                    "cases sealed to the old key can only be opened with its recovery seed. "
                    "Repeat the request with replace_existing=true to replace it."
                )
        await conn.execute(
            "UPDATE recipient_keys SET active = false, retired_at = now() WHERE investigator_id = $1 AND active",
            investigator_id,
        )
        row = require_row(
            await conn.fetchrow(
                """
                INSERT INTO recipient_keys
                    (investigator_id, mlkem_public_key, mldsa_public_key, x25519_public_key,
                     wrapped_private_key, root_signature, algorithm,
                     vault_wrap_meta, recovery_wrapped_key, recovery_wrap_meta)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                RETURNING key_id, created_at
                """,
                investigator_id,
                mlkem_pub,
                mldsa_pub,
                x25519_pub,
                wrapped_private_key,
                signature,
                algorithm,
                vault_meta or {},
                recovery_wrapped_key,
                recovery_meta or {},
            ),
            "insert recipient key",
        )
    await audit_record(
        "recipient_key_registered",
        severity="info",
        investigator_id=investigator_id,
        details={"algorithm": algorithm, "key_id": str(row["key_id"])},
    )
    return {
        "key_id": str(row["key_id"]),
        "created_at": row["created_at"].isoformat(),
        "algorithm": algorithm,
        "root_public_key": root_public_key_hex(),
        "root_signature": signature.hex(),
    }


async def get_active_recipient_key(investigator_id: str) -> dict | None:
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            "SELECT key_id, investigator_id, mlkem_public_key, mldsa_public_key, "
            "x25519_public_key, wrapped_private_key, root_signature, algorithm, created_at, "
            "vault_wrap_meta, recovery_wrapped_key, recovery_wrap_meta "
            "FROM recipient_keys WHERE investigator_id = $1 AND active "
            "ORDER BY created_at DESC LIMIT 1",
            investigator_id,
        )
    if not row:
        return None
    return {
        "key_id": str(row["key_id"]),
        "investigator_id": str(row["investigator_id"]),
        "mlkem_public_key": bytes(row["mlkem_public_key"]).hex(),
        "mldsa_public_key": bytes(row["mldsa_public_key"]).hex(),
        "x25519_public_key": bytes(row["x25519_public_key"]).hex(),
        "wrapped_private_key": bytes(row["wrapped_private_key"]).hex(),
        "root_signature": bytes(row["root_signature"]).hex(),
        "algorithm": row["algorithm"],
        "created_at": row["created_at"].isoformat(),
        "vault_wrap_meta": dict(row["vault_wrap_meta"] or {}),
        "has_recovery_vault": row["recovery_wrapped_key"] is not None,
    }


async def get_recovery_vault(investigator_id: str) -> dict | None:
    """Return the client-encrypted recovery vault for this investigator.

    Ciphertext plus non-secret KDF metadata only. The server cannot open it:
    the wrap key never leaves the browser.
    """
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            "SELECT recovery_wrapped_key, recovery_wrap_meta FROM recipient_keys "
            "WHERE investigator_id = $1 AND active ORDER BY created_at DESC LIMIT 1",
            investigator_id,
        )
    if not row or row["recovery_wrapped_key"] is None:
        return None
    return {
        "recovery_wrapped_key": bytes(row["recovery_wrapped_key"]).hex(),
        "recovery_wrap_meta": dict(row["recovery_wrap_meta"] or {}),
    }


async def update_primary_vault(investigator_id: str, wrapped_private_key: bytes, vault_wrap_meta: dict | None) -> dict:
    """Replace the primary wrapped blob after a client-side re-wrap.

    The public keys and the root signature stay unchanged: the same key pair
    is only wrapped under a new vault passphrase.
    """
    if not wrapped_private_key or len(wrapped_private_key) > 4096:
        raise ValueError("wrapped private key blob is too large")
    vault_meta = validate_vault_meta(vault_wrap_meta)
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            UPDATE recipient_keys
               SET wrapped_private_key = $2, vault_wrap_meta = $3
             WHERE investigator_id = $1 AND active
            RETURNING key_id
            """,
            investigator_id,
            wrapped_private_key,
            vault_meta,
        )
    if row is None:
        raise RecipientKeyMissing("No active recipient key for this investigator.")
    await audit_record(
        "recipient_vault_recovered",
        severity="info",
        investigator_id=investigator_id,
        details={"key_id": str(row["key_id"])},
    )
    return {"key_id": str(row["key_id"]), "status": "vault_recovered"}


async def list_active_recipient_keys() -> list[dict]:
    """Public halves of every active investigator recipient key.

    Reporters fetch this before sealing a report, verify each root signature
    locally, and wrap the case DEK to each key. No private material is
    returned.
    """
    pool = await get_pool()
    async with pool.acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT rk.key_id, rk.investigator_id, rk.mlkem_public_key, rk.mldsa_public_key,
                   rk.x25519_public_key, rk.root_signature, rk.algorithm, rk.created_at
            FROM recipient_keys rk
            JOIN investigators i ON i.investigator_id = rk.investigator_id
            WHERE rk.active AND i.active AND (i.expires_at IS NULL OR i.expires_at > now())
            ORDER BY rk.created_at ASC
            """
        )
    return [
        {
            "key_id": str(row["key_id"]),
            "investigator_id": str(row["investigator_id"]),
            "mlkem_public_key": bytes(row["mlkem_public_key"]).hex(),
            "mldsa_public_key": bytes(row["mldsa_public_key"]).hex(),
            "x25519_public_key": bytes(row["x25519_public_key"]).hex(),
            "root_signature": bytes(row["root_signature"]).hex(),
            "algorithm": row["algorithm"],
            "created_at": row["created_at"].isoformat(),
        }
        for row in rows
    ]


def key_fingerprint(mlkem_pub_hex: str) -> str:
    return hashlib.sha256(bytes.fromhex(mlkem_pub_hex)).hexdigest()[:16]
