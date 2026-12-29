#!/usr/bin/env python3
"""Invite and account access UI contract test in a real browser.

Checks #/investigator/settings with mocked API responses covering:
  A. Invite creation form labels, hints, options, custom date toggle, payloads, validation.
  B. Invite list rows (active, expired, used, revoked) and formatted timestamps.
  C. Team account rows (self, owner, no-expiry, future, expired, demo) and actions.
  D. Set expiry and Change expiry dialogs and PATCH payloads.
  E. Restore access dialog validation, presets, custom dates, and PATCH payloads.
  F. No pageerror raised during the run.

Starts the app on 127.0.0.1:8000 if it is not already running.

Usage:
  python frontend/tests/invite-account-expiry-ui.py [--url http://127.0.0.1:8000]
                                                    [--keep-server]
                                                    [--screenshots DIR]
Requires: python -m pip install playwright && python -m playwright install chromium
"""

from __future__ import annotations

import argparse
from datetime import datetime, timedelta, timezone
import json
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Callable

BACKEND = Path(__file__).resolve().parents[1].parent / "backend"
HEIGHT = 900
WIDTH = 1280
SELF_ID = "11111111-2222-3333-4444-555555555555"

SESSION = {
    "expires_at": "2027-01-01T00:00:00Z",
    "investigator_id": SELF_ID,
    "role": "security_admin",
    "username": "a.admin",
    "is_demo": False,
}

INVITES = [
    {
        "invite_id": "inv-active",
        "role": "investigator",
        "status": "active",
        "expires_at": "2027-01-05T10:30:00Z",
        "used_at": None,
        "revoked_at": None,
        "used_by": None,
        "used_by_username": None,
        "account_access_hours": 24,
        "account_access_until": None,
        "created_by": "33333333-3333-3333-3333-333333333333",
        "created_at": "2026-12-18T09:00:00Z",
    },
    {
        "invite_id": "inv-expired",
        "role": "senior_investigator",
        "status": "expired",
        "expires_at": "2026-12-20T09:00:00Z",
        "used_at": None,
        "revoked_at": None,
        "used_by": None,
        "used_by_username": None,
        "account_access_hours": None,
        "account_access_until": None,
        "created_by": "33333333-3333-3333-3333-333333333333",
        "created_at": "2026-12-18T09:00:00Z",
    },
    {
        "invite_id": "inv-used",
        "role": "investigator",
        "status": "used",
        "expires_at": "2026-12-28T12:00:00Z",
        "used_at": "2026-12-21T15:45:00Z",
        "revoked_at": None,
        "used_by": "22222222-2222-2222-2222-222222222222",
        "used_by_username": "mira.k",
        "account_access_hours": None,
        "account_access_until": None,
        "created_by": "33333333-3333-3333-3333-333333333333",
        "created_at": "2026-12-18T09:00:00Z",
    },
    {
        "invite_id": "inv-revoked",
        "role": "investigator",
        "status": "revoked",
        "expires_at": "2026-12-25T09:00:00Z",
        "used_at": None,
        "revoked_at": "2026-12-22T08:00:00Z",
        "used_by": None,
        "used_by_username": None,
        "account_access_hours": None,
        "account_access_until": None,
        "created_by": "33333333-3333-3333-3333-333333333333",
        "created_at": "2026-12-18T09:00:00Z",
    },
]

