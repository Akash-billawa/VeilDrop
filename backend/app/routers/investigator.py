from __future__ import annotations

import json
import logging
import uuid as uuid_module
from typing import Annotated, Any

import webauthn
from fastapi import APIRouter, Depends, Form, Header, HTTPException, Request, Response
from pydantic import BaseModel, Field, field_validator
from webauthn.helpers import base64url_to_bytes, bytes_to_base64url, generate_challenge, options_to_json
from webauthn.helpers.structs import (
    AuthenticatorSelectionCriteria,
    AuthenticatorTransport,
    PublicKeyCredentialDescriptor,
    ResidentKeyRequirement,
    UserVerificationRequirement,
)

from ..config import get_settings
from ..crypto import get_provider
from ..database import set_db_context
from ..middleware.rate_limit import clear_login_failures, login_locked, rate_limit, register_login_failure
from ..services import audit as audit_svc
from ..services import auth as auth_svc
from ..services import case as case_svc
from ..services import envelope as env_svc
from ..services import evidence as ev_svc
from ..services import message as msg_svc
from ..services import recipient_keys as rk_svc
from ..services import registration as registration_svc
from ..validation import is_storable_text

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/investigator", tags=["investigator"])
SESSION_COOKIE = "veildrop_session"


def _request_is_https(request: Request) -> bool:
    if request.url.scheme == "https":
        return True
    # Only trust the proxy header when the deployment says a proxy is present.
    return bool(get_settings().trust_proxy and request.headers.get("x-forwarded-proto", "").lower() == "https")


def _set_session_cookie(response: Response, request: Request, token: str) -> None:
    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=get_settings().session_expire_minutes * 60,
        httponly=True,
        secure=_request_is_https(request),
        samesite="strict",
        path="/",
    )


def _clear_session_cookie(response: Response, request: Request) -> None:
    response.delete_cookie(
        SESSION_COOKIE,
        httponly=True,
        secure=_request_is_https(request),
        samesite="strict",
        path="/",
    )


class LoginRequest(BaseModel):
    # Bounded so a failed login cannot write an unbounded username into the
    # audit log or make Argon2 hash an arbitrarily large password.
    username: str = Field(max_length=128)
    password: str = Field(max_length=1024)

    @field_validator("username", "password")
    @classmethod
    def _storable_text(cls, value: str) -> str:
        # NUL and lone surrogates fail in the UTF8 database query and in the
        # password hasher. Reject them as a normal validation error.
        if not is_storable_text(value):
            raise ValueError("invalid characters")
        return value


async def _audit_safe(event_type: str, **kw) -> None:
    """Record an audit event without ever blocking the primary operation."""
    try:
        await audit_svc.record(event_type, **kw)
    except Exception as e:  # pragma: no cover - defensive
        logger.warning("Failed to record audit event %s: %s", event_type, e)


async def require_session(request: Request, authorization: str = Header(None)) -> dict:
    token: str | None = None
    if authorization and authorization.startswith("Bearer "):
        token = authorization.removeprefix("Bearer ")
    elif SESSION_COOKIE in request.cookies:
        token = request.cookies.get(SESSION_COOKIE)
    if not token:
        raise HTTPException(status_code=401, detail="Authentication required")
    session = await auth_svc.validate_session(token)
    if not session:
        raise HTTPException(status_code=401, detail="Session expired or invalid")
    set_db_context(session["investigator_id"], session["role"])
    return session


SessionDep = Annotated[dict, Depends(require_session)]


def require_role(min_role: str):
    role_rank = {"investigator": 1, "senior_investigator": 2, "security_admin": 3}

    async def _check(session: SessionDep) -> dict:
        if role_rank.get(session["role"], 0) < role_rank.get(min_role, 999):
            raise HTTPException(status_code=403, detail="Insufficient role")
        return session

    return _check


DEMO_LOCK_DETAIL = "The shared demo account is read-only: account, passkey and key settings are locked."


def require_not_demo(session: dict) -> None:
    if session.get("is_demo"):
        raise HTTPException(status_code=403, detail=DEMO_LOCK_DETAIL)


DEMO_VIEW_ONLY_DETAIL = (
    "The shared demo account is view-only: sending messages and consuming burn-on-read messages are disabled."
)


def require_not_demo_view_only(session: dict) -> None:
    if session.get("is_demo"):
        raise HTTPException(status_code=403, detail=DEMO_VIEW_ONLY_DETAIL)


