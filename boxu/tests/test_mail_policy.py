import contextlib
import io
import json
from pathlib import Path
import runpy
import sys
import types
import unittest
from unittest.mock import patch


class WatchPolicyTests(unittest.TestCase):
    # @lat: [[boxu#Tests#Unattended watch permissions]]
    def test_create_update_and_upgrade_are_zero_toolsets(self):
        jobs = {}
        changes = []
        module = types.ModuleType('cron.jobs')
        def create(**kwargs):
            job = dict(kwargs, id=str(len(jobs) + 1))
            jobs[job['id']] = job
            return job
        def update(job_id, values):
            changes.append(values)
            jobs[job_id].update(values)
            return jobs[job_id]
        module.create_job, module.update_job = create, update
        module.remove_job = lambda job_id: jobs.pop(job_id, None)
        module.list_jobs = lambda _all: list(jobs.values())
        def run(request):
            with patch.dict(sys.modules, {'cron': types.ModuleType('cron'), 'cron.jobs': module}), patch('sys.stdin', io.StringIO(json.dumps(request))), contextlib.redirect_stdout(io.StringIO()):
                runpy.run_path(str(Path(__file__).resolve().parents[1] / 'data/mail_jobs.py'), run_name='__main__')
        request = dict(action='save', interval=5, dailySchedule='0 8 * * *', timezone='UTC', new=True, daily=True)
        run(request)
        self.assertEqual(len(jobs), 2)
        self.assertTrue(all(j['enabled_toolsets'] == [] for j in jobs.values()))
        request['ids'] = {'new': '1', 'daily': '2'}
        for j in jobs.values(): j['enabled_toolsets'] = ['terminal', 'mcp-hotel_data']
        run(request)
        self.assertTrue(all(j['enabled_toolsets'] == [] for j in jobs.values()))
        for j in jobs.values(): j.pop('enabled_toolsets')
        changes.clear()
        run(dict(action='restrict', ids=request['ids']))
        self.assertEqual(changes, [{'enabled_toolsets': []}, {'enabled_toolsets': []}])
        changes.clear()
        run(dict(action='restrict', ids=request['ids']))
        self.assertEqual(changes, [])
