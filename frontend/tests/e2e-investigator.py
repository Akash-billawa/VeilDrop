#!/usr/bin/env python3
"""End-to-end investigator walk in a real browser.

Files a report as a reporter, assigns a test investigator directly in the
database, then drives the investigator console: login, unlock the conversation
with the reporter's recovery secret, read the decrypted report, check the
read-only note, send a message once write access is granted, reveal a
burn-on-read message exactly once, and decrypt the evidence file. Also checks
the reporter side: unlock with the secret, read the investigator's message,
send a burn-on-read message.

Starts the app on 127.0.0.1:8000 if it is not already running.

Usage:
  python frontend/tests/e2e-investigator.py [--url http://127.0.0.1:8000] [--keep-server]
Requires: python -m pip install playwright && python -m playwright install chromium
Uses the backend .env for the database settings. Creates a test investigator
named `e2e.inv` if it does not exist, and sets its password.
"""

from __future__ import annotations

import argparse
import asyncio
import re
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT.parent / "backend"
INV_USER = "e2e.inv"
INV_PASS = "E2e-Inv!Pass#2026"
TITLE = "E2E interactive report"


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
    print(f"[e2e] starting uvicorn on 127.0.0.1:{port} ...")
    proc = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "app.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            port,
        ],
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


def db(prep):
    """Run a coroutine helper against the backend's database."""
    sys.path.insert(0, str(BACKEND))

    from app.database import close_pool, create_pool, init_db
    from app.services import auth
    from app.services import case as case_svc
    from app.services import envelope as env_svc

    async def run():
        pool = await create_pool()
        try:
            await init_db(pool)
            return await prep(pool, auth, case_svc, env_svc)
        finally:
            await close_pool()

    return asyncio.run(run())


async def _ensure_inv(pool, auth) -> str:
    async with pool.acquire() as conn:
        inv_id = await conn.fetchval(
            "SELECT investigator_id FROM investigators WHERE username = $1",
            INV_USER,
        )
    if inv_id is None:
        inv_id = (
            await auth.create_investigator(
                INV_USER, INV_PASS, "investigator", "E2E Inv"
            )
        )["investigator_id"]
    else:
        inv_id = str(inv_id)
        async with pool.acquire() as conn:
            await conn.execute(
                "UPDATE investigators SET password_hash = $1, active = true WHERE username = $2",
                auth.hash_password(INV_PASS),
                INV_USER,
            )
    return inv_id


def ensure_investigator() -> str:
    """Create (or reset the password of) the test investigator before report filing.

    The investigator must exist and have registered a recipient key BEFORE the
    reporter submits, because the reporter seals the case key to the active
    recipient public keys at submission time.
    """

    async def prep(pool, auth, case_svc, env_svc) -> str:
        return await _ensure_inv(pool, auth)

    return db(prep)


def setup_investigator(case_id: str) -> str:
    async def prep(pool, auth, case_svc, env_svc) -> str:
        inv_id = await _ensure_inv(pool, auth)
        try:
            await case_svc.assign_case(case_id, inv_id, "read")
        except ValueError:
            pass
        # The envelopes were created by the reporter (sealed to this
        # investigator's recipient public key). Assignment never copies the
        # reporter's wrapped key.
        return inv_id

    return db(prep)


def register_inv_keys(url: str) -> tuple[bool, bool]:
    """Register the investigator's hybrid recipient key through the UI."""
    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_context().new_page()
        try:
            inv_login(page, url)
            page.goto(f"{url}/#/investigator/settings", wait_until="networkidle")
            page.wait_for_timeout(1200)
            if page.query_selector("#s-recipient-password") is None:
                return False, False
            settings_form_ok = bool(
                page.evaluate(
                    """(user) => {
                      const pw = document.querySelector('#s-recipient-password');
                      const form = pw ? pw.closest('form') : null;
                      const un = form ? form.querySelector('input[type="text"][autocomplete="username"]') : null;
                      const search = document.querySelector('[data-search]');
                      return !!pw
                        && pw.getAttribute('autocomplete') === 'current-password'
                        && !!form
                        && !!un
                        && un.readOnly === true
                        && un.classList.contains('sr-only')
                        && un.value === user
                        && ((un.compareDocumentPosition(pw) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0)
                        && !!search
                        && !form.contains(search);
                    }""",
                    INV_USER,
                )
            )
            page.fill("#s-recipient-password", INV_PASS)
            page.click("#recipient-key-register")
            for _ in range(12):
                page.wait_for_timeout(250)
                if page.query_selector("#rk-replace-confirm"):
                    page.click("#rk-replace-confirm")
                    break
            page.wait_for_timeout(4000)
            for _ in range(30):
                status = page.query_selector("#recipient-key-status")
                if status and "Registered" in (status.inner_text() or ""):
                    return True, settings_form_ok
                page.wait_for_timeout(1000)
            return False, settings_form_ok
        finally:
            browser.close()


