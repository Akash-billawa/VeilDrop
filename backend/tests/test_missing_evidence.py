"""Frontend contract checks for v1.1.1 missing-evidence UX and case defaults.

Reads shipped files under frontend/js-src and asserts the exact strings
and guards required for unavailable evidence items, default Active tab,
and Overview expired-case filtering.
"""

from __future__ import annotations

import pathlib

_REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]
_MISSING_MSG = "This file is no longer stored on this server"


class TestInvestigatorMissingEvidenceAndDefaults:
    def test_missing_evidence_message_and_guards(self) -> None:
        src = (_REPO_ROOT / "frontend/js-src/investigator.js").read_text(encoding="utf-8")
        assert src.count(_MISSING_MSG) >= 2
        assert 'if (f.available === false) return;' in src
        assert 'id="ev-download"${f.available === false ? " disabled" : ""}' in src
        assert "if (data._dek && f.available !== false) {" in src
        assert "may have expired" not in src

    def test_cases_default_active_tab_and_overview_filter(self) -> None:
        src = (_REPO_ROOT / "frontend/js-src/investigator.js").read_text(encoding="utf-8")
        assert 'let tab = "active"' in src
        assert 'aria-labelledby="cases-tab-active"' in src
        assert 'cases.filter((c) => c.status !== "expired")' in src


class TestReporterMissingEvidence:
    def test_missing_evidence_message_and_guard(self) -> None:
        src = (_REPO_ROOT / "frontend/js-src/reporter.js").read_text(encoding="utf-8")
        assert _MISSING_MSG in src
        assert "e.available === false" in src
        assert "may have expired" not in src


class TestUiErrorCopyUnchanged:
    def test_404_copy_preserved(self) -> None:
        src = (_REPO_ROOT / "frontend/js-src/ui.js").read_text(encoding="utf-8")
        assert "That item was not found." in src
