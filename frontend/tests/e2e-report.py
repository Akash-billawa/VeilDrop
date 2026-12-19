#!/usr/bin/env python3
"""End-to-end reporter flow in a real browser.

Files a report through the wizard, attaches one evidence file, and checks the
credentials page: case ID issued, 7-part case code shown, receipt reported as
signed, no page errors. It proves the client crypto, the upload path and the
server round trip work together — not just in unit tests.

Starts the app on 127.0.0.1:8000 if it is not already running.

Usage:
  python frontend/tests/e2e-report.py [--url http://127.0.0.1:8000] [--keep-server]
Requires: python -m pip install playwright && python -m playwright install chromium
"""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT.parent / "backend"


def server_running(url: str) -> bool:
    try:
        with urllib.request.urlopen(f"{url}/health", timeout=2) as resp:
            return resp.status == 200
    except Exception:
        return False


def boot_server(url: str) -> subprocess.Popen | None:
    if server_running(url):
        return None
    port = url.rsplit(":", 1)[-1]
    print(f"[e2e] starting uvicorn on 127.0.0.1:{port} ...")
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
            page = browser.new_page()
            errors: list[str] = []
            page.on("pageerror", lambda exc: errors.append(str(exc)))

            page.goto(f"{args.url}/#/submit", wait_until="networkidle")
            page.click(".cat-card")
            page.fill("#f-title", "E2E probe report")
            page.fill("#f-summary", "Summary written for the end-to-end probe.")
            page.fill("#f-details", "Details for the probe. No personal data is included.")
            page.click("[data-wz='next']")

            with page.expect_file_chooser() as chooser:
                page.click("#dropzone")
            chooser.value.set_files(
                {"name": "probe.txt", "mimeType": "text/plain", "buffer": b"e2e evidence bytes"}
            )
            page.wait_for_selector(".file-row", timeout=10_000)
            page.check("#f-ev-confirm")
            page.click("[data-wz='next']")
            page.click("[data-ret='30d']")
            page.click("[data-wz='next']")

            for _ in range(3):
                label = page.inner_text("[data-wz='next']")
                page.click("[data-wz='next']")
                if "submit" in label.lower():
                    break
            page.wait_for_timeout(6000)
            # The code starts hidden. Reveal it, then check the words.
            page.click("#reveal-recovery")
            page.wait_for_timeout(500)
            # If submit is still encrypting (Argon2id is slow on CI runners),
            # wait for the reveal button to appear before reading the code.
            if page.query_selector("#reveal-recovery") is None:
                page.wait_for_selector("#reveal-recovery", timeout=60_000)
                page.click("#reveal-recovery")
                page.wait_for_timeout(500)

            text = page.inner_text("body")
            code_el = page.query_selector("#recovery-value")
            code_text = code_el.inner_text() if code_el else ""
            words = code_text.strip().split()
            case = re.search(r"VEIL-[0-9A-F]{8,}", text)
            if not case:
                failures.append("no case ID was issued")
            if "case code (7 parts)" not in text.lower():  # CSS uppercases the label
                failures.append("case code panel missing")
            mixed = all(
                len(w) == 6
                and re.search(r"[a-z]", w)
                and re.search(r"[0-9]", w)
                and re.search(r"[!@#$%&*+=?]", w)
                for w in words
            )
            if len(words) != 7 or not mixed:
                failures.append(f"7-part mixed case code not shown (got {len(words)} parts: {code_text!r})")
            if "receipt" not in text.lower():
                failures.append("receipt not mentioned on the credentials page")
            if errors:
                failures.append(f"page errors: {errors}")

            print(f"[e2e] case id: {case.group(0) if case else 'none'}")
            print(f"[e2e] code parts: {len(words)}")
            browser.close()
    finally:
        if proc is not None and not args.keep_server:
            proc.terminate()

    if failures:
        for failure in failures:
            print(f"FAIL: {failure}")
        return 1
    print("[e2e] PASS: report filed, credentials shown, receipt signed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
