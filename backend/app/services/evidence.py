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
BUCKET_CONTENT_TYPE = "application/octet-stream"


def size_bucket(n: int) -> int:
    """Round a client-claimed size up to the next padded bucket.

    The vault stores bucket sizes only, never a true file size: for v3
    evidence the browser already sends the bucket, and for legacy uploads
    this normalisation keeps the column bucket-shaped either way.
    """
    if n <= 0:
        return SIZE_BUCKETS[0]
    for bucket in SIZE_BUCKETS:
        if n <= bucket:
            return bucket
    size = SIZE_BUCKETS[-1]
    while size < n:
        size *= 2
    return size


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
    if len(encrypted_data) > settings.max_upload_size:
        raise ValueError(f"Evidence exceeds maximum size of {settings.max_upload_size} bytes")
    if original_size < 0 or original_size > settings.max_upload_size:
        raise ValueError("original_size is out of range")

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
            SELECT evidence_id, object_key, crypto_metadata, original_size, encrypted_size, content_type, created_at
            FROM encrypted_evidence
            WHERE case_id = $1
            ORDER BY created_at ASC
            """,
            case_id,
        )
        return [dict(r) for r in rows]


async def read_file(object_key: str, case_id: str) -> bytes | None:
    from ..config import get_settings

    settings = get_settings()
    filepath = os.path.join(settings.upload_dir, case_id, object_key)
    if not os.path.exists(filepath):
        return None
    async with aiofiles.open(filepath, "rb") as f:
        return await f.read()
