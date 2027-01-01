"""Check an observed scaling cycle. Exit 2 means inconclusive, 1 means failure."""
import argparse
import json
import math
from pathlib import Path


def check(rows, expected=3, deadline=120):
    if not isinstance(rows, list) or len(rows) < 3:
        return 2, 'need at least three samples'
    previous = -1
    for row in rows:
        if not isinstance(row, list) or len(row) != 4:
            return 2, 'invalid sample'
        t, pending, running, total = row
        if (type(t) not in (float, int) or not math.isfinite(t) or t < 0 or t <= previous
                or any(type(v) is not int or v < 0 for v in row[1:])
                or pending + running > total):
            return 2, 'invalid counts or timestamps'
        if previous >= 0 and t - previous > 15:
            return 2, 'sampling gap over 15 seconds'
        previous = t
    if rows[0][3]:
        return 2, 'no idle baseline'
    if not any(r[3] for r in rows):
        return 2, 'no activity recorded'
    if rows[-1][3]:
        return 1, 'pods still present at end of observation'
    first = next((r[0] for r in rows if r[2] >= expected), None)
    if first is None or first - rows[0][0] > deadline:
        return 1, 'target concurrency missed or late'
    return 0, f'{expected} running by {first - rows[0][0]:.1f}s, zero pods at end'


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('capture', type=Path)
    args = cli.parse_args()
    code, message = check(json.loads(args.capture.read_text(encoding='utf-8-sig')))
    print(message)
    raise SystemExit(code)
