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
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT.parent / "backend"
INV_USER = "e2e.inv"
INV_PASS = "E2e-Inv!Pass#2026"
ADMIN_USER = "e2e.admin"
ADMIN_PASS = "E2e-Admin!Pass#2026"
DEMO_USER = "e2e.demo"
DEMO_PASS = "E2e-Demo!Pass#2026"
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


def _http_request(
    url: str,
    method: str = "GET",
    token: str | None = None,
    json_body: dict | None = None,
    form_body: dict | None = None,
) -> tuple[int, dict]:
    headers: dict[str, str] = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = None
    if json_body is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(json_body).encode("utf-8")
    elif form_body is not None:
        headers["Content-Type"] = "application/x-www-form-urlencoded"
        data = urllib.parse.urlencode(form_body).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            return resp.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8", errors="replace")
        try:
            body = json.loads(raw) if raw else {}
        except json.JSONDecodeError:
            body = {"detail": raw}
        return exc.code, body


def setup_demo_user(case_id: str, base_url: str) -> tuple[str, str, str, str, str]:
    async def _ensure_account(pool, auth, username: str, password: str, role: str, display: str) -> str:
        async with pool.acquire() as conn:
            uid = await conn.fetchval(
                "SELECT investigator_id FROM investigators WHERE username = $1",
                username,
            )
        if uid is None:
            uid = (
                await auth.create_investigator(username, password, role, display)
            )["investigator_id"]
        else:
            uid = str(uid)
            async with pool.acquire() as conn:
                await conn.execute(
                    "UPDATE investigators SET password_hash = $1, active = true, role = $3 WHERE username = $2",
                    auth.hash_password(password),
                    username,
                    role,
                )
        return uid

    async def prep(pool, auth, case_svc, env_svc):
        admin_id = await _ensure_account(pool, auth, ADMIN_USER, ADMIN_PASS, "security_admin", "E2E Admin")
        demo_id = await _ensure_account(pool, auth, DEMO_USER, DEMO_PASS, "investigator", "E2E Demo")
        async with pool.acquire() as conn:
            await conn.execute(
                "UPDATE investigators SET is_demo = true WHERE username = $1",
                DEMO_USER,
            )
            await conn.execute(
                """
                INSERT INTO case_assignments (case_id, investigator_id, permission)
                VALUES ($1, $2::uuid, 'write')
                ON CONFLICT (case_id, investigator_id, permission)
                DO UPDATE SET revoked_at = NULL
                """,
                case_id,
                demo_id,
            )
            await conn.execute(
                """
                INSERT INTO case_envelopes
                    (case_id, recipient_id, recipient_type, wrapped_dek, key_version, algorithm)
                VALUES ($1, $2::text, 'investigator', $3, 1, 'hpke-dhkem-x25519-hkdf-sha256-aes256gcm')
                ON CONFLICT (case_id, recipient_id, recipient_type, key_version) DO NOTHING
                """,
                case_id,
                demo_id,
                bytes.fromhex("aa" * 32),
            )
        admin_session = await auth.create_session(admin_id)
        demo_session = await auth.create_session(demo_id)
        return (
            admin_session["session_token"],
            demo_id,
            DEMO_USER,
            DEMO_PASS,
            demo_session["session_token"],
        )

    admin_token, demo_id, demo_user, demo_pass, demo_token = db(prep)

    return admin_token, demo_id, demo_user, demo_pass, demo_token


def inv_login_creds(page, url: str, user: str, pw: str) -> None:
    page.goto(f"{url}/#/investigator/login", wait_until="networkidle")
    page.fill("#i-username", user)
    page.fill("#i-password", pw)
    page.click("#login-form button[type='submit']")
    page.wait_for_timeout(3000)


