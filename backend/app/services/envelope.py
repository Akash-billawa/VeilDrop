from __future__ import annotations

import logging

import asyncpg

from ..database import get_pool, require_row
from ..validation import is_storable_text, parse_json_bounded

logger = logging.getLogger(__name__)

ENVELOPE_KEYS = {
    "version",
    "suite_id",
    "wrapped_key",
    "nonce",
    "tag",
    "ciphertext",
    "aad",
    "crypto_version",
}
ENVELOPE_VERSIONS = {1, 2, 3}
SUPPORTED_CRYPTO_VERSIONS = frozenset({1, 2, 3})
MAX_SUITE_ID_LENGTH = 128
MAX_CIPHERTEXT_BYTES = 1_048_576
MAX_WRAPPED_KEY_BYTES = 16_384
MAX_NONCE_BYTES = 256
MAX_TAG_BYTES = 64
MAX_AAD_BYTES = 65_536
# Enough for every bounded field in hex plus JSON syntax.
MAX_ENVELOPE_JSON_CHARS = 2_500_000


def _hex_field(obj: dict, name: str, max_bytes: int) -> bytes:
    raw = obj.get(name, "")
    if raw is None or raw == "":
        return b""
    if not isinstance(raw, str):
        raise ValueError("invalid hex in envelope")
    raw = raw.strip()
    if len(raw) > max_bytes * 2:
        raise ValueError(f"{name} is too large")
    try:
        return bytes.fromhex(raw)
    except ValueError:
        raise ValueError("invalid hex in envelope") from None


def parse_versioned_envelope(raw: str | None, *, require_wrapped: bool = False) -> dict | None:
    """Parse the single versioned envelope JSON sent by browsers.

    Returns decoded bytes for the route, or None when no envelope was sent
    (legacy Form fields stay accepted for old clients). Raises ValueError on
    bad shape or bad hex, and the route turns that into HTTP 400.
    """
    if raw is None or raw == "":
        return None
    try:
        obj = parse_json_bounded(raw, MAX_ENVELOPE_JSON_CHARS)
    except ValueError:
        raise ValueError("envelope must be valid JSON") from None
    if not isinstance(obj, dict):
        raise ValueError("envelope must be a JSON object")
    unknown = set(obj) - ENVELOPE_KEYS
    if unknown:
        raise ValueError("unknown envelope fields: " + ", ".join(sorted(unknown)))
    version = obj.get("version")
    if isinstance(version, bool) or not isinstance(version, int) or version not in ENVELOPE_VERSIONS:
        raise ValueError("unsupported envelope version")
    suite_id = obj.get("suite_id")
    if (
        not isinstance(suite_id, str)
        or len(suite_id) > MAX_SUITE_ID_LENGTH
        or not suite_id.startswith("veildrop-")
        or not is_storable_text(suite_id)
    ):
        raise ValueError("invalid suite_id")
    ciphertext = _hex_field(obj, "ciphertext", MAX_CIPHERTEXT_BYTES)
    nonce = _hex_field(obj, "nonce", MAX_NONCE_BYTES)
    tag = _hex_field(obj, "tag", MAX_TAG_BYTES)
    aad = _hex_field(obj, "aad", MAX_AAD_BYTES)
    wrapped = _hex_field(obj, "wrapped_key", MAX_WRAPPED_KEY_BYTES)
    if not ciphertext or not nonce or not tag:
        raise ValueError("envelope is missing required fields")
    if require_wrapped and not wrapped:
        raise ValueError("envelope is missing wrapped_key")
    crypto_version = obj.get("crypto_version", 1)
    if (
        isinstance(crypto_version, bool)
        or not isinstance(crypto_version, int)
        or crypto_version not in SUPPORTED_CRYPTO_VERSIONS
    ):
        raise ValueError("invalid crypto_version")
    return {
        "version": version,
        "suite_id": suite_id,
        "ciphertext": ciphertext,
        "nonce": nonce,
        "tag": tag,
        "aad": aad,
        "wrapped_key": wrapped,
        "crypto_version": crypto_version,
    }


