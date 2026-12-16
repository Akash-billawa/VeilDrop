from __future__ import annotations

from fastapi import APIRouter

from .. import __version__
from ..config import get_settings
from ..crypto import get_provider
from ..services import receipt as receipt_svc

router = APIRouter(prefix="/api/v1", tags=["public"])


@router.get("/config")
async def public_config() -> dict:
    """Non-secret settings the SPA needs at runtime.

    The contact address is deployment data, not source code: one instance may
    publish a real desk address and another may publish none.
    """
    settings = get_settings()
    return {
        "contact_email": settings.contact_email,
        "crypto_version": settings.crypto_active_version,
        "crypto_suite": get_provider().get_suite().metadata(),
        "version": __version__,
        "case_code_salt": settings.case_code_salt,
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
