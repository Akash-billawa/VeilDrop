#!/usr/bin/env python
"""Small load test for a running VeilDrop instance. Stdlib only.

    python scripts/loadtest.py --url http://127.0.0.1:8000 --requests 300 --concurrency 10 \
        --path /health

Prints p50/p95/p99 latency and requests per second. Use it to record capacity
numbers in docs/ops.md, not to prove a speedup: the numbers describe one host,
one worker, and one endpoint.
"""

from __future__ import annotations

import argparse
import statistics
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor


def one_request(url: str) -> tuple[int, float]:
    started = time.perf_counter()
    try:
        with urllib.request.urlopen(url, timeout=15) as response:
            response.read()
            status = response.status
    except urllib.error.HTTPError as exc:
        exc.read()
        status = exc.code
    except Exception:
        status = 0
    return status, (time.perf_counter() - started) * 1000.0


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:8000")
    parser.add_argument("--path", default="/health")
    parser.add_argument("--requests", type=int, default=300)
    parser.add_argument("--concurrency", type=int, default=10)
    args = parser.parse_args()

    target = args.url.rstrip("/") + args.path
    started = time.perf_counter()
    with ThreadPoolExecutor(max_workers=args.concurrency) as pool:
        results = list(pool.map(lambda _: one_request(target), range(args.requests)))
    wall = time.perf_counter() - started

    latencies = sorted(ms for _, ms in results)
    ok = sum(1 for status, _ in results if 200 <= status < 400)

    def pct(p: float) -> float:
        index = min(len(latencies) - 1, int(len(latencies) * p))
        return latencies[index]

    print(f"target      {target}")
    print(f"requests    {args.requests} at concurrency {args.concurrency}")
    print(f"ok          {ok}/{args.requests}")
    print(f"rps         {args.requests / wall:.1f}")
    print(f"p50         {pct(0.50):.1f} ms")
    print(f"p95         {pct(0.95):.1f} ms")
    print(f"p99         {pct(0.99):.1f} ms")
    print(f"mean        {statistics.fmean(latencies):.1f} ms")
    return 0 if ok == args.requests else 1


if __name__ == "__main__":
    raise SystemExit(main())