async def _demo_viewer_exempt(username: str) -> bool:
    """True when this sign-in names the configured viewer demo account.

    Only the explicitly configured VEILDROP_DEMO_VIEWER_USERNAME is exempt
    from the per-username lockout, and only while that account is an active
    is_demo account. The comparison uses the same normalisation as the
    lockout bucket key (trimmed, lowercased), so a case variant cannot lock
    the demo account either. The per-IP auth rate limit still applies.
    """
    configured = get_settings().demo_viewer_username
    if not configured or username.strip().lower() != configured.strip().lower():
        return False
    return await auth_svc.is_active_demo_account(configured)


LOGIN_LOCKED_DETAIL = "Too many sign-in attempts. Please wait and try again."


@router.post("/auth/login")
@rate_limit("auth")
async def login(req: LoginRequest, request: Request, response: Response):
    demo_exempt = await _demo_viewer_exempt(req.username)
    if not demo_exempt and await login_locked(req.username):
        await _audit_safe("auth_failure", severity="warning", details={"username": req.username, "reason": "locked"})
        raise HTTPException(status_code=429, detail=LOGIN_LOCKED_DETAIL)
    investigator = await auth_svc.authenticate_password(req.username, req.password)
    if not investigator:
        # The configured viewer demo account is exempt from the per-username
        # lockout so strangers cannot lock visitors out of the demo; the
        # per-IP auth rate limit still bounds attempts.
        locked = False if demo_exempt else await register_login_failure(req.username)
        await _audit_safe("auth_failure", severity="warning", details={"username": req.username})
        if locked:
            raise HTTPException(status_code=429, detail=LOGIN_LOCKED_DETAIL)
        raise HTTPException(status_code=401, detail="Invalid credentials")
    await clear_login_failures(req.username)
    session = await auth_svc.create_session(investigator["investigator_id"])
    _set_session_cookie(response, request, session["session_token"])
    await _audit_safe("auth_success", severity="info", investigator_id=investigator["investigator_id"])
    # The session token travels only in the HttpOnly cookie. The body carries
    # display metadata, never the token, so script code cannot read it.
    return {
        "expires_at": session["expires_at"],
        "investigator_id": investigator["investigator_id"],
        "role": investigator["role"],
        "username": investigator["username"],
        "is_demo": bool(investigator.get("is_demo")),
    }


@router.post("/auth/logout")
async def logout(session: SessionDep, request: Request, response: Response):
    _clear_session_cookie(response, request)
    await auth_svc.revoke_session(session["session_id"])
    await _audit_safe("auth_logout", severity="info", investigator_id=session["investigator_id"])
    return {"status": "logged_out"}


class RegisterAccountRequest(BaseModel):
    username: str = Field(min_length=3, max_length=64)
    password: str = Field(min_length=12, max_length=1024)
    invite_token: str = Field(default="", max_length=128)
    mlkem_public_key: str = Field(max_length=4096)
    mldsa_public_key: str = Field(max_length=8192)
    x25519_public_key: str = Field(max_length=256)
    wrapped_private_key: str = Field(max_length=8192)
    vault_wrap_meta: dict[str, Any] = Field(default_factory=dict)
    recovery_wrapped_key: str = Field(max_length=8192)
    recovery_wrap_meta: dict[str, Any] = Field(default_factory=dict)
    # Empty means the v1 combiner; a new account must send v2 and nothing else.
    algorithm: str = Field(default="", max_length=64)

    @field_validator("username", "password")
    @classmethod
    def _storable_text(cls, value: str) -> str:
        if not is_storable_text(value):
            raise ValueError("invalid characters")
        return value


