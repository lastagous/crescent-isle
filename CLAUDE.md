# クレセントアイル攻略ガイド — 開発ガイド

FF14 クレセントアイルの非公式攻略サイト。Astro (SSG) + Svelte + Tailwind CSS、GitHub Pages 配信（`base: /crescent-isle`）。ページ構成・セットアップは [README.md](README.md) 参照。

**ページやコンポーネントを追加・修正するときは、作業の前に `app-ui-design` スキルを読むこと。** スキルの規則とこのファイルのデザインシステムが食い違う場合は、このファイルを優先する。

このファイルは**デザインシステム**を記述する。新しいページ・コンポーネントを追加する際は、まずここに定義済みのトークン/クラスで表現できないか確認し、できない場合のみローカルに定義する。

## デザイントークン ([src/styles/palette.mjs](src/styles/palette.mjs))

色の定義は `palette.mjs` に置き、[tailwind.config.mjs](tailwind.config.mjs) と JS の両方がそこを参照する。

| トークン | 値 | 用途 |
|---|---|---|
| `night` (DEFAULT/50/100/200/300/line/ocean) | `#0a0f1e` 〜 `#243254`、`#1e3050`、`#0d1e35` | 背景階調。`night`=ページ背景、`night-50`=パネル背景、`night-200`=カード面、`night-300`=ホバー、`night-line`=罫線（`.section-card` やテーブル行）、`night-ocean`=マップの海 |
| `moon` (DEFAULT/light/dim/faint/ghost) | `#c8d8f0` / `#e2ecff` / `#8aa8d0` / `#6b8aad` / `#4a6580` | 本文テキスト。`moon-light`=見出し・強調、`moon-dim`=補助ラベル、`moon-faint`=注記などさらに控えめな文字、`moon-ghost`=ヒント・プレースホルダーなど最も弱い文字 |
| `teal` (DEFAULT/dark/glow) | `#2dd4bf` / `#0d9488` / `#5eead4` | アクセントカラー（リンク・アクティブ状態・強調枠） |
| `gold` (DEFAULT/dim/pale/antique) | `#fbbf24` / `#d97706` / `#fde68a` / `#d4af37` | 注意喚起・Tips・報酬系の強調。`gold-antique`=ジョブ紋章の光（`.crest-glow`） |
| `crimson` (DEFAULT/dark) | `#f43f5e` / `#9f1239` | 警告・ボス・危険表示 |
| `slate` (DEFAULT/light) | `#94a3b8` / `#cbd5e1` | 中立・非アクティブ表示 |

フォント: `font-display`(Cinzel, 見出し用) / `font-body`(Noto Sans JP, 本文既定) / `font-mono`(JetBrains Mono, 数値・バッジ)。
`h1`〜`h4` は `global.css` の `@layer base` で自動的に `font-display` になる。

**新しい色が必要な場合は raw hex ではなく `palette.mjs` にトークンを追加すること。** raw hex / rgba は書かない。書き方は場所によって変わる:

- クラス: `text-teal`、`bg-crimson/10`、`border-night-line`
- `<style>` 内: `theme('colors.teal.glow')`、`theme('colors.teal.DEFAULT / 15%')`（Svelte の `<style>` でも使える）
- JS・SVG 属性: `import { palette, tw } from '../styles/palette.mjs'` して `palette.teal.DEFAULT`、`tw.red[400]`。半透明は SVG の `fill-opacity` / `stroke-opacity` で表す

ジョブ色・マーカー色・北/南の区別など、役割ごとに塗り分ける色には Tailwind 標準パレット（`red-400`、`blue-400` など）を使ってよい。

## 共通コンポーネントクラス ([global.css](src/styles/global.css) `@layer components`)

| クラス | 用途 |
|---|---|
| `.section-card` | カード状コンテナ（背景 `night-200` + 枠線 + 角丸 + glow shadow） |
| `.badge` / `.badge-teal` `.badge-gold` `.badge-red` `.badge-slate` | インラインラベル（種別・状態タグ）。色バリエーションが必要な場合はここに追加する（ページローカルに `.badge-*` を作らない） |
| `.btn` / `.btn-teal` `.btn-ghost` | ボタン。新しいボタン種別（outline 等）もここに追加する |
| `.divider` | セクション区切りの横線 |
| `.page-hero` | ページ冒頭のヒーローセクション（背景グロー付き） |
| `.data-table` | テーブル共通スタイル（th/td/hover） |
| `.job-name-cell` / `.job-crest-icon` / `.crest-glow` | ジョブ紋章アイコン付きセル。`.crest-glow` は紋章の金色の光 |

## ページ構造の型

すべてのコンテンツページ（[chests](src/pages/chests.astro), [fate](src/pages/fate.astro), [gear](src/pages/gear.astro), [leveling](src/pages/leveling.astro), [records](src/pages/records.astro), [story](src/pages/story.astro), [support-jobs](src/pages/support-jobs.astro), [tower](src/pages/tower.astro)）は以下の型に従う:

```astro
<BaseLayout title="..." description="...">
  <div class="page-hero">
    <div class="container mx-auto px-4 pt-16 pb-8 relative z-10">
      <h1 class="font-display text-4xl md:text-5xl text-moon-light">ページタイトル</h1>
    </div>
  </div>

  <div class="container mx-auto px-4 py-12 max-w-6xl">
    <!-- 2カラム構成の場合: <div class="flex gap-8 ..."> 本文 + 右サイドTOC -->
    <section id="sec-xxx" class="mb-12">
      <h2 class="font-display text-sm text-moon-dim uppercase tracking-widest mb-5 border-b border-night-300/60 pb-2">
        セクション見出し
      </h2>
      ...
    </section>
  </div>
</BaseLayout>
```

- **hero部分**（`.page-hero` + `h1.font-display.text-4xl.md:text-5xl.text-moon-light`）は全ページで完全に統一されている。維持すること。
- **h2セクション見出し**（`font-display text-sm text-moon-dim uppercase tracking-widest mb-5 border-b border-night-300/60 pb-2`）も定型。新セクションはこのクラス文字列をそのまま流用する。
- **本文コンテナの `max-w-*`** は `max-w-6xl` が既定。例外は `gear` の `max-w-7xl` だけ（フィルターサイドバーが横に付くため。意図的）。上下の余白は全ページ `py-12`。
- **右サイドTOC**: `TableOfContents.svelte`（`client:visible`、`items={tocItems}` で見出しリストを渡す）が leveling / records / story / support-jobs で使用。tower のみ独自の `TocObserver.svelte` を使用（階層ナビゲーションという別要件のため意図的）。

## 拡張時のルール

1. バッジやボタンの新しいバリエーションが必要 → まず `.badge-*` / `.btn-*` に追加できないか検討し、`global.css` に追加する。ページの `<style>` に類似クラスを再定義しない。
2. 色は必ずトークン経由（`text-teal`, `bg-crimson/10` 等）。raw hex / rgba を書かない。
3. 複数ページで同じマークアップ（例: 職業アイコン付きセル）が出てきたら、2箇所目が出た時点で `global.css` の共通クラスか共有 Astro コンポーネントに切り出す。
4. ページ本文の `max-w-*` を `6xl` 以外にする場合は理由をコメントで残す。

## 既知の課題（backlog）

設計監査で見つかった、意図的な差別化ではなさそうな逸脱。対応時はこのセクションから削除する。

（なし）