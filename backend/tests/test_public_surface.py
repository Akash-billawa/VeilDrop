"""Public, unauthenticated surface: health, readiness, runtime config, keys."""

from __future__ import annotations

import os
import secrets

import asyncpg
import httpx
import pytest
import pytest_asyncio
from app.config import get_settings
from app.main import app
from app.services import auth as auth_svc


@pytest_asyncio.fixture(scope="session")
async def client():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as http_client:
        yield http_client


DB_URL = os.getenv(
    "VEILDROP_DATABASE_URL",
    "postgresql://veildrop:veildrop@localhost:5432/veildrop",
)


@pytest_asyncio.fixture(scope="module")
async def pool():
    try:
        p = await asyncpg.create_pool(DB_URL, min_size=1, max_size=4)
    except (OSError, asyncpg.PostgresError) as e:
        pytest.skip(f"PostgreSQL not reachable: {e}")
    yield p
    await p.close()


async def _make_account(pool, *, is_demo: bool, active: bool = True) -> str:
    """Create a throwaway investigator; return its username."""
    username = "viewer-demo-" + secrets.token_hex(4)
    passphrase = "dummy-password-not-real"
    inv = await auth_svc.create_investigator(username=username, password=passphrase, role="investigator")
    await pool.execute(
        "UPDATE investigators SET is_demo = $2, active = $3 WHERE investigator_id = $1",
        inv["investigator_id"],
        is_demo,
        active,
    )
    return username


async def _drop_account(pool, username: str) -> None:
    await pool.execute("DELETE FROM investigators WHERE username = $1", username)


class TestHealth:
    async def test_liveness_is_minimal(self, client) -> None:
        resp = await client.get("/health")
        assert resp.status_code == 200
        assert resp.json() == {"status": "ok"}
        assert resp.headers["cache-control"] == "no-store"
        # No build stamp, docs path, version string, or server banner.
        for leaked in ("build", "docs", "version", "service"):
            assert leaked not in resp.text.lower(), leaked
        assert "server" not in {k.lower() for k in resp.headers}
        assert "x-powered-by" not in {k.lower() for k in resp.headers}

    async def test_readiness_checks_the_database(self, client) -> None:
        resp = await client.get("/ready")
        assert resp.status_code == 200
        assert resp.json() == {"status": "ok", "db": "ok"}
        assert resp.headers["cache-control"] == "no-store"

    async def test_readiness_returns_503_with_no_error_detail(self, client, monkeypatch) -> None:
        import app.main as main_module

        async def unreachable():
            raise RuntimeError("secret dsn hostname leaked here")

        monkeypatch.setattr(main_module, "get_pool", unreachable)
        resp = await client.get("/ready")
        assert resp.status_code == 503
        assert resp.json() == {"status": "degraded", "db": "error"}
        assert "secret" not in resp.text
        assert resp.headers["cache-control"] == "no-store"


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
            "registration_mode",
        }
        assert body["quick_exit_url"].startswith("http")
        assert body["registration_mode"] in ("closed", "invite", "open")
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
        "registration_mode",
    }

    async def test_demo_viewer_exposed_for_an_active_demo_account(self, client, pool, monkeypatch) -> None:
        username = await _make_account(pool, is_demo=True)
        try:
            monkeypatch.setenv("VEILDROP_DEMO_VIEWER_USERNAME", username)
            monkeypatch.setenv("VEILDROP_DEMO_VIEWER_PASSWORD", "dummy-viewer-pass-not-real")
            get_settings.cache_clear()
            resp = await client.get("/api/v1/config")
            assert resp.status_code == 200
            body = resp.json()
            assert body["demo_viewer"] == {
                "username": username,
                "password": "dummy-viewer-pass-not-real",
            }
            assert set(body) >= self._EXPECTED_DEFAULT_KEYS
        finally:
            monkeypatch.delenv("VEILDROP_DEMO_VIEWER_USERNAME", raising=False)
            monkeypatch.delenv("VEILDROP_DEMO_VIEWER_PASSWORD", raising=False)
            get_settings.cache_clear()
            await _drop_account(pool, username)

    async def test_demo_viewer_absent_for_a_non_demo_account(self, client, pool, monkeypatch) -> None:
        username = await _make_account(pool, is_demo=False)
        try:
            monkeypatch.setenv("VEILDROP_DEMO_VIEWER_USERNAME", username)
            monkeypatch.setenv("VEILDROP_DEMO_VIEWER_PASSWORD", "dummy-viewer-pass-not-real")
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
            await _drop_account(pool, username)

    async def test_demo_viewer_absent_for_an_inactive_demo_account(self, client, pool, monkeypatch) -> None:
        username = await _make_account(pool, is_demo=True, active=False)
        try:
            monkeypatch.setenv("VEILDROP_DEMO_VIEWER_USERNAME", username)
            monkeypatch.setenv("VEILDROP_DEMO_VIEWER_PASSWORD", "dummy-viewer-pass-not-real")
            get_settings.cache_clear()
            resp = await client.get("/api/v1/config")
            assert resp.status_code == 200
            assert "demo_viewer" not in resp.json()
        finally:
            monkeypatch.delenv("VEILDROP_DEMO_VIEWER_USERNAME", raising=False)
            monkeypatch.delenv("VEILDROP_DEMO_VIEWER_PASSWORD", raising=False)
            get_settings.cache_clear()
            await _drop_account(pool, username)

    async def test_demo_viewer_absent_when_the_account_does_not_exist(self, client, monkeypatch) -> None:
        try:
            monkeypatch.setenv("VEILDROP_DEMO_VIEWER_USERNAME", "viewer-demo-missing-" + secrets.token_hex(4))
            monkeypatch.setenv("VEILDROP_DEMO_VIEWER_PASSWORD", "dummy-viewer-pass-not-real")
            get_settings.cache_clear()
            resp = await client.get("/api/v1/config")
            assert resp.status_code == 200
            assert "demo_viewer" not in resp.json()
        finally:
            monkeypatch.delenv("VEILDROP_DEMO_VIEWER_USERNAME", raising=False)
            monkeypatch.delenv("VEILDROP_DEMO_VIEWER_PASSWORD", raising=False)
            get_settings.cache_clear()

    async def test_demo_viewer_absent_when_only_one_set(self, client, pool, monkeypatch) -> None:
        username = await _make_account(pool, is_demo=True)
        try:
            monkeypatch.setenv("VEILDROP_DEMO_VIEWER_USERNAME", username)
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
            await _drop_account(pool, username)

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