@router.post("/auth/register")
@rate_limit("auth")
async def register_account(req: RegisterAccountRequest, request: Request, response: Response):
    """Create an account from an invite (or openly, when the deployment allows).

    The private key seeds never arrive here: the browser sends public keys and
    two ciphertext blobs it wrapped itself. The invite claim, the investigator
    row and the recipient key row commit in one transaction, so one invite can
    never create two accounts.
    """
    if req.algorithm not in ("", rk_svc.ALGORITHM_V2):
        raise HTTPException(status_code=422, detail="New accounts must register a v2 X-Wing key.")
    try:
        mlkem = bytes.fromhex(req.mlkem_public_key)
        mldsa = bytes.fromhex(req.mldsa_public_key)
        x25519 = bytes.fromhex(req.x25519_public_key)
        wrapped = bytes.fromhex(req.wrapped_private_key)
        recovery = bytes.fromhex(req.recovery_wrapped_key)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid hex encoding") from None
    try:
        account = await registration_svc.register_account(
            username=req.username,
            password=req.password,
            invite_token=req.invite_token or None,
            mlkem_pub=mlkem,
            mldsa_pub=mldsa,
            x25519_pub=x25519,
            wrapped_private_key=wrapped,
            vault_wrap_meta=req.vault_wrap_meta,
            recovery_wrapped_key=recovery,
            recovery_wrap_meta=req.recovery_wrap_meta,
        )
    except registration_svc.RegistrationClosed as e:
        raise HTTPException(status_code=403, detail=str(e)) from None
    except registration_svc.HandleTaken as e:
        await _audit_safe("registration_failure", severity="warning", details={"reason": "handle_taken"})
        raise HTTPException(status_code=409, detail=str(e)) from None
    except registration_svc.RegistrationInvalid as e:
        await _audit_safe("registration_failure", severity="warning", details={"reason": "invalid"})
        raise HTTPException(status_code=400, detail=str(e)) from None
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from None

    session = await auth_svc.create_session(account["investigator_id"])
    _set_session_cookie(response, request, session["session_token"])
    await _audit_safe(
        "account_registered",
        severity="info",
        investigator_id=account["investigator_id"],
        details={"role": account["role"], "algorithm": account["algorithm"]},
    )
    # Same contract as sign-in: the token travels only in the HttpOnly cookie.
    return {
        "expires_at": session["expires_at"],
        "investigator_id": account["investigator_id"],
        "role": account["role"],
        "username": account["username"],
        "is_demo": False,
    }


@router.get("/session")
async def get_session(session: SessionDep):
    return {
        "investigator_id": session["investigator_id"],
        "role": session["role"],
        "username": session.get("username"),
        "is_demo": bool(session.get("is_demo")),
    }


# -- WebAuthn passkeys ------------------------------------------------------
# Login uses discoverable credentials: the options response is the same for
# everyone (no user name is asked, so there is nothing to enumerate), and
# the credential the browser picks identifies the investigator on verify.
# Registration always needs a password session first. Password sign-in
# stays available as the recovery path. Challenges are one-use rows in
# webauthn_challenges (migration 002), deleted on any verify attempt.


class PasskeyCredentialRequest(BaseModel):
    credential: dict[str, Any]


# Values the WebAuthn library recognizes. Anything else is dropped before it
# is stored, and the list stays short so a client cannot grow the table.
_ALLOWED_TRANSPORTS = frozenset({"usb", "nfc", "ble", "hybrid", "internal"})


def _sanitize_transports(raw: object) -> list[str] | None:
    if not isinstance(raw, list):
        return None
    out: list[str] = []
    for item in raw[:8]:
        if isinstance(item, str) and item in _ALLOWED_TRANSPORTS and item not in out:
            out.append(item)
    return out or None


def _expected_origins(request: Request | None = None) -> list[str]:
    """Allowed WebAuthn origins, from configuration only.

    The request Host header is never used: a caller could set it to any value.
    Production deployments allow https://<rp_id>; local development allows
    localhost/127.0.0.1 on the configured port. VEILDROP_WEBAUTHN_ORIGINS can
    list exact origins explicitly.
    """
    s = get_settings()
    if s.webauthn_origins:
        return list(s.webauthn_origins)
    rp_id = s.webauthn_rp_id
    if rp_id in ("localhost", "127.0.0.1"):
        return [
            f"http://localhost:{s.port}",
            f"http://127.0.0.1:{s.port}",
            f"https://localhost:{s.port}",
            f"https://127.0.0.1:{s.port}",
        ]
    return [f"https://{rp_id}"]


def _options_json(options) -> dict:
    return json.loads(options_to_json(options))


def _credential_id_bytes(credential: dict) -> bytes:
    """Decode the credential ID, or return b"" when the client sent junk.

    The ID comes from an unauthenticated request body, so a list, number or
    invalid base64 must not raise: the caller treats b"" as unknown.
    """
    raw = credential.get("id") or credential.get("rawId") or ""
    if not isinstance(raw, str) or not raw:
        return b""
    try:
        return base64url_to_bytes(raw)
    except Exception:
        return b""


