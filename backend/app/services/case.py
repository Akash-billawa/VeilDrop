from __future__ import annotations

import hashlib
import logging
import secrets
from datetime import UTC, datetime, timedelta

import asyncpg

from ..database import get_pool, require_row
from .audit import record as audit_record

logger = logging.getLogger(__name__)


def generate_case_id() -> str:
    raw = hashlib.sha256(secrets.token_bytes(32)).hexdigest()[:12]
    return f"VEIL-{raw.upper()}"


async def create_case(
    ciphertext: bytes,
    nonce: bytes,
    tag: bytes,
    aad: bytes,
    wrapped_dek: bytes,
    envelope_algorithm: str,
    crypto_version: int = 1,
    reporter_meta: dict | None = None,
    ttl_days: int | None = None,
    burn_after_read: bool = False,
    reporter_proof_hash: bytes | None = None,
    recipient_envelopes: list[dict] | None = None,
) -> dict:
    from ..config import get_settings

    settings = get_settings()
    pool = await get_pool()

    if ttl_days is None:
        ttl_days = settings.default_case_ttl_days
    if ttl_days < 1:
        raise ValueError("Retention must be at least 1 day")
    ttl_days = min(ttl_days, settings.max_case_ttl_days)

    case_id = generate_case_id()
    now = datetime.now(UTC)
    expires_at = now + timedelta(days=ttl_days)
    recipient_id = f"reporter-{case_id}"

    async with pool.acquire() as conn, conn.transaction():
        await conn.execute(
            """
            INSERT INTO cases (
                case_id, status, reporter_meta, created_at, expires_at, crypto_version, reporter_proof_hash
            )
            VALUES ($1, 'open', $2::JSONB, $3, $4, $5, $6)
            """,
            case_id,
            reporter_meta if reporter_meta else None,
            now,
            expires_at,
            crypto_version,
            reporter_proof_hash,
        )
        await conn.execute(
            """
            INSERT INTO encrypted_messages
                (case_id, sender_type, ciphertext, nonce, tag, aad, crypto_version, burn_after_read)
            VALUES ($1, 'reporter', $2, $3, $4, $5, $6, $7)
            """,
            case_id,
            ciphertext,
            nonce,
            tag,
            aad,
            crypto_version,
            burn_after_read,
        )
        await conn.execute(
            """
            INSERT INTO case_envelopes (case_id, recipient_id, recipient_type, wrapped_dek, key_version, algorithm)
            VALUES ($1, $2, 'reporter', $3, 1, $4)
            """,
            case_id,
            recipient_id,
            wrapped_dek,
            envelope_algorithm,
        )
        for item in recipient_envelopes or []:
            await conn.execute(
                """
                INSERT INTO case_envelopes (case_id, recipient_id, recipient_type, wrapped_dek, key_version, algorithm)
                VALUES ($1, $2, 'investigator', $3, 1, $4)
                """,
                case_id,
                item["investigator_id"],
                item["wrapped_dek"],
                item["algorithm"],
            )

    await audit_record("case_created", severity="info", case_id=case_id, details={"ttl_days": ttl_days})
    logger.info("Case created: %s", case_id)

    return {
        "case_id": case_id,
        "recipient_id": recipient_id,
        "created_at": now.isoformat(),
        "expires_at": expires_at.isoformat(),
    }


async def get_case(case_id: str) -> dict | None:
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            "SELECT case_id, status, reporter_meta, created_at, expires_at, "
            "closed_at, crypto_version, reporter_proof_hash FROM cases WHERE case_id = $1",
            case_id,
        )
    if not row:
        return None
    data = dict(row)
    expires = data.get("expires_at")
    if data["status"] not in ("expired", "closed") and expires is not None and expires <= datetime.now(UTC):
        # Lazy expiry: do not wait for a restart or the sweeper to deny access.
        try:
            await expire_case(case_id)
        except Exception:
            logger.warning("Lazy expiry failed for %s", case_id)
        data["status"] = "expired"
        if data.get("closed_at") is None:
            data["closed_at"] = datetime.now(UTC)
    return data


async def expire_case(case_id: str) -> bool:
    pool = await get_pool()
    async with pool.acquire() as conn, conn.transaction():
        r = await conn.execute(
            "UPDATE cases SET status = 'expired', closed_at = now() "
            "WHERE case_id = $1 AND status NOT IN ('expired','closed')",
            case_id,
        )
        if r == "UPDATE 0":
            return False
        await conn.execute(
            "UPDATE case_envelopes SET revoked_at = now() WHERE case_id = $1 AND revoked_at IS NULL",
            case_id,
        )
    await audit_record("case_expired", severity="info", case_id=case_id)
    return True