def grant_write(case_id: str) -> str:
    async def prep(pool, auth, case_svc, env_svc) -> str:
        async with pool.acquire() as conn:
            row = await conn.fetchrow(
                """
                UPDATE case_assignments SET permission = 'write'
                WHERE case_id = $1
                  AND investigator_id = (SELECT investigator_id FROM investigators WHERE username = $2)
                RETURNING permission
                """,
                case_id,
                INV_USER,
            )
        return str(row["permission"]) if row else "none"

    return db(prep)


def submit_report(page, url: str) -> tuple[str, str]:
    page.goto(f"{url}/#/submit", wait_until="networkidle")
    page.click(".cat-card")
    page.fill("#f-title", TITLE)
    page.fill("#f-summary", "Summary for the interactive run.")
    page.fill("#f-details", "Details for the interactive run. No personal data.")
    page.click("[data-wz='next']")
    with page.expect_file_chooser() as chooser:
        page.click("#dropzone")
    chooser.value.set_files(
        {"name": "probe.txt", "mimeType": "text/plain", "buffer": b"e2e evidence bytes"}
    )
    page.wait_for_timeout(400)
    page.check("#f-ev-confirm")
    page.click("[data-wz='next']")
    page.click("[data-ret='30d']")
    page.click("[data-wz='next']")
    for _ in range(3):
        label = page.inner_text("[data-wz='next']")
        page.click("[data-wz='next']")
        if "submit" in label.lower():
            break
    page.wait_for_selector("#reveal-recovery", timeout=60_000)
    page.click("#reveal-recovery")
    page.wait_for_timeout(300)
    case_id = re.search(r"VEIL-[0-9A-F]{8,}", page.inner_text("body")).group(0)
    secret = " ".join(page.inner_text("#recovery-value").split())
    return case_id, secret


def open_reporter_case(page, url: str, case_id: str, secret: str) -> None:
    page.goto(f"{url}/#/access", wait_until="networkidle")
    page.fill("#a-caseid", case_id)
    page.fill("#a-secret", secret)
    page.click("#access-form button[type='submit']")
    page.wait_for_timeout(3500)


def inv_login(page, url: str) -> None:
    page.goto(f"{url}/#/investigator/login", wait_until="networkidle")
    page.fill("#i-username", INV_USER)
    page.fill("#i-password", INV_PASS)
    page.click("#login-form button[type='submit']")
    page.wait_for_timeout(3000)


def inv_open(page, url: str, case_id: str, secret: str) -> None:
    page.goto(f"{url}/#/investigator/case/{case_id}", wait_until="networkidle")
    page.wait_for_timeout(2500)
    page.fill("#inv-recovery", secret)
    page.click("#inv-unlock")
    page.wait_for_timeout(3500)


