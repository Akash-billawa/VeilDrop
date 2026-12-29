from __future__ import annotations

import logging
import uuid as uuid_module
from datetime import datetime
from typing import Annotated

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field, field_validator

from ..services import auth as auth_svc
from ..services import case as case_svc
from ..services import envelope as env_svc
from ..services import invites as invite_svc
from ..services.audit import record as audit
from ..services.bootstrap import validate_admin_password
from ..validation import is_storable_text
from .investigator import require_role

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/admin", tags=["admin"])

require_admin = require_role("security_admin")

AdminDep = Annotated[dict, Depends(require_admin)]

ROLES = ("investigator", "senior_investigator", "security_admin")
PERMISSIONS = ("read", "write", "admin")  # matches case_assignments CHECK constraint
DEMO_ADMIN_DETAIL = "The shared demo account cannot manage assignments."


def _require_case_id(value: str) -> str:
    if not value or len(value) > 64 or not is_storable_text(value):
        raise HTTPException(status_code=422, detail="Invalid case identifier")
    return value


MAX_WRAPPED_DEK_BYTES = 16_384
MAX_PUBLIC_KEY_BYTES = 16_384
MAX_ALGORITHM_LENGTH = 128


def _require_storable(value: str, name: str) -> str:
    if not is_storable_text(value):
        raise ValueError(f"{name} contains invalid characters")
    return value


def _require_uuid(value: str) -> str:
    try:
        return str(uuid_module.UUID(value))
    except (ValueError, AttributeError):
        raise ValueError("identifier must be a UUID") from None