def _descriptors(rows: list[dict]) -> list[PublicKeyCredentialDescriptor]:
    out: list[PublicKeyCredentialDescriptor] = []
    for row in rows:
        transports: list[AuthenticatorTransport] | None = None
        raw = row.get("transports")
        if raw:
            values: list[AuthenticatorTransport] = []
            for item in raw:
                try:
                    values.append(AuthenticatorTransport(item))
                except (ValueError, TypeError):
                    continue
            transports = values or None
        out.append(PublicKeyCredentialDescriptor(id=bytes(row["credential_id"]), transports=transports))
    return out


@router.post("/auth/passkey/login/options")
@rate_limit("auth")
async def passkey_login_options(request: Request):
    s = get_settings()
    challenge = generate_challenge()
    await auth_svc.create_webauthn_challenge(challenge, "login")
    options = webauthn.generate_authentication_options(
        rp_id=s.webauthn_rp_id, challenge=challenge, allow_credentials=[]
    )
    return _options_json(options)


@router.post("/auth/passkey/login/verify")
@rate_limit("auth")
async def passkey_login_verify(req: PasskeyCredentialRequest, request: Request, response: Response):
    s = get_settings()
    credential = req.credential if isinstance(req.credential, dict) else {}
    generic = HTTPException(status_code=401, detail="Passkey sign-in failed")
    try:
        challenge_bytes = base64url_to_bytes(str(credential.get("response", {}).get("clientDataJSON", "")))
        challenge = json.loads(challenge_bytes).get("challenge", "")
        expected = (
            await auth_svc.consume_webauthn_challenge(base64url_to_bytes(challenge), "login") if challenge else None
        )
    except Exception:
        expected = None
    if expected is None:
        await _audit_safe("auth_failure", severity="warning", details={"method": "passkey"})
        raise generic
    credential_id = _credential_id_bytes(credential)
    stored = await auth_svc.get_webauthn_credential(credential_id) if credential_id else None
    if not stored:
        await _audit_safe("auth_failure", severity="warning", details={"method": "passkey"})
        raise generic
    try:
        verified = webauthn.verify_authentication_response(
            credential=credential,
            expected_challenge=expected,
            expected_rp_id=s.webauthn_rp_id,
            expected_origin=_expected_origins(request),
            credential_public_key=bytes(stored["public_key"]),
            credential_current_sign_count=int(stored["sign_count"]),
        )
    except Exception as e:
        logger.warning("Passkey login verify failed: %s", type(e).__name__)
        await _audit_safe("auth_failure", severity="warning", details={"method": "passkey"})
        raise generic from None
    if not auth_svc.sign_count_is_fresh(int(stored["sign_count"]), int(verified.new_sign_count)):
        logger.warning("Passkey sign-count clone check failed")
        await _audit_safe("auth_failure", severity="warning", details={"method": "passkey", "reason": "sign_count"})
        raise generic
    investigator_id = str(stored["investigator_id"])
    investigator = await auth_svc.get_investigator(investigator_id)
    if not investigator or not investigator.get("active"):
        await _audit_safe(
            "auth_failure", severity="warning", investigator_id=investigator_id, details={"method": "passkey"}
        )
        raise generic
    if auth_svc.account_is_expired(investigator.get("expires_at")):
        await _audit_safe(
            "auth_failure",
            severity="warning",
            investigator_id=investigator_id,
            details={"method": "passkey", "reason": "account_expired"},
        )
        raise generic
    # A demo viewer signs in with the published demo credentials only. A
    # personal passkey can never be bound to a demo account (registration is
    # blocked), and this guard covers any credential left over from before
    # the account was marked demo. scripts/sanitize_demo_account.py removes
    # such rows.
    if investigator.get("is_demo"):
        await _audit_safe(
            "auth_failure",
            severity="warning",
            investigator_id=investigator_id,
            details={"method": "passkey", "reason": "demo_account"},
        )
        raise generic
    await auth_svc.update_webauthn_sign_count(bytes(stored["credential_id"]), int(verified.new_sign_count))
    session = await auth_svc.create_session(investigator_id)
    _set_session_cookie(response, request, session["session_token"])
    await _audit_safe("auth_success", severity="info", investigator_id=investigator_id, details={"method": "passkey"})
    role = auth_svc.effective_role(investigator["role"], investigator.get("is_demo"))
    return {
        "expires_at": session["expires_at"],
        "investigator_id": investigator_id,
        "role": role,
        "username": investigator["username"],
        "is_demo": bool(investigator.get("is_demo")),
    }