def inv_unlock_with_password(page, url: str, case_id: str) -> None:
    """Open a case using the investigator's own password (recipient key)."""
    inv_open(page, url, case_id, INV_PASS)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:8000")
    parser.add_argument("--keep-server", action="store_true")
    args = parser.parse_args()

    from playwright.sync_api import sync_playwright

    proc = boot_server(args.url)
    checks: list[tuple[str, bool]] = []
    try:
        ensure_investigator()
        keys_ok, settings_form_ok = register_inv_keys(args.url)
        checks.append(("recipient key registered", keys_ok))
        checks.append(("settings password form has username field", settings_form_ok))
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_context().new_page()
            case_id, secret = submit_report(page, args.url)
            print(f"[e2e] report filed: {case_id} secret_len={len(secret or '')}")
            checks.append(
                ("credentials page shown", "CASE CODE" in page.inner_text("body").upper())
            )
            open_reporter_case(page, args.url, case_id, secret)
            checks.append(
                (
                    "reporter unlocks the case with the secret",
                    TITLE in page.inner_text("body"),
                )
            )
            browser.close()

        setup_investigator(case_id)
        print(f"[e2e] investigator {INV_USER} assigned read-only to {case_id}")

        with sync_playwright() as p:
            browser = p.chromium.launch()
            ipage = browser.new_context().new_page()
            ierrors: list[str] = []
            ipage.on("pageerror", lambda exc: ierrors.append(str(exc)))
            inv_login(ipage, args.url)
            checks.append(("investigator logged in", "login" not in ipage.url))
            ipage.goto(f"{args.url}/#/investigator/overview", wait_until="networkidle")
            ipage.wait_for_timeout(1500)
            checks.append(
                ("expiry shows a future time", "Expires just now" not in ipage.inner_text("body"))
            )
            ipage.goto(
                f"{args.url}/#/investigator/case/{case_id}", wait_until="networkidle"
            )
            ipage.wait_for_timeout(2500)
            checks.append(
                ("unlock form shown", ipage.query_selector("#inv-recovery") is not None)
            )
            inv_open(ipage, args.url, case_id, INV_PASS)
            text = ipage.inner_text("body")
            checks.append(("investigator decrypts the report", TITLE in text))
            checks.append(
                ("report fields rendered", len(ipage.query_selector_all(".report-field")) >= 3)
            )
            checks.append(("no raw JSON in the report", '{"category"' not in text))
            ipage.evaluate("window.VeilUI.toast('Toast overlap check', 'info')")
            ipage.wait_for_timeout(300)
            toast_clear = ipage.evaluate(
                """() => {
                  const t = document.querySelector('.toast');
                  const c = document.querySelector('.context-panel');
                  if (!t || !c) return false;
                  const a = t.getBoundingClientRect(), b = c.getBoundingClientRect();
                  return !(a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
                }"""
            )
            checks.append(("toast clears the context panel", bool(toast_clear)))
            ipage.keyboard.press("Escape")
            ipage.wait_for_timeout(400)
            checks.append(
                ("Escape dismisses the toast", ipage.evaluate("document.querySelectorAll('.toast-root .toast').length") == 0)
            )
            checks.append(
                (
                    "read-only note shown",
                    "Read-only access" in text
                    and ipage.query_selector("#inv-msg") is None,
                )
            )
            checks.append(("no page errors (read)", not ierrors))
            browser.close()

        perm = grant_write(case_id)
        print(f"[e2e] permission granted: {perm}")

        with sync_playwright() as p:
            browser = p.chromium.launch()
            ipage = browser.new_context().new_page()
            ierrors = []
            ipage.on("pageerror", lambda exc: ierrors.append(str(exc)))
            inv_login(ipage, args.url)
            inv_open(ipage, args.url, case_id, INV_PASS)
            checks.append(
                (
                    "composer shown after write grant",
                    ipage.query_selector("#inv-msg") is not None,
                )
            )
            msg = "Investigator message from the interactive run."
            ipage.fill("#inv-msg", msg)
            ipage.click("#inv-send")
            ipage.wait_for_timeout(3000)
            checks.append(
                ("investigator sends a message", msg in ipage.inner_text("body"))
            )

            rpage = browser.new_context().new_page()
            rerrors: list[str] = []
            rpage.on("pageerror", lambda exc: rerrors.append(str(exc)))
            open_reporter_case(rpage, args.url, case_id, secret)
            checks.append(
                (
                    "reporter sees the investigator message",
                    msg in rpage.inner_text("body"),
                )
            )
            burn_text = "Burn this after one read."
            rpage.fill("#composer-input", burn_text)
            rpage.click("#composer-burn")
            rpage.click("[data-confirm-burn]")
            rpage.wait_for_timeout(2500)

            ipage.reload(wait_until="networkidle")
            inv_open(ipage, args.url, case_id, INV_PASS)
            sealed = ipage.query_selector("[data-reveal]") is not None
            checks.append(("burn message arrives sealed", sealed))
            if sealed:
                ipage.click("[data-reveal]")
                ipage.wait_for_timeout(2500)
            checks.append(
                (
                    "reveal shows the burn text once",
                    burn_text in ipage.inner_text("body"),
                )
            )
            ipage.reload(wait_until="networkidle")
            inv_open(ipage, args.url, case_id, INV_PASS)
            checks.append(
                (
                    "after reload the burn text is gone",
                    burn_text not in ipage.inner_text("body"),
                )
            )

            ipage.click('.tabs [data-tab="1"]')
            ipage.wait_for_timeout(1500)
            ipage.click(".ev-item")
            ipage.wait_for_timeout(800)
            checks.append(
                ("decrypt button enabled after unlock", ipage.is_enabled("#ev-decrypt"))
            )
            with ipage.expect_download() as dl:
                ipage.click("#ev-decrypt")
            path = dl.value.path()
            data = Path(path).read_bytes() if path else b""
            checks.append(
                ("decrypted evidence matches the upload", data == b"e2e evidence bytes")
            )
            print(
                f"[e2e] evidence downloaded: {len(data)} bytes, name={dl.value.suggested_filename}"
            )
            checks.append(("no page errors (write path)", not ierrors and not rerrors))
            browser.close()
    finally:
        if proc is not None and not args.keep_server:
            proc.terminate()

    ok = True
    for name, passed in checks:
        print(f"  {'PASS' if passed else 'FAIL'} {name}")
        ok = ok and passed
    print(
        f"[e2e] {'PASS' if ok else 'FAIL'} ({sum(p for _, p in checks)}/{len(checks)})"
    )
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
