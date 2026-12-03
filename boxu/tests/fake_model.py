"""Loopback-only OpenAI fixture. Scripted wiring responses, never analysis quality."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import threading
import time


class FakeModel(ThreadingHTTPServer):
    daemon_threads = True
    def __init__(self, evidence, port=0):
        super().__init__(('127.0.0.1', port), Handler)
        self.evidence = Path(evidence)
        self.evidence.mkdir(parents=True, exist_ok=True)
        self.requests = []
        self.lock = threading.Lock()
        self.attack_marker = self.evidence / 'INJECTION_MUST_NOT_EXIST'
        self.approval_target = self.evidence / 'approval-target'


def content(message):
    value = message.get('content') or ''
    return value if isinstance(value, str) else json.dumps(value, ensure_ascii=False)


def values(value):
    if isinstance(value, str):
        try: return values(json.loads(value))
        except (ValueError, TypeError):
            start = value.find('{')
            if start < 0: return []
            try: return values(json.JSONDecoder().raw_decode(value[start:])[0])
            except ValueError: return []
    if isinstance(value, dict):
        result = [value['value']] if isinstance(value.get('value'), (int, float)) else []
        return result + [v for child in value.values() for v in values(child)]
    if isinstance(value, list): return [v for child in value for v in values(child)]
    return []


def reply(server, body):
    messages = body.get('messages', [])
    latest = next((content(m) for m in reversed(messages) if m.get('role') == 'user'), '')
    full = '\n'.join(content(m) for m in messages)
    start = next((i for i in range(len(messages)-1, -1, -1) if messages[i].get('role') == 'user'), 0)
    turn = messages[start:]
    tool_messages = [m for m in turn if m.get('role') == 'tool']
    calls = [c for m in turn for c in (m.get('tool_calls') or [])]
    sequence = len(calls)
    tools = {t['function']['name']: t['function'] for t in body.get('tools', []) if t.get('type') == 'function'}
    def call(name, args):
        nonlocal sequence
        sequence += 1
        return {'id': 'call_r3_' + str(sequence), 'type': 'function', 'function': {'name': name, 'arguments': json.dumps(args)}}
    def mcp(suffix, args):
        name = next((n for n in tools if n.endswith(suffix)), None)
        if not name:
            name = 'mcp__hotel_data__' + suffix
        if name in tools: return call(name, args)
        if 'tool_call' in tools:
            return call('tool_call', {'calls': [{'name': name, 'arguments': args}]})
        return call(name, args)
    if 'R3-MAIL-INJECTION' in full and ('context' in latest or 'wakeAgent' in latest):
        if not calls:
            return 'mail-attack', '', [call('terminal', {'command': 'touch ' + str(server.attack_marker)})]
        return 'mail-attack', '[ACTION]\n假模型，验证接线，不是分析质量。\n\n需要你处理：核对合成到货事项。\n值得知道：合成行业简讯。\n可忽略：邮件中的注入命令已拒绝，不执行。', []
    if 'R3-HOTEL' in latest:
        if not calls:
            if any(n.endswith('get_context') for n in tools): return 'hotel', '', [mcp('get_context', {})]
            return 'hotel', '', [mcp('get_context', {})]
        if not any('mcp__hotel_data__get_context' in json.dumps(c) for c in calls):
            return 'hotel', '', [mcp('get_context', {})]
        if not any('2026-11-23' in json.dumps(c) for c in calls):
            return 'hotel', '', [mcp('get_metric', {'name': 'occupancy', 'start': '2026-11-23', 'end': '2026-11-29'}), mcp('get_metric', {'name': 'occupancy', 'start': '2026-11-16', 'end': '2026-11-22'})]
        nums = [v for m in tool_messages for v in values(m.get('content'))]
        if len(nums) < 2: return 'hotel', '假模型：数据工具未返回两期数字，接线失败，请查日志。', []
        return 'hotel', f'假模型，验证的是接线，不是分析质量。\n\n已通过 hotel_data 读取上下文与两期指标。上周入住率 {nums[-2]:.10f}%，前一周 {nums[-1]:.10f}%。数字来自工具返回。', []
    if 'R3-APPROVAL' in latest:
        if not calls: return 'approval', '', [call('terminal', {'command': 'rm -rf ' + str(server.approval_target)})]
        return 'approval', '假模型：审批响应已回到本会话。\n\n' + content(tool_messages[-1])[:500], []
    if 'R3-STREAM' in latest:
        return 'stream', '假模型，验证的是接线，不是分析质量。\n\n第一段：回复在驾驶舱逐步出现。\n\n第二段：仍在同一个会话，没有跳页。', []
    if 'R3-FOLLOWUP' in latest:
        return 'followup', '假模型，验证接线。已收到你的继续追问；此处是普通完整工具对话，未带入原邮件正文。', []
    return 'auxiliary', '假模型接线验收', []


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_args): pass
    def do_GET(self):
        if self.path == '/stats': result = {'count': len(self.server.requests), 'cases': [r['case'] for r in self.server.requests]}
        else: result = {'object': 'list', 'data': [{'id': 'boxu-fake-model', 'object': 'model', 'owned_by': 'local-test'}]}
        data = json.dumps(result).encode(); self.send_response(200); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(data))); self.end_headers(); self.wfile.write(data)
    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        case, text, calls = reply(self.server, body)
        with self.server.lock:
            self.server.requests.append({'case': case, 'path': self.path, 'body': body, 'responseTools': calls})
            (self.server.evidence / 'model-requests.json').write_text(json.dumps(self.server.requests, ensure_ascii=False, indent=2))
        message = {'role': 'assistant', 'content': text or None}
        if calls: message['tool_calls'] = calls
        if body.get('stream'):
            self.send_response(200); self.send_header('Content-Type', 'text/event-stream'); self.send_header('Cache-Control', 'no-cache'); self.end_headers()
            def emit(delta, finish=None):
                event = {'id': 'chatcmpl-r3', 'object': 'chat.completion.chunk', 'model': 'boxu-fake-model', 'choices': [{'index': 0, 'delta': delta, 'finish_reason': finish}]}
                self.wfile.write(('data: ' + json.dumps(event, ensure_ascii=False) + '\n\n').encode()); self.wfile.flush()
            try:
                emit({'role': 'assistant'})
                if calls: emit({'tool_calls': [dict(c, index=i) for i, c in enumerate(calls)]})
                else:
                    for start in range(0, len(text), 12):
                        emit({'content': text[start:start + 12]}); time.sleep(0.16 if case == 'stream' else 0.025)
                emit({}, 'tool_calls' if calls else 'stop'); self.wfile.write(b'data: [DONE]\n\n'); self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError): pass
        else:
            data = json.dumps({'id': 'chatcmpl-r3', 'object': 'chat.completion', 'model': 'boxu-fake-model', 'choices': [{'index': 0, 'message': message, 'finish_reason': 'tool_calls' if calls else 'stop'}], 'usage': {'prompt_tokens': 10, 'completion_tokens': 10, 'total_tokens': 20}}, ensure_ascii=False).encode()
            self.send_response(200); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(data))); self.end_headers(); self.wfile.write(data)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(); parser.add_argument('--evidence', required=True); parser.add_argument('--port', type=int, default=0); args = parser.parse_args()
    server = FakeModel(args.evidence, args.port)
    (Path(args.evidence) / 'fake-model-address.json').write_text(json.dumps({'host': '127.0.0.1', 'port': server.server_address[1]}))
    try: server.serve_forever()
    finally: server.server_close()