async def expire_stale_cases() -> int:
    pool = await get_pool()
    async with pool.acquire() as conn, conn.transaction():
        rows = await conn.fetch(
            """
            UPDATE cases SET status = 'expired', closed_at = now()
            WHERE expires_at < now() AND status NOT IN ('expired','closed')
            RETURNING case_id
            """,
        )
        if rows:
            ids = [r["case_id"] for r in rows]
            await conn.execute(
                "UPDATE case_envelopes SET revoked_at = now() WHERE case_id = ANY($1::text[]) AND revoked_at IS NULL",
                ids,
            )
        return len(rows)


async def assign_case(
    case_id: str,
    investigator_id: str,
    permission: str = "read",
    actor_id: str | None = None,
) -> dict:
    pool = await get_pool()
    async with pool.acquire() as conn:
        try:
            async with conn.transaction():
                existing = await conn.fetchval(
                    "SELECT 1 FROM case_assignments "
                    "WHERE case_id = $1 AND investigator_id = $2 AND revoked_at IS NULL LIMIT 1",
                    case_id,
                    investigator_id,
                )
                if existing:
                    raise ValueError("Assignment already exists")
                # A revoked row still holds the (case_id, investigator_id, permission)
                # unique slot, so clear stale revoked rows before re-assigning.
                await conn.execute(
                    "DELETE FROM case_assignments "
                    "WHERE case_id = $1 AND investigator_id = $2 AND revoked_at IS NOT NULL",
                    case_id,
                    investigator_id,
                )
                row = require_row(
                    await conn.fetchrow(
                        """
                        INSERT INTO case_assignments (case_id, investigator_id, permission)
                        VALUES ($1, $2, $3)
                        RETURNING assignment_id, assigned_at
                        """,
                        case_id,
                        investigator_id,
                        permission,
                    ),
                    "insert case assignment",
                )
        except asyncpg.ForeignKeyViolationError:
            raise ValueError("Case or investigator not found") from None
        except asyncpg.UniqueViolationError:
            raise ValueError("Assignment already exists") from None
    details: dict = {"permission": permission}
    if actor_id:
        details["actor_id"] = actor_id
    await audit_record(
        "case_assigned",
        severity="info",
        case_id=case_id,
        investigator_id=investigator_id,
        details=details,
    )
    return {"assignment_id": str(row["assignment_id"]), "assigned_at": row["assigned_at"].isoformat()}


async def list_assignable_investigators(case_id: str | None = None) -> list[dict]:
    """Active, non-demo accounts an admin can assign; safe columns only.

    has_pq_key        - an active recipient (post-quantum) key is registered.
    has_case_envelope - the case already has a sealed investigator envelope for
                        this account (evaluated only when case_id is given).
    """
    pool = await get_pool()
    async with pool.acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT i.investigator_id, i.username, i.display_name, i.role,
                   i.active, i.is_demo,
                   EXISTS (
                       SELECT 1 FROM recipient_keys rk
                       WHERE rk.investigator_id = i.investigator_id AND rk.active
                   ) AS has_pq_key,
                   CASE WHEN $1::text IS NULL THEN false ELSE EXISTS (
                       SELECT 1 FROM case_envelopes ce
                       WHERE ce.case_id = $1
                         AND ce.recipient_id = i.investigator_id::text
                         AND ce.recipient_type = 'investigator'
                         AND ce.revoked_at IS NULL
                   ) END AS has_case_envelope
            FROM investigators i
            WHERE i.active = true AND i.is_demo = false AND (i.expires_at IS NULL OR i.expires_at > now())
            ORDER BY i.username ASC
            """,
            case_id,
        )
        return [dict(r) for r in rows]


async def list_case_assignments(case_id: str) -> list[dict]:
    pool = await get_pool()
    async with pool.acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT ca.assignment_id, ca.investigator_id, ca.permission, ca.assigned_at,
                   i.username, i.display_name, i.role,
                   EXISTS (
                       SELECT 1 FROM case_envelopes ce
                       WHERE ce.case_id = ca.case_id
                         AND ce.recipient_id = ca.investigator_id::text
                         AND ce.recipient_type = 'investigator'
                         AND ce.revoked_at IS NULL
                   ) AS has_case_envelope
            FROM case_assignments ca
            JOIN investigators i ON i.investigator_id = ca.investigator_id
            WHERE ca.case_id = $1 AND ca.revoked_at IS NULL
            ORDER BY ca.assigned_at ASC
            """,
            case_id,
        )
        return [dict(r) for r in rows]


async def unassign_case(case_id: str, investigator_id: str, actor_id: str | None = None) -> int:
    """Revoke every active assignment for (case, investigator). Returns rows revoked.

    The sealed envelope stays on file; access is gated by active assignments
    (check_access and the RLS policies), so a later re-assignment restores it.
    """
    pool = await get_pool()
    async with pool.acquire() as conn:
        rows = await conn.fetch(
            """
            UPDATE case_assignments SET revoked_at = now()
            WHERE case_id = $1 AND investigator_id = $2 AND revoked_at IS NULL
            RETURNING assignment_id
            """,
            case_id,
            investigator_id,
        )
    if not rows:
        return 0
    details: dict = {"revoked": len(rows)}
    if actor_id:
        details["actor_id"] = actor_id
    await audit_record(
        "case_unassigned",
        severity="info",
        case_id=case_id,
        investigator_id=investigator_id,
        details=details,
    )
    return len(rows)


