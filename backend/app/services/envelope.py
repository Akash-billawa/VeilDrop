from __future__ import annotations

import json
import logging

from ..database import get_pool, require_row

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


def parse_versioned_envelope(raw: str | None, *, require_wrapped: bool = False) -> dict | None:
    """Parse the single versioned envelope JSON sent by browsers.

    Returns decoded bytes for the route, or None when no envelope was sent
    (legacy Form fields stay accepted for old clients). Raises ValueError on
    bad shape or bad hex, and the route turns that into HTTP 400.
    """
    if raw is None or raw == "":
        return None
    try:
        obj = json.loads(raw)
    except (ValueError, TypeError):
        raise ValueError("envelope must be valid JSON") from None
    if not isinstance(obj, dict):
        raise ValueError("envelope must be a JSON object")
    unknown = set(obj) - ENVELOPE_KEYS
    if unknown:
        raise ValueError("unknown envelope fields: " + ", ".join(sorted(unknown)))
    version = obj.get("version")
    if not isinstance(version, int) or version not in ENVELOPE_VERSIONS:
        raise ValueError("unsupported envelope version")
    suite_id = obj.get("suite_id")
    if not isinstance(suite_id, str) or not suite_id.startswith("veildrop-"):
        raise ValueError("invalid suite_id")
    try:
        ciphertext = bytes.fromhex(str(obj.get("ciphertext", "")))
        nonce = bytes.fromhex(str(obj.get("nonce", "")))
        tag = bytes.fromhex(str(obj.get("tag", "")))
        aad = bytes.fromhex(str(obj.get("aad", "")))
        wrapped = bytes.fromhex(str(obj.get("wrapped_key", ""))) if obj.get("wrapped_key") else b""
    except ValueError:
        raise ValueError("invalid hex in envelope") from None
    if not ciphertext or not nonce or not tag:
        raise ValueError("envelope is missing required fields")
    if require_wrapped and not wrapped:
        raise ValueError("envelope is missing wrapped_key")
    crypto_version = obj.get("crypto_version", 1)
    if not isinstance(crypto_version, int) or crypto_version not in SUPPORTED_CRYPTO_VERSIONS:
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
    async with pool.acquire() as conn:
        row = require_row(
            await conn.fetchrow(
                """
                INSERT INTO case_envelopes (case_id, recipient_id, recipient_type, wrapped_dek, key_version, algorithm)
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
