"""Startup row-level-security posture check.

PostgreSQL ignores RLS (and FORCE RLS) for a superuser or a role with
BYPASSRLS, so a clean pg_class result alone does not prove isolation.
"""

from __future__ import annotations

import logging

import pytest
from app.database import (
    RLS_PROTECTED_TABLES,
    RlsPosture,
    enforce_rls_posture,
    rls_posture_problems,
)


def _posture(**overrides: object) -> RlsPosture:
    tables = {name: {"rls": True, "force": True} for name in RLS_PROTECTED_TABLES}
    tables.update(overrides.pop("tables", {}))  # type: ignore[arg-type]
    return RlsPosture(
        role=str(overrides.pop("role", "veildrop_app")),
        rolsuper=bool(overrides.pop("rolsuper", False)),
        rolbypassrls=bool(overrides.pop("rolbypassrls", False)),
        tables=tables,
    )


def test_clean_posture_has_no_problems() -> None:
    assert rls_posture_problems(_posture()) == []


def test_superuser_and_bypass_are_reported() -> None:
    problems = rls_posture_problems(_posture(rolsuper=True))
    assert any("rolsuper" in problem for problem in problems)
    problems = rls_posture_problems(_posture(rolbypassrls=True))
    assert any("rolbypassrls" in problem for problem in problems)


def test_unforced_and_missing_tables_are_reported() -> None:
    problems = rls_posture_problems(_posture(tables={"cases": {"rls": True, "force": False}}))
    assert any("cases" in problem and "FORCE" in problem for problem in problems)
    problems = rls_posture_problems(_posture(tables={"evidence_blobs": {"rls": False, "force": False}}))
    assert any("evidence_blobs" in problem and "does not have" in problem for problem in problems)


def test_strict_flag_turns_a_finding_into_a_startup_failure() -> None:
    with pytest.raises(RuntimeError, match="row level security is not fully enforced"):
        enforce_rls_posture(_posture(rolbypassrls=True), strict=True)


def test_default_mode_only_warns(caplog: pytest.LogCaptureFixture) -> None:
    with caplog.at_level(logging.WARNING):
        enforce_rls_posture(_posture(rolsuper=True), strict=False)
    assert any("row level security is not fully enforced" in record.message for record in caplog.records)