# Request bodies, not query parameters: query strings land in access logs,
# proxy logs, and browser history. Passwords and key material must not.
class CreateInvestigatorRequest(BaseModel):
    username: str = Field(min_length=1, max_length=128)
    password: str = Field(min_length=16, max_length=1024)
    role: str = Field(default="investigator", max_length=32)
    display_name: str | None = Field(default=None, max_length=256)

    @field_validator("username")
    @classmethod
    def _username_storable(cls, value: str) -> str:
        return _require_storable(value, "username")

    @field_validator("display_name")
    @classmethod
    def _display_name_storable(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return _require_storable(value, "display_name")


class AssignCaseRequest(BaseModel):
    case_id: str = Field(min_length=1, max_length=64)
    investigator_id: str | None = None
    permission: str = Field(default="read", max_length=16)

    @field_validator("case_id")
    @classmethod
    def _case_id_storable(cls, value: str) -> str:
        return _require_storable(value, "case_id")

    @field_validator("investigator_id")
    @classmethod
    def _investigator_id_uuid(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return _require_uuid(value)


class AssignEnvelopeRequest(BaseModel):
    case_id: str = Field(min_length=1, max_length=64)
    investigator_id: str
    wrapped_dek: str = Field(min_length=1, max_length=MAX_WRAPPED_DEK_BYTES * 2)
    algorithm: str = Field(default="hpke-dhkem-x25519-aes256gcm", min_length=1, max_length=MAX_ALGORITHM_LENGTH)

    @field_validator("case_id")
    @classmethod
    def _case_id_storable(cls, value: str) -> str:
        return _require_storable(value, "case_id")

    @field_validator("investigator_id")
    @classmethod
    def _investigator_id_uuid(cls, value: str) -> str:
        return _require_uuid(value)

    @field_validator("algorithm")
    @classmethod
    def _algorithm_storable(cls, value: str) -> str:
        return _require_storable(value, "algorithm")


class CreateInviteRequest(BaseModel):
    role: str = Field(default="investigator", max_length=32)
    expires_hours: int = Field(default=invite_svc.DEFAULT_EXPIRY_HOURS, ge=1, le=invite_svc.MAX_EXPIRY_HOURS)
    account_access: str = Field(default="none", max_length=16)
    account_access_until: datetime | None = None

    @field_validator("account_access_until")
    @classmethod
    def _account_access_until_tz_aware(cls, value: datetime | None) -> datetime | None:
        if value is not None and (value.tzinfo is None or value.utcoffset() is None):
            raise ValueError("account_access_until must include a timezone offset")
        return value


class RegisterKeyRequest(BaseModel):
    public_key: str = Field(min_length=1, max_length=MAX_PUBLIC_KEY_BYTES * 2)
    algorithm: str = Field(min_length=1, max_length=MAX_ALGORITHM_LENGTH)

    @field_validator("algorithm")
    @classmethod
    def _algorithm_storable(cls, value: str) -> str:
        return _require_storable(value, "algorithm")


class UpdateAccountExpiryRequest(BaseModel):
    expires_at: datetime | None

    @field_validator("expires_at")
    @classmethod
    def _expires_at_tz_aware(cls, value: datetime | None) -> datetime | None:
        if value is not None and (value.tzinfo is None or value.utcoffset() is None):
            raise ValueError("expires_at must include a timezone offset")
        return value


def _account_json(row: dict) -> dict:
    return {
        "investigator_id": str(row["investigator_id"]),
        "username": row["username"],
        "display_name": row["display_name"],
        "role": row["role"],
        "active": bool(row["active"]),
        "is_demo": bool(row["is_demo"]),
        "is_owner": auth_svc.is_owner_account(row["username"]),
        "expires_at": row["expires_at"].isoformat() if row["expires_at"] else None,
        "expired": bool(row["expired"]),
        "created_at": row["created_at"].isoformat(),
        "last_login_at": row["last_login_at"].isoformat() if row["last_login_at"] else None,
    }


@router.post("/invites")
async def create_invite(req: CreateInviteRequest, session: AdminDep, response: Response):
    """Mint a single-use invite. The raw token is returned exactly once."""
    if session.get("is_demo"):
        raise HTTPException(status_code=403, detail="The shared demo account cannot create invites.")
    if req.role not in invite_svc.INVITE_ROLES:
        raise HTTPException(status_code=422, detail="Invite role must be investigator or senior_investigator")
    try:
        invite = await invite_svc.create_invite(
            session["investigator_id"],
            req.role,
            req.expires_hours,
            account_access=req.account_access,
            account_access_until=req.account_access_until,
        )
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from None
    # The token must not be cached by a proxy or kept in the browser cache.
    response.headers["Cache-Control"] = "no-store"
    await audit(
        "registration_invite_created",
        severity="info",
        investigator_id=session["investigator_id"],
        details={
            "invite_id": invite["invite_id"],
            "role": invite["role"],
            "account_access": invite["account_access"],
            "account_access_until": invite["account_access_until"],
        },
    )
    return {
        "invite_id": invite["invite_id"],
        "role": invite["role"],
        "expires_at": invite["expires_at"],
        "created_at": invite["created_at"],
        "account_access": invite["account_access"],
        "account_access_hours": invite["account_access_hours"],
        "account_access_until": invite["account_access_until"],
        "token": invite["token"],
        "path": "/#/register?invite=" + invite["token"],
    }


@router.get("/invites")
async def list_invites(session: AdminDep):
    return {"invites": await invite_svc.list_invites()}


@router.delete("/invites/{invite_id}")
async def revoke_invite(invite_id: str, session: AdminDep):
    if session.get("is_demo"):
        raise HTTPException(status_code=403, detail="The shared demo account cannot create invites.")
    try:
        invite_id = _require_uuid(invite_id)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from None
    removed = await invite_svc.revoke_invite(invite_id)
    if not removed:
        raise HTTPException(status_code=404, detail="Invite not found, already used, or already revoked")
    await audit(
        "registration_invite_revoked",
        severity="info",
        investigator_id=session["investigator_id"],
        details={"invite_id": invite_id},
    )
    return {"status": "revoked"}


@router.get("/cases")
async def list_all_cases(session: AdminDep):
    cases = await case_svc.list_all_cases(investigator_id=session["investigator_id"])
    return {
        "cases": [
            {
                "case_id": c["case_id"],
                "status": c["status"],
                "created_at": c["created_at"].isoformat() if c["created_at"] else None,
                "expires_at": c["expires_at"].isoformat() if c["expires_at"] else None,
                "reporter_meta": c["reporter_meta"],
                "crypto_version": c["crypto_version"],
                "permission": c.get("permission"),
                "assigned_at": c["assigned_at"].isoformat() if c.get("assigned_at") else None,
                "is_assigned": c.get("is_assigned", False),
                "assignment_count": c.get("assignment_count", 0),
                "envelope": (
                    {"algorithm": c["env_algorithm"], "key_version": c["env_key_version"]}
                    if c.get("env_algorithm")
                    else None
                ),
                "envelope_known": True,
                "envelope_any": bool(c.get("env_any")),
            }
            for c in cases
        ]
    }


@router.post("/investigators")
async def create_investigator(req: CreateInvestigatorRequest, session: AdminDep):
    if req.role not in ROLES:
        raise HTTPException(status_code=422, detail="Unknown role")
    try:
        validate_admin_password(req.password)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from None
    try:
        result = await auth_svc.create_investigator(
            username=req.username,
            password=req.password,
            role=req.role,
            display_name=req.display_name,
        )
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e)) from e

    await audit(
        "investigator_created",
        severity="info",
        investigator_id=result["investigator_id"],
        details={"username": req.username, "role": req.role},
    )
    return result