async def get_assigned_cases(investigator_id: str) -> list[dict]:
    pool = await get_pool()
    async with pool.acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT ca.case_id, ca.permission, ca.assigned_at,
                   CASE WHEN c.status NOT IN ('expired','closed')
                             AND c.expires_at IS NOT NULL
                             AND c.expires_at <= now()
                        THEN 'expired' ELSE c.status END AS status,
                   c.created_at, c.expires_at,
                   c.reporter_meta, c.crypto_version,
                   env.algorithm AS env_algorithm, env.key_version AS env_key_version
            FROM case_assignments ca
            JOIN cases c ON ca.case_id = c.case_id
            LEFT JOIN LATERAL (
                SELECT ce.algorithm, ce.key_version
                FROM case_envelopes ce
                WHERE ce.case_id = c.case_id
                  AND ce.recipient_id = $1::text
                  AND ce.recipient_type = 'investigator'
                  AND ce.revoked_at IS NULL
                ORDER BY ce.created_at DESC
                LIMIT 1
            ) env ON true
            WHERE ca.investigator_id = $1::uuid AND ca.revoked_at IS NULL
            ORDER BY ca.assigned_at DESC
            """,
            investigator_id,
        )
        return [dict(r) for r in rows]


async def list_all_cases(investigator_id: str | None = None) -> list[dict]:
    pool = await get_pool()
    async with pool.acquire() as conn:
        if investigator_id:
            rows = await conn.fetch(
                """
                SELECT c.case_id,
                       CASE WHEN c.status NOT IN ('expired','closed')
                                 AND c.expires_at IS NOT NULL
                                 AND c.expires_at <= now()
                            THEN 'expired' ELSE c.status END AS status,
                       c.created_at, c.expires_at,
                       c.reporter_meta, c.crypto_version,
                       ca.permission, ca.assigned_at,
                       CASE WHEN ca.case_id IS NULL THEN false ELSE true END AS is_assigned,
                       (SELECT count(*) FROM case_assignments ca2
                        WHERE ca2.case_id = c.case_id
                          AND ca2.revoked_at IS NULL)::int AS assignment_count,
                       env.algorithm AS env_algorithm, env.key_version AS env_key_version,
                       EXISTS (
                           SELECT 1 FROM case_envelopes ce
                           WHERE ce.case_id = c.case_id
                             AND ce.recipient_type = 'investigator'
                             AND ce.revoked_at IS NULL
                       ) AS env_any
                FROM cases c
                LEFT JOIN case_assignments ca
                  ON ca.case_id = c.case_id AND ca.investigator_id = $1::uuid AND ca.revoked_at IS NULL
                LEFT JOIN LATERAL (
                    SELECT ce.algorithm, ce.key_version
                    FROM case_envelopes ce
                    WHERE ce.case_id = c.case_id
                      AND ce.recipient_id = $1::text
                      AND ce.recipient_type = 'investigator'
                      AND ce.revoked_at IS NULL
                    ORDER BY ce.created_at DESC
                    LIMIT 1
                ) env ON true
                ORDER BY c.created_at DESC
                """,
                investigator_id,
            )
        else:
            rows = await conn.fetch(
                """
                SELECT c.case_id,
                       CASE WHEN c.status NOT IN ('expired','closed')
                                 AND c.expires_at IS NOT NULL
                                 AND c.expires_at <= now()
                            THEN 'expired' ELSE c.status END AS status,
                       c.created_at, c.expires_at,
                       c.reporter_meta, c.crypto_version,
                       NULL::text AS permission, NULL::timestamptz AS assigned_at,
                       false AS is_assigned,
                       (SELECT count(*) FROM case_assignments ca
                        WHERE ca.case_id = c.case_id
                          AND ca.revoked_at IS NULL)::int AS assignment_count,
                       NULL::text AS env_algorithm, NULL::integer AS env_key_version,
                       false AS env_any
                FROM cases c
                ORDER BY c.created_at DESC
                """
            )
        return [dict(r) for r in rows]


async def check_access(case_id: str, investigator_id: str) -> str | None:
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            SELECT permission FROM case_assignments
            WHERE case_id = $1 AND investigator_id = $2 AND revoked_at IS NULL
            """,
            case_id,
            investigator_id,
        )
        return row["permission"] if row else None


async def set_case_status(case_id: str, status: str) -> bool:
    pool = await get_pool()
    async with pool.acquire() as conn:
        r = await conn.execute(
            "UPDATE cases SET status = $1, "
            "closed_at = CASE WHEN $1 IN ('closed','expired') THEN now() ELSE closed_at END "
            "WHERE case_id = $2",
            status,
            case_id,
        )
        return r != "UPDATE 0"
