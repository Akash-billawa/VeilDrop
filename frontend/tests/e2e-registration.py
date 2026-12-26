#!/usr/bin/env python3
"""End-to-end invite-gated registration, vault unlock, and vault recovery.

Flow, all in a real browser:
  1. A security admin signs in and mints a single-use invite link.
  2. A new user opens #/register?invite=..., picks a handle, a sign-in
     password and a separate vault passphrase, generates an offline recovery
     key, confirms it, and creates the account.
  3. The invite token is gone from the address bar.
  4. A reporter files a report; the case is assigned to the new user.
  5. The new user opens the case with the VAULT PASSPHRASE, so the report
     decrypts.
  6. The user forgets the passphrase: they open the recovery vault with the
     offline recovery key, set a new passphrase, and decrypt the same case
     again with the new one.

Starts the app on 127.0.0.1:8000 if it is not already running.

Usage:
  python frontend/tests/e2e-registration.py [--url http://127.0.0.1:8000] [--keep-server]
Requires: python -m pip install playwright && python -m playwright install chromium
"""

from __future__ import annotations

import argparse
import asyncio
import os
import re
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT.parent / "backend"
ADMIN_USER = "e2e.admin"
ADMIN_PASS = "E2e-Admin!Pass#2026"
NEW_USER = "e2e.newreg"
NEW_PASS = "New-Reg!Pass#2026"
OLD_PHRASE = "old vault phrase 2026"
NEW_PHRASE = "new vault phrase 2026"
TITLE = "E2E invite registration report"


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


def db(prep):
    sys.path.insert(0, str(BACKEND))

    from app.database import close_pool, create_pool, init_db

    async def run():
        pool = await create_pool()
        try:
            await init_db(pool)
            return await prep(pool)
        finally:
            await close_pool()

    return asyncio.run(run())


def db_in_thread(prep):
    """Run a DB helper while the Playwright sync loop owns the main thread."""
    import threading

    box: dict = {}

    def run() -> None:
        try:
            box["value"] = db(prep)
        except BaseException as exc:  # noqa: BLE001 - re-raised below
            box["error"] = exc

    thread = threading.Thread(target=run)
    thread.start()
    thread.join()
    if "error" in box:
        raise box["error"]
    return box["value"]


def prepare_accounts(case_prefix: str | None = None):
    """Ensure the admin exists, remove leftovers from an earlier run."""

    async def prep(pool):
        from app.services import auth

        async with pool.acquire() as conn:
            # Invites reference both sides; clear them before the account goes.
            await conn.execute(
                "DELETE FROM registration_invites WHERE used_by = "
                "(SELECT investigator_id FROM investigators WHERE username = $1)",
                NEW_USER,
            )
            await conn.execute("DELETE FROM investigators WHERE username = $1", NEW_USER)
            admin_id = await conn.fetchval("SELECT investigator_id FROM investigators WHERE username = $1", ADMIN_USER)
            if admin_id is None:
                admin_id = (await auth.create_investigator(ADMIN_USER, ADMIN_PASS, "security_admin", "E2E Admin"))[
                    "investigator_id"
                ]
            else:
                admin_id = str(admin_id)
                await conn.execute(
                    "UPDATE investigators SET password_hash = $1, role = 'security_admin', active = true, "
                    "is_demo = false WHERE username = $2",
                    auth.hash_password(ADMIN_PASS),
                    ADMIN_USER,
                )
            await conn.execute("DELETE FROM registration_invites WHERE created_by = $1", admin_id)
        return admin_id

    return db(prep)


def assign_case(case_id: str) -> str:
    async def prep(pool):
        from app.services import case as case_svc

        async with pool.acquire() as conn:
            inv_id = await conn.fetchval("SELECT investigator_id FROM investigators WHERE username = $1", NEW_USER)
        if inv_id is None:
            raise RuntimeError("the new account was not created")
        try:
            await case_svc.assign_case(case_id, str(inv_id), "read")
        except ValueError:
            pass
        return str(inv_id)

    return db_in_thread(prep)


def login(page, url: str, user: str, password: str) -> None:
    page.goto(f"{url}/#/investigator/login", wait_until="networkidle")
    page.fill("#i-username", user)
    page.fill("#i-password", password)
    page.click("#login-form button[type='submit']")
    page.wait_for_timeout(3000)


def submit_report(page, url: str) -> tuple[str, str]:
    page.goto(f"{url}/#/submit", wait_until="networkidle")
    page.click(".cat-card")
    page.fill("#f-title", TITLE)
    page.fill("#f-summary", "Summary for the invite registration run.")
    page.fill("#f-details", "Details for the invite registration run. No personal data.")
    page.click("[data-wz='next']")
    with page.expect_file_chooser() as chooser:
        page.click("#dropzone")
    chooser.value.set_files({"name": "probe.txt", "mimeType": "text/plain", "buffer": b"e2e evidence bytes"})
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


