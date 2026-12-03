"""Read-only IMAP pre-check. No inference or outbound-mail capability."""
import datetime as dt
import email
from email import policy
import imaplib
import json
import os
import ssl
import re
import time
from pathlib import Path
import sys


MAX_MESSAGE = 2 * 1024 * 1024
MAX_FETCH = 64 * 1024
MAX_BATCH = 4 * 1024 * 1024
MAX_MESSAGES = 100


class MailBudgetError(ValueError):
    pass


class BoundedResponse:
    received_bytes = 0

    def counted(self, data):
        self.received_bytes += len(data)
        if self.received_bytes > MAX_BATCH:
            raise MailBudgetError('Mailbox batch exceeds byte budget')
        return data

    # Reject oversized literals before imaplib allocates their announced length.
    def read(self, size):
        if size > MAX_FETCH:
            raise MailBudgetError('IMAP literal exceeds read budget')
        return self.counted(super().read(size))

    def readline(self):
        line = super().readline()
        if len(line) > MAX_FETCH:
            raise MailBudgetError('IMAP response line exceeds budget')
        return self.counted(line)


class BoundedIMAP(BoundedResponse, imaplib.IMAP4):
    pass


class BoundedIMAPSSL(BoundedResponse, imaplib.IMAP4_SSL):
    pass


def account(settings):
    return {key: settings.get(key) for key in ('host', 'port', 'user', 'revision')}


def mailbox(settings, password):
    if settings.get('_testPlain') and settings['host'] in ('127.0.0.1', 'localhost'):
        client = BoundedIMAP(settings['host'], settings['port'], timeout=15)
    else:
        client = BoundedIMAPSSL(settings['host'], settings.get('port', 993), ssl_context=ssl.create_default_context(), timeout=15)
    try:
        client.login(settings['user'], password)
        status, _ = client.select('INBOX', readonly=True)
        if status != 'OK':
            raise ValueError('INBOX unavailable')
        return client
    except Exception:
        client.logout()
        raise


def check(settings, password, state, mode='new', now=None):
    now = now or dt.datetime.now(dt.timezone.utc)
    client = mailbox(settings, password)
    try:
        validity = client.response('UIDVALIDITY')[1][0].decode()
        if state.get('validity') and state['validity'] != validity:
            raise ValueError('Mailbox identity changed; reconnect before processing')
        status, result = client.uid('SEARCH', None, 'ALL' if mode == 'probe' else ('UID ' + str(state.get('lastUid', 0) + 1) + ':*') if mode == 'new' else 'SINCE ' + (now - dt.timedelta(days=2)).strftime('%d-%b-%Y'))
        if status != 'OK':
            raise ValueError('Cannot list mail')
        uids = [int(uid) for uid in result[0].split()]
        if mode == 'probe':
            return {'validity': validity, 'lastUid': max(uids, default=0)}
        if mode == 'new':
            uids = [uid for uid in uids if uid > state.get('lastUid', 0)]
        messages = []
        unknown = []
        downloaded = 0
        more = len(uids) > MAX_MESSAGES
        selected = sorted(uids, reverse=mode == 'daily')[:MAX_MESSAGES]
        for uid in selected:
            status, metadata = client.uid('FETCH', str(uid), '(UID RFC822.SIZE INTERNALDATE)')
            if status != 'OK':
                raise ValueError('Cannot read mail metadata')
            info = b' '.join(item for item in metadata if isinstance(item, bytes))
            size = re.search(rb'RFC822.SIZE (\d+)', info)
            if not size:
                raise ValueError('Missing message size')
            internal = imaplib.Internaldate2tuple(info)
            if mode == 'daily':
                if not internal:
                    unknown.append(uid)
                    continue
                if not (now - dt.timedelta(hours=24)).timestamp() <= time.mktime(internal) <= now.timestamp():
                    continue
            if int(size[1]) > MAX_MESSAGE:
                messages.append({'uid': uid, 'body': '[Message exceeds 2 MiB; skipped before download]', 'truncated': True})
                continue
            budget = min(int(size[1]), MAX_FETCH)
            if client.received_bytes + budget + MAX_FETCH > MAX_BATCH:
                more = True
                break
            # EXAMINE + bounded PEEK avoids changing Seen and bounds each literal.
            status, result = client.uid('FETCH', str(uid), f'(UID BODY.PEEK[]<0.{budget}>)')
            if status != 'OK':
                raise ValueError('Cannot read mail')
            item = next((item for item in result if isinstance(item, tuple)), None)
            if not item or len(item[1]) > budget:
                raise ValueError('Incomplete or oversized mail response')
            raw = item[1]
            downloaded += len(raw)
            message = email.message_from_bytes(raw, policy=policy.default)
            part = message.get_body(preferencelist=('plain', 'html')) if message.is_multipart() else message
            body = str(part.get_content()) if part else ''
            fields = {key: str(message.get(header, '')) for key, header in [('from', 'From'), ('subject', 'Subject'), ('date', 'Date')]}
            truncated = int(size[1]) > len(raw) or len(body) > 12000 or any(len(v) > 1000 for v in fields.values())
            messages.append({'uid': uid, **{key: value[:1000] for key, value in fields.items()}, 'body': body[:12000], 'truncated': truncated})
        notice = '未覆盖全部邮件：已达到数量或字节上限，请分批检查。' if more else ''
        if unknown:
            notice += ' 时间未知：日期畸形的邮件未计入过去24小时，需另行检查。'
        coverage = {'returned': len(messages), 'limit': MAX_MESSAGES, 'more': more, 'unknownTime': unknown, 'downloadedBytes': downloaded, 'notice': notice}
        return {'wakeAgent': bool(messages) or bool(notice), 'context': {'source': 'email', 'mode': mode, 'messages': messages, 'coverage': coverage}, 'validity': validity, 'lastUid': max([m['uid'] for m in messages], default=state.get('lastUid', 0))}
    finally:
        client.logout()


