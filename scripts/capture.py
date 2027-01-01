"""Record only relative times and pod counts. No pod identifiers leave the process."""
import argparse
import json
import subprocess
import time
from pathlib import Path


def counts(items):
    phases = [p['status']['phase'] for p in items]
    return [phases.count('Pending'), phases.count('Running'), len(items)]


def capture(context, seconds, output):
    start = time.monotonic()
    samples = []
    while True:
        cmd = ['kubectl', '--context', context, 'get', 'pods', '-n', 'arc-runners',
               '--request-timeout=10s', '-o', 'json']
        items = json.loads(subprocess.check_output(cmd))['items']
        elapsed = round(time.monotonic() - start, 1)
        samples.append([elapsed, *counts(items)])
        print(samples[-1], flush=True)
        output.write_text(json.dumps(samples), encoding='utf-8')
        if elapsed >= seconds:
            break
        time.sleep(5)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('context')
    cli.add_argument('--seconds', type=int, default=240)
    cli.add_argument('--output', type=Path, default=Path('capture.json'))
    args = cli.parse_args()
    capture(args.context, args.seconds, args.output)
