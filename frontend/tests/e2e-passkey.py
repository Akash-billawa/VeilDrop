#!/usr/bin/env python3
"""Browser passkey walk with a Chrome virtual authenticator.

Proves the full WebAuthn path in a real browser engine: password sign-in,
passkey enrollment in Settings, sign-out, then discoverable passkey
sign-in with no password typed. Uses Chrome DevTools Protocol
WebAuthn.addVirtualAuthenticator, so no physical finger/face device is
involved. A real-device ceremony by a person is separate proof and is
not claimed here.

Usage:
  python frontend/tests/e2e-passkey.py [--url http://localhost:8028]
"""

from __future__ import annotations

import argparse
import asyncio
import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT.parent / "backend"
INV_USER = "e2e.pk"
INV_PASS = "E2e-Pk!Pass#2026"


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
    env = dict(os.environ)
    env["VEILDROP_WEBAUTHN_RP_ID"] = "localhost"
    # The server derives allowed localhost origins from VEILDROP_PORT.
    env["VEILDROP_PORT"] = port
    # WebAuthn needs a secure context. Chrome rejects an RP ID of
    # "localhost" on a 127.0.0.1-IP page (SecurityError: invalid domain),
    # so the server must be reached as http://localhost:<port>, which
    # Chrome treats as trustworthy. Callers pass --url with localhost.
    print(f"[passkey-e2e] starting uvicorn on 127.0.0.1:{port} ...")
    proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", port],
        cwd=str(BACKEND),
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    for _ in range(60):
        if server_running(url):
            return proc
        time.sleep(0.5)
    proc.terminate()
    raise RuntimeError(f"app did not become ready on {url}")


def setup_investigator() -> str:
    sys.path.insert(0, str(BACKEND))
    from app.database import close_pool, create_pool, init_db
    from app.services import auth

    async def prep(pool) -> str:
        await init_db(pool)
        async with pool.acquire() as conn:
            row = await conn.fetchrow(
                "SELECT investigator_id FROM investigators WHERE username = $1", INV_USER
            )
            if row is None:
                inv = await auth.create_investigator(INV_USER, INV_PASS, "investigator", "E2E Passkey")
                inv_id = str(inv["investigator_id"])
            else:
                inv_id = str(row["investigator_id"])
                await conn.execute(
                    "UPDATE investigators SET password_hash = $1, active = true WHERE username = $2",
                    auth.hash_password(INV_PASS),
                    INV_USER,
                )
            # Start clean so enrollment below is the credential under test.
            await conn.execute(
                "DELETE FROM webauthn_credentials WHERE investigator_id = $1", inv_id
            )
        return inv_id

    async def run() -> str:
        pool = await create_pool()
        try:
            return await prep(pool)
        finally:
            await close_pool()

    return asyncio.run(run())


