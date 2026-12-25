"""Live-database tests for VEILDROP_EVIDENCE_STORAGE=db."""

from __future__ import annotations

import os
import secrets
import shutil
from pathlib import Path

import asyncpg
import httpx
import pytest
import pytest_asyncio
from app.config import get_settings
from app.database import clear_db_context
from app.main import app
from app.services import auth as auth_svc
from app.services import case as case_svc
from app.services import evidence as ev_svc
from app.services.reporter_auth import PROOF_HEADER, proof_hash

pytestmark = pytest.mark.asyncio

DB_URL = os.getenv(
    "VEILDROP_DATABASE_URL",
    "postgresql://veildrop:veildrop@localhost:5432/veildrop",
)

MISSING_DETAIL = "This file is no longer stored on this server"


@pytest_asyncio.fixture(scope="module")
async def pool():
    try:
        p = await asyncpg.create_pool(DB_URL, min_size=1, max_size=10)
    except (OSError, asyncpg.PostgresError) as e:
        pytest.skip(f"PostgreSQL not reachable: {e}")
    yield p
    await p.close()


@pytest.fixture
def db_mode(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> Path:
    upload_dir = tmp_path / "uploads"
    monkeypatch.setenv("VEILDROP_EVIDENCE_STORAGE", "db")
    monkeypatch.setenv("VEILDROP_UPLOAD_DIR", str(upload_dir))
    get_settings.cache_clear()
    try:
        yield upload_dir
    finally:
        get_settings.cache_clear()


async def _make_case(reporter_proof_hash: bytes | None = None) -> dict:
    return await case_svc.create_case(
        ciphertext=os.urandom(24),
        nonce=os.urandom(12),
        tag=os.urandom(16),
        aad=b"veildrop:report:evdb-test:v1",
        wrapped_dek=os.urandom(44),
        envelope_algorithm="hpke-dhkem-x25519-hkdf-sha256-aes256gcm",
        crypto_version=1,
        reporter_proof_hash=reporter_proof_hash,
    )


async def _cleanup_case(pool: asyncpg.Pool, case_id: str) -> None:
    async with pool.acquire() as conn:
        await conn.execute("DELETE FROM cases WHERE case_id = $1", case_id)


async def _cleanup_investigator(pool: asyncpg.Pool, investigator_id: str) -> None:
    async with pool.acquire() as conn:
        await conn.execute("DELETE FROM investigators WHERE investigator_id = $1", investigator_id)


class TestEvidenceDbStorage:
    async def test_store_in_db_mode_inserts_blob_without_disk_file(
        self,
        pool: asyncpg.Pool,
        db_mode: Path,
    ) -> None:
        case = await _make_case()
        case_id = case["case_id"]
        payload = os.urandom(512)
        try:
            stored = await ev_svc.store(
                case_id=case_id,
                encrypted_data=payload,
                crypto_metadata={"v": 3, "alg": "aes-256-gcm"},
                original_size=len(payload),
            )
            async with pool.acquire() as conn:
                blob = await conn.fetchval(
                    "SELECT data FROM evidence_blobs WHERE evidence_id = $1",
                    stored["evidence_id"],
                )
            assert blob is not None
            assert bytes(blob) == payload
            assert not db_mode.exists() or list(db_mode.rglob("*")) == []

            rows = await ev_svc.list_for_case(case_id)
            assert len(rows) == 1
            assert rows[0]["available"] is True
        finally:
            await _cleanup_case(pool, case_id)

    async def test_db_mode_per_file_cap(
        self,
        pool: asyncpg.Pool,
        monkeypatch: pytest.MonkeyPatch,
        tmp_path: Path,
    ) -> None:
        upload_dir = tmp_path / "uploads"
        monkeypatch.setenv("VEILDROP_EVIDENCE_STORAGE", "db")
        monkeypatch.setenv("VEILDROP_UPLOAD_DIR", str(upload_dir))
        monkeypatch.setenv("VEILDROP_EVIDENCE_DB_MAX_FILE_BYTES", "1024")
        get_settings.cache_clear()
        case = await _make_case()
        case_id = case["case_id"]
        try:
            with pytest.raises(ValueError, match="maximum"):
                await ev_svc.store(
                    case_id=case_id,
                    encrypted_data=os.urandom(1025),
                    crypto_metadata={"v": 3},
                    original_size=1025,
                )
            async with pool.acquire() as conn:
                ev_count = await conn.fetchval(
                    "SELECT COUNT(*) FROM encrypted_evidence WHERE case_id = $1",
                    case_id,
                )
                blob_count = await conn.fetchval(
                    "SELECT COUNT(*) FROM evidence_blobs b "
                    "JOIN encrypted_evidence e ON e.evidence_id = b.evidence_id "
                    "WHERE e.case_id = $1",
                    case_id,
                )
            assert ev_count == 0
            assert blob_count == 0
        finally:
            get_settings.cache_clear()
            await _cleanup_case(pool, case_id)

    async def test_db_mode_total_cap(
        self,
        pool: asyncpg.Pool,
        monkeypatch: pytest.MonkeyPatch,
        tmp_path: Path,
    ) -> None:
        async with pool.acquire() as conn:
            existing_total = int(await conn.fetchval("SELECT COALESCE(SUM(encrypted_size), 0) FROM encrypted_evidence"))
        upload_dir = tmp_path / "uploads"
        monkeypatch.setenv("VEILDROP_EVIDENCE_STORAGE", "db")
        monkeypatch.setenv("VEILDROP_UPLOAD_DIR", str(upload_dir))
        # Relative to any pre-existing rows in the shared test database:
        # 1024 fits, 1024 + 1024 (2048) exceeds 1500.
        monkeypatch.setenv("VEILDROP_EVIDENCE_DB_TOTAL_CAP_BYTES", str(existing_total + 1500))
        get_settings.cache_clear()
        case = await _make_case()
        case_id = case["case_id"]
        try:
            await ev_svc.store(
                case_id=case_id,
                encrypted_data=os.urandom(1024),
                crypto_metadata={"v": 3},
                original_size=1024,
            )
            with pytest.raises(ValueError, match="total cap"):
                await ev_svc.store(
                    case_id=case_id,
                    encrypted_data=os.urandom(1024),
                    crypto_metadata={"v": 3},
                    original_size=1024,
                )
            async with pool.acquire() as conn:
                ev_count = await conn.fetchval(
                    "SELECT COUNT(*) FROM encrypted_evidence WHERE case_id = $1",
                    case_id,
                )
                blob_count = await conn.fetchval(
                    "SELECT COUNT(*) FROM evidence_blobs b "
                    "JOIN encrypted_evidence e ON e.evidence_id = b.evidence_id "
                    "WHERE e.case_id = $1",
                    case_id,
                )
            assert ev_count == 1
            assert blob_count == 1
        finally:
            get_settings.cache_clear()
            await _cleanup_case(pool, case_id)

    async def test_survives_empty_or_removed_upload_dir(
        self,
        pool: asyncpg.Pool,
        db_mode: Path,
    ) -> None:
        case = await _make_case()
        case_id = case["case_id"]
        payload = os.urandom(384)
        try:
            await ev_svc.store(
                case_id=case_id,
                encrypted_data=payload,
                crypto_metadata={"v": 3},
                original_size=len(payload),
            )
            if db_mode.exists():
                shutil.rmtree(db_mode)

            rows = await ev_svc.list_for_case(case_id)
            assert len(rows) == 1
            assert rows[0]["available"] is True
            assert await ev_svc.read_file(rows[0], case_id) == payload
        finally:
            await _cleanup_case(pool, case_id)

    async def test_disk_fallback_after_blob_deleted(
        self,
        pool: asyncpg.Pool,
        db_mode: Path,
    ) -> None:
        case = await _make_case()
        case_id = case["case_id"]
        payload = os.urandom(320)
        try:
            stored = await ev_svc.store(
                case_id=case_id,
                encrypted_data=payload,
                crypto_metadata={"v": 3},
                original_size=len(payload),
            )
            async with pool.acquire() as conn:
                await conn.execute("DELETE FROM evidence_blobs WHERE evidence_id = $1", stored["evidence_id"])

            case_dir = db_mode / case_id
            case_dir.mkdir(parents=True, exist_ok=True)
            (case_dir / stored["object_key"]).write_bytes(payload)

            rows = await ev_svc.list_for_case(case_id)
            assert len(rows) == 1
            assert rows[0]["available"] is True
            assert await ev_svc.read_file(rows[0], case_id) == payload
        finally:
            await _cleanup_case(pool, case_id)

    async def test_missing_everywhere_reports_unavailable_and_none(
        self,
        pool: asyncpg.Pool,
        db_mode: Path,
    ) -> None:
        case = await _make_case()
        case_id = case["case_id"]
        payload = os.urandom(256)
        try:
            stored = await ev_svc.store(
                case_id=case_id,
                encrypted_data=payload,
                crypto_metadata={"v": 3},
                original_size=len(payload),
            )
            async with pool.acquire() as conn:
                await conn.execute("DELETE FROM evidence_blobs WHERE evidence_id = $1", stored["evidence_id"])

            rows = await ev_svc.list_for_case(case_id)
            assert len(rows) == 1
            assert rows[0]["available"] is False
            assert await ev_svc.read_file(rows[0], case_id) is None
        finally:
            await _cleanup_case(pool, case_id)

    async def test_reporter_route_returns_410_when_blob_missing(
        self,
        pool: asyncpg.Pool,
        db_mode: Path,
    ) -> None:
        proof = secrets.token_hex(32)
        case = await _make_case(reporter_proof_hash=proof_hash(proof))
        case_id = case["case_id"]
        try:
            stored = await ev_svc.store(
                case_id=case_id,
                encrypted_data=os.urandom(256),
                crypto_metadata={"v": 3},
                original_size=256,
            )
            async with pool.acquire() as conn:
                await conn.execute("DELETE FROM evidence_blobs WHERE evidence_id = $1", stored["evidence_id"])

            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
                resp = await client.get(
                    f"/api/v1/reporter/cases/{case_id}/evidence/{stored['evidence_id']}",
                    headers={PROOF_HEADER: proof},
                )
            assert resp.status_code == 410
            assert resp.json() == {"detail": MISSING_DETAIL}
        finally:
            await _cleanup_case(pool, case_id)

    async def test_investigator_route_reports_availability_and_410(
        self,
        pool: asyncpg.Pool,
        db_mode: Path,
    ) -> None:
        inv = await auth_svc.create_investigator(
            username="evdb_" + secrets.token_hex(4),
            password=secrets.token_urlsafe(18),
            role="security_admin",
        )
        inv_id = inv["investigator_id"]
        case = await _make_case()
        case_id = case["case_id"]
        try:
            await case_svc.assign_case(case_id, inv_id, "read")
            stored = await ev_svc.store(
                case_id=case_id,
                encrypted_data=os.urandom(256),
                crypto_metadata={"v": 3},
                original_size=256,
            )
            session = await auth_svc.create_session(inv_id)
            headers = {"Authorization": f"Bearer {session['session_token']}"}
            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
                before = await client.get(f"/api/v1/investigator/cases/{case_id}", headers=headers)
                assert before.status_code == 200
                assert before.json()["evidence"][0]["available"] is True

                async with pool.acquire() as conn:
                    await conn.execute("DELETE FROM evidence_blobs WHERE evidence_id = $1", stored["evidence_id"])

                after = await client.get(f"/api/v1/investigator/cases/{case_id}", headers=headers)
                assert after.status_code == 200
                assert after.json()["evidence"][0]["available"] is False

                download = await client.get(
                    f"/api/v1/investigator/cases/{case_id}/evidence/{stored['evidence_id']}",
                    headers=headers,
                )
                assert download.status_code == 410
                assert download.json() == {"detail": MISSING_DETAIL}
        finally:
            clear_db_context()
            await _cleanup_case(pool, case_id)
            await _cleanup_investigator(pool, inv_id)
