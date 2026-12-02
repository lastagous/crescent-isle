<script lang="ts">
  // 入手チェッカー：欲しいものを指定すると、足りない素材と行き先を出す。手持ちの数をメモできる。
  // 保存はこのブラウザの localStorage だけ（サーバーには送らない）。
  import { onMount } from 'svelte';
  import { MATS, JOBS, SETS, SLOTS, GEAR, QUESTS, GEAR_ICONS, QUEST_ICONS, type Need } from '../../data/checker';

  const KEY = 'crescent-isle-checker-v1';
  const BASE = '/crescent-isle';

  type Want =
    | { key: string; kind: 'job'; ref: string }
    | { key: string; kind: 'south' | 'north'; ref: string; slot: string; from: number; to: number }
    | { key: string; kind: 'quest'; ref: string };

  let wants: Want[] = [];
  let owned: Record<string, number> = {};
  let exch: Record<string, number> = {};   // 交換する素材ごとに、選んだ交換方法の番号
  let loaded = false;

  onMount(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || '{}');
      wants = s.wants ?? []; owned = s.owned ?? {}; exch = s.exch ?? {};
    } catch { /* 壊れていたら空から */ }
    loaded = true;
  });
  $: if (loaded) localStorage.setItem(KEY, JSON.stringify({ wants, owned, exch }));

  // ─── 追加フォーム ───
  let kind: Want['kind'] = 'job';
  let ref = JOBS[0].id;
  let slot = 'all';
  let from = 0;
  let to = 1;
  $: options = kind === 'job' ? JOBS.map(j => ({ id: j.id, name: j.name }))
    : kind === 'quest' ? QUESTS.map(q => ({ id: q.id, name: q.name }))
    : SETS;
  $: if (!options.some(o => o.id === ref)) ref = options[0].id;
  $: stages = kind === 'south' || kind === 'north' ? GEAR[kind].stages : [];
  $: if (stages.length && to > stages.length - 1) to = stages.length - 1;
  $: if (to <= from) to = Math.min(from + 1, Math.max(stages.length - 1, 1));

  function add() {
    const key = `${Date.now()}`;
    const w: Want = kind === 'south' || kind === 'north' ? { key, kind, ref, slot, from, to } : { key, kind, ref } as Want;
    wants = [...wants, w];
  }
  const remove = (key: string) => (wants = wants.filter(w => w.key !== key));

  function label(w: Want) {
    if (w.kind === 'job') return `サポートジョブ：${JOBS.find(j => j.id === w.ref)?.name}`;
    if (w.kind === 'quest') return QUESTS.find(q => q.id === w.ref)?.name ?? '';
    const g = GEAR[w.kind];
    const set = SETS.find(s => s.id === w.ref)?.name;
    return `${g.label.replace(/（.*）/, '')} ${set}・${w.slot === 'all' ? '全部位' : w.slot}　${g.stages[w.from]} → ${g.stages[w.to]}`;
  }
  // 欲しいものの一覧に出すアイコン。装備の全部位は胴、クエストは集める素材を並べる
  function wantIcons(w: Want): string[] {
    if (w.kind === 'job') return [`${BASE}/icons/support-jobs/${w.ref}.png`];
    if (w.kind === 'quest') return QUEST_ICONS[w.ref] ?? [];
    const id = GEAR_ICONS[w.kind][w.ref]?.[w.slot === 'all' ? '胴' : w.slot];
    return id ? [`${BASE}/icons/gear/${String(id).padStart(6, '0')}.png`] : [];
  }

  // ─── 必要数の計算 ───
  function needsOf(w: Want): Need[] {
    if (w.kind === 'job') return JOBS.find(j => j.id === w.ref)?.need ?? [];
    if (w.kind === 'quest') return QUESTS.find(q => q.id === w.ref)?.need ?? [];
    const pieces = w.slot === 'all' ? SLOTS.length : 1;
    const out: Need[] = [];
    for (let s = w.from; s < w.to; s++) for (const n of GEAR[w.kind].step[s]) out.push({ id: n.id, n: n.n * pieces });
    return out;
  }

  $: shards = wants.filter(w => w.kind === 'job').map(w => JOBS.find(j => j.id === w.ref)).filter(j => j?.ce);

  $: result = (() => {
    const need: Record<string, number> = {};
    const viaExch: Record<string, number> = {};
    for (const w of wants) for (const n of needsOf(w)) need[n.id] = (need[n.id] ?? 0) + n.n;
    // 交換できる素材の不足分を、選んだ交換先の通貨・素材の必要数に足す
    for (const m of MATS) {
      if (!m.exchange || !need[m.id]) continue;
      const short = Math.max(0, need[m.id] - (owned[m.id] ?? 0));
      const opt = m.exchange[exch[m.id] ?? 0];
      if (short && opt?.cost) {
        need[opt.cost.id] = (need[opt.cost.id] ?? 0) + short * opt.cost.n;
        viaExch[opt.cost.id] = (viaExch[opt.cost.id] ?? 0) + short * opt.cost.n;
      }
    }
    return MATS.filter(m => need[m.id]).map(m => {
      const have = owned[m.id] ?? 0;
      return { m, need: need[m.id], have, short: Math.max(0, need[m.id] - have), exchanged: viaExch[m.id] ?? 0 };
    }).sort((a, b) => Number(b.short > 0) - Number(a.short > 0));  // 足りないものを先に、そろったものは後ろへ
  })();
  $: shortCount = result.filter(r => r.short > 0).length;

  const fmt = (n: number) => n.toLocaleString('ja-JP');
  function setOwned(id: string, v: string) {
    const n = Math.max(0, Math.floor(Number(v) || 0));
    owned = { ...owned, [id]: n };
  }
  function clearAll() {
    if (confirm('欲しいものと手持ちのメモをすべて消します。よろしいですか')) { wants = []; owned = {}; exch = {}; }
  }
