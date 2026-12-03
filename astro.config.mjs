import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

// サイトマップの lastmod：ページ本体と、そのページが直接読み込むファイルのうち、いちばん新しいコミットの日時。
// CI では履歴が要るので、deploy.yml の checkout は fetch-depth: 0 にしている。
function commitTime(file) {
  try {
    const out = execSync(`git log -1 --format=%cI -- "${file}"`, { encoding: 'utf8' }).trim();
    return out ? new Date(out) : null;
  } catch {
    return null;
  }
}
function lastmodOf(pathname) {
  const name = pathname.replace(/^\/crescent-isle\/?/, '').replace(/\/$/, '') || 'index';
  const page = `src/pages/${name}.astro`;
  if (!existsSync(page)) return undefined;
  const files = [page];
  for (const m of readFileSync(page, 'utf8').matchAll(/from\s+['"](\.{1,2}\/[^'"]+)['"]/g)) {
    const f = normalize(join(dirname(page), m[1])).replace(/\\/g, '/');
    if (existsSync(f)) files.push(f);
  }
  const times = files.map(commitTime).filter(Boolean);
  return times.length ? new Date(Math.max(...times)).toISOString() : undefined;
}

export default defineConfig({
  site: 'https://lastagous.com',
  base: '/crescent-isle',
  output: 'static',
  integrations: [
    svelte(),
    tailwind({
      applyBaseStyles: false,
    }),
    sitemap({
      serialize(item) {
        const lastmod = lastmodOf(new URL(item.url).pathname);
        return lastmod ? { ...item, lastmod } : item;
      },
    }),
  ],
  build: {
    assets: '_assets',
  },
});
