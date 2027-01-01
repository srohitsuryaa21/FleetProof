"""Replay the sanitized observations with an idle pause between runs."""
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
import json
import time

rows = json.loads(Path('/sample.js').read_text().split('=', 1)[1].strip().rstrip(';'))
start = time.monotonic()


class Metrics(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path != '/metrics':
            self.send_error(404)
            return
        t = (time.monotonic() - start) % 105
        _, pending, running, total = next(row for row in reversed(rows) if row[0] <= t)
        payload = (f'fleetproof_replay_pending {pending}\n'
                   f'fleetproof_replay_running {running}\n'
                   f'fleetproof_replay_total {total}\n'
                   f'fleetproof_replay_elapsed_seconds {t:.1f}\n').encode()
        self.send_response(200)
        self.send_header('Content-Type', 'text/plain; version=0.0.4')
        self.send_header('Content-Length', str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)


HTTPServer(('0.0.0.0', 9100), Metrics).serve_forever()
