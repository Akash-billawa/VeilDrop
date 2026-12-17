"""Guard the auto-escaping html`` template helper.

New code must build HTML fragments with ``html`...` `` (or opt out with an
explicit ``raw(...)`` wrapper) before assigning ``innerHTML`` / ``outerHTML``
or calling ``insertAdjacentHTML``. Legacy assignments that predate the helper
are recorded in ``frontend_html_baseline.json`` and may only shrink. Any new
interpolated assignment that bypasses the helper fails this test.
"""

from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path

FRONTEND_JS = Path(__file__).resolve().parents[2] / "frontend" / "js"
BASELINE_PATH = Path(__file__).with_name("frontend_html_baseline.json")
EXCLUDED = {"pq-bundle.js"}

ASSIGN_RE = re.compile(r"\.(innerHTML|outerHTML)\s*=\s*")
INSERT_RE = re.compile(
    r"\.insertAdjacentHTML\(\s*(['\"])(?:beforeend|afterbegin|beforebegin|afterend)\1\s*,\s*"
)

# Helper calls that are allowed to feed innerHTML / insertAdjacentHTML.
HELPER_PREFIXES = (
    "html`",
    "html `",
    "raw(",
    "VeilHTML.html`",
    "VeilHTML.raw(",
    "window.VeilHTML.html`",
    "window.VeilHTML.raw(",
)


def _skip_quoted(text: str, i: int) -> int:
    quote = text[i]
    i += 1
    while i < len(text):
        if text[i] == "\\":
            i += 2
            continue
        if text[i] == quote:
            return i + 1
        i += 1
    return len(text)


def _scan_expr(text: str, i: int) -> int:
    depth = 1
    while i < len(text) and depth > 0:
        ch = text[i]
        if ch in "'\"":
            i = _skip_quoted(text, i)
        elif ch == "`":
            i, _ = _scan_template(text, i)
        elif ch == "\\":
            i += 2
        elif ch == "{":
            depth += 1
            i += 1
        elif ch == "}":
            depth -= 1
            i += 1
        else:
            i += 1
    return i


def _scan_template(text: str, i: int) -> tuple[int, bool]:
    """i points at an opening backtick. Returns (index after closing, has ${...})."""
    i += 1
    has_interp = False
    while i < len(text):
        ch = text[i]
        if ch == "\\":
            i += 2
            continue
        if ch == "`":
            return i + 1, has_interp
        if ch == "$" and text[i + 1 : i + 2] == "{":
            has_interp = True
            i = _scan_expr(text, i + 2)
            continue
        i += 1
    return len(text), has_interp


def _rhs_state(text: str, i: int) -> str:
    """Return 'helper', 'static', or 'dynamic' for the expression starting at i."""
    n = len(text)
    while i < n and text[i] in " \t\r\n":
        i += 1
    rest = text[i:]
    if any(rest.startswith(prefix) for prefix in HELPER_PREFIXES):
        return "helper"
    if i >= n:
        return "static"
    ch = text[i]
    if ch in "'\"":
        end = _skip_quoted(text, i)
        j = end
        while j < n and text[j] in " \t\r\n":
            j += 1
        # A plain string literal is static; concatenation or property access is dynamic.
        if j >= n or text[j] in ";,)}":
            return "static"
        return "dynamic"
    if ch == "`":
        _, has_interp = _scan_template(text, i)
        return "dynamic" if has_interp else "static"
    return "dynamic"


def collect_violations() -> tuple[Counter[str], dict[str, str]]:
    counts: Counter[str] = Counter()
    examples: dict[str, str] = {}
    for path in sorted(FRONTEND_JS.glob("*.js")):
        if path.name in EXCLUDED:
            continue
        text = path.read_text(encoding="utf-8")
        rel = path.relative_to(FRONTEND_JS.parents[1]).as_posix()
        for pattern in (ASSIGN_RE, INSERT_RE):
            for match in pattern.finditer(text):
                state = _rhs_state(text, match.end())
                if state in ("helper", "static"):
                    continue
                line_no = text.count("\n", 0, match.start()) + 1
                line = text.splitlines()[line_no - 1].strip()
                key = f"{rel}|{line}"
                counts[key] += 1
                examples.setdefault(key, f"{rel}:{line_no}: {line[:110]}")
    return counts, examples


def test_detector_flags_unescaped_interpolation_and_allows_helper() -> None:
    sample = (
        'el.innerHTML = `<p>${"x"}</p>`;\n'
        'el.innerHTML = html`<p>${"x"}</p>`;\n'
        'el.innerHTML = "<b>static</b>";\n'
        'el.insertAdjacentHTML("beforeend", sealed(msg));\n'
    )
    start = sample.index("= `") + 2
    assert _rhs_state(sample, start) == "dynamic"
    html_start = sample.index("= html") + 2
    assert _rhs_state(sample, html_start) == "helper"
    static_start = sample.index('= "<b>') + 2
    assert _rhs_state(sample, static_start) == "static"
    insert_start = sample.index(", sealed") + 2
    assert _rhs_state(sample, insert_start) == "dynamic"


def test_all_frontend_assignments_use_helper_or_legacy_baseline() -> None:
    baseline: dict[str, int] = json.loads(BASELINE_PATH.read_text(encoding="utf-8"))
    counts, examples = collect_violations()
    problems: list[str] = []
    for key, count in sorted(counts.items()):
        allowed = int(baseline.get(key, 0))
        if count > allowed:
            problems.append(
                f"{examples[key]} (found {count}, baseline allows {allowed})"
            )
    assert not problems, (
        "New innerHTML/outerHTML/insertAdjacentHTML assignments must use the "
        "html`` helper (or raw() for trusted fragments):\n" + "\n".join(problems)
    )


if __name__ == "__main__":
    counts, examples = collect_violations()
    if "--write-baseline" in sys.argv:
        BASELINE_PATH.write_text(
            json.dumps(dict(sorted(counts.items())), indent=2) + "\n",
            encoding="utf-8",
            newline="\n",
        )
        print(f"wrote {sum(counts.values())} legacy entries to {BASELINE_PATH.name}")
    else:
        for key, count in counts.items():
            print(count, examples[key])
