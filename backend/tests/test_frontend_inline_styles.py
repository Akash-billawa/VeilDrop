"""Guard against inline styles in the frontend.

The CSP allows styles from 'self' only. Inline style attributes and <style>
tags would be blocked at runtime, so fail the build if they return. Dynamic
values must use CSS custom properties via element.style.setProperty() or a
class, which CSP allows.
"""

from __future__ import annotations

import re
from pathlib import Path

import pytest

FRONTEND = Path(__file__).resolve().parents[2] / "frontend"

PATTERNS = [
    ("inline style attribute or assignment", re.compile(r"style\s*=")),
    ("style tag", re.compile(r"<style\b", re.IGNORECASE)),
    ("setAttribute style", re.compile(r"setAttribute\(\s*['\"]style['\"]")),
]


def _files() -> list[Path]:
    return sorted(
        p
        for p in FRONTEND.rglob("*")
        if p.is_file()
        and p.suffix in {".html", ".js"}
        and "__pycache__" not in p.parts
        and "node_modules" not in p.parts
    )


def test_frontend_files_are_scanned() -> None:
    files = _files()
    assert any(p.suffix == ".html" for p in files), "no frontend HTML files found"
    assert any(p.suffix == ".js" for p in files), "no frontend JS files found"


def test_no_inline_styles_in_frontend_html_or_js() -> None:
    violations: list[str] = []
    for path in _files():
        text = path.read_text(encoding="utf-8", errors="replace")
        for line_no, line in enumerate(text.splitlines(), start=1):
            for label, pattern in PATTERNS:
                if pattern.search(line):
                    rel = path.relative_to(FRONTEND.parent).as_posix()
                    violations.append(f"{rel}:{line_no}: {label}: {line.strip()[:120]}")
    assert not violations, "Inline styles are blocked by CSP:\n" + "\n".join(violations)
