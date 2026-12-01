"""全24サポートジョブの groups 配列（TS）をゲームデータから生成し、support-jobs.astro に差し込む。
グループ構成・入手方法・色・パッチ表記・すっぴんの特記事項・予言士の派生アクションはページ側の定義を引き継ぐ。"""
import csv, re, os, sys
sys.path.insert(0, r'F:\SaintCoinach.Cmd')
import tex_extract as tx

RAW = r'F:\SaintCoinach.Cmd\2026.11.03.0000.0000\rawexd_ja'
SITE = r'F:\work\lastagous.com\crescent-isle'
PAGE = os.path.join(SITE, 'src/pages/support-jobs.astro')

def load(n): return {r[0]: r for r in csv.reader(open(os.path.join(RAW, n + '.csv'), encoding='utf-8-sig'))}
A = load('Action'); AT = load('ActionTransient'); SJ = load('MKDSupportJob')
T = [r for r in csv.reader(open(os.path.join(RAW, 'MKDTrait.csv'), encoding='utf-8-sig'))][2:]
G = [r for r in csv.reader(open(os.path.join(RAW, 'MKDGrowDataSJob.csv'), encoding='utf-8-sig'))][2:]
CAT = {'2': '魔法', '3': 'ウェポンスキル', '4': 'アビリティ'}

ROW = {'freelancer': 0, 'knight': 1, 'berserker': 2, 'monk': 3, 'ranger': 4, 'samurai': 5, 'bard': 6, 'geomancer': 7,
       'timemage': 8, 'cannoneer': 9, 'chemist': 10, 'oracle': 11, 'thief': 12, 'mystknight': 13, 'gladiator': 14,
       'dancer': 15, 'ninja': 16, 'whitemage': 17, 'blackmage': 18, 'dragoon': 19, 'summoner': 20, 'bluemage': 21,
       'redmage': 22, 'necromancer': 23}

GROUPS = [
    ('group-default', 'デフォルト', [('freelancer', 'palette.slate.DEFAULT', '最初から選択可能', None)]),
    ('group-quest', '【南征編】クエスト進行で自動入手', [
        ('knight', 'palette.gold.DEFAULT', 'クレセントアイルのクエスト進行で自動入手', None),
        ('monk', 'tw.red[400]', 'クレセントアイルのクエスト進行で自動入手', None),
        ('bard', 'tw.fuchsia[300]', 'クレセントアイルのクエスト進行で自動入手', None)]),
    ('group-ce', '【南征編】クリティカルエンカウント（CE）ドロップ', [
        ('berserker', 'tw.rose[300]', 'CE「怒れる人造人間「クレセント・バーサーカー」」ドロップ', None),
        ('ranger', 'tw.emerald[300]', 'CE「黒の連隊」ドロップ', None),
        ('oracle', 'tw.violet[300]', 'CE「二足の獅子「ランパントライオン」」ドロップ', None)]),
    ('group-silver', '【南征編】十二都市銀貨 1,000 枚で購入', [
        ('timemage', 'tw.indigo[400]', '十二都市銀貨 1,000 枚', None),
        ('chemist', 'tw.emerald[400]', '十二都市銀貨 1,000 枚', None),
        ('cannoneer', 'tw.orange[300]', '十二都市銀貨 1,000 枚', None),
        ('mystknight', 'tw.cyan[300]', '十二都市銀貨 1,000 枚', '7.4'),
        ('dancer', 'tw.pink[300]', '十二都市銀貨 1,000 枚', '7.4')]),
    ('group-gold', '【南征編】十二都市金貨 1,600 枚で購入', [
        ('geomancer', 'tw.green[300]', '十二都市金貨 1,600 枚', None),
        ('samurai', 'tw.red[300]', '十二都市金貨 1,600 枚', None),
        ('thief', 'palette.slate.DEFAULT', '十二都市金貨 1,600 枚', None),
        ('gladiator', 'tw.orange[400]', '十二都市金貨 1,600 枚', '7.4')]),
    ('group-north-ce', '【北征編】クリティカルエンカウント（CE）ドロップ', [
        ('bluemage', 'tw.sky[400]', 'CE「呪いを継ぐ者「ペイルマギア」」ドロップ', '7.55'),
        ('necromancer', 'tw.purple[400]', 'CE「死霊使いの亡霊「マギ・ネクロマンサー」」ドロップ', '7.55')]),
    ('group-north-silver', '【北征編】十二都市白銀貨 1,000 枚で購入', [
        ('ninja', 'tw.slate[300]', '十二都市白銀貨 1,000 枚', '7.55'),
        ('whitemage', 'tw.stone[100]', '十二都市白銀貨 1,000 枚', '7.55'),
        ('blackmage', 'tw.indigo[300]', '十二都市白銀貨 1,000 枚', '7.55'),
        ('redmage', 'tw.red[400]', '十二都市白銀貨 1,000 枚', '7.55')]),
    ('group-north-gold', '【北征編】十二都市白金貨 1,600 枚で購入', [
        ('dragoon', 'tw.blue[400]', '十二都市白金貨 1,600 枚', '7.55'),
        ('summoner', 'tw.emerald[400]', '十二都市白金貨 1,600 枚', '7.55')]),
]
EXTRA_ACTIONS = {'bluemage': [(2, '49089', 'マギ・ラーニングIIでラーニング可能になる。'), (3, '49091', 'マギ・ラーニングIIIでラーニング可能になる。')]}
SUB_ACTIONS = {'よげん': "[{ name:'せいなるしんぱん', icon:64559 }, { name:'てんちほうかい', icon:64560 }, { name:'てんのめぐみ', icon:64561 }, { name:'いんせき', icon:64562 }]"}

