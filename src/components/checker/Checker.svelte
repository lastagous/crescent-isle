<script lang="ts">
  // 入手チェッカー：欲しいものを指定すると、足りない素材と行き先を出す。手持ちの数をメモできる。
  // 保存はこのブラウザの localStorage だけ（サーバーには送らない）。
  import { onMount } from 'svelte';
  import { MATS, JOBS, SETS, SLOTS, GEAR, QUESTS, GEAR_ICONS, QUEST_ICONS, MY_JOBS, ROLE_LABEL, TOWER_RECOMMEND, type Need } from '../../data/checker';

  const KEY = 'crescent-isle-checker-v1';
  const BASE = '/crescent-isle';

  type Want =
    | { key: string; kind: 'job'; ref: string }
    | { key: string; kind: 'south' | 'north'; ref: string; slot: string; from: number; to: number }
    | { key: string; kind: 'quest'; ref: string };

  let wants: Want[] = [];
  let owned: Record<string, number> = {};
  let exch: Record<string, number> = {};   // 交換する素材ごとに、選んだ交換方法の番号
  let myJob = '';                          // 自分のジョブ（空なら全部の装備を出す）
  let loaded = false;

  onMount(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || '{}');
      // 以前の「全部位」の指定は、部位ごとの5つに分ける
      wants = (s.wants ?? []).flatMap((w: Want) => (w.kind === 'south' || w.kind === 'north') && w.slot === 'all'
        ? SLOTS.map(sl => ({ ...w, key: `${w.key}-${sl}`, slot: sl })) : [w]);
      owned = s.owned ?? {}; exch = s.exch ?? {}; myJob = s.myJob ?? '';
    } catch { /* 壊れていたら空から */ }
    loaded = true;
  });
  $: if (loaded) localStorage.setItem(KEY, JSON.stringify({ wants, owned, exch, myJob }));

  // ─── 選ぶ（タブとマス目） ───
  const TABS: { id: Want['kind']; label: string }[] = [
    { id: 'job', label: 'サポートジョブ' },
    { id: 'south', label: '装備（南征編）' },
    { id: 'north', label: '装備（北征編）' },
    { id: 'quest', label: 'ファントムウェポン' },
  ];
  let tab: Want['kind'] = 'job';

  const keyOf = (kind: string, ref: string, slot = '') => `${kind}:${ref}:${slot}`;
  $: chosen = new Set(wants.map(w => keyOf(w.kind, w.ref, 'slot' in w ? w.slot : '')));

  function toggle(kind: Want['kind'], ref: string, slot = '') {
    const k = keyOf(kind, ref, slot);
    if (chosen.has(k)) { wants = wants.filter(w => keyOf(w.kind, w.ref, 'slot' in w ? w.slot : '') !== k); return; }
    const key = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    wants = [...wants, kind === 'south' || kind === 'north'
      ? { key, kind, ref, slot, from: 0, to: GEAR[kind].stages.length - 1 }
      : { key, kind, ref } as Want];
  }
  // セットの5部位をまとめて選ぶ／外す
  function toggleSet(kind: Want['kind'], ref: string) {
    const all = SLOTS.every(sl => chosen.has(keyOf(kind, ref, sl)));
    for (const sl of SLOTS) if (all === chosen.has(keyOf(kind, ref, sl))) toggle(kind, ref, sl);
  }
  const remove = (key: string) => (wants = wants.filter(w => w.key !== key));

  // 自分のジョブ：装備はそのジョブのセットだけ、サポートジョブは塔でのおすすめに星
  $: me = MY_JOBS.find(j => j.name === myJob);
  $: shownSets = me ? SETS.filter(st => st.id === me.set) : SETS;
  $: recommend = (() => {
    const r: Record<string, string[]> = {};
    if (!me) return r;
    for (const t of TOWER_RECOMMEND) for (const n of (t.byRole ? t.byRole[me.role] : t.all) ?? []) (r[n] ??= []).push(t.short);
    return r;
  })();

  // 装備の +値ボタン：押した段階を目標にする。同じ段階をもう一度押すと外す
  // wants が変わったら作り直す（画面の選択状態を追従させるため）
  $: gearWant = (kind: string, set: string, slot: string) =>
    wants.find(w => w.kind === kind && w.ref === set && 'slot' in w && w.slot === slot) as Extract<Want, { slot: string }> | undefined;
  function setTarget(kind: Want['kind'], set: string, slot: string, to: number) {
    const cur = gearWant(kind, set, slot);
    if (cur && cur.to === to) { wants = wants.filter(w => w !== cur); return; }
    if (cur) { wants = wants.map(w => w === cur ? { ...cur, to, from: Math.min(cur.from, to - 1) } : w); return; }
    const key = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    wants = [...wants, { key, kind, ref: set, slot, from: 0, to } as Want];
  }
  // 全部位の行：5部位まとめて同じ目標にする。すでに全部その目標なら外す
  function setTargetAll(kind: Want['kind'], set: string, to: number) {
    const all = SLOTS.every(sl => gearWant(kind, set, sl)?.to === to);
    for (const sl of SLOTS) {
      const cur = gearWant(kind, set, sl);
      if (all) setTarget(kind, set, sl, to);
      else if (!cur || cur.to !== to) setTarget(kind, set, sl, to);
    }
  }
  function setStage(key: string, field: 'from' | 'to', v: number) {
    wants = wants.map(w => {
      if (w.key !== key || !('from' in w)) return w;
      const n = { ...w, [field]: v };
      if (n.to <= n.from) field === 'from' ? (n.to = n.from + 1) : (n.from = n.to - 1);
      return n;
    });
  }

  const jobCost = (j: typeof JOBS[number]) => j.ce ? 'CE でソウルシャード'
    : j.need.map(n => `${{ silver: '銀貨', gold: '金貨', whitesilver: '白銀貨', platinum: '白金貨' }[n.id] ?? n.id} ${n.n.toLocaleString('ja-JP')}`).join('');
  const gearIcon = (kind: string, set: string, slot: string) =>
    `${BASE}/icons/gear/${String(GEAR_ICONS[kind as 'south' | 'north'][set][slot]).padStart(6, '0')}.png`;

  function label(w: Want) {
    if (w.kind === 'job') return JOBS.find(j => j.id === w.ref)?.name ?? '';
    if (w.kind === 'quest') return QUESTS.find(q => q.id === w.ref)?.name.replace('ファントムウェポン：', '') ?? '';
    return `${w.kind === 'south' ? 'クレセントノート' : 'ファントムヴィジョン'} ${SETS.find(s => s.id === w.ref)?.name}・${w.slot}`;
  }
  // 欲しいものの一覧に出すアイコン。装備の全部位は胴、クエストは集める素材を並べる
  function wantIcons(w: Want): string[] {
    if (w.kind === 'job') return [`${BASE}/icons/support-jobs/${w.ref}.png`];
    if (w.kind === 'quest') return QUEST_ICONS[w.ref] ?? [];
    return [gearIcon(w.kind, w.ref, w.slot)];
  }

  // ─── 必要数の計算 ───
  function needsOf(w: Want): Need[] {
    if (w.kind === 'job') return JOBS.find(j => j.id === w.ref)?.need ?? [];
    if (w.kind === 'quest') return QUESTS.find(q => q.id === w.ref)?.need ?? [];
    const out: Need[] = [];
    for (let s = w.from; s < w.to; s++) for (const n of GEAR[w.kind].step[s]) out.push({ id: n.id, n: n.n });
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
    <h2 class="text-base font-semibold text-moon-light mb-2">自分のジョブ</h2>
    <div class="my-jobs">
      {#each MY_JOBS as j (j.name)}
        <button class="my-job" class:on={myJob === j.name} aria-pressed={myJob === j.name} title={j.name} on:click={() => (myJob = myJob === j.name ? '' : j.name)}>
          <img src={`${BASE}/icons/jobs/${String(j.icon).padStart(6, '0')}.png`} alt={j.name} />
        </button>
      {/each}
    </div>

    <h2 class="text-base font-semibold text-moon-light mt-6 mb-4">欲しいもの</h2>
    <div class="tabs" role="tablist">
      {#each TABS as t}
        <button role="tab" aria-selected={tab === t.id} class:active={tab === t.id} on:click={() => (tab = t.id)}>{t.label}</button>
      {/each}
    </div>

    {#if tab === 'job'}
      <div class="tile-grid">
        {#each JOBS as j (j.id)}
          <button class="tile" class:on={chosen.has(keyOf('job', j.id))} aria-pressed={chosen.has(keyOf('job', j.id))} on:click={() => toggle('job', j.id)}>
            <img src={`${BASE}/icons/support-jobs/${j.id}.png`} alt="" class="tile-icon job" />
            <span class="tile-text"><span class="tile-name">{j.name}</span><span class="tile-sub">{jobCost(j)}</span></span>
            {#if recommend[j.name]}
              <span class="star" title={`${ROLE_LABEL[me.role]}のおすすめ：${recommend[j.name].join('・')}`}><svg class="star-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" /></svg>{recommend[j.name].join('・')}</span>
            {/if}
          </button>
        {/each}
      </div>
      {#if me}
        <p class="legend"><svg class="star-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" /></svg>は{ROLE_LABEL[me.role]}で塔攻略におすすめのサポートジョブ（力＝力の塔、魔＝魔の塔、極＝極魔の塔）</p>
      {/if}
    {:else if tab === 'south' || tab === 'north'}
      {#each shownSets as set (set.id)}
        <div class="set-row">
          <div class="set-head">{set.name}</div>
          <table class="gear-table">
            <tbody>
              <tr class="all-row">
                <td class="slot-cell"><span class="slot-name">全部位</span></td>
                <td class="stage-cell"><div class="stage-btns">
                  {#each GEAR[tab].stages as st, i}{#if i > 0}
                    <button class="stage-btn" class:on={SLOTS.every(sl => gearWant(tab, set.id, sl)?.to === i)} on:click={() => setTargetAll(tab, set.id, i)}>{st}</button>
                  {/if}{/each}
                </div></td>
              </tr>
              {#each SLOTS as sl}
                <tr>
                  <td class="slot-cell"><img src={gearIcon(tab, set.id, sl)} alt="" class="tile-icon" /><span class="slot-name">{sl}</span></td>
                  <td class="stage-cell"><div class="stage-btns">
                    {#each GEAR[tab].stages as st, i}{#if i > 0}
                      <button class="stage-btn" class:on={gearWant(tab, set.id, sl)?.to === i} aria-pressed={gearWant(tab, set.id, sl)?.to === i}
                        on:click={() => setTarget(tab, set.id, sl, i)}>{st}</button>
                    {/if}{/each}
                  </div></td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/each}
    {:else}
      <div class="tile-grid">
        {#each QUESTS as q (q.id)}
          <button class="tile" class:on={chosen.has(keyOf('quest', q.id))} aria-pressed={chosen.has(keyOf('quest', q.id))} on:click={() => toggle('quest', q.id)}>
            <span class="quest-icons">{#each QUEST_ICONS[q.id] as src}<img {src} alt="" />{/each}</span>
            <span class="tile-text"><span class="tile-name">{q.name.replace('ファントムウェポン：', '')}</span></span>
          </button>
        {/each}
      </div>
    {/if}

  </section>

  <div class="right-col">
  <!-- 選んだもの -->
  <section class="section-card">
    <h2 class="text-base font-semibold text-moon-light mb-2">選んだもの{#if wants.length}<span class="count">{wants.length}</span>{/if}</h2>
    {#if !wants.length}
      <p class="text-sm text-slate">まだ選んでいません。</p>
    {:else}
      <ul class="want-list">
        {#each wants as w (w.key)}
          <li>
            <span class="want-icons" class:many={wantIcons(w).length > 1}>{#each wantIcons(w) as src}<img {src} alt="" class="want-icon" class:job={w.kind === 'job'} />{/each}</span>
            <span class="flex-1">{label(w)}</span>
            {#if w.kind === 'south' || w.kind === 'north'}
              <span class="stage">
                <select value={w.from} aria-label="今の段階" on:change={e => setStage(w.key, 'from', Number(e.currentTarget.value))}>
                  {#each GEAR[w.kind].stages.slice(0, -1) as st, i}<option value={i}>{st}</option>{/each}
                </select>
                →
                <select value={w.to} aria-label="目標の段階" on:change={e => setStage(w.key, 'to', Number(e.currentTarget.value))}>
                  {#each GEAR[w.kind].stages as st, i}{#if i > 0}<option value={i}>{st}</option>{/if}{/each}
                </select>
              </span>
            {/if}
            <button class="remove" on:click={() => remove(w.key)}>削除</button>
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
      <p class="text-sm text-slate">欲しいものを選ぶと、ここに出ます。</p>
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
  .tabs { display: flex; flex-wrap: wrap; gap: 4px; border-bottom: 1px solid theme('colors.night.300'); margin-bottom: 16px; }
  .tabs button { padding: 8px 12px; font-size: 0.8rem; color: theme('colors.slate.DEFAULT'); border-bottom: 2px solid transparent; margin-bottom: -1px; }
  .tabs button:hover { color: theme('colors.moon.DEFAULT'); }
  .tabs button.active { color: theme('colors.moon.light'); border-bottom-color: theme('colors.teal.DEFAULT'); }

  .tile-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(148px, 1fr)); gap: 8px; }
  .tile {
    display: flex; align-items: center; gap: 8px; padding: 8px; text-align: left;
    border: 1px solid theme('colors.night.300'); border-radius: 8px; background: theme('colors.night.100');
  }
  .tile:hover { background: theme('colors.night.200'); }
  .tile.on { border-color: theme('colors.teal.DEFAULT'); background: theme('colors.teal.DEFAULT / 10%'); }
  .tile-icon { width: 32px; height: 32px; object-fit: contain; flex-shrink: 0; border-radius: 4px; }
  .tile-icon.job { width: auto; image-rendering: pixelated; }
  .tile-text { display: flex; flex-direction: column; min-width: 0; }
  .tile-name { font-size: 0.82rem; color: theme('colors.moon.DEFAULT'); line-height: 1.4; }
  .tile.on .tile-name { color: theme('colors.moon.light'); }
  .tile-sub { font-size: 0.68rem; color: theme('colors.slate.DEFAULT'); }
  .quest-icons { display: grid; grid-template-columns: repeat(3, 16px); flex-shrink: 0; }
  .quest-icons img { width: 16px; height: 16px; }

  .right-col { display: flex; flex-direction: column; gap: 24px; }
  .my-jobs { display: flex; flex-wrap: wrap; gap: 4px; }
  .my-job { padding: 2px; border: 1px solid transparent; border-radius: 6px; }
  .my-job img { width: 28px; height: 28px; display: block; }
  .my-job:hover { background: theme('colors.night.200'); }
  .my-job.on { border-color: theme('colors.teal.DEFAULT'); background: theme('colors.teal.DEFAULT / 15%'); }
  .my-jobs:has(.on) .my-job:not(.on) img { opacity: 0.45; }

  .tile { position: relative; }
  .star { position: absolute; top: 4px; right: 4px; font-size: 0.62rem; color: theme('colors.gold.DEFAULT'); white-space: nowrap; }
  .star-icon { display: inline-block; width: 10px; height: 10px; fill: theme('colors.gold.DEFAULT'); vertical-align: -1px; margin-right: 2px; }
  .legend { margin-top: 12px; font-size: 0.72rem; color: theme('colors.slate.DEFAULT'); }

  .set-row + .set-row { margin-top: 16px; }
  .set-head { font-size: 0.8rem; color: theme('colors.moon.dim'); margin-bottom: 4px; }
  .gear-table { width: 100%; border-collapse: collapse; }
  .gear-table td { padding: 4px 0; border-bottom: 1px solid theme('colors.night.300 / 50%'); vertical-align: middle; }
  .slot-cell { width: 1%; white-space: nowrap; padding-right: 12px !important; }
  .slot-cell .tile-icon { width: 28px; height: 28px; display: inline-block; vertical-align: middle; margin-right: 8px; }
  .slot-name { font-size: 0.8rem; color: theme('colors.moon.DEFAULT'); vertical-align: middle; }
  .all-row .slot-name { color: theme('colors.moon.dim'); }
  .stage-btns { display: flex; flex-wrap: wrap; gap: 4px; justify-content: flex-end; }
  .stage-btn { min-width: 56px; padding: 4px 8px; font-size: 0.75rem; border-radius: 6px; border: 1px solid theme('colors.night.300'); color: theme('colors.slate.DEFAULT'); background: theme('colors.night.100'); }
  .stage-btn:hover { background: theme('colors.night.200'); color: theme('colors.moon.DEFAULT'); }
  .stage-btn.on { border-color: theme('colors.teal.DEFAULT'); background: theme('colors.teal.DEFAULT / 15%'); color: theme('colors.moon.light'); }

  .stage { display: inline-flex; align-items: center; gap: 4px; font-size: 0.75rem; color: theme('colors.slate.DEFAULT'); }
  .stage select { padding: 4px 4px; font-size: 0.75rem; }
  .exch { display: flex; flex-direction: column; gap: 4px; }
  .exch span { font-size: 0.72rem; color: theme('colors.moon.dim'); }
  select, input {
    background: theme('colors.night.100'); color: theme('colors.moon.DEFAULT');
    border: 1px solid theme('colors.night.300'); border-radius: 6px;
    padding: 8px 8px; font-size: 0.85rem;
  }
  select:focus, input:focus { outline: none; border-color: theme('colors.teal.DEFAULT'); }

  .want-list { border-top: 1px solid theme('colors.night.300'); }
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
