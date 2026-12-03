import datetime as dt
import importlib.util
import json
from pathlib import Path
import socketserver
import subprocess
import sys
import tempfile
import threading
import re
import os
from unittest.mock import patch
import io
import contextlib
import unittest

spec = importlib.util.spec_from_file_location('mail_check', Path(__file__).resolve().parents[1] / 'data/mail_check.py')
mail = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mail)


class IMAPHandler(socketserver.StreamRequestHandler):
    def handle(self):
        self.wfile.write(b'* OK fake local IMAP\r\n')
        while line := self.rfile.readline():
            self.server.commands.append(line.decode().strip())
            tag, command, *args = line.decode().strip().split(' ')
            command = command.upper()
            if command == 'CAPABILITY':
                self.wfile.write(b'* CAPABILITY IMAP4rev1\r\n')
            elif command == 'EXAMINE':
                self.wfile.write(b'* 2 EXISTS\r\n* OK [UIDVALIDITY 7] stable\r\n')
            elif command == 'UID' and args[0].upper() == 'SEARCH':
                self.wfile.write(b'* SEARCH ' + b' '.join(str(i).encode() for i in self.server.messages) + b'\r\n')
            elif command == 'UID' and args[0].upper() == 'FETCH':
                uid = int(args[1]); raw = self.server.messages[uid]
                date = getattr(self.server, 'dates', {}).get(uid, '03-Dec-2026 12:00:00 +0000')
                if 'BODY.PEEK' not in line.decode():
                    self.wfile.write(f'* 1 FETCH (UID {uid} RFC822.SIZE {len(raw)} INTERNALDATE "{date}")\r\n'.encode())
                    self.wfile.write(tag.encode() + b' OK complete\r\n'); continue
                partial = re.search(r'<0\.(\d+)>', line.decode())
                if partial: raw = raw[:int(partial[1])]
                self.server.body_bytes += len(raw)
                self.wfile.write(f'* 1 FETCH (UID {uid} FLAGS () INTERNALDATE "{date}" BODY[] {{{len(raw)}}}\r\n'.encode() + raw + b')\r\n')
            elif command == 'LOGOUT':
                self.wfile.write(b'* BYE done\r\n' + tag.encode() + b' OK logout\r\n'); return
            self.wfile.write(tag.encode() + b' OK complete\r\n')


