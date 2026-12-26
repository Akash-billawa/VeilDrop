"""Recipient key and envelope algorithm allowlists.

The server must refuse an algorithm it cannot produce, and the root
signature must bind the algorithm version so a v2 key cannot be replayed
as a v1 key.
"""

from __future__ import annotations

import json

import pytest
from app.routers import reporter as reporter_router
from app.services import recipient_keys as rk

V1_ENVELOPE = "hybrid-mlkem768-x25519-aes256gcm-v1"
V2_ENVELOPE = "hybrid-xwing-mlkem768-x25519-aes256gcm-v2"


def _envelope(algorithm: str, wrapped: str = "00" * 60) -> list[dict]:
    return [{"investigator_id": "inv-1", "algorithm": algorithm, "wrapped_dek": wrapped}]


@pytest.mark.parametrize("algorithm", [V1_ENVELOPE, V2_ENVELOPE])
def test_known_recipient_envelope_algorithms_are_accepted(algorithm: str) -> None:
    parsed = reporter_router._parse_recipient_envelopes(json.dumps(_envelope(algorithm)))
    assert parsed is not None
    assert parsed[0]["algorithm"] == algorithm


@pytest.mark.parametrize(
    "algorithm",
    [
        "hybrid-mlkem768-x25519-aes256gcm-v0",
        "hybrid-xwing-mlkem768-x25519-aes256gcm-v3",
        "hybrid-x",
        "aes256gcm-v1",
    ],
)
def test_unknown_recipient_envelope_algorithms_are_rejected(algorithm: str) -> None:
    with pytest.raises(ValueError, match="invalid recipient envelope"):
        reporter_router._parse_recipient_envelopes(json.dumps(_envelope(algorithm)))


def test_root_signature_binds_the_algorithm_version() -> None:
    kem = bytes(1184)
    dsa = bytes(1952)
    x = bytes(32)
    v1 = rk.canonical_key_bytes("inv-1", kem, dsa, x, rk.ALGORITHM_V1)
    v2 = rk.canonical_key_bytes("inv-1", kem, dsa, x, rk.ALGORITHM_V2)
    assert v1 != v2
    assert v1.startswith(b"veildrop-recipient-key|v1|inv-1")
    assert v2.startswith(b"veildrop-recipient-key|v2|inv-1")


def test_unknown_recipient_key_algorithm_is_rejected() -> None:
    with pytest.raises(ValueError, match="unsupported recipient key algorithm"):
        rk.sign_recipient_key("inv-1", bytes(1184), bytes(1952), bytes(32), "hybrid-nope")
    with pytest.raises(ValueError, match="unsupported recipient key algorithm"):
        rk.canonical_key_bytes("inv-1", bytes(1184), bytes(1952), bytes(32), "hybrid-nope")


@pytest.mark.asyncio
async def test_registration_rejects_unknown_algorithm_before_touching_the_database() -> None:
    with pytest.raises(ValueError, match="unsupported recipient key algorithm"):
        await rk.register_recipient_key(
            "inv-1",
            bytes(1184),
            bytes(1952),
            bytes(32),
            b"\x00" * 100,
            algorithm="hybrid-nope",
        )
