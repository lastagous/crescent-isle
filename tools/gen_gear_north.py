"""北征編「ファントムヴィジョン」装備のデータ（TS）をゲームデータから生成して標準出力に出す。アイコンも書き出す。
能力値: Item の BaseParam（列60〜71）。島内の特殊効果: 列74〜77（メイン能力値の追加量と「特殊補正」）。
ロールとジョブの対応は gear.astro（南征編クレセントノート）の定義に合わせる。"""
import csv, sys, io, os, re
sys.path.insert(0, r'F:\SaintCoinach.Cmd')
import tex_extract as tx

RAW = r'F:\SaintCoinach.Cmd\2026.11.03.0000.0000\rawexd_ja'
SITE = r'F:\work\lastagous.com\crescent-isle'
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

PARAM = {'1': 'STR', '2': 'DEX', '3': 'VIT', '4': 'INT', '5': 'MND', '6': '信仰心', '19': '不屈', '22': 'DH', '27': 'CR', '44': '意思力', '45': 'SS', '46': 'SpS'}
SLOT_ORDER = ['頭', '胴', '手', '脚', '足']
items = [r for r in csv.reader(open(RAW + r'\Item.csv', encoding='utf-8-sig')) if r[1].startswith('ファントムヴィジョン・')]
base = [r for r in items if '+' not in r[1]]

# ロール名 → 南征編の定義（roleLabel / jobs / color / mainStat）
src = open(os.path.join(SITE, r'src\pages\gear.astro'), encoding='utf-8').read()
roles = {}
for m in re.finditer(r"id: '(\w+)',\s*typeName: '([^']+)',\s*roleLabel: '([^']*)',\s*color: ([^,]+),\s*jobs: (\[[^\]]*\]),\s*mainStat: '([^']+)'", src):
    roles[m.group(2)] = dict(id=m.group(1), label=m.group(3), color=m.group(4), jobs=m.group(5), main=m.group(6))

def ts(s): return "'" + s.replace("'", "\\'") + "'"

sets = {}
for r in base:
    m = re.match(r'ファントムヴィジョン・(ディフェンダー|スレイヤー|ストライカー|スカウト|レンジャー|ヒーラー|キャスター|エイマー|フェンダー)?(.*)', r[1])
    role = next((k for k in roles if r[1].startswith('ファントムヴィジョン・' + k)), None)
    if role is None: raise SystemExit('unknown role: ' + r[1])
    st = [(PARAM[r[i]], int(r[i + 1])) for i in range(60, 72, 2) if r[i] != '0']
    icon = int(r[11])
    p = os.path.join(SITE, 'public', 'icons', 'gear', f'{icon:06d}.png')
    if not os.path.exists(p): tx.extract(f'ui/icon/{icon // 1000 * 1000:06d}/{icon:06d}.tex', p)
    sets.setdefault(role, []).append(dict(name=r[1], icon=icon, stats=st))

out = ['const visionSets: VisionSet[] = [']
for role, pcs in sets.items():
    R = roles[role]
    lines = []
    for i, pc in enumerate(pcs):
        (m1, v1), (m2, v2), (s1, sv1), (s2, sv2) = pc['stats']
        lines.append(f"      {{ slot: '{SLOT_ORDER[i]}', name: {ts(pc['name'])}, icon: {pc['icon']}, mainStat1Val: {v1}, mainStat2Val: {v2}, subStat1: '{s1}', subStat1Val: {sv1}, subStat2: '{s2}', subStat2Val: {sv2} }},")
    out.append(f"  {{\n    id: '{R['id']}', typeName: '{role}', roleLabel: '{R['label']}', color: {R['color']}, jobs: {R['jobs']}, mainStat: '{R['main']}',\n    pieces: [\n" + '\n'.join(lines) + "\n    ],\n  },")
out.append('];')
print('\n'.join(out))
