from __future__ import annotations

import logging
import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, Form, HTTPException, Request

from ..config import get_settings
from ..crypto import get_provider
from ..middleware.rate_limit import rate_limit
from ..services import case as case_svc
from ..services import envelope as env_svc
from ..services import evidence as ev_svc
from ..services import message as msg_svc
from ..services import receipt as receipt_svc
from ..services.reporter_auth import PROOF_HEADER, proof_hash, verify_proof
from ..validation import is_storable_text, json_is_storable, parse_json_bounded

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/reporter", tags=["reporter"])

MAX_RECIPIENT_ENVELOPES = 500
MAX_ENVELOPE_ALGORITHM_LENGTH = 128
# Only algorithms the shipped browser code can produce are accepted. Anything
# else is a downgrade or a client the server does not know: refuse it instead
# of storing an envelope no investigator build can open.
RECIPIENT_ENVELOPE_ALGORITHMS = frozenset(
    {
        "hybrid-mlkem768-x25519-aes256gcm-v1",
        "hybrid-xwing-mlkem768-x25519-aes256gcm-v2",
    }
)
MAX_CRYPTO_METADATA_CHARS = 16_384
# 500 envelopes with the maximum algorithm, id and wrapped-key sizes, plus JSON
# syntax. Checked before parsing so a huge form field is refused cheaply.
MAX_RECIPIENT_ENVELOPES_JSON_CHARS = 4_500_000

# Values the reporter UI offers. reporter_meta is shown to investigators, so
# accept only these labels instead of arbitrary client text.
ALLOWED_CATEGORIES = frozenset(
    {
        "Ethics & conduct",
        "Fraud & finance",
        "Security & safety",
        "Privacy concern",
        "Organizational misconduct",
        "Other",
    }
)
ALLOWED_PRIORITIES = frozenset({"low", "medium", "high", "critical"})
MAX_META_FIELD_LENGTH = 64


def _parse_reporter_meta(category: str | None, priority: str | None) -> dict:
    meta: dict[str, str] = {}
    if category:
        if len(category) > MAX_META_FIELD_LENGTH or category not in ALLOWED_CATEGORIES:
            raise ValueError("Unknown report category")
        meta["category"] = category
    if priority:
        normalized = priority.strip().lower()
        if len(priority) > MAX_META_FIELD_LENGTH or normalized not in ALLOWED_PRIORITIES:
            raise ValueError("Unknown report priority")
        meta["priority"] = normalized
    return meta


def _parse_recipient_envelopes(raw: str | None) -> list[dict] | None:
    if raw is None or raw == "":
        return None
    try:
        obj = parse_json_bounded(raw, MAX_RECIPIENT_ENVELOPES_JSON_CHARS)
    except ValueError:
        raise ValueError("recipient_envelopes must be valid JSON") from None
    if not isinstance(obj, list) or len(obj) > MAX_RECIPIENT_ENVELOPES:
        raise ValueError("recipient_envelopes must be a bounded list")
    parsed: list[dict] = []
    seen: set[str] = set()
    for item in obj:
        if not isinstance(item, dict):
            raise ValueError("recipient envelope must be an object")
        inv_id = item.get("investigator_id")
        algorithm = item.get("algorithm")
        wrapped = item.get("wrapped_dek")
        if (
            not isinstance(inv_id, str)
            or not inv_id
            or len(inv_id) > 64
            or not is_storable_text(inv_id)
            or not isinstance(algorithm, str)
            or algorithm not in RECIPIENT_ENVELOPE_ALGORITHMS
            or not is_storable_text(algorithm)
            or not isinstance(wrapped, str)
        ):
            raise ValueError("invalid recipient envelope")
        try:
            wrapped_bytes = bytes.fromhex(wrapped)
        except ValueError:
            raise ValueError("invalid recipient envelope hex") from None
        if not wrapped_bytes or len(wrapped_bytes) > 4096 or inv_id in seen:
            raise ValueError("invalid recipient envelope")
        seen.add(inv_id)
        parsed.append({"investigator_id": inv_id, "algorithm": algorithm, "wrapped_dek": wrapped_bytes})
    return parsed


def _require_case(case: dict | None, request: Request) -> dict:
    """Every case-scoped reporter request must present the derived proof.

    A missing case and a wrong proof get the same 403 response, so the
    endpoint cannot be used to test whether a case ID exists.
    """
    presented = request.headers.get(PROOF_HEADER)
    if not case or not verify_proof(case.get("reporter_proof_hash"), presented):
        raise HTTPException(status_code=403, detail="Reporter credentials required")
    return case


