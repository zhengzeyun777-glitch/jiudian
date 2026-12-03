"""Boxu's local data contract. Standard library only, shared by MCP and desktop."""
import argparse
import datetime as dt
import json
import math
from pathlib import Path
import re
import sqlite3
import sys
import time

IDENTIFIER = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")
FUNCTIONS = {'abs', 'round', 'sum', 'total', 'avg', 'count', 'min', 'max', 'coalesce', 'nullif', 'ifnull', 'date', 'datetime', 'strftime', 'julianday', 'lower', 'upper', 'length', 'substr', 'replace', 'iif', 'like'}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def validate_config(value):
    require(isinstance(value, dict), 'config must be an object')
    for key in ('hotel', 'source', 'tables', 'metrics', 'knownGaps', 'completeness', 'accounting'):
        require(key in value, f'config.{key} is required')
    hotel = value['hotel']
    require(isinstance(hotel, dict), 'hotel must be an object')
    for key in ('id', 'name', 'timezone', 'currency'):
        require(isinstance(hotel.get(key), str) and bool(hotel[key].strip()), f'hotel.{key} must be a non-empty string')
    require('demo' not in hotel or type(hotel['demo']) is bool, 'hotel.demo must be boolean')
    from zoneinfo import ZoneInfo
    ZoneInfo(hotel['timezone'])
    source = value['source']
    require(isinstance(source, dict) and source.get('type') == 'sqlite', 'source.type must be sqlite')
    for key in ('path', 'cutoff'):
        require(isinstance(source.get(key), str) and bool(source[key].strip()), f'source.{key} must be a non-empty string')
    dt.date.fromisoformat(source['cutoff'])
    for key, low, high in [('maxRows', 1, 1000), ('timeoutMs', 1, 10000)]:
        require(type(source.get(key)) is int and low <= source[key] <= high, f'source.{key} must be an integer in {low}..{high}')
    require(isinstance(value['tables'], list) and bool(value['tables']), 'tables must be a non-empty array')
    names = set()
    for table in value['tables']:
        require(isinstance(table, dict) and isinstance(table.get('name'), str) and bool(IDENTIFIER.fullmatch(table['name'])), 'table.name must be a SQL identifier')
        require(table['name'] not in names, 'duplicate table name')
        names.add(table['name'])
        require(isinstance(table.get('description'), str) and bool(table['description']), 'table.description is required')
        require(isinstance(table.get('fields'), dict) and bool(table['fields']), 'table.fields must be a non-empty object')
        require(all(isinstance(k, str) and IDENTIFIER.fullmatch(k) and isinstance(v, str) and v for k, v in table['fields'].items()), 'table.fields must map column identifiers to descriptions')
    require(isinstance(value['metrics'], list) and 4 <= len(value['metrics']) <= 6, 'metrics must contain 4 to 6 definitions')
    require(isinstance(value['completeness'], dict) and bool(value['completeness']), 'completeness is required')
    tables = {t['name']: t for t in value['tables']}
    for name, rule in value['completeness'].items():
        require(name in tables and isinstance(rule, dict) and rule.get('dateColumn') in tables[name]['fields'], 'invalid completeness date column')
        if 'dimension' in rule:
            require(rule['dimension'] in tables[name]['fields'] and isinstance(rule.get('expected'), list) and bool(rule['expected']) and all(isinstance(x, str) and x for x in rule['expected']), 'invalid expected dimension')
    require(isinstance(value['accounting'], dict) and all(isinstance(value['accounting'].get(k), str) and value['accounting'][k] for k in ('revenueUnit', 'revenueBasis')), 'accounting requires revenueUnit and revenueBasis')
    names = set()
    for metric in value['metrics']:
        require(isinstance(metric, dict), 'metric must be an object')
        for key in ('name', 'unit', 'sql', 'comparison'):
            require(isinstance(metric.get(key), str) and bool(metric[key].strip()), f'metric.{key} must be a non-empty string')
        require(metric['name'] not in names, 'duplicate metric name')
        names.add(metric['name'])
        require(isinstance(metric.get('requires'), list) and bool(metric['requires']) and set(metric['requires']) <= set(value['completeness']), 'metric.requires must name completeness rules')
        require(metric['comparison'] == 'previous_period', 'metric.comparison must be previous_period')
        require(isinstance(metric.get('label'), dict) and all(isinstance(metric['label'].get(k), str) and metric['label'][k] for k in ('en', 'zh-CN')), 'metric.label requires en and zh-CN')
        require(type(metric.get('decimals')) is int and 0 <= metric['decimals'] <= 2, 'metric.decimals must be 0..2')
    require(isinstance(value['knownGaps'], list) and all(isinstance(v, str) for v in value['knownGaps']), 'knownGaps must be an array of strings')
    return value


