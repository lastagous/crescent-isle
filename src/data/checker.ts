// 入手チェッカーのデータ。
// 交換レート・装備の費用・サポートジョブの入手方法は各一覧ページと同じ（ゲームデータ SpecialShop・MKDSupportJob で確認したもの）。
// クエストの必要数はゲームデータ Quest（70855「蜃気楼に包まれし武具」COST_USE_ATMA=3、71039「ファントム包丁の創造」COST_USE_ITEM=100）。

const BASE = '/crescent-isle';
const item = (icon: number) => `${BASE}/icons/items/${String(icon).padStart(6, '0')}.png`;
const gear = (icon: number) => `${BASE}/icons/gear/${String(icon).padStart(6, '0')}.png`;

export type Mat = {
  id: string;
  name: string;
  icon: string;
  group: '南征編' | '北征編';
  where: string[];                                   // 集め方（行き先）
  exchange?: { label: string; cost: { id: string; n: number } | null }[];  // 交換で手に入れる方法。cost が null は交換しない（集める）
};

const SOUTH_DEMI = (name: string, file: string, fates: string[], ces: string[]): Mat => ({
  id: `demi-${file}`, name, icon: `${BASE}/icons/demiatma/${file}.png`, group: '南征編',
  where: [...ces.map(c => `CE「${c}」`), ...fates.map(f => `FATE「${f}」`)],
});
const N_CE: Record<'α' | 'β' | 'γ', string[]> = {
  'α': ['四つ顎の魔樹「ペレキュス」', '禁忌の魔道書「アルバテル」', '猟奇の母蜘蛛「クレセント・アルケニー」', '呪いを継ぐ者「ペイルマギア」', '覚醒の多頭竜「マギ・ヒュドラ」'],
  'β': ['白の守護者「アラバスターブレード」', '暗紅の屍竜「ルブルムドラゴン」', '大食の呪鬼「アルゴル」', '死霊使いの亡霊「マギ・ネクロマンサー」', '魔道兵団「タイニーメイジ」'],
  'γ': ['魔女の複製体「カロフィステリ・ダブル」', '反逆の使い魔「アトラス・カーバンクル」', '求道の人造人間「エルムギガース」', '絶島の誘拐者「アブダクター」', '変化の使い魔「メタモルファ」'],
};
const ROULETTE = { 'α': 'ハイレベリングルーレット（13個）', 'β': '討伐・討滅戦ルーレット（5個）', 'γ': 'ノーマルレイドルーレット（5個）' };
const DISP = (k: 'α' | 'β' | 'γ', icon: number): Mat => ({
  id: `disp-${k}`, name: `ファントムディスペラー${k}`, icon: item(icon), group: '北征編',
  where: [...N_CE[k].map(c => `CE「${c}」（10個）`), '北部の FATE（3個）', ROULETTE[k]],
});

