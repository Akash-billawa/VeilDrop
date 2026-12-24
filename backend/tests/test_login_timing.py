"""Login must do the same password work for unknown and known usernames."""

from __future__ import annotations

from contextlib import asynccontextmanager

import pytest
from app.services import auth as auth_svc


class _FakeConn:
    def __init__(self, row):
        self._row = row

    async def fetchrow(self, *_args, **_kwargs):
        return self._row


class _FakePool:
    def __init__(self, row):
        self._row = row

    @asynccontextmanager
    async def acquire(self):
        yield _FakeConn(self._row)


def _use_row(monkeypatch, row) -> None:
    async def fake_get_pool():
        return _FakePool(row)

    monkeypatch.setattr(auth_svc, "get_pool", fake_get_pool)


@pytest.mark.asyncio
async def test_unknown_user_still_runs_argon2_verify(monkeypatch) -> None:
    _use_row(monkeypatch, None)
    seen: list[str] = []

    def fake_verify(password: str, password_hash: str) -> bool:
        seen.append(password_hash)
        return False

    monkeypatch.setattr(auth_svc, "verify_password", fake_verify)

    assert await auth_svc.authenticate_password("nobody", "guess") is None
    assert len(seen) == 1
    assert seen[0] == auth_svc._dummy_hash()


@pytest.mark.asyncio
async def test_inactive_user_runs_argon2_verify(monkeypatch) -> None:
    _use_row(
        monkeypatch, {"investigator_id": "id-1", "password_hash": "real-hash", "role": "investigator", "active": False}
    )
    seen: list[str] = []

    def fake_verify(password: str, password_hash: str) -> bool:
        seen.append(password_hash)
        return True

    monkeypatch.setattr(auth_svc, "verify_password", fake_verify)

    assert await auth_svc.authenticate_password("inactive", "guess") is None
    assert seen == [auth_svc._dummy_hash()]


@pytest.mark.asyncio
async def test_active_user_verifies_real_hash(monkeypatch) -> None:
    _use_row(
        monkeypatch,
        {"investigator_id": "id-2", "password_hash": "real-hash", "role": "investigator", "active": True},
    )
    seen: list[str] = []

    def fake_verify(password: str, password_hash: str) -> bool:
        seen.append(password_hash)
        return password == "correct"

    monkeypatch.setattr(auth_svc, "verify_password", fake_verify)

    assert await auth_svc.authenticate_password("alice", "correct") == {
        "investigator_id": "id-2",
        "username": "alice",
        "role": "investigator",
        "is_demo": False,
    }
    assert seen == ["real-hash"]
    assert await auth_svc.authenticate_password("alice", "wrong") is None
