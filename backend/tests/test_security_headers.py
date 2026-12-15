"""Security headers are part of the contract. Pin them so a refactor cannot drop one."""

from __future__ import annotations

import httpx
import pytest_asyncio
from app.main import app


@pytest_asyncio.fixture(scope="session")
async def client():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as http_client:
        yield http_client


@pytest_asyncio.fixture(scope="session")
async def headers(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    return resp.headers


class TestSecurityHeaders:
    async def test_content_type_and_framing(self, headers) -> None:
        assert headers["x-content-type-options"] == "nosniff"
        assert headers["x-frame-options"] == "DENY"
        assert headers["referrer-policy"] == "no-referrer"

    async def test_transport_and_cache(self, headers) -> None:
        assert "max-age=31536000" in headers["strict-transport-security"]
        assert headers["cache-control"] == "no-store"

    async def test_cross_origin_isolation(self, headers) -> None:
        assert headers["cross-origin-opener-policy"] == "same-origin"
        assert headers["cross-origin-resource-policy"] == "same-origin"
        assert headers["cross-origin-embedder-policy"] == "require-corp"
        assert headers["x-permitted-cross-domain-policies"] == "none"

    async def test_csp_defaults_are_locked_down(self, headers) -> None:
        csp = headers["content-security-policy"]
        for directive in (
            "default-src 'self'",
            "object-src 'none'",
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "upgrade-insecure-requests",
        ):
            assert directive in csp, f"missing CSP directive: {directive}"
        assert "'unsafe-eval'" not in csp

    async def test_permissions_policy_closes_devices(self, headers) -> None:
        policy = headers["permissions-policy"]
        for feature in ("camera=()", "microphone=()", "geolocation=()"):
            assert feature in policy