export const MATS: Mat[] = [
  { id: 'silver', name: '十二都市銀貨', icon: item(65119), group: '南征編', where: ['南部の CE・FATE'] },
  { id: 'gold', name: '十二都市金貨', icon: item(65118), group: '南征編', where: ['南部のモンスター討伐（金貨稼ぎ）'] },
  { id: 'magestone', name: '力の魔石', icon: item(21467), group: '南征編', where: ['フォークタワー：力の塔（1周で最大 30 個）'] },
  { id: 'fixative', name: 'フィキサチーフ', icon: gear(22653), group: '南征編', where: ['探査隊の古銭鑑定士で交換'],
    exchange: [{ label: '金貨 1,600 枚で交換', cost: { id: 'gold', n: 1600 } }] },
  { id: 'silverthread', name: '妖銀糸', icon: gear(21656), group: '南征編', where: ['探査隊の古銭鑑定士で交換'],
    exchange: [{ label: '銀貨 1,200 枚で交換', cost: { id: 'silver', n: 1200 } }] },
  { id: 'exfixative', name: 'エクスフィキサチーフ', icon: gear(22659), group: '南征編', where: ['探査隊の古銭鑑定士で交換'],
    exchange: [{ label: '力の魔石 10 個で交換', cost: { id: 'magestone', n: 10 } }] },
  { id: 'goldthread', name: '妖金糸', icon: gear(21657), group: '南征編', where: ['南部の銅箱・銀箱（低確率）'] },
  SOUTH_DEMI('青晶のデミアートマ', 'azurite', ['監視の瞳「アイルオブザーバー」', '波起こしの海魔「ナンム」', '金色の怪石「ゴールデンブロックス」'], ['忍び寄る爪「デスクロー」', '脳髄愛好家「マインドフレイア」', '怒れる人造人間「クレセント・バーサーカー」']),
  SOUTH_DEMI('碧晶のデミアートマ', 'verdigris', ['湿度の狩手「ディヒューミディファイア」', '土壌の守り手「マッドマッド」', 'カチカチのマジックポット'], ['封印大妖「クロイスターデーモン」']),
  SOUTH_DEMI('緑晶のデミアートマ', 'malachite', ['神罰の石獣「シジフォス」'], ['昏き篝火「ヒンキーパンク」', '神秘の偶像「ミシカルアイドル」', '模造されしもの「水晶竜」']),
  SOUTH_DEMI('橙晶のデミアートマ', 'realgar', ['進化せし怪蛇「アドバンスドエイビス」', '甲板の掃除人「巨大鳥」'], ['呪いの商亀「コイントートス」', '伝説の鮫「ニーム・ペタロドゥス」', 'セキュリティ・コマンドー']),
  SOUTH_DEMI('紫晶のデミアートマ', 'caput_mortuum', ['命の収奪者「ライフギャザラー」'], ['石造りの守護騎士たち', '復元された獅子像「リペアドライオン」', '二足の獅子「ランパントライオン」']),
  SOUTH_DEMI('黄晶のデミアートマ', 'orpiment', ['悲鳴の蒐集者「ロプロス」', '美しき呪殺者「イグゼクレーター」', 'しあわせのマジックポット'], ['鳥嫌いの巨獣「ネオガルラ」', '黒の連隊']),
  { id: 'whitesilver', name: '十二都市白銀貨', icon: item(65142), group: '北征編', where: ['北部の CE（1回 200 枚）', 'フォークタワー：魔の塔（4ボス撃破で 800 枚）'] },
  { id: 'platinum', name: '十二都市白金貨', icon: item(65143), group: '北征編', where: ['北部のモンスター討伐'] },
  { id: 'gofu', name: '魔の護符', icon: item(65141), group: '北征編', where: ['フォークタワー：魔の塔（ノーマルで 1周 最大 14 個）'] },
  { id: 'lastfix', name: 'ラストフィキサチーフ', icon: item(27627), group: '北征編', where: ['北部の銀箱・銅箱', '極フォークタワー：魔の塔のボスの宝箱（まれ）'],
    exchange: [
      { label: '白銀貨 1,200 枚で交換', cost: { id: 'whitesilver', n: 1200 } },
      { label: '白金貨 1,920 枚で交換', cost: { id: 'platinum', n: 1920 } },
      { label: '魔の護符 30 個で交換', cost: { id: 'gofu', n: 30 } },
      { label: '宝箱で集める', cost: null },
    ] },
  DISP('α', 26229), DISP('β', 26231), DISP('γ', 26230),
];
export const MAT = Object.fromEntries(MATS.map(m => [m.id, m])) as Record<string, Mat>;

// ─── 欲しいもの ───────────────────────────────────────────────────────────
export type Need = { id: string; n: number };
export type JobTarget = { id: string; name: string; need: Need[]; ce?: { name: string; shard: string } };

const cur = (id: string, n: number): Need[] => [{ id, n }];
export const JOBS: JobTarget[] = [
  { id: 'berserker', name: 'バーサーカー', need: [], ce: { name: '怒れる人造人間「クレセント・バーサーカー」', shard: 'バーサーカーのソウルシャード' } },
  { id: 'ranger', name: '狩人', need: [], ce: { name: '黒の連隊', shard: '狩人のソウルシャード' } },
  { id: 'oracle', name: '予言士', need: [], ce: { name: '二足の獅子「ランパントライオン」', shard: '予言士のソウルシャード' } },
  { id: 'timemage', name: '時魔道士', need: cur('silver', 1000) },
  { id: 'chemist', name: '薬師', need: cur('silver', 1000) },
  { id: 'cannoneer', name: '砲撃士', need: cur('silver', 1000) },
  { id: 'mystknight', name: '魔法剣士', need: cur('silver', 1000) },
  { id: 'dancer', name: '踊り子', need: cur('silver', 1000) },
  { id: 'geomancer', name: '風水士', need: cur('gold', 1600) },
  { id: 'samurai', name: '侍', need: cur('gold', 1600) },
  { id: 'thief', name: 'シーフ', need: cur('gold', 1600) },
  { id: 'gladiator', name: '剣闘士', need: cur('gold', 1600) },
  { id: 'bluemage', name: '青魔道士', need: [], ce: { name: '呪いを継ぐ者「ペイルマギア」', shard: 'ソウルシャード:青魔道士' } },
  { id: 'necromancer', name: 'ネクロマンサー', need: [], ce: { name: '死霊使いの亡霊「マギ・ネクロマンサー」', shard: 'ソウルシャード:ネクロマンサー' } },
  { id: 'ninja', name: '忍者', need: cur('whitesilver', 1000) },
  { id: 'whitemage', name: '白魔道士', need: cur('whitesilver', 1000) },
  { id: 'blackmage', name: '黒魔道士', need: cur('whitesilver', 1000) },
  { id: 'redmage', name: '赤魔道士', need: cur('whitesilver', 1000) },
  { id: 'dragoon', name: '竜騎士', need: cur('platinum', 1600) },
  { id: 'summoner', name: '召喚士', need: cur('platinum', 1600) },
];

