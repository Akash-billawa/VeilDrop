"""Passkey credential transports from the client are filtered and bounded."""

from __future__ import annotations

from app.routers.investigator import _sanitize_transports


def test_transports_are_filtered_to_known_values() -> None:
    assert _sanitize_transports(["usb", "nfc", "usb", "evil", "x" * 5000, 3]) == ["usb", "nfc"]
    assert _sanitize_transports(["internal"] * 100) == ["internal"]
    assert _sanitize_transports(["unknown"]) is None
    assert _sanitize_transports("usb") is None
    assert _sanitize_transports(None) is None
