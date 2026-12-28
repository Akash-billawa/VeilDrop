#!/usr/bin/env python3
"""Cases table responsive contract test in a real browser.

Checks the investigator Cases table at 360, 768, 950, 1024, 1100, 1152, 1200, 1201, 1280 and 1920 wide
in both light and dark themes with mocked API responses, and fails when:
  - the table renders in the wrong mode (cards <=940px, table >940px);
  - the sidebar has the wrong visibility (hidden <=1200px, visible >1200px);
  - the table overflows .table-wrap or scrolls horizontally in table mode;
  - stacked cards overflow #cases-panel or do not collapse to 1 column <=480px;
  - any word wraps mid-word, or overflow-wrap: anywhere / word-break: break-all
    is applied to table cells;
  - status pills (.badge) or case IDs (.mono) wrap or clip;
  - any header text wraps onto more than one line in table mode;
  - any table text or action control clips or leaves the viewport;
  - the Assign button for the unassigned row is missing;
  - any pageerror occurs.

Starts the app on 127.0.0.1:8000 if it is not already running.

Usage:
  python frontend/tests/cases-table-responsive.py [--url http://127.0.0.1:8000]
                                                [--keep-server]
Requires: python -m pip install playwright && python -m playwright install chromium
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1].parent / "backend"
WIDTHS = [360, 768, 950, 1024, 1100, 1152, 1200, 1201, 1280, 1920]
THEMES = ("light", "dark")
HEIGHT = 900
UNASSIGNED_CASE_ID = "VEIL-0B1C2D3E4F5A"

SESSION = {
    "expires_at": "2027-01-01T00:00:00Z",
    "investigator_id": "11111111-2222-3333-4444-555555555555",
    "role": "security_admin",
    "username": "a.admin",
    "is_demo": False,
}

FIXTURES = {
    "/api/v1/investigator/session": SESSION,
    "/api/v1/admin/cases": {
        "cases": [
            {
                "case_id": "VEIL-A1B2C3D4E5F6",
                "status": "waiting",
                "crypto_version": 1,
                "reporter_meta": {"category": "Procurement fraud"},
                "created_at": "2026-12-20T09:00:00Z",
                "expires_at": "2027-01-19T09:00:00Z",
                "permission": "write",
                "assignment_count": 1,
                "envelope_known": True,
                "envelope": {
                    "wrapped_dek": "ab" * 40,
                    "algorithm": "hpke-dhkem-x25519-hkdf-sha256-aes256gcm",
                    "key_version": 1,
                },
                "envelope_any": True,
            },
            {
                "case_id": UNASSIGNED_CASE_ID,
                "status": "under_review",
                "crypto_version": 1,
                "reporter_meta": {"category": "Governance and conflicts of interest"},
                "created_at": "2026-12-19T14:30:00Z",
                "expires_at": "2027-01-18T14:30:00Z",
                "permission": None,
                "assignment_count": 0,
                "envelope_known": True,
                "envelope": None,
                "envelope_any": False,
            },
            {
                "case_id": "VEIL-9F8E7D6C5B4A",
                "status": "closed",
                "crypto_version": 1,
                "reporter_meta": {"category": "Financial irregularities"},
                "created_at": "2026-12-01T08:15:00Z",
                "expires_at": "2026-12-31T08:15:00Z",
                "permission": "admin",
                "assignment_count": 2,
                "envelope_known": True,
                "envelope": None,
                "envelope_any": True,
            },
            {
                "case_id": "VEIL-5E6F7A8B9C0D",
                "status": "open",
                "crypto_version": 1,
                "reporter_meta": {"category": "Other"},
                "created_at": "2026-12-22T11:45:00Z",
                "expires_at": "2027-01-21T11:45:00Z",
                "permission": "read",
                "assignment_count": 1,
                "envelope_known": False,
                "envelope": None,
                "envelope_any": False,
            },
        ]
    },
    "/api/v1/investigator/policy": {
        "crypto_active_version": 1,
        "crypto_active_suite": "hpke-dhkem-x25519-hkdf-sha256-aes256gcm",
        "session_expire_minutes": 480,
        "session_idle_minutes": 30,
        "argon2": {"time_cost": 3, "memory_cost": 65536, "parallelism": 4},
        "retention": {"default_case_ttl_days": 30, "max_case_ttl_days": 90},
        "limits": {"max_upload_size": 26214400, "max_files_per_case": 5},
        "rate_limits": {"case_creation_per_min": 5, "auth_per_min": 10},
    },
    "/api/v1/config": {},
}

MEASURE_JS = r"""
({ width, theme }) => {
  const TOL = 1.01;
  const LINE_TOL = 3;
  const issues = [];
  const rect = (el) => el.getBoundingClientRect();

  const isVisible = (el) => {
    let cur = el.nodeType === Node.TEXT_NODE ? el.parentElement : el;
    while (cur && cur.nodeType === Node.ELEMENT_NODE) {
      const cs = getComputedStyle(cur);
      if (cs.display === "none" || cs.visibility === "hidden") return false;
      cur = cur.parentElement;
    }
    return true;
  };

  const countDistinctLines = (rects) => {
    const tops = [];
    for (const r of rects) {
      if (r.width === 0 || r.height === 0) continue;
      const t = Math.round(r.top);
      if (!tops.some((seen) => Math.abs(seen - t) <= LINE_TOL)) {
        tops.push(t);
      }
    }
    return tops.length;
  };

  const textNodeRects = (root) => {
    const rects = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!node.textContent || !node.textContent.trim()) continue;
      if (!isVisible(node)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) rects.push(r);
    }
    return rects;
  };

  // 1) Theme attribute
  const actualTheme = document.documentElement.getAttribute("data-theme");
  if (actualTheme !== theme) {
    issues.push(`data-theme=${actualTheme} expected=${theme}`);
  }

  // 2) Horizontal page overflow
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  if (sw > window.innerWidth + 1) {
    issues.push(`horizontal overflow: scrollWidth=${sw} innerWidth=${window.innerWidth}`);
  }

  // 3) .inv-shell exists
  const shell = document.querySelector(".inv-shell");
  if (!shell) {
    issues.push(".inv-shell missing");
    return issues;
  }

  // 4) #cases-panel table.table and .table-wrap exist; row count >= 4
  const panel = document.querySelector("#cases-panel");
  const table = panel ? panel.querySelector("table.table") : null;
  const wrap = table ? table.closest(".table-wrap") : null;
  if (!panel || !table || !wrap) {
    issues.push("#cases-panel, table.table, or .table-wrap missing");
    return issues;
  }
  const rows = [...table.querySelectorAll("tbody tr")];
  if (rows.length < 4) {
    issues.push(`expected >= 4 rows, found ${rows.length}`);
  }

  // 5) Mode: cards <= 940px, table > 940px
  const thead = table.querySelector("thead");
  const theadVisible = Boolean(
    thead && getComputedStyle(thead).display !== "none" && rect(thead).height > 0
  );
  const mode = theadVisible ? "table" : "cards";
  const expectedMode = width <= 940 ? "cards" : "table";
  if (mode !== expectedMode) {
    issues.push(`mode=${mode} expected=${expectedMode}`);
  }

  // 6) Sidebar visibility: hidden <= 1200px, visible > 1200px
  const sidebar = document.querySelector(".sidebar");
  if (!sidebar) {
    issues.push(".sidebar missing");
  } else {
    const scs = getComputedStyle(sidebar);
    const sr = rect(sidebar);
    if (width <= 1200) {
      if (scs.visibility !== "hidden") {
        issues.push(`sidebar visibility=${scs.visibility} expected=hidden (width <= 1200)`);
      }
    } else if (scs.visibility !== "visible" || sr.right <= 1) {
      issues.push(`sidebar visibility=${scs.visibility} right=${sr.right.toFixed(1)} expected visible (width > 1200)`);
    }
  }

  // 7) No mid-word break in visible th and td
  const cells = [...table.querySelectorAll("th, td")];
  for (const el of cells) {
    if (!isVisible(el)) continue;
    const tag = el.tagName.toLowerCase();
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const text = node.textContent || "";
      if (!text.trim() || !isVisible(node)) continue;
      const re = /\S+/g;
      let m;
      while ((m = re.exec(text))) {
        const range = document.createRange();
        range.setStart(node, m.index);
        range.setEnd(node, m.index + m[0].length);
        if (countDistinctLines(range.getClientRects()) > 1) {
          issues.push(`mid-word break: ${m[0]} in ${tag}`);
        }
      }
    }
  }

  // 8) Never allow overflow-wrap: anywhere or word-break: break-all
  for (const el of cells) {
    const cs = getComputedStyle(el);
    const tag = el.tagName.toLowerCase();
    if (cs.overflowWrap === "anywhere") {
      issues.push(`overflow-wrap: anywhere on ${tag}`);
    }
    if (cs.wordBreak === "break-all") {
      issues.push(`word-break: break-all on ${tag}`);
    }
    if (mode === "table" && cs.overflowWrap !== "normal" && cs.overflowWrap !== "break-word") {
      issues.push(`unexpected overflow-wrap: ${cs.overflowWrap} on ${tag} in table mode`);
    }
  }

  // 9) Status pills (.badge) stay on one line
  for (const badge of table.querySelectorAll(".badge")) {
    if (!isVisible(badge)) continue;
    if (badge.getClientRects().length !== 1) {
      issues.push(`badge spans ${badge.getClientRects().length} client rects: "${badge.textContent.trim()}"`);
    }
    if (countDistinctLines(textNodeRects(badge)) > 1) {
      issues.push(`badge text wraps onto multiple lines: "${badge.textContent.trim()}"`);
    }
    if (badge.scrollWidth > badge.clientWidth + 1) {
      issues.push(`badge clipped: ${badge.scrollWidth} > ${badge.clientWidth} "${badge.textContent.trim()}"`);
    }
  }

  // 10) Case IDs (.mono) stay on one line with white-space: nowrap
  for (const mono of table.querySelectorAll("td .mono")) {
    if (!isVisible(mono)) continue;
    if (countDistinctLines(textNodeRects(mono)) > 1) {
      issues.push(`mono text wraps: "${mono.textContent.trim()}"`);
    }
    if (mono.scrollWidth > mono.clientWidth + 1) {
      issues.push(`mono clipped: ${mono.scrollWidth} > ${mono.clientWidth} "${mono.textContent.trim()}"`);
    }
    const ws = getComputedStyle(mono).whiteSpace;
    if (ws !== "nowrap") {
      issues.push(`mono white-space=${ws} expected=nowrap "${mono.textContent.trim()}"`);
    }
  }

  // 11) Table mode checks
  if (mode === "table") {
    const wr = rect(wrap);
    const tr = rect(table);
    if (tr.left < wr.left - TOL || tr.right > wr.right + TOL) {
      issues.push(`table overflows .table-wrap: table ${tr.left.toFixed(1)}..${tr.right.toFixed(1)} wrap ${wr.left.toFixed(1)}..${wr.right.toFixed(1)}`);
    }
    if (wrap.scrollWidth > wrap.clientWidth + 1) {
      issues.push(`.table-wrap scrolls horizontally: scrollWidth=${wrap.scrollWidth} clientWidth=${wrap.clientWidth}`);
    }
    for (const el of cells) {
      if (!isVisible(el)) continue;
      const r = rect(el);
      if (r.left < wr.left - TOL || r.right > wr.right + TOL) {
        issues.push(`${el.tagName.toLowerCase()} outside .table-wrap: ${r.left.toFixed(1)}..${r.right.toFixed(1)} wrap ${wr.left.toFixed(1)}..${wr.right.toFixed(1)}`);
      }
    }
    for (const th of table.querySelectorAll("th")) {
      if (!isVisible(th)) continue;
      // Avoid button.th-sort min-height box offset vs text node inside it.
      const hasControl = Boolean(th.querySelector("button, a"));
      let thLines;
      if (hasControl) {
        thLines = countDistinctLines(textNodeRects(th));
      } else {
        const range = document.createRange();
        range.selectNodeContents(th);
        thLines = countDistinctLines(range.getClientRects());
      }
      if (thLines > 1) {
        issues.push(`header wraps onto ${thLines} lines: "${th.textContent.trim()}"`);
      }
    }
  }

  // 12) Cards mode checks
  if (mode === "cards") {
    const pr = rect(panel);
    for (const row of rows) {
      const rcs = getComputedStyle(row);
      if (rcs.display !== "grid") {
        issues.push(`card row display=${rcs.display} expected=grid`);
      }
      const rr = rect(row);
      if (rr.right > window.innerWidth + 1) {
        issues.push(`card row overflows viewport: right=${rr.right.toFixed(1)} innerWidth=${window.innerWidth}`);
      }
      if (rr.left < pr.left - TOL || rr.right > pr.right + TOL) {
        issues.push(`card row outside #cases-panel: ${rr.left.toFixed(1)}..${rr.right.toFixed(1)} panel ${pr.left.toFixed(1)}..${pr.right.toFixed(1)}`);
      }
      for (const td of row.querySelectorAll("td")) {
        if (!isVisible(td)) continue;
        const dr = rect(td);
        if (dr.left < rr.left - TOL || dr.right > rr.right + TOL) {
          issues.push(`card td outside tr: ${dr.left.toFixed(1)}..${dr.right.toFixed(1)} tr ${rr.left.toFixed(1)}..${rr.right.toFixed(1)}`);
        }
      }
      if (width <= 480) {
        const cols = rcs.gridTemplateColumns.trim().split(/\s+/).filter(Boolean);
        if (cols.length !== 1) {
          issues.push(`card row has ${cols.length} columns at ${width}px, expected 1 (${rcs.gridTemplateColumns})`);
        }
      }
    }
  }

  // 13) Action buttons/links in viewport and Assign button exists
  for (const ctrl of table.querySelectorAll("button, a")) {
    if (!isVisible(ctrl)) continue;
    const r = rect(ctrl);
    if (r.width === 0 || r.height === 0) continue;
    if (r.left < -1 || r.right > window.innerWidth + 1) {
      issues.push(`control out of viewport: <${ctrl.tagName.toLowerCase()}> ${r.left.toFixed(1)}..${r.right.toFixed(1)}`);
    }
  }
  if (!table.querySelector('[data-assign="VEIL-0B1C2D3E4F5A"]')) {
    issues.push("missing [data-assign] button for unassigned row VEIL-0B1C2D3E4F5A");
  }

  // 14) No clipped table text
  for (const el of table.querySelectorAll("th, td, .badge, .mono")) {
    if (!isVisible(el)) continue;
    if (el.clientWidth === 0) continue;
    if (el.scrollWidth > el.clientWidth + 1) {
      const cls = typeof el.className === "string" && el.className ? `.${el.className.trim().split(/\s+/)[0]}` : "";
      issues.push(`clipped text: <${el.tagName.toLowerCase()}${cls}> scrollWidth=${el.scrollWidth} clientWidth=${el.clientWidth} "${el.textContent.trim().slice(0, 40)}"`);
    }
  }

  return issues;
}
"""


def server_running(url: str) -> bool:
    try:
        with urllib.request.urlopen(f"{url}/health", timeout=2) as resp:
            return resp.status == 200
    except OSError:
        return False


def boot_server(url: str) -> subprocess.Popen | None:
    if server_running(url):
        return None
    parsed = urllib.parse.urlparse(url)
    port = str(parsed.port or 8000)
    print(f"[cases] starting uvicorn on 127.0.0.1:{port} ...")
    proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", port],
        cwd=str(BACKEND),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    for _ in range(60):
        if server_running(url):
            return proc
        time.sleep(0.5)
    proc.terminate()
    raise RuntimeError(f"app did not become ready on {url}")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:8000")
    parser.add_argument("--keep-server", action="store_true")
    args = parser.parse_args()

    from playwright.sync_api import sync_playwright

    proc = boot_server(args.url)
    failures: list[str] = []
    session_json = json.dumps(SESSION)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            for theme in THEMES:
                for width in WIDTHS:
                    context = browser.new_context(
                        viewport={"width": width, "height": HEIGHT},
                        reduced_motion="reduce",
                        color_scheme=theme,
                    )
                    context.add_init_script(
                        f"try{{localStorage.setItem('veildrop-theme',{json.dumps(theme)});"
                        f"sessionStorage.setItem('veildrop-investigator',{json.dumps(session_json)});}}catch(e){{}}"
                    )

                    def handle(route):
                        path = urllib.parse.urlparse(route.request.url).path
                        if path in FIXTURES:
                            route.fulfill(
                                status=200,
                                content_type="application/json",
                                body=json.dumps(FIXTURES[path]),
                            )
                        else:
                            route.fulfill(
                                status=404,
                                content_type="application/json",
                                body='{"detail":"not found"}',
                            )

                    context.route("**/api/**", handle)
                    page = context.new_page()
                    errors: list[str] = []
                    page.on("pageerror", lambda exc: errors.append(str(exc)))
                    try:
                        page.goto(f"{args.url}/#/investigator/cases", wait_until="networkidle")
                        page.evaluate("document.fonts.ready")
                        all_tab = page.locator("#cases-tab-all")
                        if all_tab.count() > 0:
                            all_tab.first.click()
                        page.wait_for_timeout(250)
                        issues = page.evaluate(MEASURE_JS, {"width": width, "theme": theme})
                        if errors:
                            issues.append(f"page errors: {errors}")
                    except Exception as exc:
                        issues = [f"run aborted: {exc}"]
                    finally:
                        context.close()

                    if issues:
                        failures.append(f"width {width} {theme}:")
                        failures.extend(f"  - {issue}" for issue in issues)
                        print(f"[cases] {width}px {theme}: FAIL ({len(issues)} issues)")
                    else:
                        print(f"[cases] {width}px {theme}: ok")
            browser.close()
    finally:
        if proc is not None and not args.keep_server:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()

    if failures:
        print("\nCASES TABLE TEST FAILED")
        print("\n".join(failures))
        return 1
    print(
        "\nCASES TABLE TEST PASSED: "
        + ", ".join(str(w) for w in WIDTHS)
        + " wide in "
        + ", ".join(THEMES)
        + " themes"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
