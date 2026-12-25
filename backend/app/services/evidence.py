from __future__ import annotations

import contextlib
import hashlib
import logging
import os

import aiofiles

from ..config import get_settings
from ..database import get_pool, require_row
from ..validation import json_is_storable

logger = logging.getLogger(__name__)

SIZE_BUCKETS = (1024, 4096, 16384, 65536, 262144, 1048576)
LARGE_BUCKET_STEP = 262144
# Chunked client envelopes add a small fixed framing per 64 KiB chunk.
CRYPTO_CHUNK_SIZE = 65536
CRYPTO_CHUNK_OVERHEAD = 32
CRYPTO_HEADER_OVERHEAD = 12
BUCKET_CONTENT_TYPE = "application/octet-stream"


def max_encrypted_size(limit: int) -> int:
    """Largest encrypted blob for a file whose padded plaintext is <= limit."""
    if limit <= 0:
        return limit
    chunks = max(1, (limit + CRYPTO_CHUNK_SIZE - 1) // CRYPTO_CHUNK_SIZE)
    return limit + CRYPTO_HEADER_OVERHEAD + chunks * CRYPTO_CHUNK_OVERHEAD


def size_bucket(n: int) -> int:
    """Round a client-claimed size up to the next padded bucket.

    The vault stores bucket sizes only, never a true file size: for v3/v4
    evidence the browser already sends the bucket, and for legacy uploads
    this normalisation keeps the column bucket-shaped either way.
    """
    if n <= 0:
        return SIZE_BUCKETS[0]
    for bucket in SIZE_BUCKETS:
        if n <= bucket:
            return bucket
    return ((n + LARGE_BUCKET_STEP - 1) // LARGE_BUCKET_STEP) * LARGE_BUCKET_STEP


async def store(
    case_id: str,
    encrypted_data: bytes,
    crypto_metadata: dict,
    original_size: int,
    content_type: str | None = None,
) -> dict:
    settings = get_settings()
    pool = await get_pool()

    if not isinstance(crypto_metadata, dict):
        raise ValueError("crypto_metadata must be a JSON object")
    if not json_is_storable(crypto_metadata):
        raise ValueError("crypto_metadata contains invalid text")
    upload_limit = settings.effective_max_upload_size
    if len(encrypted_data) > max_encrypted_size(upload_limit):
        raise ValueError(f"Evidence exceeds maximum size of {upload_limit} bytes")
    if original_size < 0 or original_size > upload_limit:
        raise ValueError(f"original_size is out of range (maximum {upload_limit} bytes)")

    content_hash = hashlib.sha256(encrypted_data).hexdigest()
    object_key = f"{content_hash}.enc"
    case_dir = os.path.join(settings.upload_dir, case_id)
    filepath = os.path.join(case_dir, object_key)
    file_existed = os.path.exists(filepath)

    encrypted_size = len(encrypted_data)
    stored_size = size_bucket(original_size)
    created_file = False

    try:
        async with pool.acquire() as conn, conn.transaction():
            # Serialize the per-case file count so parallel uploads cannot exceed
            # max_files_per_case.
            await conn.execute("SELECT pg_advisory_xact_lock(hashtext($1))", case_id)
            if settings.evidence_storage == "db":
                # The total cap is global, so serialize it too. Fixed lock
                # order (per-case first, then the global key) prevents deadlock.
                await conn.execute("SELECT pg_advisory_xact_lock(hashtext('veildrop-evidence-total'))")
                total = await conn.fetchval("SELECT COALESCE(SUM(encrypted_size), 0) FROM encrypted_evidence")
                if total + len(encrypted_data) > settings.evidence_db_total_cap_bytes:
                    raise ValueError("Evidence storage is full: total cap reached")
            count = await conn.fetchval(
                "SELECT COUNT(*) FROM encrypted_evidence WHERE case_id = $1",
                case_id,
            )
            # Check the limit before touching the disk: an upload over the
            # limit must not leave an orphan file behind.
            if count >= settings.max_files_per_case:
                raise ValueError(f"Case already has maximum of {settings.max_files_per_case} files")
            row = require_row(
                await conn.fetchrow(
                    """
                    INSERT INTO encrypted_evidence
                        (case_id, object_key, crypto_metadata, original_size, encrypted_size, content_type)
                    VALUES ($1, $2, $3::JSONB, $4, $5, $6)
                    RETURNING evidence_id, created_at
                    """,
                    case_id,
                    object_key,
                    crypto_metadata,
                    stored_size,
                    encrypted_size,
                    BUCKET_CONTENT_TYPE,
                ),
                "insert evidence",
            )
            if settings.evidence_storage == "db":
                await conn.execute(
                    "INSERT INTO evidence_blobs (evidence_id, data) VALUES ($1, $2)",
                    row["evidence_id"],
                    encrypted_data,
                )
            else:
                os.makedirs(case_dir, exist_ok=True)
                created_file = not file_existed
                async with aiofiles.open(filepath, "wb") as f:
                    await f.write(encrypted_data)
    except BaseException:
        if created_file:
            with contextlib.suppress(OSError):
                os.remove(filepath)
        raise

    return {
        "evidence_id": str(row["evidence_id"]),
        "object_key": object_key,
        "encrypted_size": encrypted_size,
        "created_at": row["created_at"].isoformat(),
    }


async def list_for_case(case_id: str) -> list[dict]:
    pool = await get_pool()
    async with pool.acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT e.evidence_id, e.object_key, e.crypto_metadata, e.original_size,
                   e.encrypted_size, e.content_type, e.created_at,
                   EXISTS (SELECT 1 FROM evidence_blobs b WHERE b.evidence_id = e.evidence_id) AS blob_present
            FROM encrypted_evidence e
            WHERE e.case_id = $1
            ORDER BY e.created_at ASC
            """,
            case_id,
        )
    settings = get_settings()
    out: list[dict] = []
    for r in rows:
        item = dict(r)
        filepath = os.path.join(settings.upload_dir, case_id, item["object_key"])
        item["available"] = bool(item.pop("blob_present")) or os.path.exists(filepath)
        out.append(item)
    return out


async def read_file(evidence_row: dict, case_id: str) -> bytes | None:
    """Return the stored ciphertext for an evidence row, or None if it is gone.

    The db blob is read first; a disk-mode row (or a deployment that switched
    disk -> db) falls back to the file path, so both storage generations stay
    readable. The caller passes the row from list_for_case().
    """
    pool = await get_pool()
    async with pool.acquire() as conn:
        data = await conn.fetchval(
            "SELECT data FROM evidence_blobs WHERE evidence_id = $1",
            evidence_row["evidence_id"],
        )
    if data is not None:
        return bytes(data)
    settings = get_settings()
    filepath = os.path.join(settings.upload_dir, case_id, evidence_row["object_key"])
    if not os.path.exists(filepath):
        return None
    async with aiofiles.open(filepath, "rb") as f:
        return await f.read()
