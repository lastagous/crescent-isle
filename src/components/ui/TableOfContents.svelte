<script lang="ts">
  import { onMount } from 'svelte';

  export let items: { id: string; label: string; sub?: { id: string; label: string; icon?: string }[] }[] = [];

  const HEADER_H = 64;   // fixed header height (h-16)
  const MARGIN   = 16;   // extra breathing room below header

  let activeId = '';

  // すべての id をフラットに展開（上から順）
  const allIds: string[] = [];
  for (const item of items) {
    allIds.push(item.id);
    if (item.sub) for (const s of item.sub) allIds.push(s.id);
  }

  // クリック: ヘッダー分を引いたオフセットでスムーズスクロール
  function handleClick(e: MouseEvent, id: string) {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - HEADER_H - MARGIN;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    activeId = id;
  }

  // スクロール: 「ヘッダー + MARGIN より上に top が来たセクションのうち最後のもの」がアクティブ
  function updateActive() {
    const threshold = HEADER_H + MARGIN + 8;
    let found = '';
    for (const id of allIds) {
      const el = document.getElementById(id);
      if (!el) continue;
      if (el.getBoundingClientRect().top <= threshold) found = id;
    }
    activeId = found || allIds[0] || '';
  }

  onMount(() => {
    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    return () => window.removeEventListener('scroll', updateActive);
  });
</script>

<!--
  sticky top は CSS で固定。
  top 値 = ヘッダー高さ + 少し余白
  max-height で画面に収まるようにし、溢れたらスクロール可能に。
-->
<nav
  class="toc-nav"
  style="position: sticky; top: {HEADER_H + MARGIN}px; max-height: calc(100vh - {HEADER_H + MARGIN + 16}px);"
>
  <div class="toc-title">目次</div>
  <ul class="toc-list">
    {#each items as item}
      <li>
        <a
          href="#{item.id}"
          class="toc-link"
          class:active={activeId === item.id}
          on:click={(e) => handleClick(e, item.id)}
        >{item.label}</a>
        {#if item.sub?.length}
          <ul class="toc-sublist">
            {#each item.sub as s}
              <li>
                <a
                  href="#{s.id}"
                  class="toc-sublink"
                  class:active={activeId === s.id}
                  on:click={(e) => handleClick(e, s.id)}
                >
                  {#if s.icon}
                    <img src={s.icon} alt="" class="toc-icon" aria-hidden="true" />
                  {/if}
                  {s.label}
                </a>
              </li>
            {/each}
          </ul>
        {/if}
      </li>
    {/each}
  </ul>
</nav>

<style>
.toc-nav {
  /* 背景画像を透かさない（塔のページの目次とそろえた面） */
  padding: 0.75rem;
  background: theme('colors.night.50');
  border: 1px solid theme('colors.white / 7%');
  border-radius: 0.75rem;
  font-size: 0.75rem;
  line-height: 1.4;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: theme('colors.white / 10%') transparent;
}
.toc-nav::-webkit-scrollbar { width: 3px; }
.toc-nav::-webkit-scrollbar-track { background: transparent; }
.toc-nav::-webkit-scrollbar-thumb { background: theme('colors.white / 12%'); border-radius: 2px; }

.toc-title {
  font-size: 0.65rem;
  letter-spacing: 0.1em;
  color: theme('colors.moon.faint');
  margin-bottom: 0.75rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid theme('colors.white / 8%');
}
.toc-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.05rem;
}
.toc-sublist {
  list-style: none;
  padding: 0;
  margin: 0.05rem 0 0.2rem 0.65rem;
  display: flex;
  flex-direction: column;
}
.toc-link {
  display: block;
  padding: 0.22rem 0.5rem;
  border-radius: 0.25rem;
  color: theme('colors.moon.faint');
  text-decoration: none;
  transition: color 0.12s, background 0.12s;
  border-left: 2px solid transparent;
}
.toc-link:hover {
  color: theme('colors.moon.DEFAULT');
  background: theme('colors.white / 4%');
}
.toc-link.active {
  color: theme('colors.teal.DEFAULT');
  border-left-color: theme('colors.teal.DEFAULT');
  background: theme('colors.teal.DEFAULT / 7%');
}
.toc-sublink {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.14rem 0.5rem;
  border-radius: 0.2rem;
  color: theme('colors.moon.ghost');
  text-decoration: none;
  font-size: 0.7rem;
  transition: color 0.12s, background 0.12s;
  border-left: 2px solid transparent;
}
.toc-icon {
  width: 1rem;
  height: 1rem;
  object-fit: contain;
  flex-shrink: 0;
  opacity: 0.6;
  filter: drop-shadow(0 0 2px theme('colors.gold.antique / 40%'));
}
.toc-sublink:hover .toc-icon,
.toc-sublink.active .toc-icon {
  opacity: 1;
}
.toc-sublink:hover { color: theme('colors.moon.dim'); }
.toc-sublink.active {
  color: theme('colors.teal.DEFAULT');
  border-left-color: theme('colors.teal.DEFAULT / 50%');
  background: theme('colors.teal.DEFAULT / 4%');
}
</style>
