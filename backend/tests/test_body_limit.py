"""Request body size limit: fast refusal and streamed-body counting."""

from __future__ import annotations

import httpx
from app.main import app
from app.middleware.security import DEFAULT_BODY_LIMIT_BYTES, BodySizeLimitMiddleware


class TestBodyLimit:
    async def test_declared_oversized_body_is_rejected(self) -> None:
        transport = httpx.ASGITransport(app=app, raise_app_exceptions=False)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            res = await client.post(
                "/api/v1/investigator/auth/login",
                content=b"x" * (DEFAULT_BODY_LIMIT_BYTES + 1),
                headers={"Content-Type": "application/json"},
            )
            assert res.status_code == 413
            assert res.json()["detail"] == "Request body too large"

    async def test_streamed_body_without_content_length_is_counted(self) -> None:
        """A chunked body has no Content-Length; the middleware must count bytes."""

        async def raw_post(chunk_size: int, chunks: int) -> int:
            seen: dict[str, int] = {}

            async def receive() -> dict:
                return {"type": "http.request", "body": b"x" * chunk_size, "more_body": True}

            async def send(message: dict) -> None:
                if message["type"] == "http.response.start":
                    seen["status"] = message["status"]

            scope = {
                "type": "http",
                "asgi": {"version": "3.0"},
                "http_version": "1.1",
                "method": "POST",
                "scheme": "http",
                "path": "/api/v1/investigator/auth/login",
                "raw_path": b"/api/v1/investigator/auth/login",
                "query_string": b"",
                "root_path": "",
                "headers": [(b"content-type", b"application/json"), (b"transfer-encoding", b"chunked")],
                "server": ("test", 80),
                "client": ("127.0.0.1", 12345),
            }
            await app(scope, receive, send)
            return seen["status"]

        # No Content-Length header: only byte counting can catch this.
        assert await raw_post(1024 * 1024, DEFAULT_BODY_LIMIT_BYTES // (1024 * 1024) + 2) == 413

    async def test_upload_body_limit_allows_hex_expansion(self) -> None:
        """A 5 MiB file becomes ~10 MiB of hex plus multipart framing."""
        called = {"inner": False}

        async def inner(scope, receive, send) -> None:
            called["inner"] = True
            await send({"type": "http.response.start", "status": 200, "headers": []})
            await send({"type": "http.response.body", "body": b""})

        middleware = BodySizeLimitMiddleware(inner, upload_max_bytes=5 * 1024 * 1024)
        scope = {
            "type": "http",
            "asgi": {"version": "3.0"},
            "http_version": "1.1",
            "method": "POST",
            "scheme": "http",
            "path": "/api/v1/reporter/cases/VEIL-TEST/evidence",
            "raw_path": b"/api/v1/reporter/cases/VEIL-TEST/evidence",
            "query_string": b"",
            "root_path": "",
            "headers": [(b"content-length", str(8 * 1024 * 1024).encode())],
            "server": ("test", 80),
            "client": ("127.0.0.1", 12345),
        }

        async def receive() -> dict:
            return {"type": "http.request", "body": b"", "more_body": False}

        async def send(message: dict) -> None:
            return None

        await middleware(scope, receive, send)
        assert called["inner"] is True

    async def test_small_request_still_works(self) -> None:
        transport = httpx.ASGITransport(app=app, raise_app_exceptions=False)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            res = await client.get("/api/v1/config")
            assert res.status_code == 200
