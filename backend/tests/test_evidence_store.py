"""Evidence storage: the file limit must be checked before writing to disk."""

from __future__ import annotations

from types import SimpleNamespace

import pytest
from app.services import evidence as ev_svc


class _NoopTransaction:
    async def __aenter__(self):
        return self

    async def __aexit__(self, *exc):
        return False


class _FakeConnection:
    def __init__(self, count: int) -> None:
        self.count = count

    async def execute(self, *args, **kwargs):
        return "SELECT 1"

    async def fetchval(self, *args, **kwargs):
        return self.count

    async def fetchrow(self, *args, **kwargs):
        raise AssertionError("an over-limit upload must not insert a row")

    def transaction(self):
        return _NoopTransaction()


class _FakeAcquire:
    def __init__(self, conn: _FakeConnection) -> None:
        self.conn = conn

    async def __aenter__(self):
        return self.conn

    async def __aexit__(self, *exc):
        return False


class _FakePool:
    def __init__(self, conn: _FakeConnection) -> None:
        self.conn = conn

    def acquire(self):
        return _FakeAcquire(self.conn)


@pytest.mark.asyncio
async def test_over_limit_upload_does_not_write_a_file(monkeypatch, tmp_path) -> None:
    settings = SimpleNamespace(
        upload_dir=str(tmp_path),
        max_upload_size=1024,
        effective_max_upload_size=1024,
        max_files_per_case=1,
        evidence_storage="disk",
        evidence_db_max_file_bytes=1024,
        evidence_db_total_cap_bytes=4096,
    )
    monkeypatch.setattr(ev_svc, "get_settings", lambda: settings)
    monkeypatch.setattr(ev_svc, "get_pool", lambda: _async_value(_FakePool(_FakeConnection(1))))

    with pytest.raises(ValueError, match="maximum"):
        await ev_svc.store(
            case_id="VEIL-TEST",
            encrypted_data=b"x" * 16,
            crypto_metadata={"v": 1},
            original_size=16,
        )

    assert list(tmp_path.rglob("*")) == []


async def _async_value(value):
    return value