@router.get("/passkeys")
async def list_passkeys(session: SessionDep):
    rows = await auth_svc.list_webauthn_credentials(session["investigator_id"])
    return {
        "is_demo": bool(session.get("is_demo")),
        "passkeys": [
            {
                "id": bytes_to_base64url(bytes(r["credential_id"])),
                "credential_type": r.get("credential_type"),
                "transports": list(r.get("transports") or []),
                "created_at": r["created_at"].isoformat() if r.get("created_at") else None,
                "last_used_at": r["last_used_at"].isoformat() if r.get("last_used_at") else None,
            }
            for r in rows
        ],
    }


@router.delete("/passkeys/{credential_id}")
async def delete_passkey(credential_id: str, session: SessionDep):
    require_not_demo(session)
    try:
        raw = base64url_to_bytes(credential_id)
    except Exception:
        raw = b""
    if not raw or len(raw) > 1024:
        raise HTTPException(status_code=400, detail="Invalid credential id")
    removed = await auth_svc.delete_webauthn_credential(session["investigator_id"], raw)
    if not removed:
        raise HTTPException(status_code=404, detail="Passkey not found")
    await _audit_safe("passkey_removed", severity="info", investigator_id=session["investigator_id"])
    return {"status": "passkey_removed"}


@router.post("/auth/passkey/register/options")
async def passkey_register_options(request: Request, session: SessionDep):
    require_not_demo(session)
    s = get_settings()
    investigator_id = session["investigator_id"]
    username = session.get("username") or investigator_id
    try:
        user_id = uuid_module.UUID(investigator_id).bytes
    except (ValueError, AttributeError, TypeError):
        raise HTTPException(status_code=400, detail="Passkey registration failed") from None
    existing = await auth_svc.list_webauthn_credentials(investigator_id)
    challenge = generate_challenge()
    await auth_svc.create_webauthn_challenge(challenge, "register", investigator_id)
    options = webauthn.generate_registration_options(
        rp_id=s.webauthn_rp_id,
        rp_name=s.webauthn_rp_name,
        user_id=user_id,
        user_name=username,
        user_display_name=username,
        challenge=challenge,
        exclude_credentials=_descriptors(existing),
        # Login is discoverable: no user name is asked and the credential
        # list is empty, so the browser can only find a resident
        # (discoverable) credential. A non-resident credential would
        # enroll fine and then never be offered at sign-in. Require a
        # resident key and user verification (finger/face/PIN) so the
        # stored credential can actually sign in.
        authenticator_selection=AuthenticatorSelectionCriteria(
            resident_key=ResidentKeyRequirement.REQUIRED,
            require_resident_key=True,
            user_verification=UserVerificationRequirement.REQUIRED,
        ),
    )
    return _options_json(options)


@router.post("/auth/passkey/register/verify")
@rate_limit("auth")
async def passkey_register_verify(req: PasskeyCredentialRequest, request: Request, session: SessionDep):
    require_not_demo(session)
    s = get_settings()
    investigator_id = session["investigator_id"]
    credential = req.credential if isinstance(req.credential, dict) else {}
    fail = HTTPException(status_code=400, detail="Passkey registration failed")
    try:
        challenge_bytes = base64url_to_bytes(str(credential.get("response", {}).get("clientDataJSON", "")))
        challenge = json.loads(challenge_bytes).get("challenge", "")
        expected = (
            await auth_svc.consume_webauthn_challenge(base64url_to_bytes(challenge), "register", investigator_id)
            if challenge
            else None
        )
    except Exception:
        expected = None
    if expected is None:
        await _audit_safe(
            "auth_failure",
            severity="warning",
            investigator_id=investigator_id,
            details={"method": "passkey", "stage": "register"},
        )
        raise fail
    try:
        verified = webauthn.verify_registration_response(
            credential=credential,
            expected_challenge=expected,
            expected_rp_id=s.webauthn_rp_id,
            expected_origin=_expected_origins(request),
        )
    except Exception as e:
        logger.warning("Passkey registration verify failed: %s", type(e).__name__)
        await _audit_safe(
            "auth_failure",
            severity="warning",
            investigator_id=investigator_id,
            details={"method": "passkey", "stage": "register"},
        )
        raise fail from None
    credential_id = bytes(verified.credential_id)
    owner = await auth_svc.get_webauthn_credential(credential_id)
    if owner is not None and str(owner["investigator_id"]) != investigator_id:
        await _audit_safe(
            "auth_failure",
            severity="warning",
            investigator_id=investigator_id,
            details={"method": "passkey", "stage": "register", "reason": "credential_owned_elsewhere"},
        )
        raise fail
    ctype = getattr(verified.credential_type, "value", verified.credential_type)
    transports = _sanitize_transports(credential.get("transports"))
    await auth_svc.store_webauthn_credential(
        investigator_id,
        credential_id,
        bytes(verified.credential_public_key),
        str(ctype),
        transports,
    )
    await _audit_safe(
        "passkey_registered", severity="info", investigator_id=investigator_id, details={"method": "passkey"}
    )
    return {"status": "passkey_registered"}


