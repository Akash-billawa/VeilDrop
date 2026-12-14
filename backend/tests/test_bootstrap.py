"""First-admin bootstrap: password rules and the single-admin guard."""

from __future__ import annotations

import os

import asyncpg
import pytest
import pytest_asyncio
from app.services.bootstrap import create_first_admin, validate_admin_password

DB_URL = os.getenv(
    "VEILDROP_DATABASE_URL",
    "postgresql://veildrop:veildrop@localhost:5432/veildrop",
)
STRONG = "V3il-Drop!test#2026"


@pytest_asyncio.fixture(scope="session")
async def pool():
    try:
        p = await asyncpg.create_pool(DB_URL, min_size=1, max_size=4)
    except (OSError, asyncpg.PostgresError) as e:
        pytest.skip(f"PostgreSQL not reachable: {e}")
    yield p
    await p.close()


class TestPasswordRules:
    def test_short_password_rejected(self) -> None:
        with pytest.raises(ValueError, match="at least"):
            validate_admin_password("Short1!")

    def test_blocked_password_rejected(self) -> None:
        with pytest.raises(ValueError, match="blocked"):
            validate_admin_password("changeme12345678")

    def test_single_character_class_rejected(self) -> None:
        with pytest.raises(ValueError, match="at least three"):
            validate_admin_password("aaaaaaaaaaaaaaaaaaaa")

    def test_strong_password_accepted(self) -> None:
        validate_admin_password(STRONG)


class TestFirstAdmin:
    async def test_refuses_once_an_admin_exists(self, pool) -> None:
        async with pool.acquire() as conn:
            active = await conn.fetchval("SELECT count(*) FROM investigators WHERE role = 'security_admin' AND active")

        if active:
            with pytest.raises(RuntimeError, match="already exists"):
                await create_first_admin("bootstrap-test", STRONG)
            return

        created = await create_first_admin("bootstrap-test", STRONG, "Bootstrap Test")
        try:
            with pytest.raises(RuntimeError, match="already exists"):
                await create_first_admin("bootstrap-test-2", STRONG)
        finally:
            async with pool.acquire() as conn:
                await conn.execute(
                    "DELETE FROM investigators WHERE investigator_id = $1",
                    created["investigator_id"],
                )