def open_case_with(page, url: str, case_id: str, secret: str) -> bool:
    page.goto(f"{url}/#/investigator/case/{case_id}", wait_until="networkidle")
    page.wait_for_timeout(2500)
    page.fill("#inv-recovery", secret)
    page.click("#inv-unlock")
    page.wait_for_timeout(4000)
    return TITLE in page.inner_text("body")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:8000")
    parser.add_argument("--keep-server", action="store_true")
    args = parser.parse_args()

    from playwright.sync_api import sync_playwright

    proc = boot_server(args.url)
    checks: list[tuple[str, bool]] = []
    try:
        prepare_accounts()
        with sync_playwright() as p:
            browser = p.chromium.launch()

            admin_page = browser.new_context().new_page()
            login(admin_page, args.url, ADMIN_USER, ADMIN_PASS)
            admin_page.goto(f"{args.url}/#/investigator/settings", wait_until="networkidle")
            admin_page.wait_for_timeout(1200)
            checks.append(("admin sees the invite card", admin_page.query_selector("#inv-create") is not None))
            admin_page.click("#inv-create")
            admin_page.wait_for_selector("#inv-result:not(.hidden)", timeout=15_000)
            invite_link = admin_page.input_value("#inv-link")
            checks.append(("invite link minted", invite_link.startswith(args.url) or "#/register?invite=" in invite_link))
            token = invite_link.split("invite=", 1)[-1]

            page = browser.new_context().new_page()
            page.goto(invite_link, wait_until="networkidle")
            page.wait_for_timeout(1500)
            checks.append(("register page opened from the invite link", page.query_selector("#register-form") is not None))
            checks.append(("invite token prefilled", page.input_value("#reg-invite") == token))
            page.fill("#reg-username", NEW_USER)
            page.fill("#reg-password", NEW_PASS)
            page.fill("#reg-password2", NEW_PASS)
            page.fill("#reg-passphrase", OLD_PHRASE)
            page.fill("#reg-passphrase2", OLD_PHRASE)
            page.click("#reg-recovery-generate")
            page.wait_for_timeout(400)
            recovery_key = " ".join(page.inner_text("#reg-recovery-value").split())
            checks.append(("offline recovery key shown once", len(recovery_key.replace("-", "")) >= 50))
            submit = page.query_selector("#reg-submit")
            checks.append(("submit blocked until the recovery key is confirmed", submit is not None and submit.is_disabled()))
            page.check("#reg-recovery-confirm")
            page.click("#reg-submit")
            page.wait_for_url("**#/investigator/overview", timeout=90_000)
            page.wait_for_timeout(2500)
            checks.append(("new account signed in", "overview" in page.url.lower()))
            checks.append(("invite token removed from the address bar", token not in page.url))

            reporter = browser.new_context().new_page()
            case_id, _secret = submit_report(reporter, args.url)
            print(f"[e2e] report filed: {case_id}")
            assign_case(case_id)

            checks.append(
                (
                    "new user decrypts the report with the vault passphrase",
                    open_case_with(page, args.url, case_id, OLD_PHRASE),
                )
            )

            page.goto(f"{args.url}/#/investigator/settings", wait_until="networkidle")
            page.wait_for_timeout(2000)
            recover = page.query_selector("#recipient-vault-recover")
            checks.append(("recover action available", recover is not None and not recover.is_disabled()))
            page.click("#recipient-vault-recover")
            page.wait_for_selector("#rv-key", timeout=10_000)
            page.fill("#rv-key", recovery_key)
            page.fill("#rv-pass", NEW_PHRASE)
            page.fill("#rv-pass2", NEW_PHRASE)
            page.click("#rv-submit")
            # The dialog closes only after the server accepted the new vault.
            try:
                page.wait_for_selector("#rv-submit", state="detached", timeout=30_000)
                recovered = True
            except Exception:  # noqa: BLE001 - reported as a failed check
                recovered = False
            checks.append(("vault recovered", recovered))

            checks.append(
                (
                    "same report decrypts with the new passphrase",
                    open_case_with(page, args.url, case_id, NEW_PHRASE),
                )
            )
            browser.close()
    finally:
        if proc is not None and not args.keep_server:
            proc.terminate()

    failed = [name for name, good in checks if not good]
    for name, good in checks:
        print(f"[e2e] {'PASS' if good else 'FAIL'} {name}")
    if failed:
        print(f"[e2e] FAIL ({len(checks) - len(failed)}/{len(checks)})")
        return 1
    print(f"[e2e] PASS ({len(checks)}/{len(checks)})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
