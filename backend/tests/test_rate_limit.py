"""Rate-limit bucketing: one bucket per real client, and only behind a proxy."""

from __future__ import annotations

from app.config import get_settings
from app.middleware.rate_limit import client_ip
from starlette.requests import Request


def _request(client: str = "203.0.113.9", forwarded: str | None = None) -> Request:
    headers = [(b"x-forwarded-for", forwarded.encode())] if forwarded else []
    return Request(
        {
            "type": "http",
            "method": "POST",
            "path": "/",
            "headers": headers,
            "client": (client, 5000),
            "scheme": "http",
            "server": ("test", 80),
            "query_string": b"",
        }
    )


class TestClientIp:
    def test_ignores_forwarded_header_without_trust(self, monkeypatch) -> None:
        monkeypatch.setenv("VEILDROP_TRUST_PROXY", "0")
        get_settings.cache_clear()
        try:
            assert client_ip(_request(client="203.0.113.9", forwarded="198.51.100.1")) == "203.0.113.9"
        finally:
            get_settings.cache_clear()

    def test_uses_first_forwarded_address_behind_a_proxy(self, monkeypatch) -> None:
        monkeypatch.setenv("VEILDROP_TRUST_PROXY", "1")
        get_settings.cache_clear()
        try:
            forwarded = "198.51.100.1, 10.0.0.2"
            assert client_ip(_request(client="10.0.0.2", forwarded=forwarded)) == "198.51.100.1"
        finally:
            get_settings.cache_clear()

    def test_falls_back_to_socket_peer_when_proxy_sends_nothing(self, monkeypatch) -> None:
        monkeypatch.setenv("VEILDROP_TRUST_PROXY", "1")
        get_settings.cache_clear()
        try:
            assert client_ip(_request(client="10.0.0.2")) == "10.0.0.2"
        finally:
            get_settings.cache_clear()

    def test_missing_client_is_named(self, monkeypatch) -> None:
        monkeypatch.setenv("VEILDROP_TRUST_PROXY", "0")
        get_settings.cache_clear()
        try:
            req = _request()
            req.scope["client"] = None
            assert client_ip(req) == "unknown"
        finally:
            get_settings.cache_clear()
