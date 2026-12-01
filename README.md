# 🌙 クレセントアイル 攻略ガイド

**FF14 クレセントアイル**の総合攻略サイト。Astro × Svelte ハイブリッド構成で構築。

## 技術スタック

| 技術 | 用途 |
|------|------|
| [Astro](https://astro.build/) | 静的サイト生成（SSG）フレームワーク |
| [Svelte](https://svelte.dev/) | インタラクティブ UI コンポーネント |
| [Tailwind CSS](https://tailwindcss.com/) | スタイリング |
| GitHub Pages | ホスティング |

## ページ構成

```
/crescent-isle/
├── index          → support-jobs へリダイレクト
├── leveling       → レベリングのすすめ
├── story          → ストーリー一覧
├── support-jobs   → サポートジョブ一覧
├── gear           → 装備一覧（ジョブ・部位フィルター付き）
├── records        → 探査記録一覧
├── fate           → FATE・CE 一覧（マップ・FATEタイマー付き）
├── chests         → 宝箱の配置（宝箱・にんじん・エーテライトのマップ）
├── tower          → フォークタワー：力の塔 攻略ガイド（イディル式）
└── 404            → ページが見つからないとき
```

## Svelte コンポーネント

| コンポーネント | 機能 | 使用ページ |
|--------------|------|-----------|
| `layout/Header.svelte` | ヘッダーナビ（`navItems` で項目を定義） | 全ページ |
| `ui/MapViewer.svelte` | マーカー付きのマップ表示 | chests / fate / records |
| `ui/FateTimer.svelte` | FATE 発生タイマー | MapViewer 内 |
| `ui/GearFilter.svelte` | 装備のジョブ・部位フィルター | gear |
| `ui/TableOfContents.svelte` | 右サイドの目次 | leveling / records / story / support-jobs |
| `ui/TocObserver.svelte` | 階層ナビの目次スクロール連動 | tower |
| `ui/Accordion.svelte` | 開閉パネル | 未使用 |
| `ui/SpoilerToggle.svelte` | ネタバレ ON/OFF トグル | 未使用 |

デザインのルール（色トークン・共通クラス・ページの型）は [CLAUDE.md](CLAUDE.md) を参照。

## セットアップ

```bash
# 依存関係のインストール
npm install

# 開発サーバー起動 (http://localhost:4321)
npm run dev

# 本番ビルド
npm run build

# ビルド結果のプレビュー
npm run preview
```

## GitHub Pages デプロイ

`main` ブランチに push すると [.github/workflows/deploy.yml](.github/workflows/deploy.yml) で自動デプロイされる。

- 公開URL: `https://lastagous.com/crescent-isle/`
- `astro.config.mjs` の設定は `site: 'https://lastagous.com'`、`base: '/crescent-isle'`
- ページ内のリンクや画像のパスは `/crescent-isle/...` から始める（`import.meta.env.BASE_URL` を使うと base の変更に追従できる）
- SNS 共有時の画像は `public/og-default.png`（1200×630）。ページごとに変える場合は `BaseLayout` の `ogImage` に base 付きのパスを渡す

## カスタマイズ

- **カラーパレット** → `src/styles/palette.mjs` を変更（tailwind.config.mjs はここを読み込む）
- **フォント** → `src/styles/global.css` の Google Fonts インポートを変更
- **ナビゲーション** → `src/components/layout/Header.svelte` の `navItems` を更新
- **マップデータ** → chests / fate / records ページ内のマーカー配列に座標を入力

## ライセンス

FINAL FANTASY XIV © 2010–2024 SQUARE ENIX CO., LTD. All Rights Reserved.  
このサイトはファンが運営する非公式攻略サイトです。
