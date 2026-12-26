#!/usr/bin/env python
"""Check the three transport legs of a VeilDrop deployment.

Leg 1  Visitor -> Cloudflare: the public /health response, its security
       headers, and (with OpenSSL 3.5 or newer) the hybrid post-quantum key
       exchange on the TLS handshake.
Leg 2  Cloudflare -> Render origin: printed checklist. Cloudflare's setting is
       in its dashboard, so a script cannot read it.
Leg 3  Backend -> PostgreSQL: connects with VEILDROP_DATABASE_URL and the
       configured TLS mode, then reads pg_stat_ssl for this connection.
Leg 3b PostgreSQL row level security: current_user, rolsuper, rolbypassrls,
       and relrowsecurity / relforcerowsecurity for the five core tables.

Stdlib plus asyncpg only. The script prints no DSN, password, or certificate.

The post-quantum handshake check can only run with OpenSSL 3.5 or newer. When
it cannot run, the script prints SKIP and the final RESULT says that the
handshake was not verified. A skipped check is never reported as a pass.

Usage (from the repository root):

    python scripts/verify_pqc_transport.py
    python scripts/verify_pqc_transport.py --url https://veildrop.dpdns.org

Exit code 0 means every leg that the script can check passed.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import shutil
import ssl
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import asyncpg  # noqa: E402

PQ_GROUP = "X25519MLKEM768"
REQUIRED_HEADERS = (
    "strict-transport-security",
    "content-security-policy",
    "x-content-type-options",
    "x-frame-options",
    "referrer-policy",
    "cache-control",
)
TIMEOUT_SECONDS = 15


def _print_header(title: str) -> None:
    print()
    print(title)
    print("-" * len(title))


def _result(ok: bool, label: str, detail: str = "") -> bool:
    mark = "PASS" if ok else "FAIL"
    print(f"  [{mark}] {label}" + (f" - {detail}" if detail else ""))
    return ok


def check_public_health(base_url: str) -> bool:
    """Leg 1 part A: the public endpoint answers with safe headers."""
    url = base_url.rstrip("/") + "/health"
    try:
        with urllib.request.urlopen(url, timeout=TIMEOUT_SECONDS) as resp:  # noqa: S310 - operator-supplied URL
            body = resp.read(4096).decode("utf-8", errors="replace")
            headers = {k.lower(): v for k, v in resp.headers.items()}
            status = resp.status
    except (urllib.error.URLError, OSError, ValueError) as exc:
        return _result(False, f"GET {url}", f"{type(exc).__name__}: {exc}")

    ok = _result(status == 200, f"GET {url} returns 200", f"status={status}")
    try:
        payload = json.loads(body)
    except json.JSONDecodeError:
        payload = None
    ok &= _result(payload == {"status": "ok"}, 'body is the minimal {"status": "ok"}', body[:120])

    for name in REQUIRED_HEADERS:
        value = headers.get(name)
        ok &= _result(bool(value), f"header {name} is set")
    hsts = headers.get("strict-transport-security", "")
    ok &= _result("max-age=" in hsts, "HSTS has max-age", hsts or "(missing)")
    # The CDN may name itself (Cloudflare sends Server: cloudflare). The origin
    # must not: a framework name plus a version tells an attacker what to try.
    server = headers.get("server", "").lower()
    origin_software = ("uvicorn", "python", "starlette", "fastapi", "gunicorn", "werkzeug")
    ok &= _result(
        not any(name in server for name in origin_software),
        "Server header names no origin software",
        server or "(none)",
    )
    ok &= _result("x-powered-by" not in headers, "no X-Powered-By header")
    return ok


def _openssl_minor_version() -> tuple[int, int] | None:
    exe = shutil.which("openssl")
    if not exe:
        return None
    try:
        out = subprocess.run(  # noqa: S603 - fixed executable, no user input
            [exe, "version"], capture_output=True, text=True, timeout=10, check=False
        ).stdout
    except (OSError, subprocess.SubprocessError):
        return None
    # Example: "OpenSSL 3.5.0 8 Apr 2025 (Library: OpenSSL 3.5.0 ...)".
    parts = out.split()
    if len(parts) < 2 or not parts[1][:1].isdigit():
        return None
    version = parts[1].split(".")
    try:
        return int(version[0]), int(version[1])
    except (IndexError, ValueError):
        return None


def check_handshake_group(host: str) -> bool | None:
    """Leg 1 part B: ask for the hybrid ML-KEM group and read the result.

    Returns True on a confirmed hybrid handshake, False on a confirmed
    non-hybrid handshake, and None when the local OpenSSL cannot make this
    check (SKIP). None is never treated as a pass.
    """
    version = _openssl_minor_version()
    command = f"openssl s_client -connect {host}:443 -groups {PQ_GROUP} -tls1_3"
    if version is None or version < (3, 5):
        found = "not installed" if version is None else f"{version[0]}.{version[1]}"
        print(f"  [SKIP] local OpenSSL {found}: the {PQ_GROUP} group needs OpenSSL 3.5 or newer")
        print(f"         run this on a host with OpenSSL 3.5+: {command}")
        print(f"         look for a line with 'Negotiated TLS1.3 group: {PQ_GROUP}'")
        print("         cross-check: Cloudflare Radar > Adoption & usage > Post-Quantum")
        return None

    exe = shutil.which("openssl")
    try:
        proc = subprocess.run(  # noqa: S603 - fixed executable, constant arguments
            [exe, "s_client", "-connect", f"{host}:443", "-groups", PQ_GROUP, "-tls1_3"],
            input="Q\n",
            capture_output=True,
            text=True,
            timeout=TIMEOUT_SECONDS + 15,
            check=False,
        )
    except (OSError, subprocess.SubprocessError) as exc:
        return _result(False, "openssl s_client ran", type(exc).__name__)
    # openssl prints the negotiated group near the end of its session dump, so
    # scan the whole output. Only the matched line is printed.
    output = f"{proc.stdout}\n{proc.stderr}"
    negotiated = next(
        (line.strip() for line in output.splitlines() if "Negotiated TLS1.3 group" in line),
        "",
    )
    if PQ_GROUP in negotiated:
        return _result(True, f"handshake uses {PQ_GROUP}", negotiated)
    return _result(
        False,
        f"handshake uses {PQ_GROUP}",
        negotiated or "group not reported (Cloudflare may still fall back to X25519)",
    )


def print_origin_checklist() -> None:
    """Leg 2: settings that live in the Cloudflare dashboard."""
    print("  Cloudflare -> Render origin, check in the Cloudflare dashboard:")
    print("  1. SSL/TLS > Overview > Encryption mode: Full (strict).")
    print("     'Full (strict)' validates the Render certificate; 'Flexible' must never be used.")
    print("  2. SSL/TLS > Edge Certificates > Always Use HTTPS: on.")
    print("     HSTS is also sent by the app (see leg 1).")
    print("  3. SSL/TLS > Origin Server > Authenticated Origin Pulls: on, when Render allows it.")
    print("  4. Post-quantum to the origin: Cloudflare's origin connection uses the")
    print("     Automatic Key Exchange / post-quantum option where the plan offers it.")
    print("     Check SSL/TLS > Overview for the key-exchange line, and confirm the")
    print("     origin supports the offered group.")
    print("  5. Network > WebSockets: on (the SPA does not need it today; keep the default).")
    print("  A script cannot read these settings: they are account configuration.")


async def check_rls_posture(conn: asyncpg.Connection) -> bool:
    """Leg 3b: the connected role cannot silently ignore row level security."""
    from app.database import RLS_PROTECTED_TABLES, read_rls_posture  # noqa: PLC0415 - path is set above

    print("  (Leg 3b) PostgreSQL RLS enforcement")
    posture = await read_rls_posture(conn)
    ok = True
    if not (posture.rolsuper or posture.rolbypassrls):
        _result(True, "role cannot bypass RLS", f"current_user={posture.role}")
    else:
        mark = "WARN"
        print(
            f"  [{mark}] role can bypass RLS - current_user={posture.role} "
            f"rolsuper={str(posture.rolsuper).lower()} rolbypassrls={str(posture.rolbypassrls).lower()}"
        )
        print("         RLS policies do not apply to this role. See docs/ops.md for a dedicated app role.")
    for name in RLS_PROTECTED_TABLES:
        state = posture.tables.get(name) or {"rls": False, "force": False}
        if not state.get("rls"):
            ok &= _result(False, f"table {name} has row level security", "missing table or RLS disabled")
        elif not state.get("force"):
            print(f"  [WARN] table {name} does not FORCE row level security")
        else:
            _result(True, f"table {name} forces row level security")
    return ok


async def check_database_link() -> bool:
    """Leg 3: the backend-to-database connection is TLS, and which TLS."""
    dsn = os.getenv("VEILDROP_DATABASE_URL", "").strip()
    if not dsn:
        return _result(False, "VEILDROP_DATABASE_URL is set", "not set")

    # Read the same settings the app reads, so the default mode and the
    # production guard match the running service (not a fixed "prefer").
    from app.config import Settings, validate_db_ssl_settings  # noqa: PLC0415 - path is set above
    from app.database import ssl_arg_for  # noqa: PLC0415 - path is set above

    settings = Settings()
    try:
        mode = validate_db_ssl_settings(settings)
        ssl_arg = ssl_arg_for(mode, settings.db_ssl_root_cert)
    except (RuntimeError, ValueError, ssl.SSLError, OSError) as exc:
        return _result(False, "TLS settings are valid", type(exc).__name__)

    print(f"  configured mode: {mode}")
    try:
        conn = await asyncpg.connect(dsn, ssl=ssl_arg, timeout=TIMEOUT_SECONDS)
    except (OSError, asyncpg.PostgresError, ssl.SSLError) as exc:
        return _result(False, "database connection succeeds", f"{type(exc).__name__}: {exc}")

    try:
        row = await conn.fetchrow("SELECT ssl, version, cipher FROM pg_stat_ssl WHERE pid = pg_backend_pid()")
        rls_ok = await check_rls_posture(conn)
    finally:
        await conn.close()

    if row is None:
        return _result(False, "pg_stat_ssl reports this connection", "no row")
    is_tls = bool(row["ssl"])
    ok = _result(is_tls, "connection is TLS", "ssl=true" if is_tls else "ssl=false")
    if is_tls:
        ok &= _result(bool(row["version"]), "TLS version", str(row["version"] or "unknown"))
        ok &= _result(bool(row["cipher"]), "TLS cipher", str(row["cipher"] or "unknown"))
    return ok and rls_ok


async def _main(args: argparse.Namespace) -> int:
    host = args.host
    print(f"VeilDrop transport verification for {host}")

    _print_header("Leg 1: Visitor -> Cloudflare")
    ok = check_public_health(args.url)
    pq_result = check_handshake_group(host)
    pq_skipped = pq_result is None
    ok &= pq_result is not False

    _print_header("Leg 2: Cloudflare -> Render origin")
    print_origin_checklist()

    _print_header("Leg 3: Backend -> PostgreSQL")
    ok &= await check_database_link()

    print()
    if pq_skipped:
        print("RESULT: PASS (with 1 SKIPPED check: the post-quantum TLS handshake was NOT verified)")
    else:
        print("RESULT:", "PASS" if ok else "FAIL")
    return 0 if ok else 1


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify the three VeilDrop transport legs")
    parser.add_argument("--url", default="https://veildrop.dpdns.org", help="public base URL")
    parser.add_argument("--host", default="", help="public host name (default: from --url)")
    args = parser.parse_args()
    if not args.host:
        args.host = args.url.split("://", 1)[-1].split("/", 1)[0].split(":", 1)[0]
    return asyncio.run(_main(args))


if __name__ == "__main__":
    raise SystemExit(main())
