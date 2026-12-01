// サイト独自の色トークン。tailwind.config.mjs と、JS で色を扱うコンポーネントの両方がここを参照する。
// Tailwind 標準パレット（red-400 など）を JS で使うときは `tw` を使う。
import tw from 'tailwindcss/colors';

export const palette = {
  night:   { DEFAULT: '#0a0f1e', 50: '#0d1425', 100: '#111828', 200: '#1a2540', 300: '#243254', line: '#1e3050', ocean: '#0d1e35' },
  moon:    { DEFAULT: '#c8d8f0', light: '#e2ecff', dim: '#8aa8d0', faint: '#6b8aad', ghost: '#4a6580' },
  teal:    { DEFAULT: '#2dd4bf', dark: '#0d9488', glow: '#5eead4' },
  gold:    { DEFAULT: '#fbbf24', dim: '#d97706', pale: '#fde68a', antique: '#d4af37' },
  crimson: { DEFAULT: '#f43f5e', dark: '#9f1239' },
  slate:   { DEFAULT: '#94a3b8', light: '#cbd5e1' },
};

export { tw };
