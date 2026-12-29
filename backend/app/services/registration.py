"""Invite-gated account registration.

One transaction does all of it: claim the invite (row lock), insert the
investigator, sign and insert the recipient key. A failure at any point rolls
the invite back to unused, so a failed sign-up does not burn a token.

Nothing here ever sees a private key. The browser sends public keys plus two
ciphertext blobs: the primary vault (wrapped with a key derived from the vault
passphrase) and the recovery vault (wrapped with the offline recovery key).
"""

from __future__ import annotations

import json
import logging
import re
from collections.abc import Set as AbstractSet
from datetime import UTC, datetime, timedelta

import asyncpg

from ..config import get_settings
from ..database import get_pool, require_row
from . import invites as invite_svc
from . import recipient_keys as rk_svc
from .auth import hash_password

logger = logging.getLogger(__name__)

USERNAME_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{2,63}$")
MIN_PASSWORD_LENGTH = 12
MAX_WRAPPED_BYTES = 4096


class RegistrationClosed(Exception):
    """Self-service registration is disabled on this deployment."""


class RegistrationInvalid(Exception):
    """A field, the invite, or a wrapped blob is not acceptable."""


class HandleTaken(RegistrationInvalid):
    """The requested handle already exists."""


def validate_username(username: str) -> str:
    name = (username or "").strip()
    if not USERNAME_RE.match(name):
        raise RegistrationInvalid("Handle must be 3 to 64 characters: letters, digits, dot, dash or underscore.")
    return name


def validate_password(password: str) -> str:
    if len(password or "") < MIN_PASSWORD_LENGTH:
        raise RegistrationInvalid(f"Password must be at least {MIN_PASSWORD_LENGTH} characters.")
    if len(password) > 1024:
        raise RegistrationInvalid("Password is too long.")
    return password


def _check_blob(blob: bytes, what: str) -> bytes:
    if not blob:
        raise RegistrationInvalid(f"{what} is missing.")
    if len(blob) > MAX_WRAPPED_BYTES:
        raise RegistrationInvalid(f"{what} is too large.")
    return blob


def _check_meta(meta: dict | None, allowed: AbstractSet[str], what: str) -> dict:
    if meta is None:
        return {}
    if not isinstance(meta, dict):
        raise RegistrationInvalid(f"{what} must be an object.")
    unknown = set(meta) - allowed
    if unknown:
        raise RegistrationInvalid(f"{what} has unknown fields.")
    if len(json.dumps(meta)) > 2048:
        raise RegistrationInvalid(f"{what} is too large.")
    return meta


async def register_account(
    *,
    username: str,
    password: str,
    invite_token: str | None,
    mlkem_pub: bytes,
    mldsa_pub: bytes,
    x25519_pub: bytes,
    wrapped_private_key: bytes,
    vault_wrap_meta: dict | None,
    recovery_wrapped_key: bytes,
    recovery_wrap_meta: dict | None,
) -> dict:
    mode = get_settings().registration_mode
    if mode == "closed":
        raise RegistrationClosed("Registration is closed on this deployment.")

    username = validate_username(username)
    validate_password(password)
    rk_svc.validate_key_material(mlkem_pub, mldsa_pub, x25519_pub)
    _check_blob(wrapped_private_key, "Primary key vault")
    _check_blob(recovery_wrapped_key, "Recovery key vault")
    vault_meta = rk_svc.validate_vault_meta(_check_meta(vault_wrap_meta, rk_svc.VAULT_META_FIELDS, "Vault metadata"))
    recovery_meta = rk_svc.validate_recovery_meta(
        _check_meta(recovery_wrap_meta, rk_svc.RECOVERY_META_FIELDS, "Recovery metadata")
    )

    pw_hash = hash_password(password)
    pool = await get_pool()
    try:
        async with pool.acquire() as conn, conn.transaction():
            case_taken = await conn.fetchval(
                "SELECT 1 FROM investigators WHERE lower(username) = lower($1) LIMIT 1",
                username,
            )
            if case_taken:
                raise HandleTaken("That handle is already taken.")
            role = "investigator"
            invite = None
            account_expires_at: datetime | None = None
            if mode == "invite":
                invite = await invite_svc.claim_invite(conn, invite_token or "")
                role = invite["role"]
                hours = invite.get("account_access_hours")
                until = invite.get("account_access_until")
                if hours is not None:
                    account_expires_at = datetime.now(UTC) + timedelta(hours=int(hours))
                elif until is not None:
                    if until <= datetime.now(UTC):
                        raise RegistrationInvalid("The account access period for this invite has already passed.")
                    account_expires_at = until
            row = require_row(
                await conn.fetchrow(
                    """
                    INSERT INTO investigators (username, display_name, password_hash, role, expires_at)
                    VALUES ($1, $2, $3, $4, $5)
                    RETURNING investigator_id
                    """,
                    username,
                    username,
                    pw_hash,
                    role,
                    account_expires_at,
                ),
                "insert investigator",
            )
            investigator_id = str(row["investigator_id"])
            signature = rk_svc.sign_recipient_key(
                investigator_id, mlkem_pub, mldsa_pub, x25519_pub, rk_svc.ALGORITHM_V2
            )
            await conn.execute(
                """
                INSERT INTO recipient_keys
                    (investigator_id, mlkem_public_key, mldsa_public_key, x25519_public_key,
                     wrapped_private_key, root_signature, algorithm,
                     vault_wrap_meta, recovery_wrapped_key, recovery_wrap_meta)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                """,
                investigator_id,
                mlkem_pub,
                mldsa_pub,
                x25519_pub,
                wrapped_private_key,
                signature,
                rk_svc.ALGORITHM_V2,
                vault_meta,
                recovery_wrapped_key,
                recovery_meta,
            )
            if invite is not None:
                await conn.execute(
                    "UPDATE registration_invites SET used_by = $1 WHERE invite_id = $2",
                    investigator_id,
                    invite["invite_id"],
                )
    except asyncpg.UniqueViolationError:
        raise HandleTaken("That handle is already taken.") from None
    except invite_svc.InviteNotRedeemable as e:
        raise RegistrationInvalid(str(e)) from None

    return {
        "investigator_id": investigator_id,
        "username": username,
        "role": role,
        "is_demo": False,
        "algorithm": rk_svc.ALGORITHM_V2,
    }
