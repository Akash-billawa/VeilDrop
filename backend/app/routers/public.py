from __future__ import annotations

from fastapi import APIRouter

from .. import __version__
from ..config import get_settings
from ..crypto import get_provider
from ..services import auth as auth_svc
from ..services import receipt as receipt_svc
from ..services import recipient_keys as rk_svc

router = APIRouter(prefix="/api/v1", tags=["public"])


@router.get("/config")
async def public_config() -> dict:
    """Non-secret settings the SPA needs at runtime.

    The contact address is deployment data, not source code: one instance may
    publish a real desk address and another may publish none. When
    VEILDROP_DEMO_VIEWER_USERNAME and VEILDROP_DEMO_VIEWER_PASSWORD are both
    set and the username names an active is_demo account, /config also
    publishes them as demo_viewer so the login page can show the shared
    view-only viewer demo box. A normal, inactive or missing account is never
    published.
    """
    settings = get_settings()
    payload: dict = {
        "contact_email": settings.contact_email,
        "hosting_providers": settings.hosting_providers,
        "quick_exit_url": settings.quick_exit_url,
        "max_files_per_case": settings.max_files_per_case,
        "max_upload_size": settings.effective_max_upload_size,
        "crypto_version": settings.crypto_active_version,
        "crypto_suite": get_provider().get_suite().metadata(),
        "version": __version__,
        "case_code_salt": settings.case_code_salt,
        # Read-only flag so the SPA can hide or explain the sign-up form. No
        # invite token, count or admin identity is ever public.
        "registration_mode": settings.registration_mode,
    }
    if (
        settings.demo_viewer_username
        and settings.demo_viewer_password
        and await auth_svc.is_active_demo_account(settings.demo_viewer_username)
    ):
        payload["demo_viewer"] = {
            "username": settings.demo_viewer_username,
            "password": settings.demo_viewer_password,
        }
    return payload


@router.get("/recipient-keys")
async def recipient_keys() -> dict:
    """Public recipient encryption keys for reporters to seal against.

    Each entry is an active investigator's hybrid ML-KEM-768 + X25519 public
    key. The org root signs the canonical key material; reporters verify the
    signature before wrapping the case key.
    """
    return {
        "keys": await rk_svc.list_active_recipient_keys(),
        "root_public_key": rk_svc.root_public_key_hex(),
        "algorithm": rk_svc.ALGORITHM,
    }


@router.get("/receipts/keys")
async def receipt_keys() -> dict:
    """Public verification keys for signed receipts.

    A reporter, an auditor, or a court can check a receipt without asking the
    server to confirm it: each new receipt carries a hybrid signature
    (Ed25519 + ML-DSA-65, the NIST post-quantum signature) over a canonical
    string, and every key we have signed with is listed here, with its
    algorithm. Pre-upgrade receipts verify with the Ed25519 key alone.
    """
    payload: dict = {"keys": await receipt_svc.public_keys()}
    root_info = receipt_svc.root_signature_info()
    if root_info is not None:
        payload.update(root_info)
    return payload
