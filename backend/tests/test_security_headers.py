"""Security headers are part of the contract. Pin them so a refactor cannot drop one."""

from __future__ import annotations

import json
import pathlib

import httpx
import pytest_asyncio
from app.main import app

MANIFEST = pathlib.Path(__file__).resolve().parents[2] / "frontend" / "assets-manifest.json"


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


class TestCachePolicy:
    async def test_html_and_api_stay_no_store(self, client) -> None:
        for path in ("/", "/api/v1/config", "/health"):
            resp = await client.get(path)
            assert resp.headers["cache-control"] == "no-store", path

    async def test_hashed_static_assets_are_immutable_with_etag(self, client) -> None:
        assets = json.loads(MANIFEST.read_text(encoding="utf-8"))
        paths = [
            "/" + assets["styles"][0],
            "/" + assets["entry"]["app"],
            "/" + next(p for p in assets["files"] if p.startswith("fonts/inter.") and p.endswith(".woff2")),
        ]
        for path in paths:
            resp = await client.get(path)
            assert resp.status_code == 200, path
            assert resp.headers["cache-control"] == "public, max-age=31536000, immutable", path
            assert resp.headers.get("etag"), path
            again = await client.get(path, headers={"If-None-Match": resp.headers["etag"]})
            assert again.status_code == 304, path
