import { palette } from './src/styles/palette.mjs';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      // Crescent Isle カラーパレット（定義は src/styles/palette.mjs）
      colors: palette,
      fontFamily: {
        // 見出しも本文も OS の日本語ゴシック（display は既存クラスとの互換のため body と同じにしている）
        display: ['-apple-system', 'BlinkMacSystemFont', '"Hiragino Sans"', '"Noto Sans JP"', '"Yu Gothic UI"', 'Meiryo', 'sans-serif'],
        body:    ['-apple-system', 'BlinkMacSystemFont', '"Hiragino Sans"', '"Noto Sans JP"', '"Yu Gothic UI"', 'Meiryo', 'sans-serif'],
        mono:    ['ui-monospace', '"SFMono-Regular"', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};
