#!/usr/bin/env python
"""Remove passkeys bound to VeilDrop demo accounts.

A demo (``is_demo = true``) account is view-only and must sign in with the
published demo credentials only. A personal passkey can never be registered on
such an account, but a credential registered before the account was marked
demo could still be there, and the login route refuses it. This script reports
those rows and, with ``--apply``, deletes them.

Run from the repository root against the target database:

    # Default: report only, change nothing.
    VEILDROP_DATABASE_URL='postgresql://...' python scripts/sanitize_demo_account.py

    # Delete the rows inside one transaction.
    VEILDROP_DATABASE_URL='postgresql://...' python scripts/sanitize_demo_account.py --apply

Both runs are idempotent, and never print passwords, the DSN, or key material.
Credential IDs are printed in base64url form (the same opaque id the UI shows).
"""

from __future__ import annotations

import argparse
import asyncio
import base64
import os
import ssl
import sys
from pathlib import Path

import asyncpg

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.config import Settings, validate_db_ssl_settings  # noqa: E402
from app.database import ssl_arg_for  # noqa: E402

DEMO_CREDENTIALS_SQL = """
    SELECT c.credential_id, c.created_at, i.username, i.investigator_id
    FROM webauthn_credentials c
    JOIN investigators i ON i.investigator_id = c.investigator_id
    WHERE i.is_demo = true
    ORDER BY i.username, c.created_at
"""

DEMO_ACCOUNTS_SQL = """
    SELECT investigator_id, username
    FROM investigators
    WHERE is_demo = true
    ORDER BY username
"""


def _b64url(raw: bytes) -> str:
    return base64.urlsafe_b64encode(bytes(raw)).rstrip(b"=").decode("ascii")


async def _run(apply: bool) -> int:
    dsn = os.getenv("VEILDROP_DATABASE_URL", "").strip()
    if not dsn:
        print("error: VEILDROP_DATABASE_URL is not set", file=sys.stderr)
        return 2

    # Use the application's TLS policy, not asyncpg's default: a script that
    # silently connected without the configured verification would hide a
    # misconfigured link. Settings() reads the same environment and .env file.
    try:
        settings = Settings()
        mode = validate_db_ssl_settings(settings)
        ssl_arg = ssl_arg_for(mode, settings.db_ssl_root_cert)
    except (RuntimeError, ValueError, OSError, ssl.SSLError) as exc:
        print(f"error: invalid database TLS settings ({type(exc).__name__})", file=sys.stderr)
        return 2
    print(f"database TLS mode: {mode}")

    try:
        conn = await asyncpg.connect(dsn, ssl=ssl_arg)
    except (OSError, asyncpg.PostgresError) as exc:
        print(f"error: cannot connect to the database ({type(exc).__name__})", file=sys.stderr)
        return 2

    try:
        async with conn.transaction():
            accounts = await conn.fetch(DEMO_ACCOUNTS_SQL)
            credentials = await conn.fetch(DEMO_CREDENTIALS_SQL)
            demo_ids = [row["investigator_id"] for row in accounts]
            if demo_ids:
                challenges = await conn.fetchval(
                    "SELECT count(*) FROM webauthn_challenges WHERE investigator_id = ANY($1::uuid[])",
                    demo_ids,
                )
            else:
                challenges = 0

            print(f"demo accounts: {len(accounts)}")
            for row in accounts:
                print(f"  - {row['username']} ({row['investigator_id']})")
            print(f"passkeys bound to demo accounts: {len(credentials)}")
            for row in credentials:
                created = row["created_at"].isoformat() if row["created_at"] else "unknown"
                print(f"  - {row['username']}: credential_id={_b64url(row['credential_id'])} created_at={created}")
            print(f"pending passkey challenges for demo accounts: {challenges}")

            if not apply:
                print("dry run: no changes made (rerun with --apply to delete)")
                return 0

            if not demo_ids:
                print("apply: nothing to delete")
                return 0

            deleted_credentials = await conn.fetchval(
                "WITH removed AS ("
                "  DELETE FROM webauthn_credentials"
                "  WHERE investigator_id = ANY($1::uuid[])"
                "  RETURNING 1"
                ") SELECT count(*) FROM removed",
                demo_ids,
            )
            deleted_challenges = await conn.fetchval(
                "WITH removed AS ("
                "  DELETE FROM webauthn_challenges"
                "  WHERE investigator_id = ANY($1::uuid[])"
                "  RETURNING 1"
                ") SELECT count(*) FROM removed",
                demo_ids,
            )
            print(
                f"apply: deleted {deleted_credentials} passkey(s) and "
                f"{deleted_challenges} challenge(s) for {len(demo_ids)} demo account(s)"
            )
            return 0
    finally:
        await conn.close()


def main() -> int:
    parser = argparse.ArgumentParser(description="Remove passkeys bound to VeilDrop demo accounts")
    parser.add_argument(
        "--apply",
        action="store_true",
        help="delete the rows (default is --dry-run: report only)",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="report only, change nothing (the default)",
    )
    args = parser.parse_args()
    if args.apply and args.dry_run:
        parser.error("--apply and --dry-run cannot be combined")
    return asyncio.run(_run(apply=args.apply))


if __name__ == "__main__":
    raise SystemExit(main())
