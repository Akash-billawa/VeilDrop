"""Single-use registration invites.

An admin mints an invite; the raw token is returned to the admin once and
never stored. The table keeps only its SHA-256. Redeeming an invite is one
atomic UPDATE inside the caller's transaction, so two concurrent sign-ups
with the same token cannot both succeed.

Invite roles are limited to investigator and senior_investigator. A
security_admin is never minted by a self-service invite.
"""

from __future__ import annotations

import hashlib
import secrets
from datetime import UTC, datetime, timedelta

from ..database import get_pool, require_row

INVITE_ROLES = ("investigator", "senior_investigator")
ACCOUNT_ACCESS_HOURS = {"24h": 24, "7d": 168, "30d": 720}
ACCOUNT_ACCESS_OPTIONS = ("none", "24h", "7d", "30d", "custom")
TOKEN_BYTES = 32
DEFAULT_EXPIRY_HOURS = 24
MAX_EXPIRY_HOURS = 168  # 7 days


def hash_token(token: str) -> bytes:
    return hashlib.sha256(token.encode("utf-8")).digest()


class InviteNotRedeemable(Exception):
    """The token is unknown, expired, revoked, or already used."""


async def create_invite(
    created_by: str,
    role: str,
    expires_hours: int = DEFAULT_EXPIRY_HOURS,
    account_access: str = "none",
    account_access_until: datetime | None = None,
) -> dict:
    """Mint one invite. Returns the raw token exactly once."""
    if role not in INVITE_ROLES:
        raise ValueError("invite role must be investigator or senior_investigator")
    if not 1 <= expires_hours <= MAX_EXPIRY_HOURS:
        raise ValueError(f"invite expiry must be between 1 and {MAX_EXPIRY_HOURS} hours")
    if account_access not in ACCOUNT_ACCESS_OPTIONS:
        raise ValueError(f"account access must be one of {', '.join(ACCOUNT_ACCESS_OPTIONS)}")
    hours: int | None = None
    until: datetime | None = None
    if account_access == "none":
        hours = None
        until = None
    elif account_access in ACCOUNT_ACCESS_HOURS:
        if account_access_until is not None:
            raise ValueError("account_access_until is only valid when account_access is custom")
        hours = ACCOUNT_ACCESS_HOURS[account_access]
    else:
        if account_access_until is None:
            raise ValueError("account_access_until is required when account_access is custom")
        if account_access_until.tzinfo is None or account_access_until.utcoffset() is None:
            raise ValueError("account_access_until must include a timezone offset")
        if account_access_until <= datetime.now(UTC):
            raise ValueError("account_access_until must be in the future")
        until = account_access_until
    token = secrets.token_urlsafe(TOKEN_BYTES)
    expires_at = datetime.now(UTC) + timedelta(hours=expires_hours)
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = require_row(
            await conn.fetchrow(
                """
                INSERT INTO registration_invites
                    (token_hash, role, created_by, expires_at, account_access_hours, account_access_until)
                VALUES ($1, $2, $3, $4, $5, $6)
                RETURNING invite_id, created_at, expires_at, account_access_hours, account_access_until
                """,
                hash_token(token),
                role,
                created_by,
                expires_at,
                hours,
                until,
            ),
            "insert registration invite",
        )
    return {
        "invite_id": str(row["invite_id"]),
        "token": token,
        "role": role,
        "expires_at": row["expires_at"].isoformat(),
        "created_at": row["created_at"].isoformat(),
        "account_access": account_access,
        "account_access_hours": row["account_access_hours"],
        "account_access_until": row["account_access_until"].isoformat() if row["account_access_until"] else None,
    }


async def list_invites() -> list[dict]:
    """Invite metadata only. The token and its hash never leave the server."""
    pool = await get_pool()
    async with pool.acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT ri.invite_id, ri.role, ri.created_by, ri.expires_at, ri.used_at, ri.used_by,
                   u.username AS used_by_username, ri.revoked_at, ri.created_at,
                   ri.account_access_hours, ri.account_access_until,
                   CASE
                       WHEN ri.revoked_at IS NOT NULL THEN 'revoked'
                       WHEN ri.used_at IS NOT NULL THEN 'used'
                       WHEN ri.expires_at <= now() THEN 'expired'
                       ELSE 'active'
                   END AS status
            FROM registration_invites ri
            LEFT JOIN investigators u ON u.investigator_id = ri.used_by
            ORDER BY ri.created_at DESC
            LIMIT 200
            """
        )
    return [
        {
            "invite_id": str(row["invite_id"]),
            "role": row["role"],
            "status": row["status"],
            "created_by": str(row["created_by"]),
            "used_by": str(row["used_by"]) if row["used_by"] else None,
            "used_by_username": row["used_by_username"],
            "account_access_hours": row["account_access_hours"],
            "account_access_until": row["account_access_until"].isoformat() if row["account_access_until"] else None,
            "created_at": row["created_at"].isoformat(),
            "expires_at": row["expires_at"].isoformat(),
            "used_at": row["used_at"].isoformat() if row["used_at"] else None,
            "revoked_at": row["revoked_at"].isoformat() if row["revoked_at"] else None,
        }
        for row in rows
    ]


async def revoke_invite(invite_id: str) -> bool:
    """Revoke an unused invite. A used or already revoked invite is left alone."""
    pool = await get_pool()
    async with pool.acquire() as conn:
        result = await conn.execute(
            """
            UPDATE registration_invites SET revoked_at = now()
            WHERE invite_id = $1 AND used_at IS NULL AND revoked_at IS NULL
            """,
            invite_id,
        )
    return result != "UPDATE 0"


async def claim_invite(conn, token: str) -> dict:
    """Consume an invite inside the caller's transaction.

    The UPDATE takes a row lock and only matches an open invite, so the second
    caller of the same token sees no row. Callers must run this in the same
    transaction as the investigator insert.
    """
    row = await conn.fetchrow(
        """
        UPDATE registration_invites
           SET used_at = now()
         WHERE token_hash = $1
           AND used_at IS NULL
           AND revoked_at IS NULL
           AND expires_at > now()
        RETURNING invite_id, role, account_access_hours, account_access_until
        """,
        hash_token(token),
    )
    if row is None:
        raise InviteNotRedeemable("This invite is not valid, has expired, or was already used.")
    return {
        "invite_id": str(row["invite_id"]),
        "role": str(row["role"]),
        "account_access_hours": row["account_access_hours"],
        "account_access_until": row["account_access_until"],
    }