</script>

<div class="grid lg:grid-cols-2 gap-6 items-start">
  <!-- 欲しいもの -->
  <section class="section-card">
    <h2 class="text-base font-semibold text-moon-light mb-4">欲しいもの</h2>
    <div class="form">
      <label>
        <span>種類</span>
        <select bind:value={kind}>
          <option value="job">サポートジョブ</option>
          <option value="south">{GEAR.south.label}</option>
          <option value="north">{GEAR.north.label}</option>
          <option value="quest">ファントムウェポン</option>
        </select>
      </label>
      <label>
        <span>{kind === 'south' || kind === 'north' ? '装備の種類' : '名前'}</span>
        <select bind:value={ref}>
          {#each options as o (o.id)}<option value={o.id}>{o.name}</option>{/each}
        </select>
      </label>
      {#if kind === 'south' || kind === 'north'}
        <label>
          <span>部位</span>
          <select bind:value={slot}>
            <option value="all">全部位（5つ）</option>
            {#each SLOTS as s}<option value={s}>{s}</option>{/each}
          </select>
        </label>
        <div class="stage-row">
          <label>
            <span>今</span>
            <select bind:value={from}>
              {#each stages.slice(0, -1) as st, i}<option value={i}>{st}</option>{/each}
            </select>
          </label>
          <label>
            <span>目標</span>
            <select bind:value={to}>
              {#each stages as st, i}{#if i > from}<option value={i}>{st}</option>{/if}{/each}
            </select>
          </label>
        </div>
      {/if}
      <button class="add-btn" on:click={add}>追加</button>
    </div>

    {#if wants.length}
      <ul class="want-list">
        {#each wants as w (w.key)}
          <li>
            <span class="want-icons" class:many={wantIcons(w).length > 1}>{#each wantIcons(w) as src}<img {src} alt="" class="want-icon" class:job={w.kind === 'job'} />{/each}</span>
            <span class="flex-1">{label(w)}</span>
            <button class="remove" on:click={() => remove(w.key)} aria-label="削除">削除</button>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <!-- 足りないもの -->
  <section class="section-card">
    <h2 class="text-base font-semibold text-moon-light mb-4">
      足りないもの{#if result.length}<span class="count">{shortCount} 種類</span>{/if}
    </h2>
    {#if !result.length && !shards.length}
      <p class="text-sm text-slate">左で欲しいものを追加してください。</p>
    {:else}
      <ul class="result-list">
        {#each shards as j}
          <li class="short">
            <div class="res-head">
              <img src={`${BASE}/icons/support-jobs/${j?.id}.png`} alt="" class="mat-icon" />
              <span class="res-name">{j?.ce?.shard}</span>
              <span class="res-num">1 個</span>
            </div>
            <p class="where">CE「{j?.ce?.name}」でまれに出る</p>
          </li>
        {/each}
        {#each result as r (r.m.id)}
          <li class:short={r.short > 0}>
            <div class="res-head">
              <img src={r.m.icon} alt="" class="mat-icon" />
              <span class="res-name">{r.m.name}</span>
              <span class="res-num">
                {#if r.short > 0}<strong>あと {fmt(r.short)}</strong>{:else}そろっている{/if}
                <span class="res-sub">{fmt(r.have)} / {fmt(r.need)}{#if r.exchanged}（うち交換に {fmt(r.exchanged)}）{/if}</span>
              </span>
            </div>
            {#if r.short > 0}
              {#if r.m.exchange}
                <label class="exch">
                  <span>手に入れ方</span>
                  <select value={exch[r.m.id] ?? 0} on:change={e => (exch = { ...exch, [r.m.id]: Number(e.currentTarget.value) })}>
                    {#each r.m.exchange as o, i}<option value={i}>{o.label}</option>{/each}
                  </select>
                </label>
              {/if}
              {#if !r.m.exchange || !r.m.exchange[exch[r.m.id] ?? 0]?.cost}
                <ul class="where-list">{#each r.m.where as w}<li>{w}</li>{/each}</ul>
              {/if}
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </section>
</div>

<!-- 手持ちのメモ -->
<section class="section-card mt-6">
  <div class="flex items-baseline justify-between gap-4 mb-4">
    <h2 class="text-base font-semibold text-moon-light">手持ちのメモ</h2>
    <button class="text-xs text-slate hover:text-moon" on:click={clearAll}>すべて消す</button>
  </div>
  {#each ['南征編', '北征編'] as g}
    <h3 class="text-xs text-moon-dim mb-2 mt-4 first:mt-0">{g}</h3>
    <div class="owned-grid">
      {#each MATS.filter(m => m.group === g) as m (m.id)}
        <label class="owned">
          <img src={m.icon} alt="" class="mat-icon" />
          <span class="owned-name">{m.name}</span>
          <input type="number" min="0" inputmode="numeric" value={owned[m.id] ?? ''} placeholder="0"
            on:change={e => setOwned(m.id, e.currentTarget.value)} />
        </label>
      {/each}
    </div>
  {/each}
  <p class="text-xs text-slate mt-4">入力した内容は、このブラウザの中だけに保存されます。</p>
</section>

<style>
  .form { display: flex; flex-direction: column; gap: 12px; }
  .form label, .exch { display: flex; flex-direction: column; gap: 4px; }
  .form label span, .exch span { font-size: 0.72rem; color: theme('colors.moon.dim'); }
  .stage-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  select, input {
    background: theme('colors.night.100'); color: theme('colors.moon.DEFAULT');
    border: 1px solid theme('colors.night.300'); border-radius: 6px;
    padding: 8px 8px; font-size: 0.85rem;
  }
  select:focus, input:focus { outline: none; border-color: theme('colors.teal.DEFAULT'); }
  .add-btn {
    align-self: flex-start; padding: 8px 20px; border-radius: 6px; font-size: 0.85rem; font-weight: 600;
    background: theme('colors.teal.DEFAULT'); color: theme('colors.night.DEFAULT');
  }
  .add-btn:hover { background: theme('colors.teal.glow'); }

  .want-list { margin-top: 20px; border-top: 1px solid theme('colors.night.300'); }
  .want-list li { display: flex; align-items: center; gap: 8px; padding: 8px 0; border-bottom: 1px solid theme('colors.night.300 / 50%'); font-size: 0.85rem; color: theme('colors.moon.DEFAULT'); }
  .want-icons { display: flex; flex-shrink: 0; gap: 2px; }
  .want-icon { width: 28px; height: 28px; object-fit: contain; border-radius: 4px; }
  .want-icon.job { width: auto; image-rendering: pixelated; }
  .many { display: grid; grid-template-columns: repeat(3, 16px); gap: 0; }
  .many .want-icon { width: 16px; height: 16px; border-radius: 2px; }
  .remove { font-size: 0.72rem; color: theme('colors.slate.DEFAULT'); padding: 2px 8px; border-radius: 4px; }
  .remove:hover { color: theme('colors.red.300'); background: theme('colors.night.300 / 50%'); }

  .count { margin-left: 8px; font-size: 0.75rem; font-weight: 400; color: theme('colors.slate.DEFAULT'); }
  .result-list > li { padding: 12px 0; border-bottom: 1px solid theme('colors.night.300 / 50%'); }
  .result-list > li:first-child { padding-top: 0; }
  .res-head { display: flex; align-items: center; gap: 8px; }
  .mat-icon { width: 20px; height: 20px; object-fit: contain; flex-shrink: 0; }
  .res-name { flex: 1; font-size: 0.85rem; color: theme('colors.moon.DEFAULT'); }
  .res-num { text-align: right; font-size: 0.8rem; color: theme('colors.slate.DEFAULT'); font-variant-numeric: tabular-nums; }
  .res-num strong { color: theme('colors.moon.light'); font-weight: 600; }
  .short .res-num strong { color: theme('colors.gold.DEFAULT'); }
  .res-sub { display: block; font-size: 0.7rem; }
  .exch { margin: 8px 0 0 28px; max-width: 240px; }
  .where, .where-list { margin: 4px 0 0 28px; font-size: 0.75rem; color: theme('colors.slate.DEFAULT'); line-height: 1.7; }
  .where-list li { list-style: disc; margin-left: 1em; padding: 0; border: 0; }

  .owned-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 8px 16px; }
  .owned { display: flex; align-items: center; gap: 8px; }
  .owned-name { flex: 1; font-size: 0.8rem; color: theme('colors.moon.DEFAULT'); }
  .owned input { width: 96px; text-align: right; font-variant-numeric: tabular-nums; }
</style>
