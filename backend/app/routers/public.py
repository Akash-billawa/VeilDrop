from __future__ import annotations

from fastapi import APIRouter

from .. import __version__
from ..config import get_settings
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
        "version": __version__,
    }


@router.get("/receipts/keys")
async def receipt_keys() -> dict:
    """Public verification keys for signed receipts.

    A reporter, an auditor, or a court can check a receipt without asking the
    server to confirm it: the signature is Ed25519 over a canonical string,
    and every key we have signed with is listed here.
    """
    return {"keys": await receipt_svc.public_keys()}
