#!/usr/bin/env python
"""Mark or clear the shared public demo flag on a VeilDrop investigator.

Run from the repository root, with the backend environment available:

    python scripts/mark_demo_account.py --username livecheck
    python scripts/mark_demo_account.py --username livecheck --off
"""

from __future__ import annotations

import argparse
import asyncio
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from app.database import close_pool, create_pool  # noqa: E402


async def _main(args: argparse.Namespace) -> int:
    is_demo = not args.off
    pool = await create_pool()
    try:
        async with pool.acquire() as conn:
            row = await conn.fetchrow(
                "UPDATE investigators SET is_demo = $1 WHERE username = $2 "
                "RETURNING investigator_id, username, role, is_demo",
                is_demo,
                args.username,
            )
    finally:
        await close_pool()

    if row is None:
        print(f"no such investigator: {args.username}")
        return 1

    action = "marked demo" if is_demo else "cleared demo"
    print(f"{action}: {dict(row)}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Mark or clear the demo flag on a VeilDrop investigator")
    parser.add_argument("--username", required=True, help="investigator username")
    parser.add_argument("--off", action="store_true", help="clear is_demo instead of setting it")
    return asyncio.run(_main(parser.parse_args()))


if __name__ == "__main__":
    raise SystemExit(main())