def _legacy_hex(value: str | None, name: str, max_bytes: int) -> bytes:
    if not value:
        return b""
    try:
        raw = bytes.fromhex(value)
    except (ValueError, TypeError):
        raise ValueError(f"invalid hex in {name}") from None
    if len(raw) > max_bytes:
        raise ValueError(f"{name} is too large")
    return raw


def parse_legacy_envelope(
    ciphertext: str | None,
    nonce: str | None,
    tag: str | None,
    aad: str | None = None,
    wrapped_dek: str | None = None,
    *,
    require_wrapped: bool = False,
) -> dict:
    """Parse the legacy Form fields with the same byte bounds as the envelope."""
    if not (ciphertext and nonce and tag):
        raise ValueError("envelope or legacy cryptographic fields are required")
    ct = _legacy_hex(ciphertext, "ciphertext", MAX_CIPHERTEXT_BYTES)
    n = _legacy_hex(nonce, "nonce", MAX_NONCE_BYTES)
    t = _legacy_hex(tag, "tag", MAX_TAG_BYTES)
    ad = _legacy_hex(aad, "aad", MAX_AAD_BYTES)
    wd = _legacy_hex(wrapped_dek, "wrapped_key", MAX_WRAPPED_KEY_BYTES)
    if not ct or not n or not t:
        raise ValueError("envelope is missing required fields")
    if require_wrapped and not wd:
        raise ValueError("envelope is missing wrapped_key")
    return {"ciphertext": ct, "nonce": n, "tag": t, "aad": ad, "wrapped_key": wd}


async def get_for_recipient(case_id: str, recipient_id: str) -> dict | None:
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            SELECT id, wrapped_dek, algorithm, key_version, revoked_at
            FROM case_envelopes
            WHERE case_id = $1 AND recipient_id = $2 AND revoked_at IS NULL
            ORDER BY key_version DESC
            LIMIT 1
            """,
            case_id,
            recipient_id,
        )
        return dict(row) if row else None


async def create_investigator_envelope(
    case_id: str,
    investigator_id: str,
    wrapped_dek: bytes,
    algorithm: str,
) -> dict:
    pool = await get_pool()
    try:
        async with pool.acquire() as conn:
            row = require_row(
                await conn.fetchrow(
                    """
                    INSERT INTO case_envelopes
                        (case_id, recipient_id, recipient_type, wrapped_dek, key_version, algorithm)
                    VALUES ($1, $2, 'investigator', $3, 1, $4)
                    RETURNING id, created_at
                    """,
                    case_id,
                    investigator_id,
                    wrapped_dek,
                    algorithm,
                ),
                "insert investigator envelope",
            )
    except asyncpg.ForeignKeyViolationError:
        raise ValueError("Case or investigator not found") from None
    except asyncpg.UniqueViolationError:
        raise ValueError("Envelope already exists for this recipient") from None
    return {"envelope_id": str(row["id"]), "created_at": row["created_at"].isoformat()}


async def revoke_for_recipient(case_id: str, recipient_id: str) -> bool:
    pool = await get_pool()
    async with pool.acquire() as conn:
        r = await conn.execute(
            "UPDATE case_envelopes SET revoked_at = now() "
            "WHERE case_id = $1 AND recipient_id = $2 AND revoked_at IS NULL",
            case_id,
            recipient_id,
        )
        return r != "UPDATE 0"


async def list_for_case(case_id: str) -> list[dict]:
    pool = await get_pool()
    async with pool.acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT id, recipient_id, recipient_type, algorithm, key_version, created_at, revoked_at
            FROM case_envelopes
            WHERE case_id = $1
            ORDER BY created_at
            """,
            case_id,
        )
        return [dict(r) for r in rows]