@router.post("/cases")
@rate_limit("case_creation")
async def create_case(
    request: Request,
    ciphertext: str | None = Form(None),
    nonce: str | None = Form(None),
    tag: str | None = Form(None),
    aad: str = Form(""),
    wrapped_dek: str | None = Form(None),
    envelope_algorithm: str = Form("hpke-dhkem-x25519-aes256gcm"),
    envelope: str | None = Form(None),
    crypto_version: int = Form(1),
    ttl_days: int | None = Form(None),
    category: str | None = Form(None),
    priority: str | None = Form(None),
    burn_after_read: bool = Form(False),
    reporter_proof: str | None = Form(None),
    recipient_envelopes: str | None = Form(None),
):
    try:
        parsed_proof_hash = proof_hash(reporter_proof)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from None
    try:
        parsed_recipients = _parse_recipient_envelopes(recipient_envelopes)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from None

    try:
        parsed = env_svc.parse_versioned_envelope(envelope, require_wrapped=True)
        if parsed is not None:
            ct = parsed["ciphertext"]
            n = parsed["nonce"]
            t = parsed["tag"]
            ad = parsed["aad"]
            wd = parsed["wrapped_key"]
            envelope_algorithm = parsed["suite_id"]
            crypto_version = parsed["crypto_version"]
        else:
            legacy = env_svc.parse_legacy_envelope(ciphertext, nonce, tag, aad, wrapped_dek, require_wrapped=True)
            ct, n, t, ad, wd = (
                legacy["ciphertext"],
                legacy["nonce"],
                legacy["tag"],
                legacy["aad"],
                legacy["wrapped_key"],
            )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Invalid envelope: {e}") from None

    if (
        not isinstance(envelope_algorithm, str)
        or len(envelope_algorithm) > MAX_ENVELOPE_ALGORITHM_LENGTH
        or not is_storable_text(envelope_algorithm)
    ):
        raise HTTPException(status_code=400, detail="Invalid envelope: invalid suite_id")

    if crypto_version not in env_svc.SUPPORTED_CRYPTO_VERSIONS:
        raise HTTPException(status_code=400, detail="Unsupported crypto version")

    if len(ct) > 1_048_576:
        raise HTTPException(status_code=413, detail="Report payload exceeds maximum size")

    settings = get_settings()
    if ttl_days is not None and (ttl_days < 1 or ttl_days > settings.max_case_ttl_days):
        raise HTTPException(
            status_code=400,
            detail=f"Retention must be between 1 and {settings.max_case_ttl_days} days",
        )

    try:
        reporter_meta = _parse_reporter_meta(category, priority)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from None

    try:
        result = await case_svc.create_case(
            ciphertext=ct,
            nonce=n,
            tag=t,
            aad=ad,
            wrapped_dek=wd,
            envelope_algorithm=envelope_algorithm,
            crypto_version=crypto_version,
            reporter_meta=reporter_meta if reporter_meta else None,
            ttl_days=ttl_days,
            burn_after_read=burn_after_read,
            reporter_proof_hash=parsed_proof_hash,
            recipient_envelopes=parsed_recipients,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from None

    ch = get_provider().compute_content_hash(ct)
    receipt = await receipt_svc.issue(result["case_id"], ch, crypto_version)

    logger.info(
        "Case created: %s (size=%d, ttl=%d)",
        result["case_id"],
        len(ct),
        ttl_days or 30,
    )

    return {
        "case_id": result["case_id"],
        "created_at": result["created_at"],
        "expires_at": result["expires_at"],
        "receipt": receipt,
    }


@router.get("/cases/{case_id}")
@rate_limit("reporter_read")
async def get_case(case_id: str, request: Request):
    case = _require_case(await case_svc.get_case(case_id), request)
    if case["status"] in ("expired", "closed"):
        raise HTTPException(status_code=410, detail=f"This case is {case['status']}")

    messages = await msg_svc.list_for_case(case_id)
    evidence = await ev_svc.list_for_case(case_id)
    receipt = await receipt_svc.get_receipt(case_id)
    envelope = await env_svc.get_for_recipient(case_id, f"reporter-{case_id}")

    return {
        "case_id": case["case_id"],
        "status": case["status"],
        "crypto_version": case["crypto_version"],
        "reporter_meta": case["reporter_meta"],
        "created_at": case["created_at"].isoformat(),
        "expires_at": case["expires_at"].isoformat() if case["expires_at"] else None,
        "envelope": {
            "algorithm": envelope["algorithm"],
            "key_version": envelope["key_version"],
            "wrapped_dek": bytes(envelope["wrapped_dek"]).hex(),
        }
        if envelope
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
                "crypto_metadata": e["crypto_metadata"],
                "original_size": e["original_size"],
                "encrypted_size": e["encrypted_size"],
                "content_type": e["content_type"],
                "available": e["available"],
                "created_at": e["created_at"].isoformat(),
            }
            for e in evidence
        ],
        "receipt": receipt,
    }


