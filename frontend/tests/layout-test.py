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
import subprocess
import sys
import time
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
        "\nLAYOUT TEST PASSED at "
        + ", ".join(str(w) for w in WIDTHS)
        + " in light and dark themes ("
        + str(len(WIDTHS) * 2)
        + " runs)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