def gate(mode):
    home = Path(os.environ['HERMES_HOME'])
    directory = home / 'boxu-mail'
    settings = json.loads((directory / 'settings.json').read_text())
    state_path = directory / (mode + '-state.json')
    state = json.loads(state_path.read_text()) if state_path.exists() else {}
    if state.get('account') != account(settings):
        state = {'account': account(settings)}
    # Validate both connection generation and live UIDVALIDITY before replaying raw mail.
    if state.get('pending'):
        client = mailbox(settings, os.environ['BOXU_IMAP_PASSWORD'])
        try:
            validity = client.response('UIDVALIDITY')[1][0].decode()
            if validity != state.get('validity'):
                raise ValueError('Mailbox identity changed; reconnect before processing')
        finally:
            client.logout()
        jobs = json.loads((home / 'cron/jobs.json').read_text())['jobs']
        job = next((j for j in jobs if j['id'] == settings['watchIds'][mode]), {})
        if job.get('last_status') == 'ok' and job.get('last_run_at') and dt.datetime.fromisoformat(job['last_run_at']) > dt.datetime.fromisoformat(state['pendingAt']):
            state.update(lastUid=state.pop('pending')['lastUid'])
            state.pop('pendingAt', None)
        else:
            print(json.dumps(state['pending'], ensure_ascii=False))
            return
    result = check(settings, os.environ['BOXU_IMAP_PASSWORD'], state, mode)
    state['validity'] = result['validity']
    if result['wakeAgent']:
        state['pending'] = result
        state['pendingAt'] = dt.datetime.now(dt.timezone.utc).isoformat()
    state_path.write_text(json.dumps(state))
    os.chmod(state_path, 0o600)
    print(json.dumps(result, ensure_ascii=False))


if __name__ == '__main__':
    try:
        if len(sys.argv) > 1:
            gate(sys.argv[1])
        else:
            request = json.load(sys.stdin)
            print(json.dumps(check(request['settings'], request['password'], request.get('state', {}), request.get('mode', 'probe'))))
    except MailBudgetError:
        print('Mailbox response exceeded the size or batch byte budget; mail was not fully covered.', file=sys.stderr)
        sys.exit(1)
    except Exception:
        # Server exceptions may quote LOGIN arguments. Never forward them to logs/UI.
        print('Mailbox check failed; verify server, credentials and mailbox identity.', file=sys.stderr)
        sys.exit(1)