ACCOUNTS = [
    {
        "investigator_id": SELF_ID,
        "username": "a.admin",
        "display_name": "a.admin",
        "role": "security_admin",
        "active": True,
        "is_demo": False,
        "is_owner": False,
        "expires_at": None,
        "expired": False,
        "created_at": "2026-12-01T00:00:00Z",
        "last_login_at": None,
    },
    {
        "investigator_id": "acc-owner",
        "username": "akash-owner",
        "display_name": "akash-owner",
        "role": "security_admin",
        "active": True,
        "is_demo": False,
        "is_owner": True,
        "expires_at": None,
        "expired": False,
        "created_at": "2026-12-01T00:00:00Z",
        "last_login_at": None,
    },
    {
        "investigator_id": "acc-noexp",
        "username": "no.expiry",
        "display_name": "no.expiry",
        "role": "investigator",
        "active": True,
        "is_demo": False,
        "is_owner": False,
        "expires_at": None,
        "expired": False,
        "created_at": "2026-12-01T00:00:00Z",
        "last_login_at": None,
    },
    {
        "investigator_id": "acc-future",
        "username": "future.user",
        "display_name": "future.user",
        "role": "senior_investigator",
        "active": True,
        "is_demo": False,
        "is_owner": False,
        "expires_at": "2027-01-10T09:00:00Z",
        "expired": False,
        "created_at": "2026-12-01T00:00:00Z",
        "last_login_at": None,
    },
    {
        "investigator_id": "acc-expired",
        "username": "expired.user",
        "display_name": "expired.user",
        "role": "investigator",
        "active": True,
        "is_demo": False,
        "is_owner": False,
        "expires_at": "2026-12-01T09:00:00Z",
        "expired": True,
        "created_at": "2026-12-01T00:00:00Z",
        "last_login_at": None,
    },
    {
        "investigator_id": "acc-demo",
        "username": "shared.demo",
        "display_name": "shared.demo",
        "role": "investigator",
        "active": True,
        "is_demo": True,
        "is_owner": False,
        "expires_at": None,
        "expired": False,
        "created_at": "2026-12-01T00:00:00Z",
        "last_login_at": None,
    },
]

CREATE_INVITE_RESPONSE = {
    "invite_id": "new-inv",
    "role": "investigator",
    "expires_at": "2027-01-06T00:00:00Z",
    "created_at": "2026-12-29T10:00:00Z",
    "token": "tok123",
    "path": "/#/register?invite=tok123",
    "account_access": "7d",
    "account_access_hours": 168,
    "account_access_until": None,
}

ACCOUNTS_BY_ID = {a["investigator_id"]: a for a in ACCOUNTS}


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
    print(f"[ui] starting uvicorn on 127.0.0.1:{port} ...")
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


def wait_until(predicate: Callable[[], bool], timeout_s: float = 5.0, interval_s: float = 0.05) -> bool:
    deadline = time.monotonic() + timeout_s
    while time.monotonic() < deadline:
        if predicate():
            return True
        time.sleep(interval_s)
    return predicate()


def norm(text: str | None) -> str:
    return " ".join((text or "").split())


def parse_iso_utc(value: str) -> datetime:
    if value.endswith("Z"):
        value = value[:-1] + "+00:00"
    return datetime.fromisoformat(value).astimezone(timezone.utc)