def credential_count(investigator_id: str) -> int:
    sys.path.insert(0, str(BACKEND))
    from app.database import close_pool, create_pool

    async def _count(pool) -> int:
        async with pool.acquire() as conn:
            return int(
                await conn.fetchval(
                    "SELECT count(*) FROM webauthn_credentials WHERE investigator_id = $1",
                    investigator_id,
                )
                or 0
            )

    # Playwright sync API owns an event loop in this thread, so
    # asyncio.run() cannot start a second one. Run the count in a
    # worker thread with its own loop instead.
    import threading

    result: list[int] = []

    def _worker() -> None:
        async def run() -> int:
            pool = await create_pool()
            try:
                return await _count(pool)
            finally:
                await close_pool()

        result.append(asyncio.run(run()))

    t = threading.Thread(target=_worker)
    t.start()
    t.join(timeout=30)
    return result[0] if result else 0


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://localhost:8028")
    parser.add_argument("--keep-server", action="store_true")
    args = parser.parse_args()

    from playwright.sync_api import sync_playwright

    proc = boot_server(args.url)
    inv_id = setup_investigator()
    checks: list[tuple[str, bool]] = []
    errors: list[str] = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context()
            page = context.new_page()
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.on("console", lambda m: errors.append(f"console:{m.type}:{m.text}") if m.type in ("error","warning") else None)
            cdp = context.new_cdp_session(page)
            cdp.send("WebAuthn.enable")
            auth_id = cdp.send(
                "WebAuthn.addVirtualAuthenticator",
                {
                    "options": {
                        "protocol": "ctap2",
                        "transport": "internal",
                        "hasResidentKey": True,
                        "hasUserVerification": True,
                        "isUserVerified": True,
                        "userVerification": True,
                        "automaticPresenceSimulation": True,
                    }
                },
            )["authenticatorId"]
            print(f"[passkey-e2e] virtual authenticator: {auth_id}")

            page.goto(f"{args.url}/#/investigator/login", wait_until="networkidle")
            checks.append(
                ("passkey button shown on login", page.query_selector("#passkey-login") is not None)
            )
            page.fill("#i-username", INV_USER)
            page.fill("#i-password", INV_PASS)
            page.click("#login-form button[type='submit']")
            page.wait_for_timeout(3000)
            checks.append(("password sign-in works", "overview" in page.url))

            page.goto(f"{args.url}/#/investigator/settings", wait_until="networkidle")
            page.wait_for_timeout(1000)
            enrolled_btn = page.query_selector("#passkey-enroll")
            checks.append(("enroll button in Settings", enrolled_btn is not None))
            page.click("#passkey-enroll")
            page.wait_for_timeout(4000)
            status = ""
            el = page.query_selector("#passkey-status")
            if el:
                status = el.inner_text()
            checks.append(("passkey added message", "Passkey added" in status))
            page.wait_for_timeout(600)
            badge = page.query_selector("#passkey-support-badge")
            badge_text = badge.inner_text() if badge else ""
            checks.append(("passkey badge shows registered state", "Registered (1)" in badge_text))
            checks.append(("registered passkey listed", len(page.query_selector_all("#passkey-list [data-passkey-id]")) == 1))
            page.reload(wait_until="networkidle")
            page.wait_for_timeout(1200)
            badge = page.query_selector("#passkey-support-badge")
            badge_text = badge.inner_text() if badge else ""
            checks.append(("registered state persists after reload", "Registered (1)" in badge_text))
            checks.append(("credential stored in database", credential_count(inv_id) >= 1))

            # Settings recipient-key UI: register PQ keys from the browser.
            pw_input = page.query_selector("#s-recipient-password")
            checks.append(("recipient key form in Settings", pw_input is not None))
            rk_reqs = []
            page.on("response", lambda r: rk_reqs.append(f"{r.status} {r.request.method}") if "keys/recipient" in r.url else None)
            page.fill("#s-recipient-password", INV_PASS)
            page.click("#recipient-key-register")
            for _ in range(12):
                page.wait_for_timeout(250)
                if page.query_selector("#rk-replace-confirm"):
                    page.click("#rk-replace-confirm")
                    break
            rk_status = ""
            for _ in range(120):
                page.wait_for_timeout(500)
                rk_el = page.query_selector("#recipient-key-status")
                rk_status = rk_el.inner_text() if rk_el else ""
                if rk_status:
                    break
            rk_badge = ""
            b_el = page.query_selector("#recipient-key-badge")
            if b_el:
                rk_badge = b_el.inner_text()
            if "Registered" not in rk_status or "Registered" not in rk_badge:
                print("[passkey-e2e] recipient status:", repr(rk_status), "badge:", repr(rk_badge), "reqs:", rk_reqs)
            checks.append(("recipient keys registered in UI", "Registered" in rk_status and "Registered" in rk_badge))

            page.click("[data-logout]")
            page.wait_for_timeout(2000)
            checks.append(("signed out to login", "login" in page.url))
            cleared = page.evaluate("sessionStorage.getItem('veildrop-investigator') === null")
            checks.append(("session cleared", cleared))

            reqs = []
            page.on("response", lambda r: reqs.append(f"{r.status} {r.url.split('/')[-1]}") if "passkey" in r.url else None)
            page.click("#passkey-login")
            for _ in range(24):
                page.wait_for_timeout(500)
                if "overview" in page.url:
                    break
            print("[passkey-e2e] passkey requests:", reqs)
            print("[passkey-e2e] url:", page.url)
            checks.append(("passkey sign-in reaches overview", "overview" in page.url))
            stored = page.evaluate("sessionStorage.getItem('veildrop-investigator') || ''")
            checks.append(("session metadata shown after passkey sign-in", "investigator_id" in stored))
            checks.append(("session token not in sessionStorage", "session_token" not in stored))
            checks.append(("no page errors", not errors))
            if errors:
                print("[passkey-e2e] page errors:", errors[:5])
            browser.close()
    finally:
        if proc is not None and not args.keep_server:
            proc.terminate()

    ok = True
    for name, passed in checks:
        print(f"  {'PASS' if passed else 'FAIL'} {name}")
        ok = ok and passed
    print(f"[passkey-e2e] {'PASS' if ok else 'FAIL'} ({sum(p for _, p in checks)}/{len(checks)})")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
