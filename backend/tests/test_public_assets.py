"""Only the SPA shell and its asset folders are public static files."""

from __future__ import annotations

import httpx
import pytest_asyncio
from app.main import app


@pytest_asyncio.fixture(scope="session")
async def client():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as http_client:
        yield http_client


class TestPublicAssets:
    async def test_spa_and_assets_are_served(self, client) -> None:
        for path in ("/", "/index.html", "/css/tokens.css", "/js/ui.js", "/fonts/inter.woff2"):
            resp = await client.get(path)
            assert resp.status_code == 200, path
        assert "VeilDrop" in (await client.get("/")).text

    async def test_internal_files_are_hidden(self, client) -> None:
        for path in (
            "/README.md",
            "/package.json",
            "/package-lock.json",
            "/js-src/pq-entry.js",
            "/tests/crypto.test.cjs",
            "/tests/e2e-investigator.py",
            "/node_modules/.package-lock.json",
            "/css/../README.md",
            "/css/../package.json",
            "/js/../js-src/pq-entry.js",
        ):
            resp = await client.get(path)
            assert resp.status_code == 404, path
