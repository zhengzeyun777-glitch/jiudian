"""Repeatable local fake-model/IMAP + real Hermes wiring harness. No real credentials.

prepare --work-dir /absolute/path; serve --work-dir ...; cron --work-dir ... --job-id ...
Only the supplied isolated work-dir is written. Electron uses its runtime + userData.
"""
import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import shutil
import signal
import socketserver
import ssl
import subprocess
import sys
import threading

ROOT = Path(__file__).resolve().parents[2]


def bootstrap(work, script, payload=None, home=None):
    repo = work / 'runtime/hermes-agent'
    env = {k: v for k, v in os.environ.items() if not any(s in k for s in ['API_KEY', 'AUTH_TOKEN', 'ACCESS_TOKEN', 'PASSWORD'])}
    env.update(HERMES_HOME=str(work / 'runtime'), SSL_CERT_FILE=str(work / 'imap-cert.pem'))
    env.pop('HERMES_PROFILE', None)
    command = json.loads(subprocess.check_output([str(repo / '.hermes/bin/hermes'), '--print-runtime-command', '--module', 'hermes_cli.main'], env=env, text=True))
    code = 'import sys,runpy\nsys.path.insert(0,' + repr(str(repo)) + ')\nimport hermes_bootstrap\nrunpy.run_path(' + repr(str(script)) + ',run_name="__main__")'
    env['HERMES_HOME'] = str(home or work / 'runtime/profiles/boxu-demo')
    result = subprocess.run([command[0], '-I', '-c', code], input=json.dumps(payload or {}), env=env, text=True, capture_output=True, timeout=120)
    if result.returncode: raise RuntimeError(result.stderr[-3000:])
    return result.stdout, result.stderr


def prepare(work):
    assert work.is_absolute() and not (work / 'runtime').exists(), 'Use a fresh isolated work directory'
    work.mkdir(parents=True, exist_ok=True)
    runtime = work / 'runtime'; runtime.mkdir()
    (runtime / 'hermes-agent').symlink_to(Path.home() / '.hermes/hermes-agent', target_is_directory=True)
    for name in ['installs', 'tools']:
        subprocess.run(['cp', '-cR', str(Path.home() / '.hermes' / name), str(runtime / name)], check=True)
    for f in (runtime / 'installs').rglob('facts.json'):
        f.write_text(f.read_text().replace(str(Path.home() / '.hermes/installs/'), str(runtime / 'installs') + '/'))
    # Install only into the isolated root, never ~/.hermes or its real boxu-demo.
    env = {**os.environ, 'HERMES_HOME': str(runtime)}
    command = json.loads(subprocess.check_output([str(runtime / 'hermes-agent/.hermes/bin/hermes'), '--print-runtime-command', '--module', 'hermes_cli.main'], env=env, text=True))
    subprocess.run([command[0], '-I', str(ROOT / 'boxu/data/install.py'), '--root', str(runtime)], env=env, check=True)
    (runtime / 'config.yaml').write_text('model:\n  provider: auto\ngateway:\n  multiplex_profiles: true\n')
    (runtime / 'active_profile').write_text('boxu-demo\n')
    for home in [runtime, runtime / 'profiles/boxu-demo']:
        (home / '.env').write_text('API_SERVER_KEY=r3-local-only\nCUSTOM_API_KEY=r3-local-only\n'); (home / '.env').chmod(0o600)
        # Keep cold-start catalog discovery local; it is outside these four wiring scenarios.
        (home / 'cache').mkdir(exist_ok=True)
        (home / 'cache/model_catalog.json').write_text(json.dumps({'version':1,'providers':{}}))
    app = work / 'app'; app.mkdir()
    for name in ['src', 'boxu', 'resources']: shutil.copytree(ROOT / name, app / name)
    for name in ['package.json', 'tsconfig.json', 'tsconfig.node.json', 'tsconfig.web.json', 'electron.vite.config.ts']: shutil.copy2(ROOT / name, app / name)
    cfg=app/'electron.vite.config.ts';cfg.write_text(cfg.read_text().replace('renderer: {', 'renderer: {\n    cacheDir: ".vite-r3-cache",', 1))
    (app / 'node_modules').symlink_to(ROOT / 'node_modules', target_is_directory=True)
    subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-keyout',str(work/'imap-key.pem'),'-out',str(work/'imap-cert.pem'),'-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    (work/'imap-key.pem').chmod(0o600);(work/'imap-messages.json').write_text('{}')
    print(json.dumps({'isolatedRoot':str(runtime),'app':str(app),'label':'假模型，验证的是接线，不是分析质量'}))


def serve(work, model_port=0, imap_port=0):
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from fake_model import FakeModel
    from test_mail import IMAPHandler
    ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER);ctx.load_cert_chain(work/'imap-cert.pem',work/'imap-key.pem')
    class IMAP(socketserver.ThreadingTCPServer):
        daemon_threads=True
        allow_reuse_address=True
        def get_request(self):
            sock,addr=super().get_request();self.messages={int(k):v.encode() for k,v in json.loads((work/'imap-messages.json').read_text()).items()}
            return ctx.wrap_socket(sock,server_side=True),addr
    mail=IMAP(('127.0.0.1',imap_port),IMAPHandler);mail.messages={};mail.commands=[];mail.body_bytes=0
    model=FakeModel(work, model_port)
    import importlib
    signal.signal(signal.SIGHUP, lambda *_args: importlib.reload(sys.modules['fake_model']))
    address={'pid':os.getpid(),'host':'127.0.0.1','modelPort':model.server_address[1],'imapPort':mail.server_address[1]}
    (work/'services.json').write_text(json.dumps(address));threading.Thread(target=mail.serve_forever,daemon=True).start()
    signal.signal(signal.SIGTERM,lambda *_args: (_ for _ in ()).throw(KeyboardInterrupt()))
    try:model.serve_forever()
    except KeyboardInterrupt:pass
    finally:
        model.server_close();mail.shutdown();mail.server_close()
        (work/'imap-commands.json').write_text(json.dumps(['LOGIN [redacted]' if ' LOGIN ' in s else s for s in mail.commands],indent=2))


def cron(work, job_id):
    # Run the actual scheduler, with its gates, toolset resolver and session writer.
    script=work/'run-cron.py'
    script.write_text('import json\nfrom cron.jobs import get_job\nfrom cron.scheduler import run_one_job\njob=get_job('+repr(job_id)+')\nassert job\nprint(json.dumps({"processed":run_one_job(job,verbose=True)}))\n')
    out,err=bootstrap(work,script)
    (work/('cron-'+job_id+'.log')).write_text(out+err);print(out)


if __name__ == '__main__':
    parser=argparse.ArgumentParser();parser.add_argument('action',choices=['prepare','serve','cron']);parser.add_argument('--work-dir',type=Path,required=True);parser.add_argument('--job-id');parser.add_argument('--model-port',type=int,default=0);parser.add_argument('--imap-port',type=int,default=0);args=parser.parse_args()
    if args.action=='prepare':prepare(args.work_dir)
    elif args.action=='serve':serve(args.work_dir,args.model_port,args.imap_port)
    else:cron(args.work_dir,args.job_id)