class MailTests(unittest.TestCase):
    def setUp(self):
        self.server = socketserver.ThreadingTCPServer(('127.0.0.1',0),IMAPHandler)
        self.server.commands=[]; self.server.messages={}; self.server.body_bytes=0
        self.thread=threading.Thread(target=self.server.serve_forever,daemon=True); self.thread.start()
        self.settings={'host':'127.0.0.1','port':self.server.server_address[1],'user':'fake-user','_testPlain':True}

    def tearDown(self):
        self.server.shutdown();self.server.server_close();self.thread.join()

    def test_only_new_uids_wake_model_and_never_mutate_mail(self):
        # @lat: [[boxu#Tests#Read-only mail gate]]
        state=mail.check(self.settings,'fake-test-password',{},'probe')
        calls=[]
        def tick():
            result=mail.check(self.settings,'fake-test-password',state)
            if result['wakeAgent']: calls.append(result['context']['messages'])
            return result
        self.assertFalse(tick()['wakeAgent']);self.assertEqual(calls,[])
        self.server.messages[1]=b'From: fake@example.invalid\r\nSubject: A\r\n\r\nOnly local fictional mail.'
        self.server.messages[2]=b'From: fake@example.invalid\r\nSubject: B\r\n\r\nDraft only; never send.'
        result=tick();self.assertEqual([m['uid'] for m in calls[-1]],[1,2])
        state.update(validity=result['validity'],lastUid=result['lastUid'])
        self.assertFalse(tick()['wakeAgent']); self.assertEqual(len(calls),1)
        self.server.messages[3]=b'From: fake@example.invalid\r\nSubject: C\r\n\r\nNew local mail.'
        result=tick();self.assertEqual([m['uid'] for m in calls[-1]],[3])
        self.assertTrue(any('EXAMINE' in c for c in self.server.commands))
        fetches=[c for c in self.server.commands if 'BODY' in c]
        self.assertTrue(all('BODY.PEEK[]<' in c for c in fetches))
        self.assertFalse(any(any(word in c for word in (' STORE ', ' EXPUNGE', ' MOVE ', ' COPY ', ' APPEND ')) for c in self.server.commands))
        with self.assertRaisesRegex(ValueError,'identity changed'):
            mail.check(self.settings,'fake-test-password',{'validity':'8'})

    def test_daily_window(self):
        self.server.messages[1]=b'From: fake@example.invalid\r\nSubject: Daily\r\n\r\nLocal daily digest.'
        now=dt.datetime(2026,12,3,14,tzinfo=dt.timezone.utc)
        self.assertTrue(mail.check(self.settings,'fake-test-password',{},'daily',now)['wakeAgent'])
        tomorrow=now+dt.timedelta(days=2)
        self.assertFalse(mail.check(self.settings,'fake-test-password',{},'daily',tomorrow)['wakeAgent'])

    def test_daily_100_old_then_recent_and_unknown_date(self):
        raw=b'From: fake@example.invalid\r\nSubject: safe\r\n\r\nbody'
        self.server.messages={i:raw for i in range(1,102)}
        self.server.dates={i:'02-Dec-2026 00:00:00 +0000' for i in range(1,101)}
        now=dt.datetime(2026,12,3,14,tzinfo=dt.timezone.utc)
        result=mail.check(self.settings,'fake',{},'daily',now)
        self.assertTrue(result['wakeAgent'])
        self.assertEqual([m['uid'] for m in result['context']['messages']],[101])
        self.server.messages={1:raw};self.server.dates={1:'invalid'}
        result=mail.check(self.settings,'fake',{},'daily',now)
        self.assertEqual(result['context']['messages'],[])
        self.assertEqual(result['context']['coverage']['unknownTime'],[1])
        self.assertTrue(result['wakeAgent'])

    def test_daily_limit_wakes_with_explicit_incomplete_coverage(self):
        self.server.messages={i:b'Subject: safe\r\n\r\nbody' for i in range(1,102)}
        result=mail.check(self.settings,'fake',{},'daily',dt.datetime(2026,12,3,14,tzinfo=dt.timezone.utc))
        self.assertTrue(result['wakeAgent'])
        self.assertTrue(result['context']['coverage']['more'])
        self.assertIn('未覆盖全部邮件',result['context']['coverage']['notice'])
        self.assertIn(101,[m['uid'] for m in result['context']['messages']])

    def test_size_header_and_batch_limits_before_download(self):
        self.server.messages={1:b'From: a\r\nSubject: big\r\n\r\n'+b'x'*(3*1024*1024)}
        result=mail.check(self.settings,'fake',{})
        self.assertEqual(self.server.body_bytes,0)
        self.assertTrue(result['context']['messages'][0]['truncated'])
        self.server.messages={i:b'From: '+b'a'*20000+b'\r\nSubject: '+b'x'*20000+b'\r\n\r\n'+b'y'*13000 for i in range(1,101)}
        self.server.body_bytes=0
        result=mail.check(self.settings,'fake',{})
        self.assertLessEqual(self.server.body_bytes,4*1024*1024)
        self.assertTrue(result['wakeAgent'])
        self.assertTrue(result['context']['coverage']['more'])
        for m in result['context']['messages']:
            self.assertLessEqual(len(m.get('subject','')),1000)
            self.assertLessEqual(len(m.get('from','')),1000)
            self.assertLessEqual(len(m['body']),12000)

    def test_pending_never_replayed_for_other_account_or_validity(self):
        with tempfile.TemporaryDirectory() as root:
            home=Path(root); directory=home/'boxu-mail';directory.mkdir()
            settings={**self.settings,'revision':'new-connection','watchIds':{'daily':'job'}}
            (directory/'settings.json').write_text(json.dumps(settings))
            (home/'cron').mkdir()
            (home/'cron/jobs.json').write_text(json.dumps({'jobs':[{'id':'job','last_status':'error'}]}))
            state={'validity':'old-account','account':{'host':'old','port':993,'user':'old','revision':'old'},'pendingAt':'2026-12-01T00:00:00+00:00','pending':{'wakeAgent':True,'lastUid':9,'context':{'messages':[{'body':'R2-OLD-ACCOUNT-PRIVATE-BODY'}]}}}
            (directory/'daily-state.json').write_text(json.dumps(state))
            output=io.StringIO()
            with patch.dict(os.environ,HERMES_HOME=root,BOXU_IMAP_PASSWORD='fake'),contextlib.redirect_stdout(output):
                mail.gate('daily')
            self.assertNotIn('R2-OLD-ACCOUNT-PRIVATE-BODY',output.getvalue())
            saved=json.loads((directory/'daily-state.json').read_text())
            self.assertNotIn('old-account',json.dumps(saved))
            self.assertEqual(saved['validity'],'7')
            state['account']=mail.account(settings)
            (directory/'daily-state.json').write_text(json.dumps(state))
            with patch.dict(os.environ,HERMES_HOME=root,BOXU_IMAP_PASSWORD='fake'),contextlib.redirect_stdout(io.StringIO()):
                with self.assertRaisesRegex(ValueError,'identity changed'):
                    mail.gate('daily')

    def test_oversized_literal_rejected_before_reading_socket(self):
        client=mail.BoundedIMAPSSL.__new__(mail.BoundedIMAPSSL)
        with self.assertRaisesRegex(ValueError,'literal exceeds'):
            client.read(3*1024*1024)



if __name__=='__main__':unittest.main(verbosity=2)
