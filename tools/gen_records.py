"""探査記録 全60件のデータ（TS）をゲームデータから生成して標準出力に出す。アイコンも書き出す。
名前・分類・調査地点: MKDLore（col5 = LGB の「探査地点」インスタンスID）。座標は LGB の位置を小数1桁切り捨て。
入手元（CE名・塔・クエスト）はゲームデータの対応と itumononeko.com の記録メモで確認したもの。
使い方: python -I tools/gen_records.py > 出力.ts.txt"""
import csv, sys, io, struct
sys.path.insert(0, r'F:\SaintCoinach.Cmd')
import lgb_find as L
import tex_extract as tx

RAW = r'F:\SaintCoinach.Cmd\2026.11.03.0000.0000\rawexd_ja'
SITE = r'F:\work\lastagous.com\crescent-isle'
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

lore = list(csv.reader(open(RAW + r'\MKDLore.csv', encoding='utf-8-sig')))[3:]
ce_names = [c for r in list(csv.reader(open(RAW + r'\DynamicEvent.csv', encoding='utf-8-sig')))[2:] for c in r[12:13] if c and ('「' in c or c in ('黒の連隊', '石造りの守護騎士たち'))]

# 調査地点の座標
idx = L.load_index('020503')
pts = {}
for lv in ('o6b1', 'o6b2'):
    d = L.read_file('020503', idx, f'bg/ex5/03_ocn_o6/btl/{lv}/level/planmap.lgb')
    for p in range(0, len(d) - 60, 4):
        if struct.unpack_from('<i', d, p)[0] == 45:
            iid = struct.unpack_from('<I', d, p + 4)[0]
            x, y, z = struct.unpack_from('<fff', d, p + 12)
            pts[str(iid)] = (L.to_map(x, 100, 0), L.to_map(z, 100, 0))

STORY = {1: 'クエスト「ケテンラム、最後の冒険」', 2: 'クエスト「無人の町」（蜃気楼の町）', 3: 'クエスト「使えない使い魔」', 4: 'クエスト「使えない使い魔」',
         6: 'クエスト「古の戦闘技術」', 25: 'クエスト進行（後半）', 59: '「フォークタワー：魔の塔」クリア後のクエスト'}
TOWER = {26: '第1ボス撃破後の宝箱', 27: '第2〜3ボス撃破後の宝箱', 28: '第4ボス撃破後の宝箱', 29: '最終ボス撃破後の宝箱', 30: '最後の部屋で調査',
         55: '第1ボス撃破後の宝箱', 56: '第2ボス撃破後の宝箱', 57: '第3ボス撃破後の宝箱', 58: '第4ボス撃破後の宝箱', 60: '最後の部屋で調査'}
FATE = {11: 'FATE（マジックポット）'}
NOTE = {7: 'クエスト「島内に佇む古城」後', 9: 'クエスト「見えない共通項」後', 13: 'クエスト進行後アクセス可', 23: '周辺に強敵多数'}
CE_FIX = {'黒チョコボ': '黒の連隊'}

def ts(s): return "'" + s.replace("'", "\\'") + "'"

lines = []
for r in lore:
    no = int(r[0]); name = r[6].strip(); icon = int(r[2]); cat = r[3]; pt = r[5]
    region = 'south' if no <= 30 else 'north'
    tx.extract(f'ui/icon/070000/{icon:06d}.tex', rf'{SITE}\public\icons\records\{icon:06d}.png') if no > 30 else None
    o = dict(no=no, name=name, icon=f'{icon:06d}', region=region)
    if no in TOWER: o.update(how='tower', source=TOWER[no])
    elif no in STORY: o.update(how='story', source=STORY[no])
    elif no in FATE: o.update(how='fate', source=FATE[no])
    elif cat == '4':
        key = CE_FIX.get(name, name)
        ce = next((c for c in ce_names if key in c), None)
        if ce is None: raise SystemExit(f"CE not found for {no} {name}")
        o.update(how='ce', source=f'CE「{ce}」')
    elif cat == '2':
        x, y = pts[pt]
        o.update(how='field', coord=f'X:{x:.1f} Y:{y:.1f}', gx=x, gy=y)
    else:
        raise SystemExit(f'unmapped {no} {name}')
    if no in NOTE: o['note'] = NOTE[no]
    s = f"  {{ no:{no:>2}, region:'{region}', name:{ts(name)}, icon:icon('{o['icon']}'), how:'{o['how']}'"
    if 'coord' in o: s += f", coord:'{o['coord']}', gx:{o['gx']}, gy:{o['gy']}"
    if 'source' in o: s += f", source:{ts(o['source'])}"
    if 'note' in o: s += f", note:{ts(o['note'])}"
    lines.append(s + ' },')
print('\n'.join(lines))
