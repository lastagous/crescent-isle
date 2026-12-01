"""フォークタワーの各ボスで、時間切れまで続いた（と思われる）挑戦を探す。
上位の撃破記録のレポートを集め、同じレポートにある「撃破していない戦闘」を長い順に並べる。
候補は、ボスが最後に使った技（時間切れの技か）まで確かめる。

使い方: python -I tools/find_tower_enrage.py <遭遇ID> <難易度> [見るランキングのページ数=5] [確かめる候補の数=5]
FF Logs v1 キーはユーザー環境変数 FFLOGS_V1_KEY（値は出力しない）。
"""
import os
import sys

sys.stdout.reconfigure(encoding="utf-8")
TL = r"F:\work\mitigation_sheet_ops\tools\timeline"
sys.path.insert(0, TL)
sys.path.insert(0, os.path.join(TL, "..", "barrier-check"))
import ff  # noqa: E402
from make_timeline import events, fmt  # noqa: E402

enc, diff = int(sys.argv[1]), int(sys.argv[2])
pages = int(sys.argv[3]) if len(sys.argv) > 3 else 5
check = int(sys.argv[4]) if len(sys.argv) > 4 else 5

codes = []
for metric in ("dps", "hps"):
    for page in range(1, pages + 1):
        r = ff.get(f"rankings/encounter/{enc}", metric=metric, difficulty=diff, page=page)
        for rk in r.get("rankings", []):
            if rk["reportID"] not in codes:
                codes.append(rk["reportID"])
        if not r.get("hasMorePages"):
            break
print(f"レポート {len(codes)} 件を見ます", flush=True)

cands, kills = [], []
for i, code in enumerate(codes):
    try:
        f = ff.get("report/fights/" + code, host="ja", translate="true")
    except SystemExit:
        continue
    for fi in f["fights"]:
        if fi.get("boss") == enc and fi.get("difficulty", diff) == diff:
            row = (fi["end_time"] - fi["start_time"], code, fi["id"], fi.get("fightPercentage"), fi["name"], f)
            (kills if fi.get("kill") else cands).append(row)
    if i % 50 == 49:
        print(f"  {i + 1} 件", flush=True)

cands.sort(key=lambda c: -c[0])
print(f"撃破していない戦闘 {len(cands)} 件。長い順:")
for dur, code, fid, pct, name, _ in cands[:15]:
    print(f"  {fmt(dur)}  残りHP {pct / 100 if pct is not None else '?'}%  https://www.fflogs.com/reports/{code}#fight={fid}")

kills.sort(key=lambda c: -c[0])
print("\n撃破の記録で長い順:")
for dur, code, fid, pct, name, _ in kills[:8]:
    print(f"  {fmt(dur)}  https://www.fflogs.com/reports/{code}#fight={fid}")

print("\n候補の最後の技:")
for dur, code, fid, pct, name, f in cands[:check] + kills[:2]:
    fight = next(v for v in f["fights"] if v["id"] == fid)
    casts = events("casts", code, fight["start_time"], fight["end_time"], hostility=1)
    last = [f"{fmt(c['timestamp'] - fight['start_time'])} {c['ability']['name']}" for c in casts[-5:]]
    print(f"  {code}#{fid} {fmt(dur)}: {' / '.join(last)}")
