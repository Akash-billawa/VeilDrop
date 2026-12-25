from __future__ import annotations

import json
import logging
import ssl
from contextlib import asynccontextmanager, suppress
from contextvars import ContextVar
from pathlib import Path

import asyncpg
from asyncpg import Pool, Record

from .config import get_settings

logger = logging.getLogger(__name__)

pool: RLSPool | None = None

# Per-request database security context. The pool wrapper copies these values
# into PostgreSQL session settings (app.investigator_id / app.role) on every
# connection checkout, so row-level security policies see the caller identity.
_investigator_ctx: ContextVar[str] = ContextVar("app_investigator_id", default="")
_role_ctx: ContextVar[str] = ContextVar("app_role", default="")


def set_db_context(investigator_id: str, role: str) -> None:
    _investigator_ctx.set(investigator_id or "")
    _role_ctx.set(role or "")


def clear_db_context() -> None:
    _investigator_ctx.set("")
    _role_ctx.set("")


class RLSPool:
    """Pool wrapper that sets the RLS session settings for each checkout.

    Reporter requests run with an empty context (the reporter RLS policies
    apply). Investigator and admin requests run with their id and role set,
    so the assignment-scoped policies are the only path in.
    """

    def __init__(self, inner: Pool) -> None:
        self._inner = inner

    @asynccontextmanager
    async def acquire(self):
        async with self._inner.acquire() as conn:
            try:
                await conn.execute(
                    "SELECT set_config('app.investigator_id', $1, false), set_config('app.role', $2, false)",
                    _investigator_ctx.get(),
                    _role_ctx.get(),
                )
                yield conn
            finally:
                with suppress(Exception):
                    await conn.execute(
                        "SELECT set_config('app.investigator_id', '', false), set_config('app.role', '', false)"
                    )

    async def close(self) -> None:
        await self._inner.close()

    def __getattr__(self, name: str):
        return getattr(self._inner, name)


# Numbered SQL files applied in order. 001_initial is the baseline; new schema
# changes are new files, never edits to an applied one.
MIGRATIONS_DIR = Path(__file__).resolve().parents[1] / "migrations"


def require_row(row: Record | None, what: str) -> Record:
    if row is None:
        raise RuntimeError(f"Expected a row from the database for {what}, but got none")
    return row


async def _init_conn(conn: asyncpg.Connection) -> None:
    await conn.set_type_codec(
        "jsonb",
        encoder=json.dumps,
        decoder=json.loads,
        schema="pg_catalog",
    )


def ssl_arg_for(mode: str, root_cert: str = "") -> bool | str | ssl.SSLContext:
    """Map VEILDROP_DB_SSL_MODE to the value asyncpg expects.

    verify-ca and verify-full build an SSLContext, so a configuration mistake
    fails at startup instead of silently degrading to an unverified link.
    The caller validates the mode (see config.validate_db_ssl_settings).
    """
    if mode == "disable":
        return False
    if mode in ("allow", "prefer", "require"):
        # No certificate is checked, so a CA bundle would be misleading.
        return mode
    if mode == "verify-ca":
        ctx = ssl.create_default_context(cafile=root_cert or None)
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_REQUIRED
        return ctx
    if mode == "verify-full":
        # create_default_context sets check_hostname=True and CERT_REQUIRED.
        return ssl.create_default_context(cafile=root_cert or None)
    raise ValueError(f"unsupported database ssl mode: {mode!r}")


async def create_pool() -> Pool:
    s = get_settings()
    return await asyncpg.create_pool(
        s.database_url,
        min_size=2,
        max_size=s.database_max_connections,
        statement_cache_size=200,
        command_timeout=30,
        init=_init_conn,
        ssl=ssl_arg_for(s.effective_db_ssl_mode, s.db_ssl_root_cert),
    )


def migration_files() -> list[tuple[int, Path]]:
    """Every migration on disk, oldest first. Names are NNN_description.sql."""
    found: list[tuple[int, Path]] = []
    for path in sorted(MIGRATIONS_DIR.glob("*.sql")):
        prefix = path.name.split("_", 1)[0]
        if not prefix.isdigit():
            raise RuntimeError(f"Migration file must start with a number: {path.name}")
        found.append((int(prefix), path))
    return sorted(found)


