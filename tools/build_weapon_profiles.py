"""Rebuild fire-profiles.js and weapon CSVs from the adjacent Unity project.
Run with Python 3.10+. Stage HTML supplies the display order and route identifiers.
Keep groups keyed by stage and row, since several rows may reference the same prefab.
"""
import pathlib, re, json, csv, collections
root = pathlib.Path(__file__).resolve().parents[1]

def read(p):
    return p.read_text('utf-8-sig')

def rows(p):
    return list(csv.DictReader(read(p).splitlines()))

def data(n):
    s = read(next(root.glob('Stage' + n + '/*.html')))

    def obj(k):
        return json.JSONDecoder().raw_decode(s.split(k, 1)[1])[0]
    if 'id="data"' in s:
        a = json.loads(re.search('<script[^>]*id="data"[^>]*>(.*?)</script>', s, re.S)[1])
        return (a['w'], a['g'])
    if n == '05':
        return ([], obj('const P='))
    return (obj('const W='), obj('const P=' if n in ('01', '02', '03', '04') else 'const G=' if 'const G=' in s else ',G='))
stages = [p.name[5:] for p in sorted(root.glob('Stage*')) if p.is_dir()]
A = root.parent / 'SkyForceUnityProject/Assets/_Game'
pre = {p.stem: p for p in A.rglob('*.prefab')}

def guid(p):
    return re.search('guid: (\\w+)', read(p))[1]
weapons = {guid(p.with_suffix('.prefab.meta')): p.stem for p in pre.values() if 'Weapon' in p.stem}
scripts = {guid(p): p.name[:-8] for p in (A / 'Scripts/Gameplay').rglob('*.cs.meta')}

def field(b, k, default=''):
    m = re.search('^ +' + k + ': (.*)', b, re.M)
    return m[1] if m else default

def script(b):
    m = re.search('m_Script: .*?guid: (\\w+)', b)
    return scripts.get(m[1], '?') if m else ''

def src(n):
    w, g = data(n)
    if n in ('01', '02', '03', '04'):
        for d, r in zip(w, rows(next(root.glob('Stage' + n + '/*waves.csv')))):
            d['e'] = pathlib.Path(r['预制体']).stem
    return (w, g)
catalog = {}
configs = {}
boss = {list(r.values())[2][:2]: r['配置'] for r in rows(root / 'Boss/phases.csv') if list(r.values())[1] == '关底'}
mult = {r['关卡代码']: float(r['初始敌弹基础系数']) for r in rows(root / 'stage-summary.csv')}

def num(b, k, f=0):
    return float(field(b, k) or f)

def profile(name):
    if name in catalog:
        return catalog[name]
    raw = read(pre[name])
    b = next((x for x in raw.split('--- !u!') if '_BulletSpeed:' in x))
    k = re.search('fileID: (\\d+)', field(b, '_BulletPrefab'))[1]
    bullet = next((x for x in raw.split('--- !u!') if x.startswith('114 &' + k + '\n')), '')
    sc = script(b).replace('Weapon_Hostile', '')
    typ = 'beam' if sc in ['Laser', 'Flamer', 'Bicz'] else 'rocket' if script(bullet).startswith('BulletMissile') or 'Missile' in name or name.endswith('_EMP') else 'shot'
    if 'Dummy' in name:
        typ = 'dummy'
    if 'Cannon' in name or ('Missile' not in name and num(bullet, 'trackingTime') == 0 and (typ == 'rocket')):
        typ = 'shot'
    q = dict(
        type=typ,
        script=sc,
        body=script(bullet),
        v=num(b, '_BulletSpeed'),
        count=2 if sc == 'Missile2' else num(b, '_Bullets', 1),
        rounds=max(1, num(b, '_Rounds', 1)),
        gap=num(b, '_FireDeltaTime'),
        spin=num(b, '_FireDeltaAngle'),
        spread=num(b, '_Spread'),
        sweep=num(b, '_SpreadAngle'),
        offset=num(b, '_Offset'),
        time=num(b, '_FireTime'),
        ttl=num(bullet, 'ttl', -1),
        end=num(bullet, 'endSpeed', num(bullet, '_EndSpeed', num(b, '_BulletSpeed'))),
        ramp=num(bullet, '_AccelerationTime'),
        acc=num(bullet, 'accel', 1),
        track=num(bullet, 'trackingTime'),
        turn=num(bullet, 'deltaDRot'),
        limit=num(bullet, 'maxDRot'),
        crazy=num(bullet, 'isCrazy'))
    if sc == 'Prysznic2':
        q['curve'] = [[float(a), float(v)] for a, v in re.findall('time: ([\\d.e+-]+)\\s+value: ([\\d.e+-]+)', b)]
    catalog[name] = q
    return q

def number(x):
    return float(x or 0)