@router.get("/cases")
async def list_cases(session: SessionDep):
    cases = await case_svc.get_assigned_cases(session["investigator_id"])
    return {
        "cases": [
            {
                "case_id": c["case_id"],
                "permission": c["permission"],
                "assigned_at": c["assigned_at"].isoformat() if c["assigned_at"] else None,
                "status": c["status"],
                "created_at": c["created_at"].isoformat() if c["created_at"] else None,
                "expires_at": c["expires_at"].isoformat() if c["expires_at"] else None,
                "reporter_meta": c["reporter_meta"],
                "crypto_version": c["crypto_version"],
                "envelope": (
                    {"algorithm": c["env_algorithm"], "key_version": c["env_key_version"]}
                    if c.get("env_algorithm")
                    else None
                ),
            }
            for c in cases
        ]
    }


@router.get("/audit")
async def list_audit(session: SessionDep, limit: int = 200):
    events = await audit_svc.list_events(
        session["investigator_id"],
        is_admin=session["role"] == "security_admin",
        limit=min(max(limit, 1), 500),
    )
    return {"events": events}


@router.get("/policy")
async def get_policy(session: SessionDep):
    s = get_settings()
    return {
        "crypto_active_version": s.crypto_active_version,
        "crypto_active_suite": get_provider().get_suite().name,
        "session_expire_minutes": s.session_expire_minutes,
        "session_idle_minutes": s.session_idle_minutes,
        "argon2": {
            "time_cost": s.argon2_time_cost,
            "memory_cost": s.argon2_memory_cost,
            "parallelism": s.argon2_parallelism,
        },
        "retention": {
            "default_case_ttl_days": s.default_case_ttl_days,
            "max_case_ttl_days": s.max_case_ttl_days,
        },
        "limits": {
            "max_upload_size": s.effective_max_upload_size,
            "max_files_per_case": s.max_files_per_case,
        },
        "rate_limits": {
            "case_creation_per_min": s.rate_limit_case_per_min,
            "auth_per_min": s.rate_limit_auth_per_min,
        },
    }


@router.get("/cases/{case_id}")
async def get_case(case_id: str, session: SessionDep):
    perm = await case_svc.check_access(case_id, session["investigator_id"])
    if not perm and session["role"] != "security_admin":
        raise HTTPException(status_code=403, detail="Access denied: case not assigned")

    case = await case_svc.get_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    if case["status"] in ("closed", "expired"):
        raise HTTPException(status_code=410, detail=f"Case is {case['status']}")

    envelope = await env_svc.get_for_recipient(case_id, session["investigator_id"])
    reporter_envelope = await env_svc.get_for_recipient(case_id, f"reporter-{case_id}")
    if not envelope and session["role"] == "security_admin":
        envelope = reporter_envelope
    messages = await msg_svc.list_for_case(case_id)
    evidence = await ev_svc.list_for_case(case_id)

    return {
        "case_id": case["case_id"],
        "status": case["status"],
        "crypto_version": case["crypto_version"],
        "reporter_meta": case["reporter_meta"],
        "created_at": case["created_at"].isoformat(),
        "expires_at": case["expires_at"].isoformat() if case["expires_at"] else None,
        "permission": perm,
        "envelope": {
            "wrapped_dek": bytes(envelope["wrapped_dek"]).hex(),
            "algorithm": envelope["algorithm"],
            "key_version": envelope["key_version"],
        }
        if envelope
        else None,
        "reporter_envelope": {
            "wrapped_dek": bytes(reporter_envelope["wrapped_dek"]).hex(),
            "algorithm": reporter_envelope["algorithm"],
            "key_version": reporter_envelope["key_version"],
        }
        if reporter_envelope
        else None,
        "messages": [
            {
                "message_id": str(m["message_id"]),
                "sender_type": m["sender_type"],
                "ciphertext": bytes(m["ciphertext"]).hex(),
                "nonce": bytes(m["nonce"]).hex(),
                "tag": bytes(m["tag"]).hex(),
                "aad": bytes(m["aad"]).hex() if m["aad"] and len(bytes(m["aad"])) > 0 else "",
                "crypto_version": m["crypto_version"],
                "burn_after_read": m["burn_after_read"],
                "consumed_at": m["consumed_at"].isoformat() if m["consumed_at"] else None,
                "created_at": m["created_at"].isoformat(),
            }
            for m in messages
        ],
        "evidence": [
            {
                "evidence_id": str(e["evidence_id"]),
                "object_key": e["object_key"],
                "original_size": e["original_size"],
                "encrypted_size": e["encrypted_size"],
                "content_type": e["content_type"],
                "available": e["available"],
                "created_at": e["created_at"].isoformat(),
            }
            for e in evidence
        ],
    }