@router.post("/assignments")
async def assign_case(req: AssignCaseRequest, session: AdminDep):
    if session.get("is_demo"):
        raise HTTPException(status_code=403, detail=DEMO_ADMIN_DETAIL)
    if req.permission not in PERMISSIONS:
        raise HTTPException(status_code=422, detail="Unknown permission")
    target_id = req.investigator_id or session["investigator_id"]
    target = await auth_svc.get_investigator(target_id)
    if not target:
        raise HTTPException(status_code=409, detail="Case or investigator not found")
    if target.get("is_demo"):
        raise HTTPException(status_code=403, detail="The shared demo account cannot be assigned to cases.")
    if not target.get("active"):
        raise HTTPException(status_code=400, detail="Investigator is not active")
    if auth_svc.account_is_expired(target.get("expires_at")):
        raise HTTPException(status_code=400, detail="Investigator account has expired")
    try:
        result = await case_svc.assign_case(req.case_id, target_id, req.permission, actor_id=session["investigator_id"])
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e)) from e

    # Assignment does not copy the reporter's wrapped key. Investigator
    # envelopes are sealed to the investigator's own recipient public key by
    # the reporter at submission time (or added explicitly through
    # POST /api/v1/admin/envelopes). The server cannot rewrap a key it never
    # sees.
    return result


@router.get("/accounts")
async def list_accounts(session: AdminDep):
    """All investigator accounts for expiry management; no secret material."""
    if session.get("is_demo"):
        raise HTTPException(status_code=403, detail=DEMO_ADMIN_DETAIL)
    rows = await auth_svc.list_accounts()
    return {"accounts": [_account_json(r) for r in rows]}


@router.patch("/accounts/{investigator_id}")
async def update_account_expiry(investigator_id: str, req: UpdateAccountExpiryRequest, session: AdminDep):
    if session.get("is_demo"):
        raise HTTPException(status_code=403, detail=DEMO_ADMIN_DETAIL)
    try:
        target_id = _require_uuid(investigator_id)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from None
    target = await auth_svc.get_investigator(target_id)
    if not target:
        raise HTTPException(status_code=404, detail="Account not found")
    if auth_svc.is_owner_account(target.get("username")):
        raise HTTPException(status_code=403, detail="The owner account cannot expire.")
    if target_id == session["investigator_id"]:
        raise HTTPException(status_code=403, detail="You cannot change your own account expiry")
    if target.get("is_demo"):
        raise HTTPException(status_code=403, detail="The shared demo account cannot be modified.")
    previous_expires_at = target.get("expires_at")
    was_expired = auth_svc.account_is_expired(previous_expires_at)
    updated = await auth_svc.set_account_expiry(target_id, req.expires_at)
    if not updated:
        raise HTTPException(status_code=404, detail="Account not found")
    if updated["expired"]:
        await auth_svc.revoke_all_sessions(target_id)
    await audit(
        "account_expiry_updated",
        severity="info",
        investigator_id=target_id,
        details={
            "expires_at": updated["expires_at"].isoformat() if updated["expires_at"] else None,
            "changed_by": session["investigator_id"],
        },
    )
    if was_expired and not updated["expired"]:
        await audit(
            "account_access_restored",
            severity="info",
            investigator_id=target_id,
            details={
                "previous_expires_at": previous_expires_at.isoformat() if previous_expires_at else None,
                "expires_at": updated["expires_at"].isoformat() if updated["expires_at"] else None,
                "restored_by": session["investigator_id"],
            },
        )
    return _account_json(updated)


@router.get("/investigators")
async def list_investigators(session: AdminDep, case_id: str | None = None):
    """Assignable accounts for the picker: active, non-demo, safe metadata only."""
    if session.get("is_demo"):
        raise HTTPException(status_code=403, detail=DEMO_ADMIN_DETAIL)
    if case_id is not None:
        case_id = _require_case_id(case_id.strip())
    rows = await case_svc.list_assignable_investigators(case_id=case_id)
    return {
        "investigators": [
            {
                "investigator_id": str(r["investigator_id"]),
                "username": r["username"],
                "display_name": r["display_name"],
                "role": r["role"],
                "active": bool(r["active"]),
                "is_demo": bool(r["is_demo"]),
                "has_pq_key": bool(r["has_pq_key"]),
                "has_case_envelope": bool(r["has_case_envelope"]),
            }
            for r in rows
        ]
    }


