#!/usr/bin/env python3
"""Landing layout contract test in a real browser.

Measures the landing page at 390, 768, 1024, 1440 and 1920 wide in both light
and dark themes, and fails when:
  a) nav, hero, trust strip, section headings, grids or footer do not align
     to the shared container content edges (within 1px);
  b) cards in the same row have different title-top or body-top positions;
  c) retention timeline nodes do not share a line (same y horizontal, same x
     vertical on mobile);
  d) the document scrolls horizontally;
  e) an orphan heading at 1440/1920 ends with a single word on its last line;
  f) a visible text container clips its content (scrollWidth > clientWidth).

Starts the app on 127.0.0.1:8000 if it is not already running.

Usage:
  python frontend/tests/layout-test.py [--url http://127.0.0.1:8000]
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
WIDTHS = [390, 768, 1024, 1440, 1920]
HEIGHT = 1000

MEASURE_JS = r"""
(width) => {
  const TOL = 1.01;
  const issues = [];
  const rect = (el) => el.getBoundingClientRect();
  const container = document.querySelector(".site-nav .container");
  const cs = getComputedStyle(container);
  const cr = rect(container);
  const left = cr.left + parseFloat(cs.paddingLeft);
  const right = cr.right - parseFloat(cs.paddingRight);
  const checkLeft = (label, el) => {
    if (!el) { issues.push(`${label}: missing`); return; }
    const r = rect(el);
    if (Math.abs(r.left - left) > TOL) issues.push(`${label} left=${r.left.toFixed(1)} expected=${left.toFixed(1)}`);
  };
  const checkRight = (label, el) => {
    if (!el) { issues.push(`${label}: missing`); return; }
    const r = rect(el);
    if (Math.abs(r.right - right) > TOL) issues.push(`${label} right=${r.right.toFixed(1)} expected=${right.toFixed(1)}`);
  };
  const checkBoth = (label, el) => { checkLeft(label, el); checkRight(label, el); };

  // a) shared container edges
  checkLeft("nav brand", document.querySelector(".site-nav .brand"));
  checkRight("nav actions", document.querySelector(".site-nav .nav-actions"));

  checkLeft("hero copy", document.querySelector(".landing-hero .hero-copy"));
  checkRight("hero card", document.querySelector(".landing-hero .envelope-card"));
  if (width < 1024) checkLeft("hero card", document.querySelector(".landing-hero .envelope-card"));

  const trustItems = [...document.querySelectorAll(".landing-trust .trust-item")];
  checkLeft("trust first item", trustItems[0]);
  checkRight("trust last item", trustItems[trustItems.length - 1]);

  document.querySelectorAll(".landing-head").forEach((el, i) => checkLeft(`section head ${i}`, el));
  checkLeft("retention copy", document.querySelector(".retention-copy"));
  checkRight("retention visual", document.querySelector(".retention-visual"));
  checkLeft("trust verify copy", document.querySelector(".trust-verify-copy"));
  checkRight("audit card", document.querySelector(".audit-card"));

  [".flow-grid", ".limits-grid", ".trust-verify-grid", ".facts-row",
   ".facts-band-head", ".landing-faq-list", ".landing-cta"].forEach((sel) => {
    const el = document.querySelector(sel);
    if (el) checkBoth(sel, el);
  });
  checkLeft("footer links", document.querySelector(".footer-minimal-links"));

  // b) cards in the same row align titles and bodies
  const rows = (sel) => {
    const groups = new Map();
    document.querySelectorAll(sel).forEach((el) => {
      const key = Math.round(rect(el).top);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(el);
    });
    return [...groups.values()].filter((g) => g.length > 1);
  };
  rows(".flow-step").forEach((group) => {
    const titles = group.map((el) => rect(el.querySelector("h3")).top);
    const bodies = group.map((el) => rect(el.querySelector("p")).top);
    if (Math.max(...titles) - Math.min(...titles) > TOL) issues.push(`flow title tops differ: ${titles.map((v) => v.toFixed(1)).join(",")}`);
    if (Math.max(...bodies) - Math.min(...bodies) > TOL) issues.push(`flow body tops differ: ${bodies.map((v) => v.toFixed(1)).join(",")}`);
  });
  rows(".limits-card").forEach((group) => {
    const titles = group.map((el) => rect(el.querySelector(".limits-head h3")).top);
    const bodies = group.map((el) => rect(el.querySelector(".limits-list li")).top);
    if (Math.max(...titles) - Math.min(...titles) > TOL) issues.push(`limits title tops differ: ${titles.map((v) => v.toFixed(1)).join(",")}`);
    if (Math.max(...bodies) - Math.min(...bodies) > TOL) issues.push(`limits body tops differ: ${bodies.map((v) => v.toFixed(1)).join(",")}`);
  });

  // c) timeline nodes share a line
  const nodes = [...document.querySelectorAll(".burn-node")].map((el) => {
    const r = rect(el); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  if (nodes.length === 3) {
    if (width > 560) {
      const ys = nodes.map((n) => n.y);
      if (Math.max(...ys) - Math.min(...ys) > TOL) issues.push(`timeline nodes y differ: ${ys.map((v) => v.toFixed(1)).join(",")}`);
    } else {
      const xs = nodes.map((n) => n.x);
      if (Math.max(...xs) - Math.min(...xs) > TOL) issues.push(`timeline nodes x differ: ${xs.map((v) => v.toFixed(1)).join(",")}`);
      if (!(nodes[0].y < nodes[1].y && nodes[1].y < nodes[2].y)) issues.push("timeline nodes are not stacked vertically on mobile");
    }
  } else {
    issues.push(`expected 3 timeline nodes, found ${nodes.length}`);
  }

  // d) horizontal overflow
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  if (sw > window.innerWidth + 1) issues.push(`horizontal overflow: scrollWidth=${sw} innerWidth=${window.innerWidth}`);

  // e) heading last-line single word (desktop only)
  const wordLines = (el) => {
    const blockSpans = [...el.querySelectorAll(":scope > span")].filter((s) => {
      const d = getComputedStyle(s).display;
      return d === "block";
    });
    const blocks = blockSpans.length ? blockSpans : [el];
    let lines = [];
    for (const block of blocks) {
      const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
      const words = [];
      let node;
      while ((node = walker.nextNode())) {
        const text = node.textContent || "";
        const re = /\S+/g;
        let m;
        while ((m = re.exec(text))) {
          const range = document.createRange();
          range.setStart(node, m.index);
          range.setEnd(node, m.index + m[0].length);
          const rs = range.getClientRects();
          if (rs.length) words.push({ w: m[0], top: rs[0].top });
        }
      }
      words.sort((a, b) => a.top - b.top);
      const groups = [];
      for (const word of words) {
        const g = groups.find((gr) => Math.abs(gr.top - word.top) <= 3);
        if (g) g.words.push(word.w);
        else groups.push({ top: word.top, words: [word.w] });
      }
      groups.sort((a, b) => a.top - b.top);
      lines = lines.concat(groups);
    }
    return lines;
  };
  if (width >= 1440) {
    const headings = [...document.querySelectorAll(".landing-page h1, .landing-page h2, .landing-page h3, .footer-minimal h3")];
    for (const el of headings) {
      const r = rect(el);
      if (!r.width || !r.height) continue;
      if (el.closest("[hidden]")) continue;
      const lines = wordLines(el);
      if (!lines.length) continue;
      const last = lines[lines.length - 1];
      if (last.words.length === 1) {
        issues.push(`single-word last line in <${el.tagName.toLowerCase()}> "${el.textContent.trim().slice(0, 60)}": "${last.words[0]}"`);
      }
    }
  }

  // f) clipped text containers
  const skipTags = new Set(["SVG", "PATH", "CIRCLE", "LINE", "POLYLINE", "RECT", "IMG", "SCRIPT", "STYLE"]);
  const all = [...document.querySelectorAll(".site *")];
  for (const el of all) {
    if (skipTags.has(el.tagName)) continue;
    if (!el.textContent || !el.textContent.trim()) continue;
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") continue;
    if (el.closest("[hidden]")) continue;
    if (el.clientWidth === 0) continue;
    const clips = style.overflowX !== "visible" || style.whiteSpace === "nowrap" || style.textOverflow === "ellipsis";
    if (clips && el.scrollWidth > el.clientWidth + 1) {
      const cls = typeof el.className === "string" ? el.className.split(" ")[0] : "";
      issues.push(`clipped text: <${el.tagName.toLowerCase()}${cls ? "." + cls : ""}> scrollWidth=${el.scrollWidth} clientWidth=${el.clientWidth} text="${el.textContent.trim().slice(0, 40)}"`);
    }
  }

  return { width, left, right, scrollWidth: sw, issues };
}
"""


FLOW_MEASURE_JS = r"""
(width) => {
  const TOL = 1.01;
  const issues = [];
  const rect = (el) => el.getBoundingClientRect();
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  if (sw > window.innerWidth + 1) issues.push(`horizontal overflow: scrollWidth=${sw} innerWidth=${window.innerWidth}`);

  const steps = document.querySelector(".wizard-steps");
  const compact = document.querySelector(".wizard-steps-compact");
  if (width <= 768) {
    if (steps && getComputedStyle(steps).display !== "none") issues.push("full progress list is visible on mobile");
    if (!compact || getComputedStyle(compact).display === "none") issues.push("compact progress label missing on mobile");
    else if (!/^Step \d of 5: /.test(compact.textContent.trim())) issues.push(`compact progress text: ${compact.textContent.trim()}`);
    const nav = [...document.querySelectorAll(".wizard-nav")].find((el) => !el.classList.contains("hidden") && getComputedStyle(el).display !== "none");
    if (nav) {
      const r = rect(nav);
      const cs = getComputedStyle(nav);
      if (cs.position !== "fixed") issues.push("mobile action bar is not fixed");
      if (r.bottom > window.innerHeight + TOL) issues.push(`action bar below viewport: bottom=${r.bottom.toFixed(1)}`);
      if (r.left > TOL || r.right < window.innerWidth - TOL) issues.push("action bar does not span viewport width");
      if ((parseFloat(cs.paddingBottom) || 0) < 12) issues.push("action bar has no bottom padding");
      nav.querySelectorAll(".btn").forEach((b) => {
        const br = rect(b);
        if (br.left < -TOL || br.right > window.innerWidth + TOL) issues.push("action bar button out of viewport");
      });
    }
  } else if (steps && getComputedStyle(steps).display === "none") {
    issues.push("progress list is hidden on desktop");
  }
  const heading = document.querySelector("#wizard-step-heading");
  if (!heading || rect(heading).width === 0) issues.push("step heading missing or hidden");
  if (steps) {
    const sr = rect(steps);
    steps.querySelectorAll(".wstep").forEach((s) => {
      const r = rect(s);
      if (r.left < sr.left - TOL || r.right > sr.right + TOL) issues.push("progress step overflows its list");
    });
  }

  const skipTags = new Set(["SVG", "PATH", "CIRCLE", "LINE", "POLYLINE", "RECT", "IMG", "SCRIPT", "STYLE"]);
  for (const el of document.querySelectorAll(".site *")) {
    if (skipTags.has(el.tagName)) continue;
    if (!el.textContent || !el.textContent.trim()) continue;
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") continue;
    if (el.closest("[hidden]") || el.closest(".hidden") || el.closest(".sr-only")) continue;
    if (el.clientWidth === 0) continue;
    const clips = style.overflowX !== "visible" || style.whiteSpace === "nowrap" || style.textOverflow === "ellipsis";
    if (clips && el.scrollWidth > el.clientWidth + 1) {
      const cls = typeof el.className === "string" ? el.className.split(" ")[0] : "";
      issues.push(`clipped text: <${el.tagName.toLowerCase()}${cls ? "." + cls : ""}> scrollWidth=${el.scrollWidth} clientWidth=${el.clientWidth} text="${el.textContent.trim().slice(0, 40)}"`);
    }
  }
  for (const el of document.querySelectorAll(".reporter-site main input, .reporter-site main textarea, .reporter-site main button, .reporter-site main .cat-card, .reporter-site main .retention-card")) {
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") continue;
    const r = rect(el);
    if (r.width === 0 || r.height === 0) continue;
    if (r.left < -TOL || r.right > window.innerWidth + TOL) {
      const cls = typeof el.className === "string" ? el.className.split(" ")[0] : "";
      issues.push(`control out of viewport: <${el.tagName.toLowerCase()}${cls ? "." + cls : ""}> ${r.left.toFixed(1)}..${r.right.toFixed(1)}`);
    }
  }
  return issues;
}
"""

CASE_MEASURE_JS = r"""
(width) => {
  const TOL = 1.01;
  const issues = [];
  const rect = (el) => el.getBoundingClientRect();
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  if (sw > window.innerWidth + 1) issues.push(`horizontal overflow: scrollWidth=${sw} innerWidth=${window.innerWidth}`);
  const recovery = document.querySelector("#recovery-value");
  if (!recovery) { issues.push("case code grid missing"); return issues; }
  const chips = [...recovery.querySelectorAll(".code-chip")];
  if (chips.length !== 7) issues.push(`expected 7 code chips, found ${chips.length}`);
  if (recovery.scrollWidth > recovery.clientWidth + 1) issues.push(`case code grid scrolls horizontally: ${recovery.scrollWidth} > ${recovery.clientWidth}`);
  const rr = rect(recovery);
  const rows = new Set(chips.map((c) => Math.round(rect(c).top)));
  if (rows.size < 2) issues.push("case code chips are on a single line");
  chips.forEach((chip, i) => {
    const r = rect(chip);
    const cs = getComputedStyle(chip);
    if (r.left < rr.left - TOL || r.right > rr.right + TOL) issues.push(`chip ${i + 1} outside code grid`);
    if (r.left < -TOL || r.right > window.innerWidth + TOL) issues.push(`chip ${i + 1} outside viewport`);
    if (chip.scrollWidth > chip.clientWidth + 1) issues.push(`chip ${i + 1} clipped: ${chip.scrollWidth} > ${chip.clientWidth}`);
    if (parseFloat(cs.fontSize) < 16) issues.push(`chip ${i + 1} font size too small: ${cs.fontSize}`);
    if (cs.userSelect === "none" || cs.webkitUserSelect === "none") issues.push(`chip ${i + 1} is not selectable`);
    if (chip.textContent.trim().length !== 6) issues.push(`chip ${i + 1} text unexpected: ${chip.textContent.trim()}`);
  });
  const card = document.querySelector(".credential-card");
  if (card) {
    const cr = rect(card);
    if (cr.left < -TOL || cr.right > window.innerWidth + TOL) issues.push("credential card out of viewport");
  }
  const caseId = document.querySelector("#case-id-value");
  if (caseId && caseId.scrollWidth > caseId.clientWidth + 1) issues.push("case ID clipped");
  if (document.querySelectorAll(".toast-root .toast").length) issues.push("toast visible on case-created screen");
  const alertEl = document.querySelector("#failed-attachments-alert");
  if (!alertEl) issues.push("failed-attachment warning missing");
  const skipTags = new Set(["SVG", "PATH", "CIRCLE", "LINE", "POLYLINE", "RECT", "IMG", "SCRIPT", "STYLE"]);
  for (const el of document.querySelectorAll(".site *")) {
    if (skipTags.has(el.tagName)) continue;
    if (!el.textContent || !el.textContent.trim()) continue;
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") continue;
    if (el.closest("[hidden]") || el.closest(".hidden") || el.closest(".sr-only")) continue;
    if (el.clientWidth === 0) continue;
    const clips = style.overflowX !== "visible" || style.whiteSpace === "nowrap" || style.textOverflow === "ellipsis";
    if (clips && el.scrollWidth > el.clientWidth + 1) {
      const cls = typeof el.className === "string" ? el.className.split(" ")[0] : "";
      issues.push(`clipped text: <${el.tagName.toLowerCase()}${cls ? "." + cls : ""}> scrollWidth=${el.scrollWidth} clientWidth=${el.clientWidth} text="${el.textContent.trim().slice(0, 40)}"`);
    }
  }
  return issues;
}
"""

SHOW_CASE_CREATED_JS = """
({failed}) => {
  window.VeilReporter.renderCaseCreated(document.getElementById('app'),
    { case_id: 'VEIL-7F3A9C2B1D4E' },
    { recovery: 'k7m#q2 p3x!v9 t8r@b4 w2n%y6 h5c&z8 j9s+f3 m4q?d7',
      failedFiles: failed ? ['archive.zip'] : [] });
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
    port = url.rsplit(":", 1)[-1]
    print(f"[layout] starting uvicorn on 127.0.0.1:{port} ...")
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


def record_layout(failures: list[str], label: str, issues: list[str]) -> None:
    if issues:
        failures.append(f"{label}:")
        failures.extend(f"  - {issue}" for issue in issues)
        print(f"[layout] {label}: FAIL ({len(issues)} issues)")
    else:
        print(f"[layout] {label}: ok")


def run_submit_layout(browser, url: str, theme: str, width: int, failures: list[str]) -> None:
    context = browser.new_context(
        viewport={"width": width, "height": HEIGHT},
        reduced_motion="reduce",
        color_scheme=theme,
    )
    context.add_init_script(f"try{{localStorage.setItem('veildrop-theme','{theme}')}}catch(e){{}}")
    page = context.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.route(
        "**/api/v1/reporter/cases",
        lambda route: route.fulfill(status=503, content_type="application/json", body='{"detail":"layout probe"}'),
    )
    try:
        page.goto(f"{url}/#/submit", wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(200)
        actual_theme = page.get_attribute("html", "data-theme")
        if actual_theme != theme:
            errors.append(f"theme is {actual_theme}, expected {theme}")

        record_layout(failures, f"submit {width}px {theme} details", page.evaluate(FLOW_MEASURE_JS, width))
        page.click(".cat-card")
        page.fill("#f-title", "Layout probe report")
        page.fill("#f-summary", "Summary for the layout probe.")
        page.fill("#f-details", "Details for the layout probe.")
        page.click("[data-wz='next']")
        page.wait_for_timeout(100)
        record_layout(failures, f"submit {width}px {theme} evidence", page.evaluate(FLOW_MEASURE_JS, width))

        with page.expect_file_chooser() as chooser:
            page.click("#dropzone")
        chooser.value.set_files({"name": "probe.pdf", "mimeType": "application/pdf", "buffer": b"%PDF-1.4 probe"})
        page.wait_for_selector(".file-row", timeout=10_000)
        page.check("#f-ev-confirm")
        page.click("[data-wz='next']")
        page.wait_for_timeout(100)
        record_layout(failures, f"submit {width}px {theme} retention", page.evaluate(FLOW_MEASURE_JS, width))

        page.click("[data-wz='next']")
        page.wait_for_timeout(100)
        record_layout(failures, f"submit {width}px {theme} review", page.evaluate(FLOW_MEASURE_JS, width))

        page.click("[data-wz='next']")
        page.wait_for_selector("#protect-result .alert", timeout=60_000)
        page.wait_for_timeout(100)
        record_layout(failures, f"submit {width}px {theme} protect", page.evaluate(FLOW_MEASURE_JS, width))

        page.evaluate(SHOW_CASE_CREATED_JS, {"failed": True})
        page.wait_for_timeout(100)
        if "k7m#q2" in page.content():
            errors.append("case code exposed before Reveal")
        page.click("#reveal-recovery")
        page.wait_for_timeout(100)
        record_layout(failures, f"case-created {width}px {theme}", page.evaluate(CASE_MEASURE_JS, width))
        if errors:
            record_layout(failures, f"submit {width}px {theme} page errors", errors)
    except Exception as exc:
        record_layout(failures, f"submit {width}px {theme}", [f"run aborted: {exc}"])
    finally:
        context.close()


def run_case_layout(browser, url: str, theme: str, width: int, failures: list[str]) -> None:
    context = browser.new_context(
        viewport={"width": width, "height": HEIGHT},
        reduced_motion="reduce",
        color_scheme=theme,
    )
    context.add_init_script(f"try{{localStorage.setItem('veildrop-theme','{theme}')}}catch(e){{}}")
    page = context.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    try:
        page.goto(f"{url}/#/submit", wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(200)
        page.evaluate(SHOW_CASE_CREATED_JS, {"failed": True})
        page.wait_for_timeout(100)
        if "k7m#q2" in page.content():
            errors.append("case code exposed before Reveal")
        page.click("#reveal-recovery")
        page.wait_for_timeout(100)
        record_layout(failures, f"case-created {width}px {theme}", page.evaluate(CASE_MEASURE_JS, width))
        if errors:
            record_layout(failures, f"case-created {width}px {theme} page errors", errors)
    except Exception as exc:
        record_layout(failures, f"case-created {width}px {theme}", [f"run aborted: {exc}"])
    finally:
        context.close()



STAGE3C_MEASURE_JS = r"""
(width) => {
  const TOL = 1.01;
  const issues = [];
  const rect = (el) => el.getBoundingClientRect();
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  if (sw > window.innerWidth + 1) issues.push(`horizontal overflow: scrollWidth=${sw} innerWidth=${window.innerWidth}`);
  const skipTags = new Set(["SVG", "PATH", "CIRCLE", "LINE", "POLYLINE", "RECT", "IMG", "SCRIPT", "STYLE"]);
  for (const el of document.querySelectorAll(".reporter-site *")) {
    if (skipTags.has(el.tagName)) continue;
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") continue;
    if (el.closest("[hidden]") || el.closest(".hidden") || el.closest(".sr-only")) continue;
    if (el.clientWidth === 0) continue;
    const r = rect(el);
    if (r.width && (r.left < -TOL || r.right > window.innerWidth + TOL)) {
      const cls = typeof el.className === "string" ? el.className.split(" ")[0] : "";
      issues.push(`outside viewport: <${el.tagName.toLowerCase()}${cls ? "." + cls : ""}> ${r.left.toFixed(1)}..${r.right.toFixed(1)}`);
    }
    if (el.textContent && el.textContent.trim()) {
      const clips = style.overflowX !== "visible" || style.whiteSpace === "nowrap" || style.textOverflow === "ellipsis";
      if (clips && el.scrollWidth > el.clientWidth + 1) {
        const cls = typeof el.className === "string" ? el.className.split(" ")[0] : "";
        issues.push(`clipped text: <${el.tagName.toLowerCase()}${cls ? "." + cls : ""}> scrollWidth=${el.scrollWidth} clientWidth=${el.clientWidth} text="${el.textContent.trim().slice(0, 40)}"`);
      }
    }
  }
  for (const el of document.querySelectorAll(".reporter-site main input, .reporter-site main textarea, .reporter-site main button, .reporter-site main a.btn")) {
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") continue;
    if (el.closest("[hidden]") || el.closest(".hidden")) continue;
    const r = rect(el);
    if (!r.width || !r.height) continue;
    if (r.height < 43.5) issues.push(`touch target too short: <${el.tagName.toLowerCase()}> h=${r.height.toFixed(1)} text="${(el.textContent || "").trim().slice(0, 20)}"`);
    if (r.left < -TOL || r.right > window.innerWidth + TOL) issues.push(`control out of viewport: <${el.tagName.toLowerCase()}> ${r.left.toFixed(1)}..${r.right.toFixed(1)}`);
  }
  const card = document.querySelector(".access-flow .flow-card");
  if (card) {
    const r = rect(card);
    if (r.left < -TOL || r.right > window.innerWidth + TOL) issues.push("access card out of viewport");
  }
  return issues;
}
"""


def run_stage3c_layout(browser, url: str, theme: str, width: int, failures: list[str]) -> None:
    context = browser.new_context(
        viewport={"width": width, "height": HEIGHT},
        reduced_motion="reduce",
        color_scheme=theme,
    )
    context.add_init_script(f"try{{localStorage.setItem('veildrop-theme','{theme}')}}catch(e){{}}")
    page = context.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    try:
        page.goto(f"{url}/#/access", wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(150)
        if page.get_attribute("html", "data-theme") != theme:
            errors.append(f"theme is {page.get_attribute('html', 'data-theme')}, expected {theme}")
        record_layout(failures, f"access {width}px {theme}", page.evaluate(STAGE3C_MEASURE_JS, width))
        page.click("#access-form button[type='submit']")
        page.wait_for_timeout(100)
        record_layout(failures, f"access {width}px {theme} errors", page.evaluate(STAGE3C_MEASURE_JS, width))
        page.goto(f"{url}/#/case", wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(150)
        record_layout(failures, f"locked case {width}px {theme}", page.evaluate(STAGE3C_MEASURE_JS, width))
        if errors:
            record_layout(failures, f"stage 3c {width}px {theme} page errors", errors)
    except Exception as exc:
        record_layout(failures, f"stage 3c {width}px {theme}", [f"run aborted: {exc}"])
    finally:
        context.close()


STAGE3D_LAYOUT_JS = r"""
() => {
  const TOL = 1.01;
  const issues = [];
  const rect = (el) => el.getBoundingClientRect();
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  if (sw > window.innerWidth + 1) issues.push(`horizontal overflow: ${sw} > ${window.innerWidth}`);
  const skipTags = new Set(["SVG", "PATH", "CIRCLE", "LINE", "POLYLINE", "RECT", "IMG", "SCRIPT", "STYLE"]);
  const scope = document.querySelector(".inv-shell") || document.querySelector(".inv-login");
  if (!scope) { issues.push("scope missing"); return issues; }
  for (const el of scope.querySelectorAll("*")) {
    if (skipTags.has(el.tagName)) continue;
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") continue;
    if (el.closest("[hidden]") || el.closest(".hidden") || el.closest(".sr-only")) continue;
    const r = rect(el);
    if (r.width && (r.left < -TOL || r.right > window.innerWidth + TOL)) {
      const cls = typeof el.className === "string" ? el.className.split(" ")[0] : "";
      issues.push(`outside viewport: <${el.tagName.toLowerCase()}${cls ? "." + cls : ""}> ${r.left.toFixed(1)}..${r.right.toFixed(1)}`);
    }
    if (el.textContent && el.textContent.trim() && el.clientWidth > 0) {
      const clips = style.overflowX !== "visible" || style.whiteSpace === "nowrap" || style.textOverflow === "ellipsis";
      if (clips && el.scrollWidth > el.clientWidth + 1) {
        const cls = typeof el.className === "string" ? el.className.split(" ")[0] : "";
        issues.push(`clipped: <${el.tagName.toLowerCase()}${cls ? "." + cls : ""}> "${el.textContent.trim().slice(0, 40)}"`);
      }
    }
  }
  for (const el of scope.querySelectorAll("main input, main textarea, main select, main button, main a.btn, main .case-row, main .ev-item-btn, .topbar button, .topbar input, .sidebar a, .sidebar button, .dialog button, .drawer button")) {
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") continue;
    if (el.closest("[hidden]") || el.closest(".hidden") || el.closest(".sr-only")) continue;
    const r = rect(el);
    if (!r.width || !r.height) continue;
    if (r.height < 43.5) issues.push(`touch target too short: <${el.tagName.toLowerCase()}> h=${r.height.toFixed(1)} text="${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 24)}"`);
    if (r.left < -TOL || r.right > window.innerWidth + TOL) issues.push(`control out of viewport: <${el.tagName.toLowerCase()}> ${r.left.toFixed(1)}..${r.right.toFixed(1)}`);
  }
  return issues;
}
"""

STAGE3D_CASE_ID = "VEIL-A1B2C3D4E5F6"
STAGE3D_FIXTURES = {
    "/api/v1/investigator/session": {"investigator_id": "11111111-2222-3333-4444-555555555555", "role": "investigator", "username": "a.meridian", "is_demo": False},
    "/api/v1/investigator/cases": {"cases": [{
        "case_id": STAGE3D_CASE_ID,
        "status": "waiting",
        "crypto_version": 1,
        "reporter_meta": {"category": "Procurement fraud"},
        "created_at": "2026-12-20T09:00:00Z",
        "expires_at": "2026-12-25T09:00:00Z",
        "permission": "write",
        "envelope": {"wrapped_dek": "ab" * 40, "algorithm": "hpke-dhkem-x25519-hkdf-sha256-aes256gcm", "key_version": 1},
    }]},
    "/api/v1/investigator/cases/" + STAGE3D_CASE_ID: {
        "case_id": STAGE3D_CASE_ID,
        "status": "waiting",
        "crypto_version": 1,
        "reporter_meta": {"category": "Procurement fraud"},
        "created_at": "2026-12-20T09:00:00Z",
        "expires_at": "2026-12-25T09:00:00Z",
        "permission": "write",
        "envelope": {"wrapped_dek": "ab" * 40, "algorithm": "hpke-dhkem-x25519-hkdf-sha256-aes256gcm", "key_version": 1},
        "messages": [{"message_id": "msg-1", "sender_type": "reporter", "ciphertext": "aa" * 32, "nonce": "bb" * 12, "tag": "cc" * 16, "aad": "", "crypto_version": 1, "burn_after_read": True, "consumed_at": None, "created_at": "2026-12-20T09:05:00Z"}],
        "evidence": [{"evidence_id": "ev-12345678", "object_key": "org/case/secret-object", "original_size": 24576, "encrypted_size": 24640, "content_type": "application/pdf", "created_at": "2026-12-20T09:10:00Z"}],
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
    "/api/v1/investigator/audit": {"events": [{
        "event_id": "evt-1",
        "event_type": "case_viewed",
        "severity": "info",
        "case_id": STAGE3D_CASE_ID,
        "investigator_id": "11111111-2222-3333-4444-555555555555",
        "event_hash": "a" * 64,
        "created_at": "2026-12-20T09:00:00Z",
        "details": {"note": "sample"},
    }]},
    "/api/v1/investigator/keys/recipient": {"key": None},
    "/api/v1/investigator/passkeys": {"is_demo": False, "passkeys": []},
    "/api/v1/config": {},
}


def run_stage3d_login_layout(browser, url: str, theme: str, width: int, failures: list[str]) -> None:
    context = browser.new_context(
        viewport={"width": width, "height": HEIGHT},
        reduced_motion="reduce",
        color_scheme=theme,
    )
    context.add_init_script(f"try{{localStorage.setItem('veildrop-theme','{theme}')}}catch(e){{}}")
    page = context.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    try:
        page.goto(f"{url}/#/investigator/login", wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(150)
        record_layout(failures, f"inv login {width}px {theme}", page.evaluate(STAGE3D_LAYOUT_JS))
        page.click("#login-form button[type='submit']")
        page.wait_for_timeout(100)
        record_layout(failures, f"inv login errors {width}px {theme}", page.evaluate(STAGE3D_LAYOUT_JS))
        if errors:
            record_layout(failures, f"inv login {width}px {theme} page errors", errors)
    except Exception as exc:
        record_layout(failures, f"inv login {width}px {theme}", [f"run aborted: {exc}"])
    finally:
        context.close()


def run_stage3d_console_layout(browser, url: str, theme: str, width: int, failures: list[str]) -> None:
    context = browser.new_context(
        viewport={"width": width, "height": HEIGHT},
        reduced_motion="reduce",
        color_scheme=theme,
    )
    context.add_init_script(
        f"try{{localStorage.setItem('veildrop-theme','{theme}');"
        "sessionStorage.setItem('veildrop-investigator', JSON.stringify({"
        "expires_at:'2027-01-01T00:00:00Z',investigator_id:'11111111-2222-3333-4444-555555555555',"
        "role:'investigator',username:'a.meridian'}));}catch(e){}"
    )

    def handle(route):
        path = urllib.parse.urlparse(route.request.url).path
        if path in STAGE3D_FIXTURES:
            body = json.dumps(STAGE3D_FIXTURES[path])
            route.fulfill(status=200, content_type="application/json", body=body)
        else:
            route.fulfill(status=404, content_type="application/json", body='{"detail":"not found"}')

    context.route("**/api/**", handle)
    page = context.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    try:
        for route_name in ("overview", "cases", "critical", "security", "audit", "settings"):
            page.goto(f"{url}/#/investigator/{route_name}", wait_until="networkidle")
            page.evaluate("document.fonts.ready")
            page.wait_for_timeout(250)
            record_layout(failures, f"inv {route_name} {width}px {theme}", page.evaluate(STAGE3D_LAYOUT_JS))
        page.goto(f"{url}/#/investigator/audit", wait_until="networkidle")
        page.wait_for_timeout(250)
        page.click("[data-audit-open]")
        page.wait_for_timeout(150)
        record_layout(failures, f"inv audit drawer {width}px {theme}", page.evaluate(STAGE3D_LAYOUT_JS))
        page.keyboard.press("Escape")
        page.wait_for_timeout(100)
        page.goto(f"{url}/#/investigator/case/{STAGE3D_CASE_ID}", wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(250)
        record_layout(failures, f"inv case conversation {width}px {theme}", page.evaluate(STAGE3D_LAYOUT_JS))
        page.click("#case-tab-1")
        page.wait_for_timeout(150)
        record_layout(failures, f"inv case evidence {width}px {theme}", page.evaluate(STAGE3D_LAYOUT_JS))
        page.click(".ev-item")
        page.wait_for_timeout(150)
        record_layout(failures, f"inv evidence dialog {width}px {theme}", page.evaluate(STAGE3D_LAYOUT_JS))
        page.keyboard.press("Escape")
        page.wait_for_timeout(100)
        page.click("#case-tab-2")
        page.wait_for_timeout(150)
        record_layout(failures, f"inv case security {width}px {theme}", page.evaluate(STAGE3D_LAYOUT_JS))
        if errors:
            record_layout(failures, f"inv console {width}px {theme} page errors", errors)
    except Exception as exc:
        record_layout(failures, f"inv console {width}px {theme}", [f"run aborted: {exc}"])
    finally:
        context.close()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:8000")
    parser.add_argument("--keep-server", action="store_true")
    args = parser.parse_args()

    from playwright.sync_api import sync_playwright

    proc = boot_server(args.url)
    failures: list[str] = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            for theme in ("light", "dark"):
                for width in WIDTHS:
                    context = browser.new_context(
                        viewport={"width": width, "height": HEIGHT},
                        reduced_motion="reduce",
                        color_scheme=theme,
                    )
                    context.add_init_script(f"try{{localStorage.setItem('veildrop-theme','{theme}')}}catch(e){{}}")
                    page = context.new_page()
                    errors: list[str] = []
                    page.on("pageerror", lambda exc: errors.append(str(exc)))
                    page.goto(f"{args.url}/#/", wait_until="networkidle")
                    page.evaluate("document.fonts.ready")
                    page.wait_for_timeout(300)
                    actual_theme = page.get_attribute("html", "data-theme")
                    if actual_theme != theme:
                        errors.append(f"theme is {actual_theme}, expected {theme}")
                    result = page.evaluate(MEASURE_JS, width)
                    if errors:
                        result["issues"].append(f"page errors: {errors}")
                    if result["issues"]:
                        failures.append(f"width {width} {theme}:")
                        failures.extend(f"  - {issue}" for issue in result["issues"])
                        print(f"[layout] {width}px {theme}: FAIL ({len(result['issues'])} issues)")
                    else:
                        print(
                            f"[layout] {width}px {theme}: ok (container {result['left']:.0f}..{result['right']:.0f})"
                        )
                    context.close()
            for theme in ("light", "dark"):
                for width in WIDTHS:
                    run_submit_layout(browser, args.url, theme, width, failures)
                run_case_layout(browser, args.url, theme, 320, failures)
                for width in [320] + WIDTHS:
                    run_stage3c_layout(browser, args.url, theme, width, failures)
                run_stage3d_login_layout(browser, args.url, theme, 390, failures)
                run_stage3d_login_layout(browser, args.url, theme, 1440, failures)
                for width in [320] + WIDTHS:
                    run_stage3d_console_layout(browser, args.url, theme, width, failures)
            browser.close()
    finally:
        if proc is not None and not args.keep_server:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()

    if failures:
        print("\nLAYOUT TEST FAILED")
        print("\n".join(failures))
        return 1
    print(
        "\nLAYOUT TEST PASSED: landing, submit flow, case-created, access and locked case at "
        + ", ".join(str(w) for w in WIDTHS)
        + " wide, plus access/locked case/case code and investigator console at 320, in light and dark themes"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