@router.post("/cases/{case_id}/messages")
@rate_limit("reporter_message")
async def submit_message(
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
    case = _require_case(await case_svc.get_case(case_id), request)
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
        sender_type="reporter",
        ciphertext=ct,
        nonce=n,
        tag=t,
        aad=ad,
        crypto_version=crypto_version,
        burn_after_read=burn_after_read,
    )
    return result


@router.post("/cases/{case_id}/messages/{message_id}/consume")
@rate_limit("reporter_message")
async def consume_message(case_id: str, message_id: str, request: Request):
    case = _require_case(await case_svc.get_case(case_id), request)
    if case["status"] in ("closed", "expired"):
        raise HTTPException(status_code=410, detail=f"Case is {case['status']}")

    try:
        message_id = str(uuid.UUID(message_id))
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
        "message_id": str(result["message_id"]),
        "case_id": result["case_id"],
        "consumed_at": datetime.now(UTC).isoformat(),
    }


@router.post("/cases/{case_id}/evidence")
@rate_limit("reporter_upload")
async def upload_evidence(
    case_id: str,
    request: Request,
):
    case = _require_case(await case_svc.get_case(case_id), request)
    if case["status"] in ("closed", "expired"):
        raise HTTPException(status_code=410, detail=f"Case is {case['status']}")

    upload_limit = get_settings().effective_max_upload_size
    # encrypted_data is hex text: two characters per ciphertext byte, plus the
    # small chunk framing overhead allowed by the storage service.
    part_limit = max(ev_svc.max_encrypted_size(upload_limit) * 2, MAX_CRYPTO_METADATA_CHARS)
    form = await request.form(max_part_size=part_limit)
    encrypted_data = form.get("encrypted_data")
    crypto_metadata = form.get("crypto_metadata")
    original_size = form.get("original_size")
    content_type = form.get("content_type")
    if (
        not isinstance(encrypted_data, str)
        or not isinstance(crypto_metadata, str)
        or not isinstance(original_size, str)
    ):
        raise HTTPException(status_code=400, detail="Invalid data format") from None
    if len(crypto_metadata) > MAX_CRYPTO_METADATA_CHARS:
        raise HTTPException(status_code=400, detail="Invalid data format")

    try:
        enc = bytes.fromhex(encrypted_data)
        meta = parse_json_bounded(crypto_metadata, MAX_CRYPTO_METADATA_CHARS)
        size = int(original_size)
    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail="Invalid data format") from None

    if not isinstance(meta, dict) or not json_is_storable(meta):
        raise HTTPException(status_code=400, detail="Invalid data format")
    if len(enc) > ev_svc.max_encrypted_size(upload_limit):
        raise HTTPException(status_code=413, detail="Evidence exceeds maximum size")
    if size < 0 or size > upload_limit:
        raise HTTPException(status_code=400, detail="Invalid original size")

    try:
        result = await ev_svc.store(
            case_id=case_id,
            encrypted_data=enc,
            crypto_metadata=meta,
            original_size=size,
            content_type=content_type if isinstance(content_type, str) else None,
        )
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e)) from None
    return result


@router.get("/cases/{case_id}/evidence/{evidence_id}")
@rate_limit("reporter_upload")
async def download_evidence(case_id: str, evidence_id: str, request: Request):
    case = _require_case(await case_svc.get_case(case_id), request)
    if case["status"] in ("closed", "expired"):
        raise HTTPException(status_code=410, detail=f"This case is {case['status']}")

    evidence_list = await ev_svc.list_for_case(case_id)
    target = next((e for e in evidence_list if str(e["evidence_id"]) == evidence_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Evidence not found")

    data = await ev_svc.read_file(target, case_id)
    if data is None:
        raise HTTPException(status_code=410, detail="This file is no longer stored on this server")

    return {
        "evidence_id": str(target["evidence_id"]),
        "object_key": target["object_key"],
        "encrypted_data": data.hex(),
        "crypto_metadata": target["crypto_metadata"],
        "original_size": target["original_size"],
        "content_type": target["content_type"],
    }