@router.get("/cases/{case_id}/assignments")
async def list_case_assignments(case_id: str, session: AdminDep):
    if session.get("is_demo"):
        raise HTTPException(status_code=403, detail=DEMO_ADMIN_DETAIL)
    case_id = _require_case_id(case_id)
    if not await case_svc.get_case(case_id):
        raise HTTPException(status_code=404, detail="Case not found")
    rows = await case_svc.list_case_assignments(case_id)
    return {
        "case_id": case_id,
        "assignments": [
            {
                "assignment_id": str(r["assignment_id"]),
                "investigator_id": str(r["investigator_id"]),
                "username": r["username"],
                "display_name": r["display_name"],
                "role": r["role"],
                "permission": r["permission"],
                "assigned_at": r["assigned_at"].isoformat() if r["assigned_at"] else None,
                "has_case_envelope": bool(r["has_case_envelope"]),
            }
            for r in rows
        ],
    }


@router.delete("/cases/{case_id}/assignments/{investigator_id}")
async def unassign_case(case_id: str, investigator_id: str, session: AdminDep):
    if session.get("is_demo"):
        raise HTTPException(status_code=403, detail=DEMO_ADMIN_DETAIL)
    case_id = _require_case_id(case_id)
    try:
        investigator_id = _require_uuid(investigator_id)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from None
    removed = await case_svc.unassign_case(case_id, investigator_id, actor_id=session["investigator_id"])
    if not removed:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return {"status": "unassigned", "case_id": case_id, "investigator_id": investigator_id}


@router.post("/envelopes")
async def assign_envelope(req: AssignEnvelopeRequest, session: AdminDep):
    try:
        wd = bytes.fromhex(req.wrapped_dek)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid hex encoding") from None
    if not wd or len(wd) > MAX_WRAPPED_DEK_BYTES:
        raise HTTPException(status_code=400, detail="Invalid wrapped key length")

    target = await auth_svc.get_investigator(req.investigator_id)
    if not target:
        raise HTTPException(status_code=409, detail="Case or investigator not found")
    if not target.get("active"):
        raise HTTPException(status_code=400, detail="Investigator is not active")
    if auth_svc.account_is_expired(target.get("expires_at")):
        raise HTTPException(status_code=400, detail="Investigator account has expired")

    try:
        result = await env_svc.create_investigator_envelope(req.case_id, req.investigator_id, wd, req.algorithm)
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e)) from e
    await audit(
        "envelope_assigned",
        severity="info",
        case_id=req.case_id,
        investigator_id=req.investigator_id,
    )
    return result


@router.post("/cases/{case_id}/expire")
async def expire_case(case_id: str, session: AdminDep):
    ok = await case_svc.expire_case(case_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Case not found or already expired")
    return {"status": "expired"}


@router.post("/investigators/{investigator_id}/revoke-sessions")
async def revoke_sessions(investigator_id: str, session: AdminDep):
    try:
        investigator_id = _require_uuid(investigator_id)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from None
    await auth_svc.revoke_all_sessions(investigator_id)
    return {"status": "sessions_revoked"}


@router.post("/investigators/{investigator_id}/keys")
async def register_investigator_key(
    investigator_id: str,
    req: RegisterKeyRequest,
    session: AdminDep,
):
    try:
        investigator_id = _require_uuid(investigator_id)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from None
    try:
        pk = bytes.fromhex(req.public_key)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid hex") from None
    if not pk or len(pk) > MAX_PUBLIC_KEY_BYTES:
        raise HTTPException(status_code=400, detail="Invalid key length")
    from ..database import get_pool, require_row

    pool = await get_pool()
    try:
        async with pool.acquire() as conn:
            row = require_row(
                await conn.fetchrow(
                    """
                    INSERT INTO investigator_keys (investigator_id, public_key, algorithm)
                    VALUES ($1, $2, $3) RETURNING key_id, created_at
                    """,
                    investigator_id,
                    pk,
                    req.algorithm,
                ),
                "insert investigator key",
            )
    except asyncpg.ForeignKeyViolationError:
        raise HTTPException(status_code=404, detail="Investigator not found") from None
    except asyncpg.UniqueViolationError:
        raise HTTPException(status_code=409, detail="Key already registered") from None
    return {"key_id": str(row["key_id"]), "created_at": row["created_at"].isoformat()}