async def apply_migrations(conn: asyncpg.Connection) -> list[int]:
    """Apply pending migrations and record each one. Returns versions applied."""
    await conn.execute(
        "CREATE TABLE IF NOT EXISTS schema_migrations ("
        "version INTEGER PRIMARY KEY, "
        "applied_at TIMESTAMPTZ NOT NULL DEFAULT now())"
    )
    applied = {row["version"] for row in await conn.fetch("SELECT version FROM schema_migrations")}
    ran: list[int] = []
    for version, path in migration_files():
        if version in applied:
            continue
        sql = path.read_text(encoding="utf-8")
        async with conn.transaction():
            await conn.execute(sql)
            await conn.execute("INSERT INTO schema_migrations (version) VALUES ($1)", version)
        logger.info("Applied migration %s", path.name)
        ran.append(version)
    return ran


async def init_db(p: Pool | RLSPool) -> None:
    async with p.acquire() as conn:
        await apply_migrations(conn)

        existing = await conn.fetchval("SELECT version FROM crypto_versions WHERE version = 1")
        if existing is None:
            suite = {
                "version": 1,
                "name": "hpke-dhkem-x25519-hkdf-sha256-aes256gcm",
                "sym_alg": "AES-256-GCM",
                "sym_key_bytes": 32,
                "sym_nonce_bytes": 12,
                "sym_tag_bytes": 16,
                "kdf": "HKDF-SHA-256",
                "kdf_salt_bytes": 32,
                "hpke_kem": "DHKEM(X25519)",
                "hpke_kdf": "HKDF-SHA256",
                "hpke_aead": "AES-256-GCM",
                "signing": "Ed25519",
                "envelope": "HPKE-BASE",
            }
            await conn.execute(
                "INSERT INTO crypto_versions (version, algorithm_name, parameters, active) "
                "VALUES (1, $1, $2::JSONB, true)",
                suite["name"],
                suite,
            )

        v2 = await conn.fetchval("SELECT version FROM crypto_versions WHERE version = 2")
        if v2 is None:
            suite_v2 = {
                "version": 2,
                "name": "hpke-hybrid-mlkem768-x25519-hkdf-sha256-aes256gcm",
                "sym_alg": "AES-256-GCM",
                "sym_key_bytes": 32,
                "sym_nonce_bytes": 12,
                "sym_tag_bytes": 16,
                "kdf": "HKDF-SHA-256",
                "kdf_salt_bytes": 32,
                "hpke_kem": "HYBRID(MLKEM-768 + DHKEM-X25519)",
                "hpke_kdf": "HKDF-SHA256",
                "hpke_aead": "AES-256-GCM",
                "signing": "Ed25519+ML-DSA-65",
                "envelope": "HPKE-BASE-DUAL-KEM",
            }
            # One active version is allowed (uq_crypto_versions_one_active):
            # switch v1 off before inserting v2 as the active row.
            await conn.execute("UPDATE crypto_versions SET active = false WHERE version = 1 AND active")
            await conn.execute(
                "INSERT INTO crypto_versions (version, algorithm_name, parameters, active) "
                "VALUES (2, $1, $2::JSONB, true)",
                suite_v2["name"],
                suite_v2,
            )
        else:
            # Upgraded installs: v2 is the active suite (was inactive before
            # the post-quantum upgrade). Idempotent; safe on every boot.
            await conn.execute("UPDATE crypto_versions SET active = false WHERE version = 1 AND active")
            await conn.execute("UPDATE crypto_versions SET active = true WHERE version = 2 AND NOT active")

        logger.info("Database schema and RLS initialized")


async def get_pool() -> RLSPool:
    global pool
    if pool is None:
        pool = RLSPool(await create_pool())
    return pool


async def close_pool() -> None:
    global pool
    if pool is not None:
        await pool.close()
        pool = None