@router.get("/cases/{case_id}/evidence/{evidence_id}")
@rate_limit("evidence_download")
async def download_evidence(
    case_id: str,
    evidence_id: str,
    request: Request,
    session: SessionDep,
):
    perm = await case_svc.check_access(case_id, session["investigator_id"])
    if not perm and session["role"] != "security_admin":
        raise HTTPException(status_code=403, detail="Access denied")

    case = await case_svc.get_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    if case["status"] in ("closed", "expired"):
        raise HTTPException(status_code=410, detail=f"Case is {case['status']}")

    evidence_list = await ev_svc.list_for_case(case_id)
    target = next((e for e in evidence_list if str(e["evidence_id"]) == evidence_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Evidence not found")

    data = await ev_svc.read_file(target, case_id)
    if data is None:
        raise HTTPException(status_code=410, detail="This file is no longer stored on this server")

    return {
        "encrypted_data": data.hex(),
        "crypto_metadata": target["crypto_metadata"],
        "original_size": target["original_size"],
    }


class RegisterRecipientKeyRequest(BaseModel):
    mlkem_public_key: str = Field(max_length=4096)
    mldsa_public_key: str = Field(max_length=8192)
    x25519_public_key: str = Field(max_length=256)
    wrapped_private_key: str = Field(max_length=8192)
    replace_existing: bool = False
    # Empty means the v1 combiner, which is what older clients generate.
    algorithm: str = Field(default="", max_length=64)


@router.post("/keys/recipient")
@rate_limit("auth")
async def register_recipient_key(req: RegisterRecipientKeyRequest, request: Request, session: SessionDep):
    """Register this investigator's hybrid PQ public keys. Private seeds
    never leave the browser; only the client-wrapped blob is stored. The
    org root signs the key material before it is stored."""
    require_not_demo(session)
    try:
        mlkem = bytes.fromhex(req.mlkem_public_key)
        mldsa = bytes.fromhex(req.mldsa_public_key)
        x25519 = bytes.fromhex(req.x25519_public_key)
        wrapped = bytes.fromhex(req.wrapped_private_key)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid hex encoding") from None
    try:
        return await rk_svc.register_recipient_key(
            session["investigator_id"],
            mlkem,
            mldsa,
            x25519,
            wrapped,
            allow_replace=req.replace_existing,
            algorithm=req.algorithm or rk_svc.ALGORITHM_V1,
        )
    except rk_svc.RecipientKeyAlreadyRegistered as e:
        raise HTTPException(status_code=409, detail=str(e)) from None
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from None


@router.get("/keys/recipient")
async def get_recipient_key(session: SessionDep):
    key = await rk_svc.get_active_recipient_key(session["investigator_id"])
    return {"key": key, "root_public_key": rk_svc.root_public_key_hex()}


class RecoverVaultRequest(BaseModel):
    wrapped_private_key: str = Field(max_length=8192)
    vault_wrap_meta: dict[str, Any] = Field(default_factory=dict)


@router.get("/keys/recipient/recovery")
async def get_recovery_vault(session: SessionDep):
    """Hand back the client-encrypted recovery vault.

    The blob is ciphertext wrapped with a key derived from the offline
    recovery key, which never reaches this server. No decryption happens here.
    """
    vault = await rk_svc.get_recovery_vault(session["investigator_id"])
    if vault is None:
        raise HTTPException(status_code=404, detail="No recovery vault is stored for this account.")
    return vault


@router.post("/keys/recipient/recover")
@rate_limit("auth")
async def recover_recipient_vault(req: RecoverVaultRequest, request: Request, session: SessionDep):
    """Replace the primary vault after a browser-side re-wrap.

    The browser opens the recovery vault with the offline recovery key, wraps
    the same private seeds with a new vault passphrase, and uploads only the
    new ciphertext. Public keys and the root signature stay the same.
    """
    require_not_demo(session)
    try:
        wrapped = bytes.fromhex(req.wrapped_private_key)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid hex encoding") from None
    try:
        return await rk_svc.update_primary_vault(session["investigator_id"], wrapped, req.vault_wrap_meta)
    except rk_svc.RecipientKeyMissing as e:
        raise HTTPException(status_code=404, detail=str(e)) from None
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from None


@router.get("/keys/recipient/root")
async def get_recipient_root_key():
    return {"root_public_key": rk_svc.root_public_key_hex(), "algorithm": "ML-DSA-65"}


@router.post("/cases/{case_id}/messages")
@rate_limit("investigator_message")
async def send_message(
    session: SessionDep,
    case_id: str,
    request: Request,
    ciphertext: str | None = Form(None),
    nonce: str | None = Form(None),
    tag: str | None = Form(None),
    aad: str = Form(""),
    envelope: str | None = Form(None),
    crypto_version: int = Form(1),
    burn_after_read: bool = Form(False),
):
    require_not_demo_view_only(session)
    perm = await case_svc.check_access(case_id, session["investigator_id"])
    if not perm and session["role"] != "security_admin":
        raise HTTPException(status_code=403, detail="Case not assigned")
    if perm and perm not in ("write", "admin"):
        raise HTTPException(status_code=403, detail="Read-only access on this case")

    case = await case_svc.get_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    if case["status"] in ("closed", "expired"):
        raise HTTPException(status_code=410, detail=f"Case is {case['status']}")

    try:
        parsed = env_svc.parse_versioned_envelope(envelope)
        if parsed is not None:
            ct, n, t, ad = parsed["ciphertext"], parsed["nonce"], parsed["tag"], parsed["aad"]
            crypto_version = parsed["crypto_version"]
        else:
            legacy = env_svc.parse_legacy_envelope(ciphertext, nonce, tag, aad)
            ct, n, t, ad = (
                legacy["ciphertext"],
                legacy["nonce"],
                legacy["tag"],
                legacy["aad"],
            )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Invalid envelope: {e}") from None

    if crypto_version not in env_svc.SUPPORTED_CRYPTO_VERSIONS:
        raise HTTPException(status_code=400, detail="Unsupported crypto version")

    if len(ct) > 1_048_576:
        raise HTTPException(status_code=413, detail="Message payload exceeds maximum size")

    result = await msg_svc.store(
        case_id=case_id,
        sender_type="investigator",
        ciphertext=ct,
        nonce=n,
        tag=t,
        aad=ad,
        crypto_version=crypto_version,
        burn_after_read=burn_after_read,
    )
    return result


@router.post("/cases/{case_id}/messages/{message_id}/consume")
@rate_limit("burn_consume")
async def consume_burn(
    case_id: str,
    message_id: str,
    request: Request,
    session: SessionDep,
):
    require_not_demo_view_only(session)
    perm = await case_svc.check_access(case_id, session["investigator_id"])
    if not perm and session["role"] != "security_admin":
        raise HTTPException(status_code=403, detail="Case not assigned")
    if perm and perm not in ("write", "admin"):
        raise HTTPException(status_code=403, detail="Read-only access on this case")

    case = await case_svc.get_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    if case["status"] in ("closed", "expired"):
        raise HTTPException(status_code=410, detail=f"Case is {case['status']}")

    try:
        message_id = str(uuid_module.UUID(message_id))
    except (ValueError, AttributeError):
        raise HTTPException(
            status_code=410,
            detail="Message already consumed or not marked burn-on-read",
        ) from None

    result = await msg_svc.consume_burn(message_id, case_id)
    if not result:
        raise HTTPException(
            status_code=410,
            detail="Message already consumed or not marked burn-on-read",
        )
    return {
        "ciphertext": result["ciphertext"].hex(),
        "nonce": result["nonce"].hex(),
        "tag": result["tag"].hex(),
        "aad": result["aad"].hex() if result["aad"] else "",
        "crypto_version": result["crypto_version"],
        "sender_type": result["sender_type"],
    }