def inv_login(page, url: str) -> None:
    inv_login_creds(page, url, INV_USER, INV_PASS)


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
            dv_user = os.environ.get("VEILDROP_DEMO_VIEWER_USERNAME", "")
            dv_pass = os.environ.get("VEILDROP_DEMO_VIEWER_PASSWORD", "")
            ipage.goto(f"{args.url}/#/investigator/login", wait_until="networkidle")
            ipage.wait_for_timeout(800)
            viewer_box = ipage.query_selector("#viewer-demo-box")
            if dv_user and dv_pass:
                box_text = viewer_box.inner_text() if viewer_box else ""
                viewer_ok = viewer_box is not None and dv_user in box_text and dv_pass in box_text
            else:
                viewer_ok = viewer_box is None
            checks.append(("viewer demo box matches config", viewer_ok))
            inv_login(ipage, args.url)
            checks.append(("investigator logged in", "login" not in ipage.url))
            ipage.goto(f"{args.url}/#/investigator/overview", wait_until="networkidle")
            ipage.wait_for_timeout(1500)
            checks.append(
                ("expiry shows a future time", "Expires just now" not in ipage.inner_text("body"))
            )
            search_ok = bool(
                ipage.evaluate(
                    """(caseId) => {
                      const input = document.querySelector('[data-search]');
                      const countEl = document.querySelector('[data-search-count]');
                      const host = document.querySelector('#page-host');
                      if (!input || !countEl || !host) return false;
                      const keyOf = (el, i) => el.dataset.caseId || el.dataset.href || el.getAttribute('href') || ('row-' + i);
                      const visible = (el) => getComputedStyle(el).display !== 'none' && el.getClientRects().length > 0;
                      const rows = () => Array.from(host.querySelectorAll('.case-row[data-searchable], tr[data-searchable]'));
                      const fire = (val) => {
                        input.value = val;
                        input.dispatchEvent(new Event('input', { bubbles: true }));
                      };
                      const allRows = rows();
                      if (!allRows.length) return false;
                      const total = new Set(allRows.map((el, i) => keyOf(el, i))).size;
                      const q = caseId.toLowerCase();
                      fire(caseId);
                      const matchedKeys = new Set();
                      for (let i = 0; i < allRows.length; i++) {
                        const el = allRows[i];
                        const hit = el.textContent.toLowerCase().includes(q);
                        const vis = visible(el);
                        if (hit) {
                          if (!vis) return false;
                          matchedKeys.add(keyOf(el, i));
                        } else if (vis) {
                          return false;
                        }
                      }
                      const expectedCount = matchedKeys.size + ' of ' + total + ' cases';
                      if (matchedKeys.size !== 1) return false;
                      if ((countEl.textContent || '').trim() !== expectedCount) return false;
                      fire('zz-no-such-case-zz');
                      if (allRows.some((el) => visible(el))) return false;
                      if (!host.querySelector('.search-empty')) return false;
                      fire('');
                      if (allRows.some((el) => !visible(el))) return false;
                      if ((countEl.textContent || '').trim() !== '') return false;
                      return true;
                    }""",
                    case_id,
                )
            )
            checks.append(("overview search hides rows and counts distinct cases", search_ok))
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
        _admin_tok, _demo_id, demo_user, demo_pass, demo_token = setup_demo_user(case_id, args.url)
        print(f"[e2e] demo user {demo_user} assigned write to {case_id}")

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

            dctx = browser.new_context()
            dpage = dctx.new_page()
            derrors: list[str] = []
            dpage.on("pageerror", lambda exc: derrors.append(str(exc)))
            inv_login_creds(dpage, args.url, demo_user, demo_pass)
            inv_open(dpage, args.url, case_id, secret)
            dtext = dpage.inner_text("body")
            checks.append(("demo decrypts the report", TITLE in dtext))
            demo_composer_ok = bool(
                dpage.evaluate(
                    """() => {
                      const msg = document.querySelector('#inv-msg');
                      const send = document.querySelector('#inv-send');
                      const burn = document.querySelector('#inv-burn');
                      const note = document.querySelector('#inv-composer-note');
                      return !!msg && !!send && !!burn && !!note
                        && msg.disabled === true
                        && send.disabled === true
                        && burn.disabled === true
                        && /view-only/i.test(note.textContent || '');
                    }"""
                )
            )
            checks.append(("demo composer controls disabled with reason", demo_composer_ok))
            demo_burn_ok = bool(
                dpage.evaluate(
                    """() => {
                      const btn = document.querySelector('[data-reveal]');
                      const bodyText = document.body.innerText || '';
                      return !!btn && btn.disabled === true && /view-only/i.test(bodyText + ' ' + (btn.title || ''));
                    }"""
                )
            )
            checks.append(("demo burn reveal disabled with reason", demo_burn_ok))
            dummy_env = json.dumps({
                "version": 1,
                "suite_id": "veildrop-message-aes256gcm-v1",
                "nonce": "00" * 12,
                "tag": "00" * 16,
                "aad": "00" * 16,
                "ciphertext": "00" * 16,
                "crypto_version": 1,
            })
            send_status, send_body = _http_request(
                f"{args.url}/api/v1/investigator/cases/{case_id}/messages",
                method="POST",
                token=demo_token,
                form_body={"envelope": dummy_env, "burn_after_read": "false"},
            )
            checks.append(
                (
                    "demo API refuses message send",
                    send_status == 403 and "view-only" in str(send_body.get("detail", "")).lower(),
                )
            )
            case_status, case_body = _http_request(
                f"{args.url}/api/v1/investigator/cases/{case_id}",
                method="GET",
                token=demo_token,
            )
            burn_id = None
            if case_status == 200:
                for m in case_body.get("messages") or []:
                    if m.get("burn_after_read") and not m.get("consumed_at"):
                        burn_id = m.get("message_id")
                        break
            if burn_id:
                consume_status, consume_body = _http_request(
                    f"{args.url}/api/v1/investigator/cases/{case_id}/messages/{burn_id}/consume",
                    method="POST",
                    token=demo_token,
                )
                demo_consume_ok = (
                    consume_status == 403
                    and "view-only" in str(consume_body.get("detail", "")).lower()
                )
            else:
                demo_consume_ok = False
            checks.append(("demo API refuses burn consume", demo_consume_ok))
            checks.append(("no page errors (demo)", not derrors))
            dpage.close()
            dctx.close()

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
