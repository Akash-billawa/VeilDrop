"""No known-leaked credential may sit in a tracked file."""

from __future__ import annotations

import pathlib

REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]

# Strings that were published by mistake at some point in this repo's history.
# They must not come back in a tracked file. The check keeps the fragment short
# on purpose: a scanner for the full value would itself publish the value.
LEAKED_FRAGMENTS = ["VeilDrop-Cb6Z", "CI-ONLY-SESSION-SECRET"]

SKIP_DIRS = {
    ".git",
    "node_modules",
    ".venv",
    "venv",
    "__pycache__",
    ".pytest_cache",
    ".mypy_cache",
    ".ruff_cache",
    "graft",
    ".featureforge",
    ".playwright-mcp",
}

SKIP_SUFFIXES = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".pdf", ".dump", ".gpg", ".pyc"}


def _iter_files():
    for path in REPO_ROOT.rglob("*"):
        if not path.is_file():
            continue
        if any(part in SKIP_DIRS for part in path.parts):
            continue
        if path.suffix.lower() in SKIP_SUFFIXES:
            continue
        if path.stat().st_size > 1_000_000:
            continue
        yield path


class TestNoLeakedSecrets:
    def test_removed_default_password_does_not_return(self) -> None:
        offenders: list[str] = []
        for path in _iter_files():
            if path.name == "test_no_secrets.py":
                continue
            try:
                text = path.read_text(encoding="utf-8", errors="ignore")
            except OSError:
                continue
            for fragment in LEAKED_FRAGMENTS:
                if fragment in text:
                    offenders.append(f"{path.relative_to(REPO_ROOT)} ({fragment})")
        assert not offenders, f"removed credentials reappeared in: {offenders}"
