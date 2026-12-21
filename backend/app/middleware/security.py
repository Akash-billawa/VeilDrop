from __future__ import annotations

import logging
import time
import uuid

from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from ..database import clear_db_context

logger = logging.getLogger(__name__)

# Public static assets are cacheable with ETag revalidation. HTML, API
# responses, and everything else stay no-store.
_STATIC_ASSET_PREFIXES = ("/css/", "/js/", "/fonts/", "/img/")
_STATIC_ASSET_FILES = {"/favicon.ico", "/robots.txt"}


def _is_static_asset(method: str, path: str) -> bool:
    if method not in ("GET", "HEAD"):
        return False
    if path.startswith("/api/"):
        return False
    return path.startswith(_STATIC_ASSET_PREFIXES) or path in _STATIC_ASSET_FILES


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
            response.headers["Cache-Control"] = "public, no-cache"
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
