"""Schema migrations: numbered files, applied once, recorded."""

from __future__ import annotations

import os

import asyncpg
import pytest
import pytest_asyncio
from app.database import MIGRATIONS_DIR, apply_migrations, create_pool, migration_files

DB_URL = os.getenv(
    "VEILDROP_DATABASE_URL",
    "postgresql://veildrop:veildrop@localhost:5432/veildrop",
)


@pytest_asyncio.fixture(scope="session")
async def pool():
    try:
        p = await asyncpg.create_pool(DB_URL, min_size=1, max_size=4)
    except (OSError, asyncpg.PostgresError) as e:
        pytest.skip(f"PostgreSQL not reachable: {e}")
    yield p
    await p.close()


class TestMigrationFiles:
    def test_directory_exists_and_starts_at_one(self) -> None:
        files = migration_files()
        assert files, f"no migrations found in {MIGRATIONS_DIR}"
        assert files[0][0] == 1, "the baseline must be 001_initial.sql"

    def test_versions_are_unique(self) -> None:
        versions = [version for version, _ in migration_files()]
        assert len(versions) == len(set(versions)), f"duplicate migration numbers: {versions}"


class TestMigrationRunner:
    async def test_baseline_is_recorded(self, pool) -> None:
        async with pool.acquire() as conn:
            versions = {row["version"] for row in await conn.fetch("SELECT version FROM schema_migrations")}
        assert 1 in versions

    async def test_second_run_applies_nothing(self, pool) -> None:
        async with pool.acquire() as conn:
            applied = await apply_migrations(conn)
        assert applied == [], f"migrations re-applied: {applied}"

    async def test_fresh_pool_bootstraps_cleanly(self) -> None:
        p = await create_pool()
        try:
            async with p.acquire() as conn:
                await apply_migrations(conn)
                exists = await conn.fetchval("SELECT to_regclass('public.cases')")
            assert exists is not None
        finally:
            await p.close()