class HotelData:
    def __init__(self, config_path):
        self.config_path = Path(config_path).resolve()
        self.config = validate_config(json.loads(self.config_path.read_text()))
        self.db_path = (self.config_path.parent / self.config['source']['path']).resolve()

    def connect(self):
        conn = sqlite3.connect(self.db_path.as_uri() + '?mode=ro', uri=True, timeout=1)
        conn.enable_load_extension(False)
        conn.execute('PRAGMA query_only=ON')
        conn.execute('PRAGMA trusted_schema=OFF')
        conn.setlimit(sqlite3.SQLITE_LIMIT_LENGTH, 1024 * 1024)
        conn.setlimit(sqlite3.SQLITE_LIMIT_SQL_LENGTH, 16000)
        conn.set_authorizer(self.authorize)
        return conn

    @staticmethod
    def authorize(action, a, b, _db, _trigger):
        if action in (sqlite3.SQLITE_SELECT, sqlite3.SQLITE_READ, sqlite3.SQLITE_RECURSIVE):
            return sqlite3.SQLITE_OK
        if action == sqlite3.SQLITE_FUNCTION and (b or '').lower() in FUNCTIONS:
            return sqlite3.SQLITE_OK
        return sqlite3.SQLITE_DENY

    def query(self, sql, params=None):
        require(isinstance(sql, str) and bool(sql.strip()), 'sql must be non-empty')
        require(len(sql) <= 16000, 'SQL too long')
        require(params is None or isinstance(params, dict), 'params must be an object')
        conn = self.connect()
        deadline = time.monotonic() + self.config['source']['timeoutMs'] / 1000
        conn.set_progress_handler(lambda: int(time.monotonic() >= deadline), 100)
        conn.set_authorizer(self.authorize)
        try:
            # sqlite3.execute itself rejects multiple statements, including comment tricks.
            cursor = conn.execute(sql, params or {})
            require(cursor.description is not None, 'only result queries are allowed')
            rows = cursor.fetchmany(self.config['source']['maxRows'] + 1)
            require(len(rows) <= self.config['source']['maxRows'], 'row limit exceeded; add LIMIT or aggregate')
            result = {'columns': [c[0] for c in cursor.description], 'rows': rows}
            require(len(json.dumps(result)) <= 1024 * 1024, 'result exceeds 1 MiB')
            return result
        finally:
            conn.close()

    def schema(self, table):
        require(table in {t['name'] for t in self.config['tables']}, 'unknown table')
        conn = self.connect()
        try:
            conn.set_authorizer(lambda action, a, b, db, trigger: sqlite3.SQLITE_OK if action == sqlite3.SQLITE_PRAGMA and a == 'table_info' and b == table else self.authorize(action, a, b, db, trigger))
            return [{'name': r[1], 'type': r[2], 'notNull': bool(r[3])} for r in conn.execute(f'PRAGMA table_info("{table}")')]
        finally:
            conn.close()

    def completeness(self, definition, start, end):
        count = (dt.date.fromisoformat(end) - dt.date.fromisoformat(start)).days + 1
        issues = []
        for table in definition['requires']:
            rule = self.config['completeness'][table]
            date = rule['dateColumn']
            dimensions = rule.get('expected', [None])
            for dimension in dimensions:
                where = f' AND "{rule["dimension"]}"=:dimension' if dimension is not None else ''
                result = self.query(f'SELECT COUNT(DISTINCT "{date}") FROM "{table}" WHERE "{date}" BETWEEN :start AND :end{where}', {'start': start, 'end': end, 'dimension': dimension})
                actual = result['rows'][0][0]
                if actual != count:
                    issues.append(f'{table}' + (f'/{dimension}' if dimension else '') + f': 缺少营业日记录，需 {count} 天、实到 {actual} 天 ({start} – {end})')
        return '; '.join(issues) or None

    def metric(self, name, start, end):
        require(isinstance(start, str) and isinstance(end, str), 'start and end must be ISO dates')
        require(dt.date.fromisoformat(start) <= dt.date.fromisoformat(end), 'start must be <= end')
        definition = next((m for m in self.config['metrics'] if m['name'] == name), None)
        require(definition is not None, 'unknown metric')
        if self.completeness(definition, start, end):
            return None
        result = self.query(definition['sql'], {'start': start, 'end': end})
        require(len(result['rows']) == 1 and len(result['columns']) == 1, 'metric SQL must return one scalar')
        value = result['rows'][0][0]
        require(value is None or (type(value) in (int, float) and math.isfinite(value)), 'metric must be numeric or NULL')
        return value

    def metric_reason(self, definition, start, end):
        missing = self.completeness(definition, start, end)
        if missing:
            return missing
        if self.metric(definition['name'], start, end) is not None:
            return None
        if definition['name'] in ('occupancy', 'revpar'):
            return '当日无可售房，指标不适用。' if start == end else '期间无可售房，指标不适用。'
        if definition['name'] in ('adr', 'direct_share'):
            return '当期无售出间夜，指标不适用。'
        return '源数据齐全，但指标无定义，请核对计算口径。'

    def snapshot(self):
        cutoff = self.config['source']['cutoff']
        previous = (dt.date.fromisoformat(cutoff) - dt.timedelta(days=7)).isoformat()
        # Verify the configured tables/columns exist before claiming ready.
        for table in self.config['tables']:
            actual = {f['name'] for f in self.schema(table['name'])}
            require(set(table['fields']) <= actual, f"schema mismatch: {table['name']}")
        metrics = []
        for m in self.config['metrics']:
            value = self.metric(m['name'], cutoff, cutoff)
            prior = self.metric(m['name'], previous, previous)
            series = []
            for offset in range(6, -1, -1):
                day = (dt.date.fromisoformat(cutoff) - dt.timedelta(days=offset)).isoformat()
                series.append(self.metric(m['name'], day, day))
            metrics.append({**m, 'value': value, 'previous': prior, 'series': series, 'reason': self.metric_reason(m, cutoff, cutoff), 'previousReason': self.metric_reason(m, previous, previous), 'complete': not any(self.completeness(m, (dt.date.fromisoformat(cutoff) - dt.timedelta(days=offset)).isoformat(), (dt.date.fromisoformat(cutoff) - dt.timedelta(days=offset)).isoformat()) for offset in range(8))})
        return {'status': 'ready' if all(m['complete'] for m in metrics) else 'incomplete', 'hotel': self.config['hotel'], 'cutoff': cutoff, 'sourceType': 'sqlite', 'tables': self.config['tables'], 'metrics': metrics, 'knownGaps': self.config['knownGaps']}

    def handbook(self):
        c = self.config
        lines = [f"# {c['hotel']['name']} — 数据说明书", '', f"数据截止：{c['source']['cutoff']}。时区：{c['hotel']['timezone']}。币种：{c['hotel']['currency']}。" + ("演示数据均为虚构，不含个人信息。" if c['hotel'].get('demo') else "仅接入经过授权与去身份化处理的经营数据。"), '', f"日期为营业日；收入使用{c['accounting']['revenueUnit']}，{c['accounting']['revenueBasis']}。入住率按可售房加权；ADR 按售出间夜加权。缺失数据为 NULL，不能按零解释。停业日仍须记录 inventory.available_rooms=0，并为所有预期渠道记录 room_nights=0、room_revenue=0；渠道零销量也必须显式记录零行，缺行始终表示缺数。零分母指标保持 NULL，并说明无可售房或无售出间夜。", '', '## 数据表', '通过 hotel_data 的 list_tables / describe_table / query / get_metric 访问；只读、单语句、有行数和时间上限。']
        for t in c['tables']:
            lines += ['', f"### {t['name']}", t['description']]
            lines += [f'- `{k}`：{v}' for k, v in t['fields'].items()]
        lines += ['', '## 指标', 'SQL 的 :start 和 :end 为包含边界的 ISO 营业日期。默认比较为紧邻的同长度前一周期；驾驶舱展示截止日与七天前同日。上周指截止日期前的完整周一至周日，前一周再向前七天。']
        for m in c['metrics']:
            lines += ['', f"### {m['name']} — {m['label']['zh-CN']}", f"单位：{m['unit']}；默认比较：{m['comparison']}。", '```sql', m['sql'], '```']
        lines += ['', '## 已知缺口', *[f'- {g}' for g in c['knownGaps']]]
        return '\n'.join(lines) + '\n'


