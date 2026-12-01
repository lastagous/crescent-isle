"""手直し済みのタイムライン（gen_timeline.py の xlsx）を、サイト用の JSON にする。
ダメージのある行（Total か Type がある行）と、時間切れの行（Total 9999999 または攻撃名に「時間切れ」）だけを残す。

使い方: python -I tools/timeline_to_json.py <xlsx> <出力 json>
出力: {"<ボス名>": [{"t": "0:10", "name": "デモンズダーラ", "kind": "全体", "total": 181500, "split": null}, ...]}
"""
import json
import sys

import openpyxl

KIND = {"Share": "頭割り", "T Buster": "タンク強", "TankBuster": "タンク強", "TankShare": "タンク頭割り", "Unique": "時間切れ",
        "タンク強攻撃": "タンク強", "タンク頭割り": "タンク頭割り", "頭割り": "頭割り"}

src, dst = sys.argv[1], sys.argv[2]
wb = openpyxl.load_workbook(src, data_only=True)
out = {}
for ws in wb.worksheets:
    if ws.title in ("記録",) or ws.title.startswith("Phase Map"):
        continue
    head = [c.value for c in ws[1]]
    col = {h: i for i, h in enumerate(head) if h}
    rows = []
    for r in ws.iter_rows(min_row=2, values_only=True):
        name, total, kind = r[col["攻撃名"]], r[col["Total"]], r[col["攻撃の種類"]]
        if not name or str(name).startswith("（移動）"):
            continue
        enrage = total == 9999999 or "時間切れ" in str(name)
        note = str(r[col["備考"]] or "") if "備考" in col else ""
        if not (total or enrage):
            continue
        rows.append({
            "t": str(r[col["Time"]]),
            "name": str(name),
            "kind": "時間切れ" if enrage else ("AA" if name == "AA" else (KIND.get(kind, str(kind)) if kind else ("全体" if "全体攻撃" in note else ""))),
            "total": None if enrage else int(total),
            "split": r[col["Split"]] if "Split" in col and r[col["Split"]] else None,
        })
    # AA も行で残す（2026-12-01 本人の指示）。続く AA は下で 1 行にまとめる
    # 同じ名前・同じ種類・同じダメージが 3 秒以内に続く行（連続攻撃、詠唱の重複、時間切れの連打）は 1 行にまとめて回数を数える
    sec = lambda t: int(t.split(":")[0]) * 60 + int(t.split(":")[1])
    merged = []
    for r in rows:
        prev = merged[-1] if merged else None
        same_aa = prev and r["kind"] == "AA" and prev["kind"] == "AA" and sec(r["t"]) - prev["_last"] <= 3
        if same_aa:
            prev["_last"] = sec(r["t"])
            prev["count"] += 1
            prev["total"] = max(prev["total"] or 0, r["total"] or 0)
            continue
        if prev and prev["name"] == r["name"] and prev["kind"] == r["kind"] and prev["total"] == r["total"] and sec(r["t"]) - prev["_last"] <= 3:
            prev["_last"] = sec(r["t"])
            prev["count"] += 1
            continue
        merged.append({**r, "_last": sec(r["t"]), "count": 1})
    for r in merged:
        r.pop("_last")
        if r["kind"] == "時間切れ":
            r["count"] = 1
    out[ws.title] = {"rows": merged}
json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("書き出しました:", dst, {k: len(v["rows"]) for k, v in out.items()})
