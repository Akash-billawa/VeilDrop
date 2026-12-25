"""Public, unauthenticated surface: health, readiness, runtime config, keys."""

from __future__ import annotations

import httpx
import pytest_asyncio
from app.config import get_settings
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
        assert set(body) == {
            "contact_email",
            "hosting_providers",
            "quick_exit_url",
            "max_files_per_case",
            "max_upload_size",
            "crypto_version",
            "crypto_suite",
            "version",
            "case_code_salt",
        }
        assert body["quick_exit_url"].startswith("http")
        assert body["max_files_per_case"] >= 1
        assert body["max_upload_size"] >= 1
        # The suite is published so clients can see the post-quantum algorithms.
        assert body["crypto_version"] == 2
        assert body["crypto_suite"]["signing"] == "Ed25519+ML-DSA-65"
        assert "MLKEM-768" in body["crypto_suite"]["hpke_kem"]

    async def test_receipt_keys_are_published(self, client) -> None:
        resp = await client.get("/api/v1/receipts/keys")
        assert resp.status_code == 200
        body = resp.json()
        assert "keys" in body
        for key in body["keys"]:
            assert set(key) >= {"key_id", "public_key", "algorithm"}
            # Only public material leaves the server. Ed25519 keys are 32 raw
            # bytes (64 hex); ML-DSA-65 keys are 1952 raw bytes (3904 hex).
            if key["algorithm"] == "ML-DSA-65":
                assert len(key["public_key"]) == 3904
            else:
                assert key["algorithm"] == "Ed25519"
                assert len(key["public_key"]) == 64


class TestDemoViewerConfig:
    _EXPECTED_DEFAULT_KEYS = {
        "contact_email",
        "hosting_providers",
        "quick_exit_url",
        "max_files_per_case",
        "max_upload_size",
        "crypto_version",
        "crypto_suite",
        "version",
        "case_code_salt",
    }

    async def test_demo_viewer_exposed_when_both_set(self, client, monkeypatch) -> None:
        try:
            monkeypatch.setenv("VEILDROP_DEMO_VIEWER_USERNAME", "viewer-demo")
            monkeypatch.setenv("VEILDROP_DEMO_VIEWER_PASSWORD", "dummy-viewer-pass-not-real")
            get_settings.cache_clear()
            resp = await client.get("/api/v1/config")
            assert resp.status_code == 200
            body = resp.json()
            assert body["demo_viewer"] == {
                "username": "viewer-demo",
                "password": "dummy-viewer-pass-not-real",
            }
            assert set(body) >= self._EXPECTED_DEFAULT_KEYS
        finally:
            monkeypatch.delenv("VEILDROP_DEMO_VIEWER_USERNAME", raising=False)
            monkeypatch.delenv("VEILDROP_DEMO_VIEWER_PASSWORD", raising=False)
            get_settings.cache_clear()

    async def test_demo_viewer_absent_when_only_one_set(self, client, monkeypatch) -> None:
        try:
            monkeypatch.setenv("VEILDROP_DEMO_VIEWER_USERNAME", "viewer-demo")
            monkeypatch.delenv("VEILDROP_DEMO_VIEWER_PASSWORD", raising=False)
            get_settings.cache_clear()
            resp = await client.get("/api/v1/config")
            assert resp.status_code == 200
            assert "demo_viewer" not in resp.json()

            monkeypatch.delenv("VEILDROP_DEMO_VIEWER_USERNAME", raising=False)
            monkeypatch.setenv("VEILDROP_DEMO_VIEWER_PASSWORD", "dummy-viewer-pass-not-real")
            get_settings.cache_clear()
            resp = await client.get("/api/v1/config")
            assert resp.status_code == 200
            assert "demo_viewer" not in resp.json()
        finally:
            monkeypatch.delenv("VEILDROP_DEMO_VIEWER_USERNAME", raising=False)
            monkeypatch.delenv("VEILDROP_DEMO_VIEWER_PASSWORD", raising=False)
            get_settings.cache_clear()

    async def test_demo_viewer_absent_by_default(self, client, monkeypatch) -> None:
        try:
            monkeypatch.delenv("VEILDROP_DEMO_VIEWER_USERNAME", raising=False)
            monkeypatch.delenv("VEILDROP_DEMO_VIEWER_PASSWORD", raising=False)
            get_settings.cache_clear()
            resp = await client.get("/api/v1/config")
            assert resp.status_code == 200
            body = resp.json()
            assert "demo_viewer" not in body
            assert set(body) == self._EXPECTED_DEFAULT_KEYS
        finally:
            monkeypatch.delenv("VEILDROP_DEMO_VIEWER_USERNAME", raising=False)
            monkeypatch.delenv("VEILDROP_DEMO_VIEWER_PASSWORD", raising=False)
            get_settings.cache_clear()
