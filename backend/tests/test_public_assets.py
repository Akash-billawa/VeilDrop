"""Only the SPA shell and its asset folders are public static files."""

from __future__ import annotations

import json
import pathlib

import httpx
import pytest
import pytest_asyncio
from app.main import app

MANIFEST = pathlib.Path(__file__).resolve().parents[2] / "frontend" / "assets-manifest.json"


@pytest_asyncio.fixture(scope="session")
async def client():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as http_client:
        yield http_client


@pytest.fixture(scope="session")
def assets() -> dict:
    return json.loads(MANIFEST.read_text(encoding="utf-8"))


class TestPublicAssets:
    async def test_spa_and_assets_are_served(self, client, assets) -> None:
        js = assets["entry"]["app"]
        css = assets["styles"][0]
        paths = ["/", "/index.html", f"/{css}", f"/{js}", "/fonts/inter.woff2"]
        for path in paths:
            if path == "/fonts/inter.woff2":
                path = "/" + next(p for p in assets["files"] if p.startswith("fonts/inter.") and p.endswith(".woff2"))
            resp = await client.get(path)
            assert resp.status_code == 200, path
        assert "VeilDrop" in (await client.get("/")).text

    async def test_internal_files_are_hidden(self, client) -> None:
        for path in (
            "/README.md",
            "/package.json",
            "/package-lock.json",
            "/assets-manifest.json",
            "/index.template.html",
            "/js-src/pq-entry.js",
            "/css-src/tokens.css",
            "/fonts-src/inter.woff2",
            "/img-src/logo.png",
            "/tests/crypto.test.cjs",
            "/tests/e2e-investigator.py",
            "/node_modules/.package-lock.json",
            "/css/../README.md",
            "/css/../package.json",
            "/js/../js-src/pq-entry.js",
        ):
            resp = await client.get(path)
            assert resp.status_code == 404, path

    async def test_dot_segments_cannot_escape_an_allowed_prefix(self, client, assets) -> None:
        """A raw ASGI path keeps its dot segments; an HTTP client may not.

        "js/../package.json" starts with an allowed prefix but resolves to an
        internal file. The allowlist must check the resolved path.
        """

        async def raw_status(raw_path: str) -> int:
            seen: dict[str, int] = {}

            body_sent = False

            async def receive() -> dict:
                nonlocal body_sent
                if not body_sent:
                    body_sent = True
                    return {"type": "http.request", "body": b"", "more_body": False}
                return {"type": "http.disconnect"}

            async def send(message: dict) -> None:
                if message["type"] == "http.response.start":
                    seen["status"] = message["status"]

            scope = {
                "type": "http",
                "asgi": {"version": "3.0"},
                "http_version": "1.1",
                "method": "GET",
                "scheme": "http",
                "path": raw_path,
                "raw_path": raw_path.encode(),
                "query_string": b"",
                "root_path": "",
                "headers": [],
                "server": ("test", 80),
                "client": ("127.0.0.1", 12345),
            }
            await app(scope, receive, send)
            return seen["status"]

        for path in (
            "/js/../package.json",
            "/css/../README.md",
            "/img/../../backend/app/main.py",
            "/js/../../frontend/package.json",
        ):
            assert await raw_status(path) == 404, path
        assert await raw_status("/" + assets["entry"]["app"]) == 200