TOOLS = [
    ('get_context', 'Read current cutoff, accounting basis and completeness rules before every analysis.', {}),
    ('list_tables', 'List configured hotel tables and field descriptions.', {}),
    ('describe_table', 'Read the schema of a configured table.', {'table': {'type': 'string'}}),
    ('query', 'Run one read-only SQLite SELECT. Bounded rows/time; no paths or ATTACH.', {'sql': {'type': 'string'}}),
    ('get_metric', 'Calculate a named metric over inclusive ISO business dates.', {'name': {'type': 'string'}, 'start': {'type': 'string'}, 'end': {'type': 'string'}}),
]


def call_tool(data, name, args):
    definition = next((t for t in TOOLS if t[0] == name), None)
    require(definition is not None, 'unknown tool')
    require(isinstance(args, dict) and set(args) == set(definition[2]), 'unexpected or missing tool arguments; paths are not accepted')
    if name == 'get_context':
        return {k: data.config[k] for k in ('hotel', 'source', 'accounting', 'completeness', 'knownGaps')}
    if name == 'list_tables':
        return data.config['tables']
    if name == 'describe_table':
        return data.schema(args['table'])
    if name == 'query':
        return data.query(args['sql'])
    return {'name': args['name'], 'start': args['start'], 'end': args['end'], 'value': data.metric(**args), 'reason': data.metric_reason(next(m for m in data.config['metrics'] if m['name'] == args['name']), args['start'], args['end'])}


