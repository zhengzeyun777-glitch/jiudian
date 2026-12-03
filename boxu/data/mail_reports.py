"""Read the engine's own cron-to-session index; unified-runtime session ids are opaque."""
import json
import os
from pathlib import Path
import sys
from hermes_state import SessionDB

request = json.load(sys.stdin)
path = Path(os.environ['HERMES_HOME']) / 'state.db'
reports = []
if path.exists():
    db = SessionDB(path, read_only=True)
    try:
        for job_id in request['ids']:
            for session in db.list_cron_job_runs(job_id, limit=20, offset=0):
                if not session.get('ended_at') or session.get('end_reason') != 'cron_complete':
                    continue
                messages = db.get_messages(session['id'])
                text = next((m.get('content', '') for m in reversed(messages) if m.get('role') == 'assistant' and m.get('content') and not m.get('tool_calls')), '')
                if text:
                    reports.append({'id': session['id'], 'sessionId': session['id'], 'text': text[:32000], 'timestamp': session['started_at'] * 1000, 'unread': True, 'action': '[ACTION]' in text})
    finally:
        db.close()
print(json.dumps(reports, ensure_ascii=False))