def save_screenshot(locator: Any, screenshots_dir: Path | None, filename: str) -> None:
    if screenshots_dir is None:
        return
    locator.screenshot(path=str(screenshots_dir / filename))


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:8000")
    parser.add_argument("--keep-server", action="store_true")
    parser.add_argument("--screenshots", default=None)
    args = parser.parse_args()

    screenshots_dir: Path | None = None
    if args.screenshots:
        screenshots_dir = Path(args.screenshots)
        screenshots_dir.mkdir(parents=True, exist_ok=True)

    from playwright.sync_api import sync_playwright

    proc = boot_server(args.url)
    results: list[tuple[str, bool, str]] = []
    requests_log: list[tuple[str, str, Any]] = []
    page_errors: list[str] = []

    def record(name: str, ok: bool, detail: str = "") -> None:
        results.append((name, ok, detail))
        status = "PASS" if ok else "FAIL"
        suffix = f" ({detail})" if (detail and not ok) else ""
        print(f"[ui] {status} {name}{suffix}")

    def run_check(name: str, fn: Callable[[], tuple[bool, str] | bool]) -> None:
        try:
            out = fn()
            if isinstance(out, tuple):
                ok, detail = out
            else:
                ok, detail = bool(out), ""
            record(name, ok, detail)
        except Exception as exc:
            record(name, False, f"exception: {exc}")

    def count_reqs(method: str, path: str) -> int:
        return sum(1 for m, p, _ in requests_log if m == method and p == path)

    def last_req(method: str, path: str) -> tuple[str, str, Any] | None:
        for entry in reversed(requests_log):
            if entry[0] == method and entry[1] == path:
                return entry
        return None

    def close_open_dialog(page: Any) -> None:
        overlay = page.locator('.overlay[role="dialog"]')
        if overlay.count() > 0:
            close_btn = overlay.first.locator("[data-dlg-close]").first
            if close_btn.count() > 0:
                close_btn.click()
            overlay.first.wait_for(state="detached", timeout=5000)

    session_json = json.dumps(SESSION)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            context = browser.new_context(
                viewport={"width": WIDTH, "height": HEIGHT},
                reduced_motion="reduce",
                color_scheme="light",
            )
            context.add_init_script(
                f"try{{sessionStorage.setItem('veildrop-investigator',{json.dumps(session_json)});}}catch(e){{}}"
            )

            def handle(route: Any) -> None:
                req = route.request
                method = req.method.upper()
                path = urllib.parse.urlparse(req.url).path
                body: Any = None
                raw_body = req.post_data
                if raw_body:
                    try:
                        body = json.loads(raw_body)
                    except json.JSONDecodeError:
                        body = raw_body
                requests_log.append((method, path, body))

                if method == "GET" and path == "/api/v1/config":
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps({"registration_mode": "invite"}),
                    )
                elif method == "GET" and path == "/api/v1/investigator/session":
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps(SESSION),
                    )
                elif method == "GET" and path == "/api/v1/investigator/passkeys":
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps({"passkeys": []}),
                    )
                elif method == "GET" and path == "/api/v1/investigator/keys/recipient":
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps({"key": None}),
                    )
                elif method == "GET" and path == "/api/v1/admin/invites":
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps({"invites": INVITES}),
                    )
                elif method == "POST" and path == "/api/v1/admin/invites":
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps(CREATE_INVITE_RESPONSE),
                    )
                elif method == "DELETE" and path.startswith("/api/v1/admin/invites/"):
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps({"status": "revoked"}),
                    )
                elif method == "GET" and path == "/api/v1/admin/accounts":
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps({"accounts": ACCOUNTS}),
                    )
                elif method == "PATCH" and path.startswith("/api/v1/admin/accounts/"):
                    acct_id = urllib.parse.unquote(path.rsplit("/", 1)[-1])
                    base = dict(
                        ACCOUNTS_BY_ID.get(
                            acct_id,
                            {
                                "investigator_id": acct_id,
                                "username": acct_id,
                                "display_name": acct_id,
                                "role": "investigator",
                                "active": True,
                                "is_demo": False,
                                "is_owner": False,
                                "created_at": "2026-12-01T00:00:00Z",
                                "last_login_at": None,
                            },
                        )
                    )
                    if isinstance(body, dict) and "expires_at" in body:
                        base["expires_at"] = body["expires_at"]
                    base["expired"] = False
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps(base),
                    )
                else:
                    route.fulfill(
                        status=404,
                        content_type="application/json",
                        body='{"detail":"not found"}',
                    )

            context.route("**/api/**", handle)
            page = context.new_page()
            page.on("pageerror", lambda exc: page_errors.append(str(exc)))

            try:
                page.goto(f"{args.url}/#/investigator/settings", wait_until="networkidle")
                page.wait_for_selector("#inv-list .row-between", timeout=10000)
                page.wait_for_selector("#team-list .row-between", timeout=10000)
                page_origin = urllib.parse.urlsplit(page.url)
                origin = f"{page_origin.scheme}://{page_origin.netloc}"

                fmt_date = lambda iso: page.evaluate("s => window.VeilUI.formatDate(s)", iso)
                fmt_dt = lambda iso: page.evaluate("s => window.VeilUI.formatDateTime(s)", iso)
                local_to_iso = lambda val: page.evaluate("s => new Date(s).toISOString()", val)

                save_screenshot(page.locator("#invite-card"), screenshots_dir, "invite-form.png")
                save_screenshot(page.locator("#inv-list"), screenshots_dir, "invite-list.png")
                save_screenshot(page.locator("#team-list"), screenshots_dir, "team-accounts.png")

                # A. Invite form
                def check_1() -> tuple[bool, str]:
                    lbl = norm(page.locator('label[for="inv-hours"]').text_content())
                    hint = norm(page.locator("#inv-hours-hint").text_content())
                    ok = (
                        lbl == "Invite link valid for (hours)"
                        and hint == "Time allowed to register with this link."
                    )
                    return ok, f"label={lbl!r} hint={hint!r}"

                def check_2() -> tuple[bool, str]:
                    lbl = norm(page.locator('label[for="inv-access"]').text_content())
                    opts = page.locator("#inv-access option").evaluate_all(
                        "els => els.map(e => e.textContent.trim())"
                    )
                    val = page.locator("#inv-access").input_value()
                    expected = ["No expiry", "24 hours", "7 days", "30 days", "Custom date"]
                    ok = lbl == "Account access" and opts == expected and val == "none"
                    return ok, f"label={lbl!r} opts={opts!r} value={val!r}"

                def check_3() -> tuple[bool, str]:
                    hint = norm(page.locator("#inv-access-hint").text_content())
                    ok = hint.startswith("When the new account can no longer sign in.")
                    return ok, f"hint={hint!r}"

                def check_4() -> tuple[bool, str]:
                    field = page.locator("#inv-access-until-field")
                    hidden_init = field.is_hidden()
                    page.locator("#inv-access").select_option("custom")
                    shown_custom = field.is_visible()
                    page.locator("#inv-access").select_option("7d")
                    hidden_7d = field.is_hidden()
                    ok = hidden_init and shown_custom and hidden_7d
                    return ok, f"init_hidden={hidden_init} custom_visible={shown_custom} 7d_hidden={hidden_7d}"

                def check_5() -> tuple[bool, str]:
                    before = count_reqs("POST", "/api/v1/admin/invites")
                    page.locator("#inv-access").select_option("7d")
                    page.locator("#inv-create").click()
                    got = wait_until(lambda: count_reqs("POST", "/api/v1/admin/invites") > before)
                    if not got:
                        return False, "POST /api/v1/admin/invites not sent"
                    req = last_req("POST", "/api/v1/admin/invites")
                    body = req[2] if req else None
                    expected = {"role": "investigator", "expires_hours": 24, "account_access": "7d"}
                    return body == expected, f"body={body!r} expected={expected!r}"

                def check_9() -> tuple[bool, str]:
                    res_box = page.locator("#inv-result")
                    wait_until(lambda: "hidden" not in (res_box.get_attribute("class") or "").split())
                    has_hidden = "hidden" in (res_box.get_attribute("class") or "").split()
                    link_val = page.locator("#inv-link").input_value()
                    ok = (
                        not has_hidden
                        and link_val.startswith(origin)
                        and "#/register?invite=tok123" in link_val
                    )
                    return ok, f"hidden_class={has_hidden} link={link_val!r} origin={origin!r}"

                def check_6() -> tuple[bool, str]:
                    before = count_reqs("POST", "/api/v1/admin/invites")
                    page.locator("#inv-access").select_option("custom")
                    page.locator("#inv-access-until").fill("2027-02-01T10:30")
                    expected_iso = local_to_iso("2027-02-01T10:30")
                    page.locator("#inv-create").click()
                    got = wait_until(lambda: count_reqs("POST", "/api/v1/admin/invites") > before)
                    if not got:
                        return False, "POST /api/v1/admin/invites not sent"
                    req = last_req("POST", "/api/v1/admin/invites")
                    body = req[2] if req else {}
                    ok = (
                        isinstance(body, dict)
                        and body.get("account_access") == "custom"
                        and body.get("account_access_until") == expected_iso
                    )
                    return ok, f"body={body!r} expected_iso={expected_iso!r}"

                def check_7() -> tuple[bool, str]:
                    before = count_reqs("POST", "/api/v1/admin/invites")
                    page.locator("#inv-access").select_option("custom")
                    page.locator("#inv-access-until").fill("")
                    page.locator("#inv-create").click()
                    wait_until(lambda: norm(page.locator("#inv-status").text_content()) != "")
                    status_text = norm(page.locator("#inv-status").text_content())
                    after = count_reqs("POST", "/api/v1/admin/invites")
                    ok = (
                        after == before
                        and status_text == "Pick the date and time account access ends."
                    )
                    return ok, f"posts={after - before} status={status_text!r}"

                def check_8() -> tuple[bool, str]:
                    before = count_reqs("POST", "/api/v1/admin/invites")
                    page.locator("#inv-access").select_option("custom")
                    page.locator("#inv-access-until").fill("2020-01-01T00:00")
                    page.locator("#inv-create").click()
                    wait_until(
                        lambda: norm(page.locator("#inv-status").text_content())
                        == "Pick an access end time in the future."
                    )
                    status_text = norm(page.locator("#inv-status").text_content())
                    after = count_reqs("POST", "/api/v1/admin/invites")
                    ok = (
                        after == before
                        and status_text == "Pick an access end time in the future."
                    )
                    return ok, f"posts={after - before} status={status_text!r}"

                run_check("A1-invite-hours-label-and-hint", check_1)
                run_check("A2-invite-access-label-options-default", check_2)
                run_check("A3-invite-access-hint", check_3)
                run_check("A4-invite-custom-date-visibility", check_4)
                run_check("A5-invite-create-7d-payload", check_5)
                run_check("A9-invite-create-shows-result-link", check_9)
                run_check("A6-invite-create-custom-payload", check_6)
                run_check("A7-invite-custom-empty-date-validation", check_7)
                run_check("A8-invite-custom-past-date-validation", check_8)

                # Wait for refreshed invite list before section B assertions.
                page.wait_for_selector("#inv-list .row-between", timeout=5000)

                # B. Invite list
                def check_10() -> tuple[bool, str]:
                    row = page.locator('#inv-list [data-invite="inv-active"]')
                    txt = norm(row.text_content())
                    expected = f"Pending \u00b7 link valid until {fmt_dt('2027-01-05T10:30:00Z')}"
                    has_btn = row.locator("button[data-revoke-invite]").count() == 1
                    ok = expected in txt and has_btn
                    return ok, f"text={txt!r} expected_sub={expected!r} has_btn={has_btn}"

                def check_11() -> tuple[bool, str]:
                    row = page.locator('#inv-list [data-invite="inv-expired"]')
                    txt = norm(row.text_content())
                    expected = f"Link expired on {fmt_date('2026-12-20T09:00:00Z')}"
                    btn_count = row.locator("button").count()
                    ok = expected in txt and btn_count == 0
                    return ok, f"text={txt!r} expected_sub={expected!r} btns={btn_count}"

                def check_12() -> tuple[bool, str]:
                    row = page.locator('#inv-list [data-invite="inv-used"]')
                    txt = norm(row.text_content())
                    expected = f"Used by mira.k on {fmt_date('2026-12-21T15:45:00Z')}"
                    no_expires = "expires" not in txt.lower()
                    btn_count = row.locator("button").count()
                    ok = expected in txt and no_expires and btn_count == 0
                    return ok, f"text={txt!r} expected_sub={expected!r} no_expires={no_expires} btns={btn_count}"

                def check_13() -> tuple[bool, str]:
                    row = page.locator('#inv-list [data-invite="inv-revoked"]')
                    txt = norm(row.text_content())
                    expected = f"Revoked on {fmt_date('2026-12-22T08:00:00Z')}"
                    btn_count = row.locator("button").count()
                    ok = expected in txt and btn_count == 0
                    return ok, f"text={txt!r} expected_sub={expected!r} btns={btn_count}"

                def check_14() -> tuple[bool, str]:
                    cnt = page.locator("#inv-list .row-between").count()
                    return cnt == 4, f"count={cnt}"

                run_check("B10-invite-row-active", check_10)
                run_check("B11-invite-row-expired", check_11)
                run_check("B12-invite-row-used", check_12)
                run_check("B13-invite-row-revoked", check_13)
                run_check("B14-invite-list-count-4", check_14)

                # C. Team accounts
                def check_15() -> tuple[bool, str]:
                    row = page.locator('#team-list [data-account-id="acc-expired"]')
                    txt = norm(row.text_content())
                    badge = norm(row.locator(".badge-danger").text_content())
                    expected = f"Expired on {fmt_date('2026-12-01T09:00:00Z')}"
                    btns = row.locator("button").evaluate_all("els => els.map(e => e.textContent.trim())")
                    has_restore = "Restore access" in btns
                    no_expiry_btn = not any(("Set expiry" in b or "Change expiry" in b) for b in btns)
                    ok = badge == "Expired" and expected in txt and has_restore and no_expiry_btn
                    return ok, f"badge={badge!r} text={txt!r} btns={btns!r}"

                def check_16() -> tuple[bool, str]:
                    row = page.locator('#team-list [data-account-id="acc-noexp"]')
                    txt = norm(row.text_content())
                    btn = norm(row.locator("button").text_content())
                    ok = "No expiry" in txt and btn == "Set expiry"
                    return ok, f"text={txt!r} btn={btn!r}"

                def check_17() -> tuple[bool, str]:
                    row = page.locator('#team-list [data-account-id="acc-future"]')
                    txt = norm(row.text_content())
                    expected = f"access until {fmt_dt('2027-01-10T09:00:00Z')}"
                    btn = norm(row.locator("button").text_content())
                    ok = expected in txt and btn == "Change expiry"
                    return ok, f"text={txt!r} expected_sub={expected!r} btn={btn!r}"

                def check_18() -> tuple[bool, str]:
                    row = page.locator('#team-list [data-account-id="acc-owner"]')
                    txt = norm(row.text_content())
                    btn_count = row.locator("button").count()
                    ok = "Owner \u00b7 cannot expire" in txt and btn_count == 0
                    return ok, f"text={txt!r} btns={btn_count}"

                def check_19() -> tuple[bool, str]:
                    row = page.locator('#team-list [data-account-id="acc-demo"]')
                    txt = norm(row.text_content())
                    badge = norm(row.locator(".badge").text_content())
                    btns = row.locator("button").count()
                    ok = "Shared demo account" in txt and badge == "Demo" and btns == 0
                    return ok, f"badge={badge!r} text={txt!r} btns={btns}"

                def check_20() -> tuple[bool, str]:
                    row = page.locator(f'#team-list [data-account-id="{SELF_ID}"]')
                    btn = row.locator("button")
                    txt = norm(btn.text_content())
                    disabled = btn.is_disabled()
                    title = btn.get_attribute("title") or ""
                    ok = (
                        txt == "Set expiry"
                        and disabled
                        and title == "You cannot change your own expiry."
                    )
                    return ok, f"text={txt!r} disabled={disabled} title={title!r}"

                run_check("C15-team-row-expired", check_15)
                run_check("C16-team-row-noexp", check_16)
                run_check("C17-team-row-future", check_17)
                run_check("C18-team-row-owner", check_18)
                run_check("C19-team-row-demo", check_19)
                run_check("C20-team-row-self", check_20)

                # D. Expiry dialogs
                def check_21() -> tuple[bool, str]:
                    page.locator('#team-list [data-account-id="acc-noexp"] [data-edit-expiry]').click()
                    overlay = page.locator('.overlay[role="dialog"]')
                    overlay.wait_for(state="visible", timeout=5000)
                    dlg = overlay.locator(".dialog")
                    header = norm(dlg.locator(".dialog-header h2").text_content())
                    save_txt = norm(dlg.locator("#acct-expiry-save").text_content())
                    no_clear = dlg.locator("#acct-expiry-clear").count() == 0
                    save_screenshot(dlg, screenshots_dir, "dialog-set-expiry.png")

                    dlg.locator("#acct-expiry-input").fill("2027-03-01T12:00")
                    expected_iso = local_to_iso("2027-03-01T12:00")
                    patch_path = "/api/v1/admin/accounts/acc-noexp"
                    before_patch = count_reqs("PATCH", patch_path)
                    before_get = count_reqs("GET", "/api/v1/admin/accounts")
                    dlg.locator("#acct-expiry-save").click()
                    got_patch = wait_until(lambda: count_reqs("PATCH", patch_path) > before_patch)
                    overlay.wait_for(state="detached", timeout=5000)
                    got_get = wait_until(lambda: count_reqs("GET", "/api/v1/admin/accounts") > before_get)
                    req = last_req("PATCH", patch_path)
                    body = req[2] if req else None
                    ok = (
                        header == "Set expiry"
                        and save_txt == "Set expiry"
                        and no_clear
                        and got_patch
                        and body == {"expires_at": expected_iso}
                        and got_get
                    )
                    return ok, (
                        f"header={header!r} save={save_txt!r} no_clear={no_clear} "
                        f"body={body!r} expected_iso={expected_iso!r} got_get={got_get}"
                    )

                def check_22() -> tuple[bool, str]:
                    page.locator('#team-list [data-account-id="acc-future"] [data-edit-expiry]').click()
                    overlay = page.locator('.overlay[role="dialog"]')
                    overlay.wait_for(state="visible", timeout=5000)
                    dlg = overlay.locator(".dialog")
                    header = norm(dlg.locator(".dialog-header h2").text_content())
                    save_txt = norm(dlg.locator("#acct-expiry-save").text_content())
                    clear_btn = dlg.locator("#acct-expiry-clear")
                    clear_txt = norm(clear_btn.text_content()) if clear_btn.count() == 1 else ""
                    save_screenshot(dlg, screenshots_dir, "dialog-change-expiry.png")

                    patch_path = "/api/v1/admin/accounts/acc-future"
                    before_patch = count_reqs("PATCH", patch_path)
                    clear_btn.click()
                    got_patch = wait_until(lambda: count_reqs("PATCH", patch_path) > before_patch)
                    overlay.wait_for(state="detached", timeout=5000)
                    req = last_req("PATCH", patch_path)
                    body = req[2] if req else None
                    ok = (
                        header == "Change expiry"
                        and save_txt == "Change expiry"
                        and clear_txt == "Remove expiry"
                        and got_patch
                        and body == {"expires_at": None}
                    )
                    return ok, (
                        f"header={header!r} save={save_txt!r} clear={clear_txt!r} body={body!r}"
                    )

                run_check("D21-dialog-set-expiry", check_21)
                run_check("D22-dialog-change-expiry-clear", check_22)

                # E. Restore dialog
                restore_patch_path = "/api/v1/admin/accounts/acc-expired"

                def open_restore() -> Any:
                    page.locator('#team-list [data-account-id="acc-expired"] [data-restore-access]').click()
                    overlay = page.locator('.overlay[role="dialog"]')
                    overlay.wait_for(state="visible", timeout=5000)
                    return overlay

                def check_23() -> tuple[bool, str]:
                    overlay = open_restore()
                    dlg = overlay.locator(".dialog")
                    header = norm(dlg.locator(".dialog-header h2").text_content())
                    save_screenshot(dlg, screenshots_dir, "dialog-restore-access.png")

                    before = count_reqs("PATCH", restore_patch_path)
                    dlg.locator("#acct-restore-save").click()
                    wait_until(lambda: norm(dlg.locator("#acct-restore-error").text_content()) != "")
                    err = norm(dlg.locator("#acct-restore-error").text_content())
                    after = count_reqs("PATCH", restore_patch_path)
                    ok = (
                        header == "Restore access"
                        and err == "Tick the confirmation box to restore access."
                        and after == before
                    )
                    return ok, f"header={header!r} err={err!r} patches={after - before}"

                def check_24() -> tuple[bool, str]:
                    overlay = page.locator('.overlay[role="dialog"]')
                    dlg = overlay.locator(".dialog")
                    dlg.locator("#acct-restore-confirm").check()
                    choice = dlg.locator("#acct-restore-choice").input_value()
                    before = count_reqs("PATCH", restore_patch_path)
                    dlg.locator("#acct-restore-save").click()
                    got = wait_until(lambda: count_reqs("PATCH", restore_patch_path) > before)
                    overlay.wait_for(state="detached", timeout=5000)
                    req = last_req("PATCH", restore_patch_path)
                    body = req[2] if req else None
                    ok = choice == "none" and got and body == {"expires_at": None}
                    return ok, f"choice={choice!r} body={body!r}"

                def check_25() -> tuple[bool, str]:
                    overlay = open_restore()
                    dlg = overlay.locator(".dialog")
                    dlg.locator("#acct-restore-confirm").check()
                    dlg.locator("#acct-restore-choice").select_option("7d")
                    expected = datetime.now(timezone.utc) + timedelta(days=7)
                    before = count_reqs("PATCH", restore_patch_path)
                    dlg.locator("#acct-restore-save").click()
                    got = wait_until(lambda: count_reqs("PATCH", restore_patch_path) > before)
                    overlay.wait_for(state="detached", timeout=5000)
                    req = last_req("PATCH", restore_patch_path)
                    body = req[2] if req else {}
                    iso = body.get("expires_at") if isinstance(body, dict) else None
                    if not got or not isinstance(iso, str):
                        return False, f"body={body!r}"
                    actual = parse_iso_utc(iso)
                    delta_s = abs((actual - expected).total_seconds())
                    return delta_s <= 300, f"expires_at={iso!r} delta_s={delta_s:.1f}"

                def check_26() -> tuple[bool, str]:
                    overlay = open_restore()
                    dlg = overlay.locator(".dialog")
                    dlg.locator("#acct-restore-confirm").check()
                    dlg.locator("#acct-restore-choice").select_option("custom")
                    custom_visible = dlg.locator("#acct-restore-custom-field").is_visible()
                    dlg.locator("#acct-restore-custom").fill("2020-01-01T00:00")
                    before = count_reqs("PATCH", restore_patch_path)
                    dlg.locator("#acct-restore-save").click()
                    wait_until(
                        lambda: norm(dlg.locator("#acct-restore-error").text_content())
                        == "Pick an access end time in the future."
                    )
                    err = norm(dlg.locator("#acct-restore-error").text_content())
                    after = count_reqs("PATCH", restore_patch_path)
                    close_open_dialog(page)
                    ok = (
                        custom_visible
                        and err == "Pick an access end time in the future."
                        and after == before
                    )
                    return ok, f"custom_visible={custom_visible} err={err!r} patches={after - before}"

                def check_27() -> tuple[bool, str]:
                    overlay = open_restore()
                    dlg = overlay.locator(".dialog")
                    dlg.locator("#acct-restore-confirm").check()
                    dlg.locator("#acct-restore-choice").select_option("custom")
                    dlg.locator("#acct-restore-custom").fill("2027-05-01T09:15")
                    expected_iso = local_to_iso("2027-05-01T09:15")
                    before = count_reqs("PATCH", restore_patch_path)
                    dlg.locator("#acct-restore-save").click()
                    got = wait_until(lambda: count_reqs("PATCH", restore_patch_path) > before)
                    overlay.wait_for(state="detached", timeout=5000)
                    req = last_req("PATCH", restore_patch_path)
                    body = req[2] if req else None
                    ok = got and body == {"expires_at": expected_iso}
                    return ok, f"body={body!r} expected_iso={expected_iso!r}"

                run_check("E23-restore-requires-confirm", check_23)
                run_check("E24-restore-none", check_24)
                run_check("E25-restore-7d-range", check_25)
                run_check("E26-restore-custom-past-validation", check_26)
                run_check("E27-restore-custom-future", check_27)

                # F. No pageerror
                run_check(
                    "F-no-pageerror",
                    lambda: (len(page_errors) == 0, f"errors={page_errors!r}"),
                )
            finally:
                close_open_dialog(page)
                context.close()
                browser.close()
    finally:
        if proc is not None and not args.keep_server:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()

    passed = sum(1 for _, ok, _ in results if ok)
    failed = len(results) - passed
    print(f"\nINVITE/ACCOUNT EXPIRY UI TEST: {passed}/{len(results)} passed, {failed} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
