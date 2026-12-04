// ページの最終更新日：ページ本体と、そのページが直接読み込むファイルのうち、いちばん新しいコミットの日時。
// サイトマップの lastmod と、各ページの見出しの下の「最終更新日」で使う。
// CI では履歴が要るので、deploy.yml の checkout は fetch-depth: 0 にしている。
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

const cache = new Map();
function commitTime(file) {
  try {
    const out = execSync(`git log -1 --format=%cI -- "${file}"`, { encoding: 'utf8' }).trim();
    return out ? new Date(out) : null;
  } catch {
    return null;
  }
}

/** @returns {Date | undefined} */
export function lastmodOf(pathname) {
  const name = pathname.replace(/^\/crescent-isle\/?/, '').replace(/\/$/, '') || 'index';
  if (cache.has(name)) return cache.get(name);
  const page = `src/pages/${name}.astro`;
  let result;
  if (existsSync(page)) {
    const files = [page];
    for (const m of readFileSync(page, 'utf8').matchAll(/from\s+['"](\.{1,2}\/[^'"]+)['"]/g)) {
      const f = normalize(join(dirname(page), m[1])).replace(/\\/g, '/');
      if (existsSync(f)) files.push(f);
    }
    const times = files.map(commitTime).filter(Boolean);
    if (times.length) result = new Date(Math.max(...times));
  }
  cache.set(name, result);
  return result;
}