def norm(s):
    s = s.replace('（アイテムレベル依存威力）', '（IL依存）').replace('ＨＰ', 'HP').replace('ＭＰ', 'MP').replace('％', '%').replace('　', ' ')
    return re.sub(r' +', ' ', s).strip()

def split_desc(desc, is_trait=False):
    lines = [norm(l) for l in desc.split('\n') if l.strip()]
    n_dur = sum('効果時間：' in l for l in lines)
    dur, extra, effect = '-', [], []
    for l in lines:
        m = re.search(r'効果時間：([^ ]+)$', l)
        if m and n_dur == 1 and not is_trait:
            dur = m.group(1); l = l[:m.start()].strip()
            if not l: continue
        if l.startswith('リキャストタイマーを'):
            extra.append(l); continue
        effect.append(l)
    return ' '.join(effect), dur, ' '.join(extra)

def ts(s): return "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"

icons = set()
def job_ts(jid, color, acquire, patch):
    row = ROW[jid]; r = SJ[str(row)]
    exps = {int(g[1]) + 1: int(g[2]) for g in G if g[0] == str(row) and g[1] != '0' and g[2] != '0'}
    acts = []
    pairs = [(int(r[k]), r[k + 1], '') for k in range(8, 18, 2) if r[k + 1] != '0'] + EXTRA_ACTIONS.get(jid, [])
    for lv, aid, note in pairs:
        a = A[aid]; cast = int(a[39]); rec = int(a[41])
        eff, dur, extra = split_desc(AT[aid][1])
        if note: extra = (note + ' ' + extra).strip()
        acts.append(dict(lv=lv, name=a[1], cast=f'{cast/10:g}秒' if cast else 'instant', recast=f'{rec/10:g}秒',
                         duration=dur, type=CAT[a[4]], icon=int(a[3]), effect=eff, extra=extra))
    for t in T:
        if t[1] == str(row) and t[2] != '0':
            eff, dur, extra = split_desc(t[5], True)
            acts.append(dict(lv=int(t[2]), name=t[4], cast='-', recast='-', duration='-', type='特性', icon=int(t[3]), effect=eff, extra=extra))
    acts.sort(key=lambda x: (x['lv'], x['type'] == '特性'))
    lines = []
    for x in acts:
        icons.add(x['icon'])
        s = f"          {{ lv:{x['lv']}, name:{ts(x['name'])}, cast:{ts(x['cast'])}, recast:{ts(x['recast'])}, duration:{ts(x['duration'])}, type:{ts(x['type'])}, icon:{x['icon']}, effect:{ts(x['effect'])}"
        if x['extra']: s += f", extra:{ts(x['extra'])}"
        if x['name'] in SUB_ACTIONS: s += f", subActions: {SUB_ACTIONS[x['name']]}"
        lines.append(s + ' },')
    name = r[1].replace('サポート', '')
    head = f"      {{\n        id: '{jid}', name: '{name}', color: {color},\n        acquire: {ts(acquire)},\n"
    if patch: head += f"        patch: '{patch}',\n"
    if jid == 'freelancer':
        total = sum(int(g[2]) for g in G if g[0] != '0')
        head += f"        specialExp: '他のサポートジョブをマスターするごとにLvが1上がる特殊仕様。すっぴん自体のEXP稼ぎは不要。',\n        exps: [], masterExp: {total},\n"
    else:
        head += f"        exps: [{', '.join(f'{{ lv:{lv}, exp:{exps[lv]} }}' for lv in sorted(exps))}],\n        masterExp: {sum(exps.values())},\n"
    return head + "        actions: [\n" + '\n'.join(lines) + "\n        ],\n      },"

out = ['const groups: Group[] = [']
for gid, label, jobs in GROUPS:
    out.append(f"  // ───────── {label} ─────────\n  {{\n    id: '{gid}',\n    label: '{label}',\n    jobs: [\n" + '\n'.join(job_ts(*j) for j in jobs) + "\n    ],\n  },\n")
out.append('];')
code = '\n'.join(out)

page = open(PAGE, encoding='utf-8', newline='').read()
st = page.index('const groups: Group[] = ['); en = page.index('\n];\n', st) + 3
page = page[:st] + code + page[en:]
open(PAGE, 'w', encoding='utf-8', newline='').write(page)

# 足りないアイコンを書き出す
d = os.path.join(SITE, 'public/icons/support-jobs/actions')
for ic in sorted(icons):
    p = os.path.join(d, f'{ic:06d}.png')
    if not os.path.exists(p):
        tx.extract(f'ui/icon/{ic // 1000 * 1000:06d}/{ic:06d}.tex', p); print('icon', ic)
print('jobs', sum(len(j) for _, _, j in GROUPS), 'icons', len(icons))
