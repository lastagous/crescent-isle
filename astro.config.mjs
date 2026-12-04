import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';
import { lastmodOf } from './src/lib/lastmod.mjs';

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
        return lastmod ? { ...item, lastmod: lastmod.toISOString() } : item;
      },
    }),
  ],
  build: {
    assets: '_assets',
  },
});
