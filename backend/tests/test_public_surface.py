"""Public, unauthenticated surface: health, readiness, runtime config, keys."""

from __future__ import annotations

import httpx
import pytest_asyncio
from app.main import app


@pytest_asyncio.fixture(scope="session")
async def client():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as http_client:
        yield http_client


class TestHealth:
    async def test_liveness_reports_version_and_build(self, client) -> None:
        resp = await client.get("/health")
        assert resp.status_code == 200
        body = resp.json()
        assert body["status"] == "ok"
        assert body["service"] == "veildrop"
        assert body["version"]
        assert body["build"]

    async def test_readiness_checks_the_database(self, client) -> None:
        resp = await client.get("/ready")
        assert resp.status_code == 200
        assert resp.json()["database"] == "up"


class TestDocsGating:
    async def test_docs_are_closed_by_default(self, client) -> None:
        assert (await client.get("/docs")).status_code == 404
        assert (await client.get("/redoc")).status_code == 404
        assert (await client.get("/openapi.json")).status_code == 404


class TestRuntimeConfig:
    async def test_config_exposes_only_non_secrets(self, client) -> None:
        resp = await client.get("/api/v1/config")
        assert resp.status_code == 200
        body = resp.json()
        assert set(body) == {"contact_email", "crypto_version", "version"}

    async def test_receipt_keys_are_published(self, client) -> None:
        resp = await client.get("/api/v1/receipts/keys")
        assert resp.status_code == 200
        body = resp.json()
        assert "keys" in body
        for key in body["keys"]:
            assert set(key) >= {"key_id", "public_key", "algorithm"}
            # Only public material leaves the server: 32 raw bytes, hex encoded.
            assert len(key["public_key"]) == 64
