#!/usr/bin/env python3
"""Gui N GET request qua API Gateway va thong ke theo instance.

Vi du:
    python lab6-load-test.py --requests 100
    python lab6-load-test.py --requests 30 --label "after-stop-8092"
"""
import argparse
import collections
import json
import sys
import time
import urllib.error
import urllib.request


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:8080/api/pets/instance-info")
    parser.add_argument("--requests", type=int, default=100)
    parser.add_argument("--timeout", type=float, default=10.0)
    parser.add_argument("--delay", type=float, default=0.0, help="Giay nghi giua cac request")
    parser.add_argument("--label", default="load-test")
    args = parser.parse_args()

    counts = collections.Counter()
    errors = collections.Counter()
    sample_headers = None
    started = time.perf_counter()

    for _ in range(args.requests):
        try:
            req = urllib.request.Request(args.url, headers={"Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=args.timeout) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                port = data.get("port", "unknown")
                instance_id = data.get("instanceId", "unknown")
                counts[(port, instance_id)] += 1
                if sample_headers is None:
                    sample_headers = {
                        "X-Gateway-Route": resp.headers.get("X-Gateway-Route"),
                        "X-Gateway-Request-Id": resp.headers.get("X-Gateway-Request-Id"),
                        "X-Gateway-Response-Time-Ms": resp.headers.get("X-Gateway-Response-Time-Ms"),
                    }
        except urllib.error.HTTPError as exc:
            errors[f"HTTP {exc.code}"] += 1
        except Exception as exc:  # noqa: BLE001
            errors[type(exc).__name__ + ": " + str(exc)[:80]] += 1
        if args.delay:
            time.sleep(args.delay)

    elapsed = time.perf_counter() - started
    total_ok = sum(counts.values())
    total_err = sum(errors.values())
    total = total_ok + total_err

    print(f"=== {args.label} ===")
    print(f"URL: {args.url}")
    print(f"Total: {total} | OK: {total_ok} | Errors: {total_err} | Elapsed: {elapsed:.2f}s")
    print("-" * 78)
    print(f"{'Instance port':<15} {'instanceId':<42} {'Count':>7} {'Percent':>9}")
    for (port, instance_id), count in sorted(counts.items()):
        pct = count * 100.0 / total_ok if total_ok else 0.0
        print(f"{port:<15} {instance_id:<42} {count:>7} {pct:>8.1f}%")
    if errors:
        print("-" * 78)
        print("Errors:")
        for message, count in errors.items():
            print(f"  {count} x {message}")
    if sample_headers:
        print("-" * 78)
        print("Sample response headers:", json.dumps(sample_headers, ensure_ascii=False))
    return 0 if total_err == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
