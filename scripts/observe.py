"""Optional Azure Monitor trace for a live lab. Requires azure-monitor-opentelemetry."""
import argparse
import json
import os
import subprocess
import time
from pathlib import Path

from capture import capture


def main():
    from azure.monitor.opentelemetry import configure_azure_monitor
    from opentelemetry import trace
    from opentelemetry.sdk.resources import Resource
    from opentelemetry.trace import StatusCode

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('context')
    parser.add_argument('repo')
    parser.add_argument('run', type=int)
    parser.add_argument('--seconds', type=int, default=180)
    args = parser.parse_args()

    def details():
        cmd = ['gh', 'run', 'view', str(args.run), '--repo', args.repo,
               '--json', 'headSha,conclusion,jobs']
        return json.loads(subprocess.check_output(cmd))

    result = details()
    configure_azure_monitor(
        connection_string=os.environ['APPLICATIONINSIGHTS_CONNECTION_STRING'],
        resource=Resource.create({'service.name': 'fleetproof'}), sampling_ratio=1.0)
    with trace.get_tracer('fleetproof').start_as_current_span('fleetproof.observe') as span:
        span.set_attribute('commit_sha', result['headSha'])
        span.set_attribute('pipeline_run_id', str(args.run))
        start = time.monotonic()
        path = Path('capture.json')
        capture(args.context, args.seconds, path)
        rows = json.loads(path.read_text())
        result = details()
        span.set_attribute('peak_running', max(row[2] for row in rows))
        span.set_attribute('final_pods', rows[-1][3])
        span.set_attribute('observation_seconds', time.monotonic()-start)
        span.set_attribute('workflow_result', result['conclusion'] or 'incomplete')
        ok = (result['conclusion'] == 'success' and len(result['jobs']) == 3
              and all(j['conclusion']=='success' for j in result['jobs']) and rows[-1][3]==0)
        span.set_status(StatusCode.OK if ok else StatusCode.ERROR)
    trace.get_tracer_provider().force_flush()
    return 0 if ok else 1


if __name__ == '__main__':
    raise SystemExit(main())
