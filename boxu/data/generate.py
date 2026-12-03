"""Deterministic fictional hotel, no guests or personal information."""
import datetime as dt
import json
from pathlib import Path
import random
import sqlite3


def generate(directory):
    directory = Path(directory)
    directory.mkdir(parents=True, exist_ok=True)
    rng = random.Random(12032026)
    database = directory / 'hotel.sqlite'
    conn = sqlite3.connect(database)
    conn.executescript('''
    CREATE TABLE inventory(day TEXT PRIMARY KEY, available_rooms INTEGER NOT NULL);
    CREATE TABLE channel_sales(day TEXT NOT NULL, channel TEXT NOT NULL, room_nights INTEGER NOT NULL, room_revenue REAL NOT NULL, PRIMARY KEY(day,channel));
    CREATE TABLE labor(day TEXT NOT NULL, department TEXT NOT NULL, hours REAL NOT NULL, cost REAL NOT NULL, PRIMARY KEY(day,department));
    CREATE TABLE reviews(id INTEGER PRIMARY KEY, day TEXT NOT NULL, source TEXT NOT NULL, score REAL NOT NULL, category TEXT NOT NULL, body TEXT NOT NULL, anonymous_return_id TEXT);
    CREATE TABLE complaints(id INTEGER PRIMARY KEY, day TEXT NOT NULL, category TEXT NOT NULL, status TEXT NOT NULL, body TEXT NOT NULL);
    CREATE TABLE competitor_rates(day TEXT NOT NULL, competitor TEXT NOT NULL, price REAL NOT NULL, PRIMARY KEY(day,competitor));
    ''')
    start = dt.date(2026, 6, 6)
    for i in range(180):
        day = start + dt.timedelta(days=i)
        date = day.isoformat()
        available = 120 - rng.randrange(0, 5)
        occupied = round(available * (0.60 + rng.random() * 0.25 + (0.05 if day.weekday() >= 4 else 0)))
        conn.execute('INSERT INTO inventory VALUES (?,?)', (date, available))
        ota = round(occupied * rng.uniform(0.35, 0.55))
        direct = round(occupied * rng.uniform(0.2, 0.3))
        for channel, nights, price in [('OTA', ota, 430), ('Direct', direct, 410), ('Corporate', occupied - ota - direct, 390)]:
            revenue = round(nights * (price + rng.uniform(-30, 50)), 2)
            conn.execute('INSERT INTO channel_sales VALUES (?,?,?,?)', (date, channel, nights, revenue))
        for department, base, rate in [('Rooms', 70, 32), ('Front desk', 40, 38), ('Food and beverage', 55, 35)]:
            hours = round(base + rng.uniform(-8, 12), 1)
            conn.execute('INSERT INTO labor VALUES (?,?,?,?)', (date, department, hours, round(hours * rate, 2)))
        for j in range(rng.randrange(1, 5)):
            category, body = rng.choice([('Cleanliness', '客房整洁，公共区域维护良好。'), ('Service', '入住指引清楚，前台响应及时。'), ('Noise', '夜间走廊声音偏大，建议改善隔音。'), ('Breakfast', '希望早餐增加热食选择。')])
            # Synthetic one-way identifiers; no names, contact details or source identities.
            import hashlib
            anonymous = hashlib.sha256(f'fictional-return-group-{rng.randrange(60)}'.encode()).hexdigest()
            conn.execute('INSERT INTO reviews(day,source,score,category,body,anonymous_return_id) VALUES (?,?,?,?,?,?)', (date, rng.choice(['OTA', 'Direct']), round(rng.uniform(3.0, 5.0), 1), category, body, anonymous))
        if rng.random() < 0.35:
            conn.execute('INSERT INTO complaints(day,category,status,body) VALUES (?,?,?,?)', (date, 'Facilities', rng.choice(['Resolved', 'Pending']), '虚构演示：空调温度调节需检查。'))
        for name, price in [('澄屿旅舍', 399), ('栖湾商旅', 469), ('云汀酒店', 429)]:
            conn.execute('INSERT INTO competitor_rates VALUES (?,?,?)', (date, name, round(price + rng.uniform(-35, 60), 2)))
    conn.commit()
    conn.close()
    config = {
        'hotel': {'id': 'fictional-lanxi', 'name': '澜汐示范酒店', 'timezone': 'Asia/Shanghai', 'currency': 'CNY', 'demo': True},
        'source': {'type': 'sqlite', 'path': 'hotel.sqlite', 'cutoff': (start + dt.timedelta(days=179)).isoformat(), 'maxRows': 200, 'timeoutMs': 1500},
        'tables': [
            {'name': 'inventory', 'description': '每日可售房，扣除维修停用房，不按渠道重复。', 'fields': {'day': 'ISO 营业日期，主键', 'available_rooms': '当日可售房数，间'}},
            {'name': 'channel_sales', 'description': '每日分渠道已售间夜和客房收入；无客人资料。', 'fields': {'day': 'ISO 营业日期', 'channel': 'OTA / Direct / Corporate', 'room_nights': '实际入住间夜', 'room_revenue': '房费收入，元，未扣佣金'}},
            {'name': 'labor', 'description': '按部门汇总的人工工时与成本，不含员工个人信息。', 'fields': {'day': 'ISO 营业日期', 'department': '部门', 'hours': '总工时', 'cost': '总人工成本，元'}},
            {'name': 'reviews', 'description': '虚构评价；匿名编号仅供演示回头客分组，不可反推个人。', 'fields': {'id': '评价序号', 'day': 'ISO 日期', 'source': '评价来源', 'score': '1 到 5 分', 'category': '评价类别', 'body': '虚构评价正文', 'anonymous_return_id': 'SHA-256 匿名分组编号'}},
            {'name': 'complaints', 'description': '虚构客诉摘要，不记录个人或联系方式。', 'fields': {'id': '客诉序号', 'day': 'ISO 日期', 'category': '客诉类别', 'status': 'Pending / Resolved', 'body': '虚构记录正文'}},
            {'name': 'competitor_rates', 'description': '虚构竞品每日挂牌价；不代表真实市场报价。', 'fields': {'day': 'ISO 日期', 'competitor': '虚构酒店名', 'price': '挂牌价，元'}}
        ],
        'completeness': {'inventory': {'dateColumn': 'day'}, 'channel_sales': {'dateColumn': 'day', 'dimension': 'channel', 'expected': ['OTA', 'Direct', 'Corporate']}},
        'accounting': {'revenueUnit': '人民币元', 'revenueBasis': '未扣佣金'},
        'metrics': [],
        'knownGaps': ['全部为固定种子演示数据，不可用于真实经营决策。', '未含税费、佣金、取消订单、餐饮收入及历史预算。', '匿名回头客分组为演示值；不能等同真实复购率。']
    }
    sales = 'channel_sales WHERE day BETWEEN :start AND :end'
    rooms = '(SELECT SUM(available_rooms) FROM inventory WHERE day BETWEEN :start AND :end)'
    definitions = [
        ('occupancy', 'Occupancy', '入住率', '%', 1, f'SELECT 100.0*SUM(room_nights)/NULLIF({rooms},0) FROM {sales}'),
        ('adr', 'Average daily rate', '平均房价', 'CNY', 0, f'SELECT SUM(room_revenue)/NULLIF(SUM(room_nights),0) FROM {sales}'),
        ('revpar', 'RevPAR', '每间可售房收入', 'CNY', 0, f'SELECT SUM(room_revenue)/NULLIF({rooms},0) FROM {sales}'),
        ('revenue', 'Room revenue', '客房收入', 'CNY', 0, f'SELECT SUM(room_revenue) FROM {sales}'),
        ('direct_share', 'Direct share', '直销间夜占比', '%', 1, f"SELECT 100.0*SUM(CASE WHEN channel='Direct' THEN room_nights ELSE 0 END)/NULLIF(SUM(room_nights),0) FROM {sales}")
    ]
    for name, en, zh, unit, decimals, sql in definitions:
        config['metrics'].append({'name': name, 'label': {'en': en, 'zh-CN': zh}, 'unit': unit, 'decimals': decimals, 'sql': sql, 'comparison': 'previous_period', 'requires': ['inventory', 'channel_sales'] if name in ('occupancy', 'revpar') else ['channel_sales']})
    (directory / 'hotel.json').write_text(json.dumps(config, ensure_ascii=False, indent=2) + '\n')
    return config


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('directory')
    generate(parser.parse_args().directory)
