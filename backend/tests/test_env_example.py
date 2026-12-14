"""backend/.env.example must list only variables the app actually reads."""

from __future__ import annotations

import pathlib
import re

BACKEND_DIR = pathlib.Path(__file__).resolve().parents[1]
REPO_ROOT = BACKEND_DIR.parent
ENV_EXAMPLE = BACKEND_DIR / ".env.example"
# Everywhere a variable can legitimately be read: the app, the tests (the RLS
# tests use the admin URL), and the operations scripts.
READ_DIRS = [BACKEND_DIR / "app", BACKEND_DIR / "tests", REPO_ROOT / "scripts"]

_VAR_RE = re.compile(r"^([A-Z0-9_]+)=", re.MULTILINE)
_READ_RE = re.compile(r'os\.getenv\(\s*"([A-Z0-9_]+)"')


def _listed_vars() -> set[str]:
    text = ENV_EXAMPLE.read_text(encoding="utf-8")
    # Commented lines are documentation for tuning, not live settings.
    live = "\n".join(line for line in text.splitlines() if not line.lstrip().startswith("#"))
    return set(_VAR_RE.findall(live))


def _read_vars() -> set[str]:
    found: set[str] = set()
    for directory in READ_DIRS:
        for path in directory.rglob("*"):
            if path.suffix not in (".py", ".ps1", ".sh", ".cjs", ".mjs"):
                continue
            found |= set(_READ_RE.findall(path.read_text(encoding="utf-8", errors="ignore")))
            found |= set(re.findall(r"VEILDROP_[A-Z0-9_]+", path.read_text(encoding="utf-8", errors="ignore")))
    return found


class TestEnvExample:
    def test_lists_only_settings_the_app_reads(self) -> None:
        dead = _listed_vars() - _read_vars()
        assert not dead, f".env.example lists variables nothing reads: {sorted(dead)}"

    def test_documents_the_settings_that_matter(self) -> None:
        for name in (
            "VEILDROP_SESSION_SECRET",
            "VEILDROP_DATABASE_URL",
            "VEILDROP_RECEIPT_KEY_PATH",
            "VEILDROP_CONTACT_EMAIL",
            "VEILDROP_DOCS_ENABLED",
            "VEILDROP_TRUST_PROXY",
        ):
            assert name in _listed_vars(), f"{name} is read by the app but missing from .env.example"

    def test_no_template_marker(self) -> None:
        first = ENV_EXAMPLE.read_text(encoding="utf-8").splitlines()[0]
        assert not first.startswith("["), "remove the stray [TEMPLATE] marker from .env.example"
