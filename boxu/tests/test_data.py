import copy
import hashlib
import json
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
import io
import contextlib

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'data'))
from generate import generate
from hotel import HotelData, validate_config, call_tool
from install import install


class HotelTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.root = Path(self.temporary.name)
        self.config = generate(self.root / 'data')
        self.data = HotelData(self.root / 'data/hotel.json')

    def tearDown(self):
        self.temporary.cleanup()

    def test_metrics_use_independent_raw_row_algorithm(self):
        # @lat: [[boxu#Tests#Independent metric reconciliation]]
        conn = sqlite3.connect(self.data.db_path)
        inventory = [(day, rooms) for day, rooms in conn.execute('SELECT * FROM inventory') if '2026-11-23' <= day <= '2026-11-29']
        sales = [r for r in conn.execute('SELECT * FROM channel_sales') if '2026-11-23' <= r[0] <= '2026-11-29']
        rooms = sum(r[1] for r in inventory)
        nights = sum(r[2] for r in sales)
        revenue = sum(r[3] for r in sales)
        direct = sum(r[2] for r in sales if r[1] == 'Direct')
        expected = {'occupancy': 100 * nights / rooms, 'adr': revenue / nights, 'revpar': revenue / rooms, 'revenue': revenue, 'direct_share': 100 * direct / nights}
        for name, value in expected.items():
            self.assertAlmostEqual(self.data.metric(name, '2026-11-23', '2026-11-29'), value, places=7)
        self.assertIsNone(self.data.metric('occupancy', '2020-01-01', '2020-01-02'))
        conn.close()
        print('Independent last-week totals:', json.dumps({'start': '2026-11-23', 'end': '2026-11-29', 'availableRooms': rooms, 'roomNights': nights, **expected}))

    def test_readonly_security_and_bounds(self):
        # @lat: [[boxu#Tests#Read-only query boundary]]
        before = hashlib.sha256(self.data.db_path.read_bytes()).hexdigest()
        statements = ["INSERT INTO inventory VALUES ('2099-01-01',1)", 'DELETE FROM inventory', 'DROP TABLE reviews', 'PRAGMA query_only=OFF', "ATTACH ':memory:' AS other", "SELECT load_extension('/tmp/not-a-library')", 'SELECT 1; SELECT 2', 'SELECT * FROM reviews', 'CREATE TEMP TABLE side_effect(x)', 'VACUUM', 'SELECT zeroblob(999999999)', 'WITH RECURSIVE t(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM t) SELECT sum(x) FROM t']
        for statement in statements:
            with self.subTest(sql=statement):
                with self.assertRaises((ValueError, sqlite3.Error)):
                    self.data.query(statement)
        for args in ({'sql': 'SELECT 1', 'path': '/tmp/other.sqlite'}, {'path': '/tmp/other.sqlite'}, {'sql': 'SELECT 1', 'maxRows': 999999}):
            with self.assertRaises(ValueError):
                call_tool(self.data, 'query', args)
        conn = self.data.connect()
        for statement in ('DELETE FROM inventory', "ATTACH ':memory:' AS other"):
            with self.assertRaises(sqlite3.Error):
                conn.execute(statement)
        conn.close()
        self.assertEqual(before, hashlib.sha256(self.data.db_path.read_bytes()).hexdigest())
        self.assertEqual(self.data.query("SELECT ';' AS value -- a semicolon inside a literal is one statement")['rows'], [(';',)])
        self.assertEqual(len(self.data.snapshot()['tables']), 6)

    def test_config_errors_are_explicit(self):
        # @lat: [[boxu#Tests#Configuration validation]]
        for mutate, message in [(lambda c: c.pop('hotel'), 'config.hotel'), (lambda c: c['source'].update(maxRows='200'), 'maxRows'), (lambda c: c['metrics'][0].update(sql='  '), 'metric.sql'), (lambda c: c['metrics'][0]['label'].pop('en'), 'label'), (lambda c: c['source'].update(type='postgres'), 'source.type'), (lambda c: c['hotel'].update(demo='yes'), 'hotel.demo')]:
            config = copy.deepcopy(self.config)
            mutate(config)
            with self.assertRaisesRegex(ValueError, message):
                validate_config(config)

    def test_mcp_wire_protocol(self):
        requests = [{'jsonrpc': '2.0', 'id': 1, 'method': 'initialize', 'params': {'protocolVersion': '2024-11-05'}}, {'jsonrpc': '2.0', 'method': 'notifications/initialized'}, {'jsonrpc': '2.0', 'id': 2, 'method': 'tools/list'}, {'jsonrpc': '2.0', 'id': 3, 'method': 'tools/call', 'params': {'name': 'get_metric', 'arguments': {'name': 'occupancy', 'start': '2026-11-23', 'end': '2026-11-29'}}}]
        output = subprocess.run([sys.executable, '-I', str(Path(__file__).resolve().parents[1] / 'data/hotel.py'), '--config', str(self.data.config_path)], input='\n'.join(json.dumps(r) for r in requests) + '\n', text=True, capture_output=True, check=True)
        replies = [json.loads(line) for line in output.stdout.splitlines()]
        self.assertEqual([r['id'] for r in replies], [1, 2, 3])
        self.assertEqual(len(replies[1]['result']['tools']), 5)
        self.assertFalse(replies[2]['result']['isError'])

    def test_installer_dry_run_repeat_uninstall_and_default_preservation(self):
        # @lat: [[boxu#Tests#Isolated installation lifecycle]]
        home = self.root / 'hermes'
        home.mkdir()
        (home / 'config.yaml').write_text('unrelated: true\n')
        (home / 'auth.json').write_text('{}\n')
        (home / 'cron').mkdir()
        (home / 'cron/jobs.json').write_text('{"jobs": []}\n')
        def snapshot():
            return {str(p.relative_to(home)): p.read_bytes() for p in home.rglob('*') if p.is_file()}
        before = snapshot()
        install(home, dry_run=True)
        self.assertEqual(before, snapshot())
        install(home)
        profile = home / 'profiles/boxu-demo'
        first = {str(p.relative_to(profile)): p.read_bytes() for p in profile.rglob('*') if p.is_file()}
        install(home)
        self.assertEqual(first, {str(p.relative_to(profile)): p.read_bytes() for p in profile.rglob('*') if p.is_file()})
        config = (profile / 'config.yaml').read_text()
        self.assertNotIn('toolsets:', config)
        self.assertIn('mcp_servers:\n  hotel_data:', config)
        self.assertFalse((profile / 'auth.json').exists())
        self.assertFalse(json.loads((profile / 'cron/jobs.json').read_text())['jobs'][0]['enabled'])
        install(home, uninstall=True)
        self.assertFalse(profile.exists())
        self.assertEqual(before, {k: v for k, v in snapshot().items() if not k.startswith('boxu-backups/')})

    def test_uninstall_preflights_all_paths_and_active_profile(self):
        home = self.root / 'hermes'
        install(home)
        profile = home / 'profiles/boxu-demo'
        outside = self.root / 'outside'
        (profile / 'boxu-data').rename(outside)
        (profile / 'boxu-data').symlink_to(outside, target_is_directory=True)
        before = {p.name: p.read_bytes() for p in outside.iterdir()}
        manifest = (profile / '.boxu-install.json').read_bytes()
        with self.assertRaisesRegex(ValueError, 'symlink|unsafe'):
            install(home, uninstall=True)
        self.assertEqual(before, {p.name: p.read_bytes() for p in outside.iterdir()})
        self.assertEqual(manifest, (profile / '.boxu-install.json').read_bytes())
        (profile / 'boxu-data').unlink()
        outside.rename(profile / 'boxu-data')
        (home / 'active_profile').write_text('boxu-demo')
        with self.assertRaisesRegex(ValueError, 'selected|running'):
            install(home, uninstall=True)
        self.assertTrue((profile / 'config.yaml').exists())
        (home / 'active_profile').unlink()
        state = json.loads((profile / '.boxu-install.json').read_text())
        state['hashes']['../../outside.txt'] = 'bad'
        (profile / '.boxu-install.json').write_text(json.dumps(state))
        with self.assertRaisesRegex(ValueError, 'manifest|unsafe'):
            install(home, uninstall=True)
        self.assertTrue((profile / 'config.yaml').exists())

    def test_incomplete_days_and_channels_are_unavailable(self):
        conn = sqlite3.connect(self.data.db_path)
        conn.execute("DELETE FROM inventory WHERE day='2026-11-24'")
        conn.commit()
        self.assertIsNone(self.data.metric('occupancy', '2026-11-23', '2026-11-29'))
        conn.execute("DELETE FROM channel_sales WHERE day='2026-12-02' AND channel='OTA'")
        conn.commit()
        snapshot = self.data.snapshot()
        self.assertEqual(snapshot['status'], 'incomplete')
        self.assertTrue(all(m['value'] is None and 'OTA' in m['reason'] for m in snapshot['metrics']))
        conn.execute('DELETE FROM inventory')
        conn.execute('DELETE FROM channel_sales')
        conn.commit()
        self.assertNotEqual(self.data.snapshot()['status'], 'ready')
        conn.close()

    def test_refresh_and_current_context(self):
        home = self.root / 'hermes'
        install(home)
        profile = home / 'profiles/boxu-demo'
        config = profile / 'boxu-data/hotel.json'
        adapter = Path(__file__).resolve().parents[1] / 'data/hotel.py'
        output = subprocess.run([sys.executable,'-I',str(adapter),'--config',str(config),'--refresh'],capture_output=True,text=True,check=True)
        self.assertTrue(json.loads(output.stdout)['refreshed'])
        self.assertNotIn('数据截止：', (profile / 'SOUL.md').read_text())
        current = HotelData(config)
        self.assertEqual(call_tool(current,'get_context',{})['source']['cutoff'], current.config['source']['cutoff'])
        self.assertIn(current.config['accounting']['revenueUnit'], current.handbook())
        # A stale contract cannot be stamped refreshed.
        value=json.loads(config.read_text()); value['source']['cutoff']='2026-12-01';config.write_text(json.dumps(value))
        result=subprocess.run([sys.executable,'-I',str(adapter),'--config',str(config),'--refresh'],capture_output=True,text=True)
        self.assertNotEqual(result.returncode,0)
        self.assertIn('cutoff differs',result.stderr)

    def test_closed_day_is_complete_with_undefined_ratios(self):
        conn=sqlite3.connect(self.data.db_path)
        conn.execute("UPDATE inventory SET available_rooms=0 WHERE day='2026-12-02'")
        conn.execute("UPDATE channel_sales SET room_nights=0,room_revenue=0 WHERE day='2026-12-02'")
        conn.commit();conn.close()
        snapshot=self.data.snapshot()
        self.assertEqual(snapshot['status'],'ready')
        occupancy=next(m for m in snapshot['metrics'] if m['name']=='occupancy')
        self.assertIsNone(occupancy['value'])
        self.assertIn('无可售房',occupancy['reason'])
        self.assertIn('零销量',self.data.handbook())

    def test_install_notice_precedes_any_write(self):
        home=self.root/'notice-home';out=io.StringIO()
        from generate import generate as real_generate
        def generate_after_notice(directory):
            self.assertIn('gateway.multiplex_profiles',out.getvalue())
            return real_generate(directory)
        real_mkdir=Path.mkdir
        def mkdir_after_notice(path,*args,**kwargs):
            self.assertIn('gateway.multiplex_profiles',out.getvalue())
            return real_mkdir(path,*args,**kwargs)
        with contextlib.redirect_stdout(out),patch('install.generate',side_effect=generate_after_notice),patch.object(Path,'mkdir',mkdir_after_notice):
            install(home)
        self.assertIn('pet:',(home/'profiles/boxu-demo/config.yaml').read_text())

    def test_uninstall_refuses_modified_files(self):
        home = self.root / 'hermes'
        install(home)
        config = home / 'profiles/boxu-demo/config.yaml'
        config.write_text(config.read_text() + '\n# my changes\n')
        with self.assertRaisesRegex(ValueError, 'changed since install'):
            install(home, uninstall=True)
        self.assertTrue(config.exists())


if __name__ == '__main__':
    unittest.main(verbosity=2)
