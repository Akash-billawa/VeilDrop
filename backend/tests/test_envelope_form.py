"""Single versioned envelope JSON: parser checks (no database needed)."""

from __future__ import annotations

import json

import pytest
from app.services.envelope import parse_versioned_envelope


def _raw(**overrides) -> str:
    obj = {
        "version": 1,
        "suite_id": "veildrop-casecode-argon2id-aes256gcm-v1",
        "wrapped_key": "00" * 48,
        "nonce": "11" * 12,
        "tag": "22" * 16,
        "aad": "7665696c64726f70",
        "ciphertext": "33" * 8,
        "crypto_version": 1,
    }
    obj.update(overrides)
    return json.dumps(obj)


def test_valid_envelope_is_decoded():
    parsed = parse_versioned_envelope(_raw(), require_wrapped=True)
    assert parsed is not None
    assert parsed["version"] == 1
    assert parsed["suite_id"] == "veildrop-casecode-argon2id-aes256gcm-v1"
    assert len(parsed["ciphertext"]) == 8
    assert len(parsed["wrapped_key"]) == 48
    assert parsed["aad"] == b"veildrop"


def test_absent_envelope_returns_none():
    assert parse_versioned_envelope(None) is None
    assert parse_versioned_envelope("") is None


@pytest.mark.parametrize(
    "raw",
    [
        "not json",
        "[]",
        _raw(version=9),
        _raw(suite_id="other-suite"),
        _raw(ciphertext="zz"),
        _raw(nonce=""),
        _raw(unknown_field="1"),
        _raw(wrapped_key=""),
    ],
)
def test_bad_envelope_is_rejected(raw):
    with pytest.raises(ValueError):
        parse_versioned_envelope(raw, require_wrapped=True)


def test_legacy_fields_share_envelope_bounds():
    from app.services.envelope import parse_legacy_envelope

    good = {
        "ciphertext": "00" * 8,
        "nonce": "11" * 12,
        "tag": "22" * 16,
        "aad": "",
        "wrapped_dek": "33" * 48,
    }
    parsed = parse_legacy_envelope(**good, require_wrapped=True)
    assert parsed["wrapped_key"] == bytes.fromhex(good["wrapped_dek"])

    for field, value in (
        ("nonce", "00" * 300),
        ("tag", "00" * 100),
        ("aad", "00" * 70_000),
        ("wrapped_dek", "00" * 20_000),
        ("ciphertext", "00" * (1_048_576 + 1)),
    ):
        bad = dict(good)
        bad[field] = value
        with pytest.raises(ValueError):
            parse_legacy_envelope(**bad, require_wrapped=True)

    with pytest.raises(ValueError):
        parse_legacy_envelope("00", "11", "22", "", "", require_wrapped=True)


def test_message_envelope_needs_no_wrapped_key():
    raw = _raw(suite_id="veildrop-message-aes256gcm-v1", wrapped_key="")
    parsed = parse_versioned_envelope(raw)
    assert parsed is not None
    assert parsed["wrapped_key"] == b""