for n in stages:
    w, g = src(n)
    if n in ['01', '02', '03', '04']:
        sc = read(A / f'Scenes/Campaign/Stage_{int(n)}.unity').splitlines()
        for r, d in zip(rows(next(root.glob('Stage' + n + '/*ground.csv'))), g):
            assert r['场景节点'] == d['name'], (n, d['name'], r['场景节点'])
            i = int(r.get('场景组件起始行', r.get('场景行号_组件起始')))
            b = '\n'.join(sc[i:i + 110]).split('--- !u!')[0]
            d.update(weapon=r['武器预制体'], fire=num(b, 'fireRate'), clip=num(b, 'clipSize'), reload=num(b, 'clipReloadTime'))
    first = {r['武器'] for r in rows(root / 'Boss/weapons.csv') if r['配置'] == boss.get(n) and r['攻击分组'].startswith('1')}
    out = []
    csvrows = []

    def add(i, who, name, rpm, clip=0, reload=0, delay=0, mode='normal', copies=1):
        p = profile(name)
        if n == '05' and (not rpm) and (not name.endswith('_EMP')):
            mode = 'event'
        if p['type'] == 'dummy':
            mode = 'snow' if n == 'T99' else 'dummy'
        if mode == 'normal' and (not rpm):
            mode = 'event'
        out.append(dict(index=i, name=name, rpm=rpm, clip=clip, reload=reload, delay=delay, mode=mode, copies=copies))
        title = {'snow': '场景激光序列，起点估算', 'normal': '周期推算', 'death': '可选击毁示例', 'dummy': '动画占位，不按普通弹发射', 'later': '后续阶段或条件武器，不自动发射', 'pool': '场景序列', 'event': '无固定射速，不自动发射', 'native': '关卡专用模拟', 'drone': '场景序列，方向示意'}[mode]
        csvrows.append(['编队 ' + str(i + 1) if i >= 0 else '场景 ' + str(-i), who, name, title, copies, rpm, clip, reload, delay, mult[n], *[p[k] for k in ['script', 'body', 'v', 'count', 'rounds', 'gap', 'spin', 'spread', 'time', 'ttl', 'track', 'end', 'turn', 'limit']]])
    # A vehicle can have several weapon components and multiple slots per component.
    for i, d in enumerate(w):
        e = d['e']
        raw = read(pre[e])
        counts = collections.Counter()
        for block in raw.split('--- !u!'):
            if 'weaponPrefab:' not in block:
                continue
            for slot in block.split('  - pivot:')[1:]:
                m = re.search('weaponPrefab: .*?guid: (\\w+)', slot)
                if not m:
                    continue
                name = weapons[m[1]]
                rpm = num(block, 'fireRate')
                delay = re.search('_MinMaxFireDelay: .x: ([\\d.-]+)', slot)
                mode = 'normal'
                if e.startswith('Boss_') and first and (name not in first):
                    mode = 'later'
                if not rpm and ('DeadHand' in e or 'Kopruch' in e or e.startswith('MiniBoss_')):
                    mode = 'death'
                if 'Mine_AA' in name or n == '00':
                    mode = 'later'
                counts[name, rpm, num(slot, 'clipSize'), num(slot, 'clipReloadTime'), float(delay[1]) if delay else 0, mode] += 1
        assert sum(counts.values()) == len(re.findall('weaponPrefab: .*?guid:', raw)), e
        for key, c in counts.items():
            add(i, e, *key, c)
    # Ground mounts use signed indices: -1 maps to row zero.
    for j, d in enumerate(g):
        if d.get('weapon'):
            mode = 'native' if n == '05' else 'pool' if d.get('type') == 'pool' else 'death' if 'Dead_Hand' in d['name'] else 'normal'
            add(-j - 1, d['name'], d['weapon'], number(d.get('fire', d.get('rate'))), number(d.get('clip')), number(d.get('reload')), mode=mode)
        elif d.get('burn') and d.get('burn2'):
            out.append(dict(index=-j - 1, mode='drone'))
            csvrows.append(['场景 ' + str(j + 1), d['name'], '激光无人机', '场景激光对 ' + str(d['burn']) + ' / ' + str(d['burn2']) + ' 秒', 2, '', '', '', '', mult[n]] + [''] * 14)
    configs[n] = {'mult': mult[n], 'mounts': out}
    print(n, len(out), 'mounts')
    with open(root / f'Stage{n}/stage-{n}-weapons.csv', 'w', encoding='utf-8-sig', newline='') as f:
        writer = csv.writer(f, lineterminator='\n')
        writer.writerow('来源,场景节点或预制体,武器,模拟方式,同参数槽数,普通射速字段_次每分,弹匣,装填秒,延迟下界,初始敌弹系数,脚本,弹体,速度,每批方向或弹数,轮数,间隔秒,轮间角,散布角,光束秒,寿命秒,追踪秒,末速,转向增量,转向上限'.split(','))
        writer.writerows(csvrows)

def dump(a):
    return json.dumps(a, ensure_ascii=False, separators=(',', ':'))
(root / 'fire-profiles.js').write_bytes(('// Unity weapon prefabs and ordinary difficulty mounts. Nonnegative indices address waves, negative indices address ground rows (-1 = first).\nconst fireProfiles=' + dump(catalog) + ';\nconst fireStages={\n' + ',\n'.join((dump(k) + ':' + dump(v) for k, v in configs.items())) + '\n};\n').encode())
