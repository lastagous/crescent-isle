// 探査記録（三日月島探査記録帳）全60種。探査記録ページと入手チェッカーで使う。
// 名前・アイコン・分類・調査地点: FF14ゲームデータ（MKDLore と、LGB の「探査地点」の位置、2026.11.03版）。
//   座標は小数1桁で切り捨て。生成: tools/gen_records.py
// 入手元（CE・塔・クエスト）: ゲームデータの対応（探査記録アイテム名と CE 名）と
//   https://itumononeko.com/ff14-00561/ ・ https://itumononeko.com/ff14-00565/ で確認

export type HowType = 'story' | 'field' | 'ce' | 'fate' | 'tower';
export type Region = 'south' | 'north';
export type LoreRecord = {
  no: number;
  region: Region;
  name: string;
  icon: string;
  how: HowType;
  coord?: string;
  gx?: number;
  gy?: number;
  source?: string;
  note?: string;
};

const icon = (n: string) => `/crescent-isle/icons/records/${n}.png`;

export const RECORDS: LoreRecord[] = [
  { no: 1, region:'south', name:'ケテンラム・ブラウフィストシン', icon:icon('070615'), how:'story', source:'クエスト「ケテンラム、最後の冒険」' },
  { no: 2, region:'south', name:'蜃気楼の町', icon:icon('070601'), how:'story', source:'クエスト「無人の町」（蜃気楼の町）' },
  { no: 3, region:'south', name:'アーカイブ', icon:icon('070616'), how:'story', source:'クエスト「使えない使い魔」' },
  { no: 4, region:'south', name:'アイリス', icon:icon('070617'), how:'story', source:'クエスト「使えない使い魔」' },
  { no: 5, region:'south', name:'探査隊のベースキャンプ', icon:icon('070602'), how:'field', coord:'X:38.6 Y:7.6', gx:38.6, gy:7.6 },
  { no: 6, region:'south', name:'サポートジョブ', icon:icon('070630'), how:'story', source:'クエスト「古の戦闘技術」' },
  { no: 7, region:'south', name:'円蓋の城塞', icon:icon('070603'), how:'field', coord:'X:31.3 Y:17.0', gx:31.3, gy:17.0, note:'クエスト「島内に佇む古城」後' },
  { no: 8, region:'south', name:'コイントートス', icon:icon('070624'), how:'ce', source:'CE「呪いの商亀「コイントートス」」' },
  { no: 9, region:'south', name:'蜃気楼の浜', icon:icon('070604'), how:'field', coord:'X:20.2 Y:12.2', gx:20.2, gy:12.2, note:'クエスト「見えない共通項」後' },
  { no:10, region:'south', name:'ニーム・ペタロドゥス', icon:icon('070623'), how:'ce', source:'CE「伝説の鮫「ニーム・ペタロドゥス」」' },
  { no:11, region:'south', name:'おねだりポット', icon:icon('070625'), how:'fate', source:'FATE（マジックポット）' },
  { no:12, region:'south', name:'南部丘陵', icon:icon('070608'), how:'field', coord:'X:23.2 Y:21.5', gx:23.2, gy:21.5 },
  { no:13, region:'south', name:'岩窟の裏町', icon:icon('070605'), how:'field', coord:'X:10.2 Y:22.5', gx:10.2, gy:22.5, note:'クエスト進行後アクセス可' },
  { no:14, region:'south', name:'ミシカルアイドル', icon:icon('070622'), how:'ce', source:'CE「神秘の偶像「ミシカルアイドル」」' },
  { no:15, region:'south', name:'禁忌の廃都', icon:icon('070606'), how:'field', coord:'X:24.3 Y:32.9', gx:24.3, gy:32.9 },
  { no:16, region:'south', name:'黒チョコボ', icon:icon('070619'), how:'ce', source:'CE「黒の連隊」' },
  { no:17, region:'south', name:'クレセント・バーサーカー', icon:icon('070620'), how:'ce', source:'CE「怒れる人造人間「クレセント・バーサーカー」」' },
  { no:18, region:'south', name:'古樹の湿原', icon:icon('070609'), how:'field', coord:'X:18.5 Y:33.9', gx:18.5, gy:33.9 },
  { no:19, region:'south', name:'階段の殿堂', icon:icon('070607'), how:'field', coord:'X:15.6 Y:29.6', gx:15.6, gy:29.6 },
  { no:20, region:'south', name:'クロイスターデーモン', icon:icon('070621'), how:'ce', source:'CE「封印大妖「クロイスターデーモン」」' },
  { no:21, region:'south', name:'高層住宅跡', icon:icon('070612'), how:'field', coord:'X:36.6 Y:33.7', gx:36.6, gy:33.7 },
  { no:22, region:'south', name:'石兵工房跡', icon:icon('070613'), how:'field', coord:'X:36.0 Y:22.6', gx:36.0, gy:22.6 },
  { no:23, region:'south', name:'放浪神聖域跡', icon:icon('070611'), how:'field', coord:'X:3.7 Y:5.8', gx:3.7, gy:5.8, note:'周辺に強敵多数' },
  { no:24, region:'south', name:'大聖火台跡', icon:icon('070610'), how:'field', coord:'X:8.7 Y:35.8', gx:8.7, gy:35.8 },
  { no:25, region:'south', name:'島の主', icon:icon('070618'), how:'story', source:'クエスト進行（後半）' },
  { no:26, region:'south', name:'デモンズ・タブレット', icon:icon('070626'), how:'tower', source:'第1ボス撃破後の宝箱' },
  { no:27, region:'south', name:'星頭の三人組', icon:icon('070627'), how:'tower', source:'第2〜3ボス撃破後の宝箱' },
  { no:28, region:'south', name:'マーブルドラゴン', icon:icon('070628'), how:'tower', source:'第4ボス撃破後の宝箱' },
  { no:29, region:'south', name:'マギタウロス', icon:icon('070629'), how:'tower', source:'最終ボス撃破後の宝箱' },
  { no:30, region:'south', name:'隠された書庫', icon:icon('070614'), how:'tower', source:'最後の部屋で調査' },
  { no:31, region:'north', name:'探査隊の北部ベースキャンプ', icon:icon('070631'), how:'field', coord:'X:39.1 Y:38.1', gx:39.1, gy:38.1 },
  { no:32, region:'north', name:'カルナック城塞', icon:icon('070632'), how:'field', coord:'X:36.6 Y:31.7', gx:36.6, gy:31.7 },
  { no:33, region:'north', name:'アルバテル', icon:icon('070646'), how:'ce', source:'CE「禁忌の魔道書「アルバテル」」' },
  { no:34, region:'north', name:'タイニーメイジ', icon:icon('070647'), how:'ce', source:'CE「魔道兵団「タイニーメイジ」」' },
  { no:35, region:'north', name:'アルゴル', icon:icon('070648'), how:'ce', source:'CE「大食の呪鬼「アルゴル」」' },
  { no:36, region:'north', name:'妖火の湖', icon:icon('070633'), how:'field', coord:'X:27.7 Y:26.3', gx:27.7, gy:26.3 },
  { no:37, region:'north', name:'青光の地下監獄', icon:icon('070634'), how:'field', coord:'X:39.8 Y:22.6', gx:39.8, gy:22.6 },
  { no:38, region:'north', name:'メタモルファ', icon:icon('070649'), how:'ce', source:'CE「変化の使い魔「メタモルファ」」' },
  { no:39, region:'north', name:'見晴らし塔', icon:icon('070635'), how:'field', coord:'X:27.0 Y:14.2', gx:27.0, gy:14.2 },
  { no:40, region:'north', name:'沈んだ聖堂', icon:icon('070636'), how:'field', coord:'X:40.3 Y:3.5', gx:40.3, gy:3.5 },
  { no:41, region:'north', name:'ペイルマギア', icon:icon('070650'), how:'ce', source:'CE「呪いを継ぐ者「ペイルマギア」」' },
  { no:42, region:'north', name:'マギ・ネクロマンサー', icon:icon('070651'), how:'ce', source:'CE「死霊使いの亡霊「マギ・ネクロマンサー」」' },
  { no:43, region:'north', name:'野晒し森', icon:icon('070637'), how:'field', coord:'X:17.5 Y:5.2', gx:17.5, gy:5.2 },
  { no:44, region:'north', name:'アブダクター', icon:icon('070652'), how:'ce', source:'CE「絶島の誘拐者「アブダクター」」' },
  { no:45, region:'north', name:'浮遊遺跡', icon:icon('070638'), how:'field', coord:'X:11.2 Y:38.8', gx:11.2, gy:38.8 },
  { no:46, region:'north', name:'山岳神聖域', icon:icon('070639'), how:'field', coord:'X:4.7 Y:36.3', gx:4.7, gy:36.3 },
  { no:47, region:'north', name:'球体像の神殿', icon:icon('070640'), how:'field', coord:'X:3.3 Y:24.5', gx:3.3, gy:24.5 },
  { no:48, region:'north', name:'ルブルムドラゴン', icon:icon('070653'), how:'ce', source:'CE「暗紅の屍竜「ルブルムドラゴン」」' },
  { no:49, region:'north', name:'腐敗した市街地', icon:icon('070641'), how:'field', coord:'X:7.4 Y:14.0', gx:7.4, gy:14.0 },
  { no:50, region:'north', name:'アラバスターブレード', icon:icon('070654'), how:'ce', source:'CE「白の守護者「アラバスターブレード」」' },
  { no:51, region:'north', name:'菌花の湖', icon:icon('070642'), how:'field', coord:'X:3.9 Y:3.4', gx:3.9, gy:3.4 },
  { no:52, region:'north', name:'妖火の漁村', icon:icon('070643'), how:'field', coord:'X:21.3 Y:19.7', gx:21.3, gy:19.7 },
  { no:53, region:'north', name:'カロフィステリ・ダブル', icon:icon('070655'), how:'ce', source:'CE「魔女の複製体「カロフィステリ・ダブル」」' },
  { no:54, region:'north', name:'暗闇の領域', icon:icon('070644'), how:'field', coord:'X:22.7 Y:23.9', gx:22.7, gy:23.9 },
  { no:55, region:'north', name:'ツーヘッド・エイビス', icon:icon('070656'), how:'tower', source:'第1ボス撃破後の宝箱' },
  { no:56, region:'north', name:'ソードダンサー', icon:icon('070657'), how:'tower', source:'第2ボス撃破後の宝箱' },
  { no:57, region:'north', name:'ネクロフォビア', icon:icon('070658'), how:'tower', source:'第3ボス撃破後の宝箱' },
  { no:58, region:'north', name:'インデックス', icon:icon('070659'), how:'tower', source:'第4ボス撃破後の宝箱' },
  { no:59, region:'north', name:'すべてを知っていたもの、アーカイブ', icon:icon('070660'), how:'story', source:'「フォークタワー：魔の塔」クリア後のクエスト' },
  { no:60, region:'north', name:'隠者の収蔵庫', icon:icon('070645'), how:'tower', source:'最後の部屋で調査' },
];
