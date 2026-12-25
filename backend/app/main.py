from __future__ import annotations

import asyncio
import contextlib
import logging
import posixpath
import secrets
from contextlib import asynccontextmanager
from pathlib import Path

import asyncpg
from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.middleware.gzip import GZipMiddleware

from . import __version__
from .config import get_settings
from .database import close_pool, get_pool, init_db
from .middleware.logging import JsonFormatter, RequestLogMiddleware
from .middleware.security import (
    BodySizeLimitMiddleware,
    CorrelationMiddleware,
    SecurityHeadersMiddleware,
)
from .routers import admin, investigator, public, reporter
from .services import metrics
from .services.case import expire_stale_cases

logger = logging.getLogger(__name__)


def _configure_logging(settings) -> None:
    level = getattr(logging, settings.log_level.upper(), logging.INFO)
    if settings.log_format == "json":
        handler = logging.StreamHandler()
        handler.setFormatter(JsonFormatter())
        root = logging.getLogger()
        root.handlers = [handler]
        root.setLevel(level)
    else:
        logging.basicConfig(
            level=level,
            format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        )
    # The default uvicorn access log writes full request paths, which include
    # case IDs. The structured request log above records route templates only.
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)


async def _expiry_sweeper() -> None:
    while True:
        await asyncio.sleep(60)
        try:
            stale = await expire_stale_cases()
            if stale:
                logger.info("Expired %d stale cases", stale)
        except asyncio.CancelledError:
            raise
        except Exception:
            logger.exception("Expiry sweep failed")


@asynccontextmanager
async def lifespan(app: FastAPI):
    s = get_settings()
    _configure_logging(s)
    logger.info("Starting VeilDrop v%s", __version__)

    pool = await get_pool()
    await init_db(pool)

    stale = await expire_stale_cases()
    if stale:
        logger.info("Expired %d stale cases on startup", stale)

    sweeper = asyncio.create_task(_expiry_sweeper())

    logger.info("VeilDrop ready (configured address %s:%s; actual bind is logged by uvicorn)", s.host, s.port)

    try:
        yield
    finally:
        sweeper.cancel()
        with contextlib.suppress(asyncio.CancelledError):
            await sweeper
        await close_pool()
        logger.info("VeilDrop shut down")


s = get_settings()

# The interactive docs list every route and schema. They are a developer tool,
# so they stay closed unless VEILDROP_DOCS_ENABLED=1.
_docs_url = "/docs" if s.docs_enabled else None

app = FastAPI(
    title="VeilDrop API",
    description="Post-Quantum-Ready Zero-Knowledge Anonymous Reporting & Secure Evidence Exchange Platform",
    version=__version__,
    docs_url=_docs_url,
    redoc_url="/redoc" if s.docs_enabled else None,
    openapi_url="/openapi.json" if s.docs_enabled else None,
    lifespan=lifespan,
)

# Only mount CORS when cross-origin access is actually configured. With no
# origins the middleware would still answer preflights, advertising the API to
# origins that are not allowed anything.
if s.cors_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=s.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-Correlation-ID"],
    )
else:
    logger.info("CORS disabled (VEILDROP_CORS_ORIGINS empty); same-origin only")
app.add_middleware(RequestLogMiddleware)
app.add_middleware(CorrelationMiddleware)
app.add_middleware(BodySizeLimitMiddleware, upload_max_bytes=s.effective_max_upload_size)
app.add_middleware(SecurityHeadersMiddleware)
# gzip static assets and the HTML shell on the wire. Caddy also encodes zstd/gzip
# in front of the app; Render serves directly through Cloudflare.
app.add_middleware(GZipMiddleware, minimum_size=1024)

app.include_router(public.router)
app.include_router(reporter.router)
app.include_router(investigator.router)
app.include_router(admin.router)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    """Report which fields failed without echoing the submitted values.

    Pydantic includes the raw input in each error by default. Without this,
    a failed login would reflect the password back in the response body.
    """
    detail = [{"type": err.get("type"), "loc": list(err.get("loc", ())), "msg": err.get("msg")} for err in exc.errors()]
    return JSONResponse(status_code=422, content={"detail": detail})


