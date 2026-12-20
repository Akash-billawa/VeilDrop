"""Rate-limit bucketing: one bucket per real client, and only behind a proxy."""

from __future__ import annotations

import inspect

from app.config import get_settings
from app.main import app
from app.middleware.rate_limit import client_ip, rate_limit
from fastapi.routing import APIRoute
from starlette.requests import Request


def _request(
    client: str = "203.0.113.9",
    forwarded: str | None = None,
    headers: dict[str, str] | None = None,
) -> Request:
    raw = [(b"x-forwarded-for", forwarded.encode())] if forwarded else []
    raw.extend((k.lower().encode(), v.encode()) for k, v in (headers or {}).items())
    return Request(
        {
            "type": "http",
            "method": "POST",
            "path": "/",
            "headers": raw,
            "client": (client, 5000),
            "scheme": "http",
            "server": ("test", 80),
            "query_string": b"",
        }
    )


def _set_proxy_env(monkeypatch, *, header: str = "") -> None:
    monkeypatch.setenv("VEILDROP_TRUST_PROXY", "1")
    monkeypatch.setenv("VEILDROP_TRUSTED_CLIENT_IP_HEADER", header)
    get_settings.cache_clear()


class TestClientIp:
    def test_ignores_forwarded_header_without_trust(self, monkeypatch) -> None:
        monkeypatch.setenv("VEILDROP_TRUST_PROXY", "0")
        get_settings.cache_clear()
        try:
            assert client_ip(_request(client="203.0.113.9", forwarded="198.51.100.1")) == "203.0.113.9"
        finally:
            get_settings.cache_clear()

    def test_uses_rightmost_forwarded_address_behind_a_proxy(self, monkeypatch) -> None:
        """A client-supplied left entry must not pick the bucket."""
        _set_proxy_env(monkeypatch)
        try:
            forwarded = "198.51.100.1, 203.0.113.7"
            assert client_ip(_request(client="10.0.0.2", forwarded=forwarded)) == "203.0.113.7"
        finally:
            get_settings.cache_clear()

    def test_ignores_non_ip_forwarded_entries(self, monkeypatch) -> None:
        _set_proxy_env(monkeypatch)
        try:
            forwarded = "forged, 198.51.100.1, not-an-ip"
            assert client_ip(_request(client="10.0.0.2", forwarded=forwarded)) == "198.51.100.1"
        finally:
            get_settings.cache_clear()

    def test_prefers_configured_client_ip_header(self, monkeypatch) -> None:
        _set_proxy_env(monkeypatch, header="CF-Connecting-IP")
        try:
            req = _request(
                client="10.0.0.2",
                forwarded="198.51.100.1, 203.0.113.7",
                headers={"CF-Connecting-IP": "192.0.2.44"},
            )
            assert client_ip(req) == "192.0.2.44"
        finally:
            get_settings.cache_clear()

    def test_configured_header_falls_back_when_missing_or_invalid(self, monkeypatch) -> None:
        _set_proxy_env(monkeypatch, header="CF-Connecting-IP")
        try:
            req = _request(
                client="10.0.0.2",
                forwarded="198.51.100.1, 203.0.113.7",
                headers={"CF-Connecting-IP": "not-an-ip"},
            )
            assert client_ip(req) == "203.0.113.7"
        finally:
            get_settings.cache_clear()

    def test_normalizes_ipv6_address(self, monkeypatch) -> None:
        _set_proxy_env(monkeypatch, header="CF-Connecting-IP")
        try:
            req = _request(headers={"CF-Connecting-IP": "2001:0db8:0000:0000:0000:0000:0000:0001"})
            assert client_ip(req) == "2001:db8::1"
        finally:
            get_settings.cache_clear()

    def test_falls_back_to_socket_peer_when_proxy_sends_nothing(self, monkeypatch) -> None:
        _set_proxy_env(monkeypatch)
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


class TestDecorator:
    async def test_bucket_key_uses_the_request_client(self, monkeypatch) -> None:
        seen: dict[str, str] = {}

        async def fake_check(key: str, max_reqs: int, window: float) -> bool:
            seen["key"] = key
            return True

        async def fake_cleanup(window: float) -> None:
            return None

        monkeypatch.setattr("app.middleware.rate_limit._check", fake_check)
        monkeypatch.setattr("app.middleware.rate_limit._cleanup", fake_cleanup)

        @rate_limit("auth")
        async def handler(body: dict, request: Request) -> str:
            return "ok"

        assert await handler({}, _request(client="203.0.113.9")) == "ok"
        assert seen["key"] != "auth:203.0.113.9"
        assert "203.0.113.9" not in seen["key"]
        assert seen["key"].startswith("auth:")

    def test_every_rate_limited_route_takes_a_request(self) -> None:
        """A handler without `request: Request` lands in one shared `unknown` bucket."""

        def api_routes(routes):
            """FastAPI 0.141 keeps included routers as wrappers; older versions flatten them."""
            for route in routes:
                if isinstance(route, APIRoute):
                    yield route
                else:
                    inner = getattr(route, "original_router", None)
                    if inner is not None:
                        yield from api_routes(inner.routes)

        limited = [route for route in api_routes(app.routes) if hasattr(route.endpoint, "__wrapped__")]
        assert limited, "no rate-limited routes found"
        for route in limited:
            params = inspect.signature(route.endpoint).parameters
            assert any(p.annotation is Request or "Request" in str(p.annotation) for p in params.values()), (
                f"{route.path} uses @rate_limit but takes no Request parameter"
            )