def serve(data):
    # MCP stdio uses one JSON-RPC message per line; stdout contains protocol only.
    for line in sys.stdin:
        if len(line) > 65536:
            raise ValueError('MCP request exceeds 64 KiB')
        request = json.loads(line)
        if 'id' not in request:
            continue
        try:
            method = request['method']
            if method == 'initialize':
                result = {'protocolVersion': request.get('params', {}).get('protocolVersion', '2024-11-05'), 'capabilities': {'tools': {}}, 'serverInfo': {'name': 'boxu-hotel-data', 'version': '1.0.0'}}
            elif method == 'ping':
                result = {}
            elif method == 'tools/list':
                result = {'tools': [{'name': n, 'description': desc, 'inputSchema': {'type': 'object', 'properties': props, 'required': list(props), 'additionalProperties': False}, 'annotations': {'readOnlyHint': True, 'destructiveHint': False, 'openWorldHint': False}} for n, desc, props in TOOLS]}
            elif method == 'tools/call':
                data = HotelData(data.config_path)
                params = request['params']
                try:
                    output = call_tool(data, params['name'], params.get('arguments', {}))
                    result = {'content': [{'type': 'text', 'text': json.dumps(output, ensure_ascii=False)}], 'isError': False}
                except (ValueError, sqlite3.Error, TypeError, KeyError) as error:
                    result = {'content': [{'type': 'text', 'text': str(error)}], 'isError': True}
            else:
                print(json.dumps({'jsonrpc': '2.0', 'id': request['id'], 'error': {'code': -32601, 'message': 'Method not found'}}), flush=True)
                continue
            response = {'jsonrpc': '2.0', 'id': request['id'], 'result': result}
        except (ValueError, TypeError, KeyError) as error:
            response = {'jsonrpc': '2.0', 'id': request['id'], 'error': {'code': -32602, 'message': str(error)}}
        print(json.dumps(response, ensure_ascii=False), flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--config', required=True)
    parser.add_argument('--snapshot', action='store_true')
    parser.add_argument('--refresh', action='store_true')
    options = parser.parse_args()
    data = HotelData(options.config)
    if options.refresh:
        for table, rule in data.config['completeness'].items():
            latest = data.query(f'SELECT MAX("{rule["dateColumn"]}") FROM "{table}"')['rows'][0][0]
            require(latest == data.config['source']['cutoff'], f'cutoff differs from latest business day in {table}; update source.cutoff first')
        snapshot = data.snapshot()
        require(snapshot['status'] == 'ready', 'cannot refresh: database is incomplete at configured cutoff/comparison dates')
        soul = data.config_path.parent.parent / 'SOUL.md'
        require('hotel_data.get_context' in soul.read_text(), 'SOUL must require live get_context, not an embedded handbook')
        handbook = data.handbook()
        target = data.config_path.with_name('DATA.md')
        target.write_text(handbook)
        require(target.read_text() == handbook, 'handbook mismatch')
        print(json.dumps({'refreshed': True, 'cutoff': data.config['source']['cutoff'], 'database': 'complete', 'config': 'valid', 'handbook': 'current', 'persona': 'live-context'}))
    elif options.snapshot:
        print(json.dumps(data.snapshot(), ensure_ascii=False))
    else:
        serve(data)
