"""ボスごとのタイムライン（gen_timeline.py の xlsx）を、確認用の1つの Excel にまとめる。
使い方: python -I tools/combine_timeline_xlsx.py <設定 json> <出力 xlsx>
設定 json: {"title": "...", "notes": ["..."], "status": ["..."], "questions": ["..."],
            "bosses": [{"label": "1ボス ツーヘッド・エイビス", "xlsx": "tools/out/2075-101.xlsx", "base": "tools/timeline/data/2075-101-base.json"}]}
"""
import json
import sys
from copy import copy

import openpyxl
from openpyxl.styles import Font

cfg = json.load(open(sys.argv[1], encoding="utf-8"))
bold = Font(bold=True)
out = openpyxl.Workbook()
ws = out.active
ws.title = "説明"
ws.append([cfg["title"]])
ws["A1"].font = Font(bold=True, size=13)
common = [
    "・FF Logs の上位の撃破記録（各ボス8件）と、いちばん長く続いた挑戦1件から、軽減表の道具（mitigation_sheet_ops/tools/timeline/build.py）で作成。",
    "・前半の時刻は撃破記録の中央値。撃破記録が終わった後の時刻は、基準の挑戦のもの（そのパーティのペース）。",
    "・ダメージは同じ攻撃の中央値を500単位に丸めた軽減前の値（ひとり当たり）。頭割りは Total が合計、Split が人数。",
    "・プレイヤー由来のダメージ（サポート予言士の「いんせき」「にせよげん」など）は除いた。",
    "・攻撃の種類（頭割り・タンク強など）は攻略記事に書いてあるものだけ入れる（入力済みのボスは状態の欄に記載）。",
]
for title, items in (("作り方", common + cfg.get("notes", [])),
                     ("列の意味", ["Time：時刻／攻撃名：記録の技名（AA＝通常攻撃、unknown_… は名前の無い技）／Type：物理・魔法／攻撃の種類：Share＝頭割り、T Buster＝タンク強、Unique＝時間切れ",
                                   "Total：ダメージ（頭割りは合計）／Split：頭割りの人数／出た記録：その時刻まで続いた撃破記録のうち何件に出たか／備考：判定の根拠や注意",
                                   "ダメージが空の行：詠唱だけの行、または当たってはいけない攻撃（撃破記録の半分未満でしか当たっていない）"]),
                     ("ボスごとの状態", cfg.get("status", [])), ("確認してほしいこと", cfg.get("questions", []))):
    ws.append([])
    ws.append([title])
    ws.cell(ws.max_row, 1).font = bold
    for t in items:
        ws.append([t])
ws.column_dimensions["A"].width = 140

rec = out.create_sheet("記録")
rec.append(["ボス", "種類", "記録", "長さ / ジョブ"])
for c in rec[1]:
    c.font = bold
for b in cfg["bosses"]:
    src = openpyxl.load_workbook(b["xlsx"])
    spec = next(iter(json.load(open(b["base"], encoding="utf-8")).values()))
    sec = round((spec["end"] - spec["start"]) / 1000)
    rec.append([b["label"], f"基準の挑戦：{spec.get('how', '')}", f"https://www.fflogs.com/reports/{spec['code']}#fight={spec['fight']}", f"{sec // 60}:{sec % 60:02d}"])
    for r in src["記録"].iter_rows(min_row=2, values_only=True):
        rec.append([b["label"], f"撃破記録 {r[0]}位", r[1], f"{r[3]} / {r[2]}"])
    s = src.worksheets[1]
    t = out.create_sheet(b["label"][:31])
    for row in s.iter_rows():
        t.append([c.value for c in row])
        for i, c in enumerate(row):
            if c.fill and c.fill.fgColor and c.fill.fgColor.rgb not in (None, "00000000"):
                t.cell(t.max_row, i + 1).fill = copy(c.fill)
    for c in t[1]:
        c.font = bold
    t.freeze_panes = "C2"
    for col, w in zip("ABCDEFGHIJKLM", (14, 7, 26, 9, 10, 11, 6, 6, 6, 10, 8, 8, 70)):
        t.column_dimensions[col].width = w
for col, w in zip("ABCD", (24, 30, 58, 80)):
    rec.column_dimensions[col].width = w
out.save(sys.argv[2])
print("書き出しました:", sys.argv[2])
