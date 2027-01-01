import json
import unittest
from pathlib import Path

from scripts.capture import counts
from scripts.gate import check


class FleetTests(unittest.TestCase):
    def test_replay(self):
        data = Path('site/sample.js').read_text().split('=', 1)[1].strip().rstrip(';')
        self.assertEqual(check(json.loads(data))[0], 0)

    def test_pod_counts(self):
        pods = [{'status': {'phase': phase}} for phase in ('Running','Pending','Succeeded')]
        self.assertEqual(counts(pods), [1, 1, 3])

    def test_inconclusive(self):
        for middle in ([1,0,0,0],[1,1,3,3],[0,0,3,3],[18,0,3,3]):
            self.assertEqual(check([[0,0,0,0], middle, [20,0,0,0]])[0], 2)

    def test_stall_and_cleanup(self):
        for middle, last in [([5,3,0,3],[10,0,0,0]),([5,0,3,3],[10,0,0,1])]:
            self.assertEqual(check([[0,0,0,0], middle, last])[0], 1)

    def test_late(self):
        self.assertEqual(check([[0,0,0,0],[10,0,3,3],[15,0,0,0]],deadline=9)[0],1)

    def test_configs(self):
        self.assertEqual({p.name for p in Path('site').iterdir()},
                         {'index.html', 'app.js', 'style.css', 'sample.js', 'metrics.js', 'monitor.js'})
        dashboard = json.loads(Path('monitoring/dashboard.json').read_text())
        self.assertEqual(len(dashboard['panels']),4)
        for panel in dashboard['panels']:
            self.assertIn('arc-runners', panel['targets'][0]['expr'])
