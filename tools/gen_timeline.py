"""フォークタワー各ボスのタイムラインを FF Logs の上位の撃破記録から作る。
軽減表の道具（F:\\work\\mitigation_sheet_ops\\tools\\timeline\\build.py）をそのまま使い、難易度の指定だけ足す。
（build.py は難易度を指定しないため。魔の塔はノーマル=100、極=101）

使い方: python -I tools/gen_timeline.py <遭遇ID> <難易度> <出力 xlsx> [撃破の記録の数] [基準の挑戦の json]
  例: python -I tools/gen_timeline.py 2062 100 out/2062.xlsx 5
FF Logs v1 キーはユーザー環境変数 FFLOGS_V1_KEY（値は出力しない）。
"""
import os
import sys

TL = r"F:\work\mitigation_sheet_ops\tools\timeline"
sys.path.insert(0, TL)
sys.path.insert(0, os.path.join(TL, "..", "barrier-check"))
import ff  # noqa: E402

enc, diff, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
count = sys.argv[4] if len(sys.argv) > 4 else "5"
base = sys.argv[5] if len(sys.argv) > 5 else None  # 基準の挑戦（時間切れまで続いた記録）の json

_get = ff.get


def get(path, host="www", **params):
    if path.startswith("rankings/encounter/"):
        params.setdefault("difficulty", diff)
    return _get(path, host=host, **params)


ff.get = get
import build  # noqa: E402  ff.get を差し替えてから読み込む

# 技名の付け直し（labels）・攻撃の種類（kinds）・着弾のずらし（offsets）は、このリポジトリの tools/timeline/data/<遭遇>-*.json から読む
build.HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "timeline")
os.makedirs(os.path.join(build.HERE, "data"), exist_ok=True)

# 48人コンテンツでは、プレイヤーの技（サポート予言士の「いんせき」「にせよげん」など）が被ダメージに混ざるので除く
_events = build.events


def events_enemy_only(view, code, start, end, **kw):
    out = _events(view, code, start, end, **kw)
    if view == "damage-taken":
        out = [e for e in out if not e.get("sourceIsFriendly")]
    return out


build.events = events_enemy_only

# フォークタワーは 1 つの戦闘が 1 ボス戦。複数体のボス（星頭の三人組など）を別々に区切らないよう、戦闘全体を 1 つにする
NAMES = {"2062": "デモンズ・タブレット", "2063": "星頭の三人組", "2065": "マーブルドラゴン", "2066": "マギタウロス",
         "2075": "ツーヘッド・エイビス", "2076": "ソードダンサー", "2077": "ネクロフォビア", "2078": "インデックス"}
NAME = NAMES[enc]
build.boss_windows = lambda code, fight, enemies: ([NAME], [(NAME, fight["start_time"], fight["end_time"])])
if base:  # 基準の挑戦の json のキーもこの名前にそろえる
    import json
    spec = next(iter(json.load(open(base, encoding="utf-8")).values()))
    base = os.path.join(os.path.dirname(os.path.abspath(out)), f"_base_{enc}.json")
    json.dump({NAME: spec}, open(base, "w", encoding="utf-8"), ensure_ascii=False)

os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
sys.argv = [build.__file__, enc, out, count] + ([base] if base else [])
build.main()