export const SETS = [
  { id: 'defender', name: 'ディフェンダー' }, { id: 'slayer', name: 'スレイヤー' }, { id: 'striker', name: 'ストライカー' },
  { id: 'scout', name: 'スカウト' }, { id: 'ranger', name: 'レンジャー' }, { id: 'healer', name: 'ヒーラー' }, { id: 'caster', name: 'キャスター' },
];
export const SLOTS = ['頭', '胴', '手', '脚', '足'];

// 装備の段階。0=未所持、1=未強化、2=+1、3=+2、4=+3
export const GEAR = {
  south: {
    label: 'クレセントノート装備（南征編）',
    stages: ['未所持', '未強化', '+1', '+2'],
    step: [
      [{ id: 'silver', n: 4000 }],                                  // 購入
      [{ id: 'fixative', n: 3 }, { id: 'silverthread', n: 3 }],     // +1
      [{ id: 'exfixative', n: 6 }, { id: 'goldthread', n: 3 }],     // +2
    ] as Need[][],
  },
  north: {
    label: 'ファントムヴィジョン装備（北征編）',
    stages: ['未所持', '未強化', '+1', '+2', '+3'],
    step: [
      [{ id: 'whitesilver', n: 4000 }],
      [{ id: 'lastfix', n: 3 }],
      [{ id: 'lastfix', n: 4 }],
      [{ id: 'lastfix', n: 8 }],
    ] as Need[][],
  },
} as const;

export const QUESTS = [
  { id: 'atma', name: 'ファントムウェポン：クエスト「蜃気楼に包まれし武具」',
    need: ['azurite', 'verdigris', 'malachite', 'realgar', 'caput_mortuum', 'orpiment'].map(f => ({ id: `demi-${f}`, n: 3 })) },
  { id: 'disp', name: 'ファントムウェポン：クエスト「ファントム包丁の創造」',
    need: ['α', 'β', 'γ'].map(k => ({ id: `disp-${k}`, n: 100 })) },
];

// 装備のアイコン（各一覧ページと同じ番号。public/icons/gear）
export const GEAR_ICONS: Record<'south' | 'north', Record<string, Record<string, number>>> = {"south": {"defender": {"頭": 56815, "胴": 57207, "手": 56322, "脚": 57732, "足": 57824}, "slayer": {"頭": 56816, "胴": 57208, "手": 56323, "脚": 57733, "足": 57825}, "striker": {"頭": 56819, "胴": 57211, "手": 56326, "脚": 57736, "足": 57828}, "scout": {"頭": 56821, "胴": 57213, "手": 56328, "脚": 57738, "足": 57830}, "ranger": {"頭": 56820, "胴": 57212, "手": 56327, "脚": 57737, "足": 57829}, "healer": {"頭": 56817, "胴": 57209, "手": 56324, "脚": 57734, "足": 57826}, "caster": {"頭": 56818, "胴": 57210, "手": 56325, "脚": 57735, "足": 57827}}, "north": {"defender": {"頭": 56947, "胴": 57376, "手": 56451, "脚": 57469, "足": 57961}, "slayer": {"頭": 56948, "胴": 57377, "手": 56452, "脚": 57470, "足": 57962}, "striker": {"頭": 56950, "胴": 57379, "手": 56454, "脚": 57472, "足": 57964}, "ranger": {"頭": 56949, "胴": 57378, "手": 56453, "脚": 57471, "足": 57963}, "scout": {"頭": 56951, "胴": 57380, "手": 56455, "脚": 57473, "足": 57965}, "healer": {"頭": 56946, "胴": 57375, "手": 56450, "脚": 57468, "足": 57960}, "caster": {"頭": 56945, "胴": 57374, "手": 56449, "脚": 57467, "足": 57959}}};
// ファントムウェポンのクエストは、集める素材のアイコンで示す
export const QUEST_ICONS: Record<string, string[]> = {
  atma: ['azurite', 'verdigris', 'malachite', 'realgar', 'caput_mortuum', 'orpiment'].map(f => `/crescent-isle/icons/demiatma/${f}.png`),
  disp: [26229, 26231, 26230].map(i => `/crescent-isle/icons/items/0${i}.png`),
};

