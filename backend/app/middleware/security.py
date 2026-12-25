from __future__ import annotations

import logging
import re
import time
import uuid

from fastapi import HTTPException, Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from ..database import clear_db_context

logger = logging.getLogger(__name__)

# Non-upload API requests stay well under this: the largest valid form is an
# envelope plus recipient envelopes (about 7 MB). Evidence upload gets the
# configured upload limit plus room for multipart framing.
DEFAULT_BODY_LIMIT_BYTES = 10 * 1024 * 1024
UPLOAD_OVERHEAD_BYTES = 1024 * 1024
_UPLOAD_PATH = re.compile(r"^/api/v1/reporter/cases/[^/]+/evidence$")


class BodySizeLimitMiddleware:
    """Cap request body size for every HTTP route.

    Content-Length is checked first for a cheap early refusal. The bytes
    actually received are counted as well, so a chunked request without a
    Content-Length header cannot bypass the limit.
    """

    def __init__(
        self,
        app,
        *,
        upload_max_bytes: int,
        default_max_bytes: int = DEFAULT_BODY_LIMIT_BYTES,
    ) -> None:
        self.app = app
        # The upload form carries encrypted_data as a hex string, which is
        # twice the ciphertext byte length. Allow that plus multipart framing.
        self.upload_limit = upload_max_bytes * 2 + UPLOAD_OVERHEAD_BYTES
        self.default_limit = default_max_bytes

    def _is_upload(self, scope) -> bool:
        return scope.get("method") == "POST" and bool(_UPLOAD_PATH.match(scope.get("path", "")))

    def _limit_for(self, scope) -> int:
        return self.upload_limit if self._is_upload(scope) else self.default_limit

    async def _reject(self, send) -> None:
        body = b'{"detail":"Request body too large"}'
        await send(
            {
                "type": "http.response.start",
                "status": 413,
                "headers": [
                    (b"content-type", b"application/json"),
                    (b"content-length", str(len(body)).encode()),
                ],
            }
        )
        await send({"type": "http.response.body", "body": body})

    async def __call__(self, scope, receive, send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        limit = self._limit_for(scope)
        declared: int | None = None
        for name, value in scope.get("headers", []):
            if name.lower() == b"content-length":
                try:
                    declared = int(value)
                except ValueError:
                    declared = None
                break

        if declared is not None:
            if declared > limit:
                await self._reject(send)
                return
            await self.app(scope, receive, send)
            return

        # A GET/HEAD/OPTIONS request has no body. Pass its receive straight
        # through: response code may still watch that channel for disconnect.
        if scope.get("method") not in ("POST", "PUT", "PATCH"):
            await self.app(scope, receive, send)
            return

        # No Content-Length: a chunked request can still carry any body size.
        if self._is_upload(scope):
            # Uploads stream to the route, which enforces max_upload_size and
            # the part parser bounds fields. Count bytes so an endless stream
            # stops at the limit.
            total = 0

            async def counted_receive():
                nonlocal total
                message = await receive()
                if message["type"] == "http.request":
                    total += len(message.get("body", b""))
                    if total > limit:
                        raise HTTPException(status_code=413, detail="Request body too large")
                return message

            await self.app(scope, counted_receive, send)
            return

        # Normal routes have small bodies. Buffer up to the limit, then replay
        # the exact bytes to the app. Refusing before the app starts avoids
        # turning the limit into a route-level parse error.
        chunks: list[bytes] = []
        total = 0
        while True:
            message = await receive()
            if message["type"] == "http.disconnect":
                break
            body = message.get("body", b"")
            total += len(body)
            if total > limit:
                await self._reject(send)
                return
            chunks.append(body)
            if not message.get("more_body", False):
                break
        cached = b"".join(chunks)
        sent = False

        async def replay_receive():
            nonlocal sent
            if not sent:
                sent = True
                return {"type": "http.request", "body": cached, "more_body": False}
            return await receive()

        await self.app(scope, replay_receive, send)


# Public static assets use content-hashed filenames, so they can be cached for
# a year as immutable. HTML, API responses, and everything else stay no-store.
_STATIC_ASSET_PREFIXES = ("/css/", "/js/", "/fonts/", "/img/")


def _is_static_asset(method: str, path: str) -> bool:
    if method not in ("GET", "HEAD"):
        return False
    if path.startswith("/api/"):
        return False
    return path.startswith(_STATIC_ASSET_PREFIXES)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        start = time.monotonic()
        response: Response = await call_next(request)
        duration = time.monotonic() - start

        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "0"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        if _is_static_asset(request.method, request.url.path):
            response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
        else:
            response.headers["Cache-Control"] = "no-store"
        response.headers["Cross-Origin-Opener-Policy"] = "same-origin"
        response.headers["Cross-Origin-Resource-Policy"] = "same-origin"
        response.headers["Cross-Origin-Embedder-Policy"] = "require-corp"
        response.headers["X-Permitted-Cross-Domain-Policies"] = "none"

        if "Content-Security-Policy" not in response.headers:
            csp = (
                "default-src 'self'; "
                "script-src 'self'; "
                "style-src 'self'; "
                "font-src 'self'; "
                "img-src 'self' data:; "
                "connect-src 'self'; "
                "object-src 'none'; "
                "form-action 'self'; "
                "base-uri 'self'; "
                "frame-ancestors 'none'; "
                "upgrade-insecure-requests"
            )
            response.headers["Content-Security-Policy"] = csp

        if duration > 1.0:
            route = request.scope.get("route")
            template = getattr(route, "path", None) if route else None
            logger.warning(
                "Slow request: %.2fs %s %s",
                duration,
                request.method,
                template if isinstance(template, str) else "__unmatched__",
            )

        return response


class CorrelationMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        raw_path = request.scope.get("raw_path") or b""
        raw_query = request.scope.get("query_string") or b""
        if (
            "\x00" in request.url.path
            or "\x00" in request.url.query
            or b"%00" in raw_path.lower()
            or b"%00" in raw_query.lower()
        ):
            return JSONResponse(status_code=400, content={"detail": "Invalid request"})
        clear_db_context()
        correlation_id = request.headers.get("X-Correlation-ID", str(uuid.uuid4()))
        request.state.correlation_id = correlation_id
        try:
            response: Response = await call_next(request)
        finally:
            clear_db_context()
        response.headers["X-Correlation-ID"] = correlation_id
        return response
