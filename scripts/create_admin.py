#!/usr/bin/env python
"""Create the first security_admin on a fresh VeilDrop install.

Run from the repository root, with the backend environment available:

    python scripts/create_admin.py --username akash

The password is read from VEILDROP_ADMIN_PASSWORD when it is set, otherwise it
is prompted for. Nothing is written to disk and nothing is logged.
"""

from __future__ import annotations

import argparse
import asyncio
import getpass
import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from app.database import close_pool, create_pool, init_db  # noqa: E402
from app.services.bootstrap import create_first_admin  # noqa: E402


def _read_password() -> str:
    from_env = os.getenv("VEILDROP_ADMIN_PASSWORD")
    if from_env:
        return from_env
    first = getpass.getpass("Admin password: ")
    second = getpass.getpass("Repeat password: ")
    if first != second:
        raise SystemExit("Passwords do not match")
    return first


async def _main(args: argparse.Namespace) -> int:
    password = _read_password()
    pool = await create_pool()
    try:
        await init_db(pool)
        result = await create_first_admin(args.username, password, args.display_name)
    except (ValueError, RuntimeError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    finally:
        await close_pool()

    print(f"Created security_admin '{args.username}' (id {result['investigator_id']}).")
    print("Sign in at /#/investigator/login. Store the password in a password manager.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Create the first VeilDrop security_admin")
    parser.add_argument("--username", required=True, help="login name for the first admin")
    parser.add_argument("--display-name", default=None, help="name shown in the UI")
    return asyncio.run(_main(parser.parse_args()))


if __name__ == "__main__":
    raise SystemExit(main())