async def invalid_database_input_handler(request: Request, exc: Exception):
    """Turn database text-input errors into a 400 instead of a 500.

    Normal validation rejects NUL bytes and lone surrogates. This handler is
    the safety net for any text field that still reaches PostgreSQL.
    """
    logger.warning("Rejected invalid database input: %s", type(exc).__name__)
    return JSONResponse(status_code=400, content={"detail": "Invalid input"})


# CharacterNotInRepertoireError is a DataError subclass, so this one handler
# covers NUL bytes and invalid UTF-8 text.
app.add_exception_handler(asyncpg.DataError, invalid_database_input_handler)


@app.exception_handler(Exception)
async def global_handler(request: Request, exc: Exception):
    logger.error("Unhandled: %s %s", type(exc).__name__, exc)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


@app.get("/health")
async def health():
    """Liveness only: the process is up. It does not touch the database, so a
    broken database does not restart a healthy process."""
    return {
        "status": "ok",
        "service": "veildrop",
        "version": __version__,
        "build": get_settings().build_stamp or "dev",
        "docs": "/docs" if get_settings().docs_enabled else None,
    }


@app.get("/ready")
async def ready():
    """Readiness: the app can reach the database and serve requests."""
    try:
        pool = await get_pool()
        async with pool.acquire() as conn:
            await conn.fetchval("SELECT 1")
    except Exception:
        logger.exception("Readiness check failed: database unreachable")
        return JSONResponse(status_code=503, content={"status": "unavailable", "database": "down"})
    return {"status": "ready", "database": "up", "version": __version__}


@app.get("/metrics", include_in_schema=False)
async def metrics_endpoint(authorization: str = Header(None)):
    """Prometheus scrape target. Bearer-token gated; 404 when no token is configured."""
    settings = get_settings()
    if not settings.metrics_token:
        raise HTTPException(status_code=404, detail="Not found")
    presented = authorization.removeprefix("Bearer ") if authorization else ""
    if not secrets.compare_digest(presented, settings.metrics_token):
        raise HTTPException(status_code=401, detail="Authentication required")
    return PlainTextResponse(metrics.render(), media_type="text/plain; version=0.0.4; charset=utf-8")


# The frontend directory also holds tests, package files, js-src, README and
# node_modules. Only the SPA shell and its asset folders are public.
_PUBLIC_STATIC_FILES = frozenset({"index.html", "favicon.ico", "robots.txt"})
_PUBLIC_STATIC_PREFIXES = ("css/", "js/", "fonts/", "img/")


class PublicAssetStaticFiles(StaticFiles):
    """StaticFiles limited to the SPA shell and its asset folders.

    Any other file in the frontend directory is reported as missing.
    """

    async def get_response(self, path, scope):
        candidate = path.replace("\\", "/")
        # Resolve . and .. before the allowlist check, so a path such as
        # "js/../package.json" cannot ride an allowed prefix into an internal
        # file. normpath clamps ".." at the root, so the result stays inside
        # the frontend directory.
        normalized = posixpath.normpath("/" + candidate).lstrip("/")
        if normalized in ("", "."):
            allowed = True
        else:
            allowed = normalized in _PUBLIC_STATIC_FILES or normalized.startswith(_PUBLIC_STATIC_PREFIXES)
        if not allowed:
            raise StarletteHTTPException(status_code=404)
        return await super().get_response(path, scope)


# Serve the single-page frontend from the repository's frontend directory.
# The SPA uses hash routing, so a plain StaticFiles(html=True) mount is sufficient.
# IMPORTANT: mounted last so explicit routes above are never shadowed.
_frontend_dir = Path(__file__).resolve().parents[2] / "frontend"
if _frontend_dir.is_dir():
    app.mount("/", PublicAssetStaticFiles(directory=_frontend_dir, html=True), name="app")
else:
    logger.warning("frontend directory not found at %s; serving API only", _frontend_dir)