// ─── 自分のジョブ ───────────────────────────────────────────────────────────
// 装備のセットはジョブで決まる（装備一覧ページと同じ割り当て）
export type Role = 'tank' | 'healer' | 'melee' | 'ranged' | 'caster';
export const MY_JOBS: { name: string; icon: number; role: Role; set: string }[] = [
  { name: 'ナイト', icon: 62119, role: 'tank', set: 'defender' }, { name: '戦士', icon: 62121, role: 'tank', set: 'defender' },
  { name: '暗黒騎士', icon: 62132, role: 'tank', set: 'defender' }, { name: 'ガンブレイカー', icon: 62137, role: 'tank', set: 'defender' },
  { name: '白魔道士', icon: 62124, role: 'healer', set: 'healer' }, { name: '学者', icon: 62128, role: 'healer', set: 'healer' },
  { name: '占星術師', icon: 62133, role: 'healer', set: 'healer' }, { name: '賢者', icon: 62140, role: 'healer', set: 'healer' },
  { name: 'モンク', icon: 62120, role: 'melee', set: 'striker' }, { name: '侍', icon: 62134, role: 'melee', set: 'striker' },
  { name: '竜騎士', icon: 62122, role: 'melee', set: 'slayer' }, { name: 'リーパー', icon: 62139, role: 'melee', set: 'slayer' },
  { name: '忍者', icon: 62130, role: 'melee', set: 'scout' }, { name: 'ヴァイパー', icon: 62141, role: 'melee', set: 'scout' },
  { name: '吟遊詩人', icon: 62123, role: 'ranged', set: 'ranger' }, { name: '機工士', icon: 62131, role: 'ranged', set: 'ranger' },
  { name: '踊り子', icon: 62138, role: 'ranged', set: 'ranger' },
  { name: '黒魔道士', icon: 62125, role: 'caster', set: 'caster' }, { name: '召喚士', icon: 62127, role: 'caster', set: 'caster' },
  { name: '赤魔道士', icon: 62135, role: 'caster', set: 'caster' }, { name: 'ピクトマンサー', icon: 62142, role: 'caster', set: 'caster' },
];
export const ROLE_LABEL: Record<Role, string> = { tank: 'タンク', healer: 'ヒーラー', melee: '近接DPS', ranged: '遠隔物理DPS', caster: 'キャスター' };

// 塔攻略のおすすめサポートジョブ（サポートジョブの名前）。
// 力の塔・極魔の塔は Game8 の「ロール別おすすめサポートジョブ」（698229・805047、2026-09-01 更新）、
// 魔の塔（ノーマル）はロール別の記載が無く、全体のおすすめ（802882、2026-08-20 更新）。
export const TOWER_RECOMMEND: { tower: string; short: string; byRole?: Record<Role, string[]>; all?: string[] }[] = [
  { tower: '力の塔', short: '力', byRole: {
    tank: ['ナイト', '薬師', 'バーサーカー'], healer: ['風水士', '吟遊詩人', '砲撃士'], melee: ['侍', '狩人', 'シーフ'],
    ranged: ['シーフ', '吟遊詩人', '狩人', '侍'], caster: ['時魔道士', '狩人', 'シーフ', '侍'] } },
  { tower: '魔の塔', short: '魔', all: ['砲撃士', 'シーフ', '剣闘士', '侍', '竜騎士', '召喚士', '黒魔道士', '白魔道士', 'バーサーカー'] },
  { tower: '極魔の塔', short: '極', byRole: {
    tank: ['ナイト', '白魔道士', 'すっぴん'], healer: ['踊り子', '吟遊詩人', '魔法剣士', '白魔道士', 'シーフ'], melee: ['侍', '狩人'],
    ranged: ['シーフ', '踊り子', '狩人', '魔法剣士'], caster: ['時魔道士', '黒魔道士', '狩人', '侍'] } },
];
