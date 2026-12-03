<script lang="ts">
  // 入手チェッカー：欲しいものを指定すると、足りない素材と行き先を出す。手持ち（数・装備の段階・持っているジョブ）をメモできる。
  // 保存はこのブラウザの localStorage だけ（サーバーには送らない）。
  import { onMount } from 'svelte';
  import { MATS, JOBS, SETS, SLOTS, GEAR, QUESTS, QUEST_ICONS, GEAR_ICONS, MY_JOBS, ROLE_LABEL, TOWER_RECOMMEND, type Need } from '../../data/checker';
  import { RECORDS, type LoreRecord } from '../../data/records';
  import GearGrid from './GearGrid.svelte';

  const KEY = 'crescent-isle-checker-v1';
  const BASE = '/crescent-isle';

  type GearKind = 'south' | 'north';
  type Want =
    | { key: string; kind: 'job'; ref: string }
    | { key: string; kind: GearKind; ref: string; slot: string; to: number }
    | { key: string; kind: 'quest'; ref: string }
    | { key: string; kind: 'record'; ref: string };
  type Have = { jobs: string[]; quests: string[]; records: string[]; gear: Record<GearKind, Record<string, number>> };

  let wants: Want[] = [];
  let owned: Record<string, number> = {};      // 素材・通貨の数
  let have: Have = { jobs: [], quests: [], records: [], gear: { south: {}, north: {} } };  // 持っているジョブ・済んだクエスト・持っている探査記録・装備の今の段階
  let exch: Record<string, number> = {};       // 交換する素材ごとに、選んだ交換方法の番号
  let myJob = '';                              // 自分のジョブ（空なら全部の装備を出す）
  let loaded = false;

  const newKey = () => `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const gk = (set: string, slot: string) => `${set}:${slot}`;

  onMount(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || '{}');
      have = { jobs: s.have?.jobs ?? [], quests: s.have?.quests ?? [], records: s.have?.records ?? [], gear: { south: s.have?.gear?.south ?? {}, north: s.have?.gear?.north ?? {} } };
      // 以前の保存データ：「全部位」は部位ごとに分け、欲しいものの「今の段階」は手持ちの装備へ移す
      wants = (s.wants ?? []).flatMap((w: any) => {
        if (w.kind !== 'south' && w.kind !== 'north') return [w];
        const slots = w.slot === 'all' ? SLOTS : [w.slot];
        return slots.map((sl: string) => {
          if (w.from > 0) have.gear[w.kind as GearKind][gk(w.ref, sl)] = Math.max(have.gear[w.kind as GearKind][gk(w.ref, sl)] ?? 0, w.from);
          return { key: `${w.key}-${sl}`, kind: w.kind, ref: w.ref, slot: sl, to: w.to };
        });
      });
      owned = s.owned ?? {}; exch = s.exch ?? {}; myJob = s.myJob ?? '';
    } catch { /* 壊れていたら空から */ }
    loaded = true;
  });
  $: if (loaded) localStorage.setItem(KEY, JSON.stringify({ wants, owned, have, exch, myJob }));

  // ─── 自分のジョブ ───
  $: me = MY_JOBS.find(j => j.name === myJob);
  $: shownSets = me ? SETS.filter(st => st.id === me.set) : SETS;
  $: recommend = (() => {
    const r: Record<string, string[]> = {};
    if (!me) return r;
    for (const t of TOWER_RECOMMEND) for (const n of (t.byRole ? t.byRole[me.role] : t.all) ?? []) (r[n] ??= []).push(t.short);
    return r;
  })();

  // ─── 手持ちの装備から、今の段階を決める ───
  // 北征編は、南征編の +1／+2 を同じ種類・部位の +1／+2 と交換できる（ゲームデータ SpecialShop 1771034・1771035）
  $: haveStage = (kind: GearKind, set: string, slot: string) => have.gear[kind][gk(set, slot)] ?? 0;
  $: fromOf = (kind: GearKind, set: string, slot: string) => {
    const own = haveStage(kind, set, slot);
    if (kind === 'south') return { from: own, swap: false };
    const south = haveStage('south', set, slot);
    return south >= 2 && south > own ? { from: south, swap: true } : { from: own, swap: false };
  };

  // ─── 欲しいもの ───
  const TABS: { id: Want['kind']; label: string }[] = [
    { id: 'job', label: 'サポートジョブ' }, { id: 'south', label: '南征装備' },
    { id: 'north', label: '北征装備' }, { id: 'quest', label: 'ファントムウェポン' },
    { id: 'record', label: '探査記録' },
  ];
  let tab: Want['kind'] = 'job';
  const MEMO_TABS = [{ id: 'mats', label: '素材・通貨' }, ...TABS];
  let memoTab = 'mats';

  $: isWanted = (kind: string, ref: string) => wants.some(w => w.kind === kind && w.ref === ref);
  function toggle(kind: 'job' | 'quest' | 'record', ref: string) {
    wants = isWanted(kind, ref) ? wants.filter(w => !(w.kind === kind && w.ref === ref)) : [...wants, { key: newKey(), kind, ref }];
  }
  const remove = (key: string) => (wants = wants.filter(w => w.key !== key));

  $: gearWant = (kind: GearKind, set: string, slot: string) =>
    wants.find(w => w.kind === kind && w.ref === set && 'slot' in w && w.slot === slot) as Extract<Want, { slot: string }> | undefined;
  // 欲しいもののボタン：押した段階を目標にする。同じ段階をもう一度押すと外す。今の段階以下は押せない
  function setTarget(kind: GearKind, set: string, slot: string, to: number, force?: boolean) {
    const cur = gearWant(kind, set, slot);
    if (to <= fromOf(kind, set, slot).from) return;
    if (cur && cur.to === to && !force) { wants = wants.filter(w => w !== cur); return; }
    wants = cur ? wants.map(w => (w === cur ? { ...cur, to } : w)) : [...wants, { key: newKey(), kind, ref: set, slot, to }];
  }
  function setTargetAll(kind: GearKind, set: string, to: number) {
    const open = SLOTS.filter(sl => to > fromOf(kind, set, sl).from);
    const all = open.every(sl => gearWant(kind, set, sl)?.to === to);
    for (const sl of open) all ? setTarget(kind, set, sl, to) : setTarget(kind, set, sl, to, true);
  }
  // 表示中のタブで、まだ持っていないもの（装備は表示中のセットで、最大まで強化していない部位）を全部選ぶ。全部選ばれていれば外す
  type Pick = { kind: Want['kind']; ref: string; slot?: string; to?: number };
  $: gearTop = (kind: GearKind) => GEAR[kind].stages.length - 1;
  $: rest = ((): Pick[] => {
    if (tab === 'job') return JOBS.filter(j => !have.jobs.includes(j.id)).map(j => ({ kind: 'job', ref: j.id }));
    if (tab === 'quest') return QUESTS.filter(q => !have.quests.includes(q.id)).map(q => ({ kind: 'quest', ref: q.id }));
    if (tab === 'record') return RECORDS.filter(r => !have.records.includes(String(r.no))).map(r => ({ kind: 'record', ref: String(r.no) }));
    const kind = tab, top = gearTop(kind);
    return shownSets.flatMap(st => SLOTS.filter(sl => fromOf(kind, st.id, sl).from < top).map(sl => ({ kind, ref: st.id, slot: sl, to: top })));
  })();
  $: pickedOf = (p: Pick) => p.slot ? gearWant(p.kind as GearKind, p.ref, p.slot)?.to === p.to : isWanted(p.kind, p.ref);
  $: restAllOn = rest.length > 0 && rest.every(pickedOf);
  function pickRest() {
    if (restAllOn) {
      wants = wants.filter(w => !rest.some(p => p.kind === w.kind && p.ref === w.ref && (!p.slot || ('slot' in w && w.slot === p.slot))));
      return;
    }
    for (const p of rest) {
      if (pickedOf(p)) continue;
      if (p.slot) setTarget(p.kind as GearKind, p.ref, p.slot, p.to!, true);
      else wants = [...wants, { key: newKey(), kind: p.kind as 'job' | 'quest' | 'record', ref: p.ref }];
    }
  }
  $: restLabel = restAllOn ? '全部選んだのを外す'
    : tab === 'south' || tab === 'north' ? `残りの部位を全部${GEAR[tab].stages[gearTop(tab)]}にする`
    : '持っていないものを全部選ぶ';

  $: wantState = (kind: GearKind) => (set: string, slot: string, i: number): '' | 'on' | 'done' =>
    i <= fromOf(kind, set, slot).from ? 'done' : gearWant(kind, set, slot)?.to === i ? 'on' : '';

  // ─── 手持ちのメモ（装備の今の段階・持っているジョブ・済んだクエスト） ───
  function setHave(kind: GearKind, set: string, slot: string, i: number) {
    const g = { ...have.gear[kind] };
    if (g[gk(set, slot)] === i) delete g[gk(set, slot)]; else g[gk(set, slot)] = i;
    have = { ...have, gear: { ...have.gear, [kind]: g } };
  }
  function setHaveAll(kind: GearKind, set: string, i: number) {
    const all = SLOTS.every(sl => haveStage(kind, set, sl) === i);
    const g = { ...have.gear[kind] };
    for (const sl of SLOTS) all ? delete g[gk(set, sl)] : (g[gk(set, sl)] = i);
    have = { ...have, gear: { ...have.gear, [kind]: g } };
  }
  $: haveState = (kind: GearKind) => (set: string, slot: string, i: number): '' | 'on' | 'done' =>
    haveStage(kind, set, slot) === i ? 'on' : '';
  const toggleList = (list: string[], id: string) => (list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
  const toggleHaveJob = (id: string) => (have = { ...have, jobs: toggleList(have.jobs, id) });
  const toggleHaveQuest = (id: string) => (have = { ...have, quests: toggleList(have.quests, id) });
  const toggleHaveRecord = (id: string) => (have = { ...have, records: toggleList(have.records, id) });
  // 選んだものの「入手」：手持ちのメモに入れる（装備は押した段階を今の段階にする。途中の段階も押せる）
  function got(w: Want, stage?: number) {
    if (w.kind === 'job') have = { ...have, jobs: [...have.jobs, w.ref] };
    else if (w.kind === 'quest') have = { ...have, quests: [...have.quests, w.ref] };
    else if (w.kind === 'record') have = { ...have, records: [...have.records, w.ref] };
    else have = { ...have, gear: { ...have.gear, [w.kind]: { ...have.gear[w.kind], [gk(w.ref, w.slot)]: stage ?? w.to } } };
  }

  // ─── 探査記録 ───
  const REC_REGIONS = [{ id: 'south', label: '南征編（No.01〜30）', tower: '力の塔' }, { id: 'north', label: '北征編（No.31〜60）', tower: '魔の塔' }] as const;
  const recOf = (ref: string) => RECORDS.find(r => String(r.no) === ref);
  const recNo = (r: LoreRecord) => `No.${String(r.no).padStart(2, '0')}`;
  const recTower = (r: LoreRecord) => REC_REGIONS.find(g => g.id === r.region)!.tower;
  const recHow = (r: LoreRecord) => ({ story: 'クエスト', field: '探査地点', ce: 'CE', fate: 'FATE', tower: recTower(r) })[r.how];
  // 入手先：探査地点は座標、それ以外は対応する CE・FATE・塔・クエスト
  const recWhere = (r: LoreRecord) =>
    r.how === 'field' ? `${r.region === 'south' ? '南征編' : '北征編'}の探査地点 ${r.coord}${r.note ? `（${r.note}）` : ''}`
    : r.how === 'ce' ? `${r.source}でまれに出る`
    : r.how === 'tower' ? `フォークタワー：${recTower(r)}の${r.source}`
    : r.source ?? '';

  const jobCost = (j: typeof JOBS[number]) => j.ce ? 'CE でソウルシャード'
    : j.need.map(n => `${{ silver: '銀貨', gold: '金貨', whitesilver: '白銀貨', platinum: '白金貨' }[n.id] ?? n.id} ${n.n.toLocaleString('ja-JP')}`).join('');
  const gearIcon = (kind: GearKind, set: string, slot: string) =>
    `${BASE}/icons/gear/${String(GEAR_ICONS[kind][set][slot]).padStart(6, '0')}.png`;

  function label(w: Want) {
    if (w.kind === 'job') return JOBS.find(j => j.id === w.ref)?.name ?? '';
    if (w.kind === 'quest') return QUESTS.find(q => q.id === w.ref)?.name.replace('ファントムウェポン：', '') ?? '';
    if (w.kind === 'record') { const r = recOf(w.ref); return r ? `探査記録 ${recNo(r)} ${r.name}` : ''; }
    return `${w.kind === 'south' ? 'クレセントノート' : 'ファントムヴィジョン'} ${SETS.find(s => s.id === w.ref)?.name}・${w.slot}`;
  }
  function wantIcons(w: Want): string[] {
    if (w.kind === 'job') return [`${BASE}/icons/support-jobs/${w.ref}.png`];
    if (w.kind === 'quest') return QUEST_ICONS[w.ref] ?? [];
    if (w.kind === 'record') return [recOf(w.ref)?.icon ?? ''];
    return [gearIcon(w.kind, w.ref, w.slot)];
  }
  // 選んだものの状態：手持ちで足りていれば「持っている」
  $: doneOf = (w: Want) => w.kind === 'job' ? have.jobs.includes(w.ref)
    : w.kind === 'quest' ? have.quests.includes(w.ref)
    : w.kind === 'record' ? have.records.includes(w.ref)
    : fromOf(w.kind, w.ref, w.slot).from >= w.to;

  // ─── 必要数の計算 ───
  function needsOf(w: Want): Need[] {
    if (doneOf(w)) return [];
    if (w.kind === 'job') return JOBS.find(j => j.id === w.ref)?.need ?? [];
    if (w.kind === 'quest') return QUESTS.find(q => q.id === w.ref)?.need ?? [];
    if (w.kind === 'record') return [];
    const out: Need[] = [];
    for (let s = fromOf(w.kind, w.ref, w.slot).from; s < w.to; s++) for (const n of GEAR[w.kind].step[s]) out.push({ id: n.id, n: n.n });
    return out;
  }

  $: shards = (doOf => wants.filter(w => w.kind === 'job' && !doOf(w)).map(w => JOBS.find(j => j.id === w.ref)).filter(j => j?.ce))(doneOf);
  $: wantRecords = (doOf => wants.filter(w => w.kind === 'record' && !doOf(w)).map(w => recOf(w.ref)!).filter(Boolean).sort((a, b) => a.no - b.no))(doneOf);

  $: result = (() => {
    void have; void doneOf;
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
      const hv = owned[m.id] ?? 0;
      return { m, need: need[m.id], have: hv, short: Math.max(0, need[m.id] - hv), exchanged: viaExch[m.id] ?? 0 };
    }).sort((a, b) => Number(b.short > 0) - Number(a.short > 0));  // 足りないものを先に、そろったものは後ろへ
  })();
  $: shortCount = result.filter(r => r.short > 0).length;

  const fmt = (n: number) => n.toLocaleString('ja-JP');
  function setOwned(id: string, v: string) {
    const n = Math.max(0, Math.floor(Number(v) || 0));
    owned = { ...owned, [id]: n };
  }
  function clearAll() {
    if (confirm('欲しいものと手持ちのメモをすべて消します。よろしいですか')) {
      wants = []; owned = {}; exch = {}; have = { jobs: [], quests: [], records: [], gear: { south: {}, north: {} } };
    }
  }
  const STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z';
</script>

<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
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
    <div class="tab-tools">
      <button class="pick-rest" disabled={!rest.length} on:click={pickRest}>{restLabel}</button>
    </div>

    {#if tab === 'job'}
      <div class="tile-grid">
        {#each JOBS as j (j.id)}
          <button class="tile" class:on={isWanted('job', j.id)} class:done={have.jobs.includes(j.id)} disabled={have.jobs.includes(j.id)}
            aria-pressed={isWanted('job', j.id)} on:click={() => toggle('job', j.id)}>
            <img src={`${BASE}/icons/support-jobs/${j.id}.png`} alt="" class="tile-icon job" />
            <span class="tile-text"><span class="tile-name">{j.name}</span><span class="tile-sub">{have.jobs.includes(j.id) ? '持っている' : jobCost(j)}</span></span>
            {#if recommend[j.name]}
              <span class="star" title={`${ROLE_LABEL[me.role]}のおすすめ：${recommend[j.name].join('・')}`}><svg class="star-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={STAR} /></svg>{recommend[j.name].join('・')}</span>
            {/if}
          </button>
        {/each}
      </div>
      {#if me}
        <p class="legend"><svg class="star-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={STAR} /></svg>は{ROLE_LABEL[me.role]}で塔攻略におすすめのサポートジョブ（力＝力の塔、魔＝魔の塔、極＝極魔の塔）</p>
      {/if}
    {:else if tab === 'south' || tab === 'north'}
      <GearGrid kind={tab} sets={shownSets} state={wantState(tab)}
        pick={(set, sl, i) => setTarget(tab, set, sl, i)} pickAll={(set, i) => setTargetAll(tab, set, i)} />
    {:else if tab === 'record'}
      {#each REC_REGIONS as g}
        <h3 class="rec-head">{g.label}</h3>
        <div class="tile-grid">
          {#each RECORDS.filter(r => r.region === g.id) as r (r.no)}
            <button class="tile" class:on={isWanted('record', String(r.no))} class:done={have.records.includes(String(r.no))} disabled={have.records.includes(String(r.no))}
              aria-pressed={isWanted('record', String(r.no))} on:click={() => toggle('record', String(r.no))}>
              <img src={r.icon} alt="" class="tile-icon" />
              <span class="tile-text"><span class="tile-name">{recNo(r)} {r.name}</span><span class="tile-sub">{have.records.includes(String(r.no)) ? '持っている' : recHow(r)}</span></span>
            </button>
          {/each}
        </div>
      {/each}
    {:else}
      <div class="tile-grid">
        {#each QUESTS as q (q.id)}
          <button class="tile" class:on={isWanted('quest', q.id)} class:done={have.quests.includes(q.id)} disabled={have.quests.includes(q.id)}
            aria-pressed={isWanted('quest', q.id)} on:click={() => toggle('quest', q.id)}>
            <span class="quest-icons">{#each QUEST_ICONS[q.id] as src}<img {src} alt="" />{/each}</span>
            <span class="tile-text"><span class="tile-name">{q.name.replace('ファントムウェポン：', '')}</span>{#if have.quests.includes(q.id)}<span class="tile-sub">済み</span>{/if}</span>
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
          <li class:done={doneOf(w)}>
            <span class="want-icons" class:many={wantIcons(w).length > 1}>{#each wantIcons(w) as src}<img {src} alt="" class="want-icon" class:job={w.kind === 'job'} />{/each}</span>
            {#if (w.kind === 'south' || w.kind === 'north') && !doneOf(w)}
              <span class="want-body">
                <span>{label(w)}</span>
                <span class="stage">
                  {GEAR[w.kind].stages[fromOf(w.kind, w.ref, w.slot).from]}{#if fromOf(w.kind, w.ref, w.slot).swap}（南征から交換）{/if}
                  → {GEAR[w.kind].stages[w.to]}
                </span>
              </span>
              <span class="got-group"><span class="got-lead">入手</span>
                {#each GEAR[w.kind].stages as st, i}{#if i > fromOf(w.kind, w.ref, w.slot).from && i <= w.to}
                  <button class="got" title={`${st}を入手した`} on:click={() => got(w, i)}>{st}</button>
                {/if}{/each}
              </span>
            {:else}
              <span class="flex-1">{label(w)}</span>
              {#if doneOf(w)}
                <span class="stage">持っている</span>
              {:else}
                <button class="got" on:click={() => got(w)}>入手</button>
              {/if}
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
    {#if !result.length && !shards.length && !wantRecords.length}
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
        {#each wantRecords as r (r.no)}
          <li class="short">
            <div class="res-head">
              <img src={r.icon} alt="" class="mat-icon" />
              <span class="res-name">探査記録 {recNo(r)} {r.name}</span>
            </div>
            <p class="where">{recWhere(r)}{#if r.how === 'field'}　<a href={`${BASE}/records/#sec-${r.region}-field`} class="rec-link">地図で見る</a>{/if}</p>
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
  <div class="tabs" role="tablist">
    {#each MEMO_TABS as t}
      <button role="tab" aria-selected={memoTab === t.id} class:active={memoTab === t.id} on:click={() => (memoTab = t.id)}>{t.label}</button>
    {/each}
  </div>
  {#if memoTab === 'mats'}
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
  {:else if memoTab === 'job'}
    <p class="memo-lead">持っているサポートジョブ（ソウルシャードを持っているものも）を押してください。</p>
    <div class="tile-grid">
      {#each JOBS as j (j.id)}
        <button class="tile" class:on={have.jobs.includes(j.id)} aria-pressed={have.jobs.includes(j.id)} on:click={() => toggleHaveJob(j.id)}>
          <img src={`${BASE}/icons/support-jobs/${j.id}.png`} alt="" class="tile-icon job" />
          <span class="tile-text"><span class="tile-name">{j.name}</span></span>
        </button>
      {/each}
    </div>
  {:else if memoTab === 'south' || memoTab === 'north'}
    <p class="memo-lead">持っている装備の今の段階を押してください（もう一度押すと未所持）。{#if memoTab === 'south'}+1・+2 は北征編の同じ段階と交換できるので、北征編の計算にも使います。{/if}</p>
    <div class="memo-gear">
      <GearGrid kind={memoTab} sets={shownSets} state={haveState(memoTab)} verb="で持っている"
        pick={(set, sl, i) => setHave(memoTab, set, sl, i)} pickAll={(set, i) => setHaveAll(memoTab, set, i)} />
    </div>
  {:else if memoTab === 'record'}
    <p class="memo-lead">持っている探査記録を押してください。</p>
    {#each REC_REGIONS as g}
      <h3 class="rec-head">{g.label}</h3>
      <div class="tile-grid">
        {#each RECORDS.filter(r => r.region === g.id) as r (r.no)}
          <button class="tile" class:on={have.records.includes(String(r.no))} aria-pressed={have.records.includes(String(r.no))} on:click={() => toggleHaveRecord(String(r.no))}>
            <img src={r.icon} alt="" class="tile-icon" />
            <span class="tile-text"><span class="tile-name">{recNo(r)} {r.name}</span></span>
          </button>
        {/each}
      </div>
    {/each}
  {:else}
    <p class="memo-lead">済んだクエストを押してください。</p>
    <div class="tile-grid">
      {#each QUESTS as q (q.id)}
        <button class="tile" class:on={have.quests.includes(q.id)} aria-pressed={have.quests.includes(q.id)} on:click={() => toggleHaveQuest(q.id)}>
          <span class="quest-icons">{#each QUEST_ICONS[q.id] as src}<img {src} alt="" />{/each}</span>
          <span class="tile-text"><span class="tile-name">{q.name.replace('ファントムウェポン：', '')}</span></span>
        </button>
      {/each}
    </div>
  {/if}
  <p class="text-xs text-slate mt-4">入力した内容は、このブラウザの中だけに保存されます。</p>
</section>

<style>
  .tile:disabled, .tile.done { opacity: 0.4; cursor: default; }
  .tile.done:hover { background: theme('colors.night.100'); }
  .want-list li.done { color: theme('colors.slate.DEFAULT'); }
  .memo-lead { font-size: 0.78rem; color: theme('colors.slate.DEFAULT'); margin-bottom: 12px; }
  .memo-gear { max-width: 560px; }
  .tabs { display: flex; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; border-bottom: 1px solid theme('colors.night.300'); margin-bottom: 16px; }
  .tabs button { flex-shrink: 0; white-space: nowrap; padding: 8px; font-size: 0.8rem; color: theme('colors.slate.DEFAULT'); border-bottom: 2px solid transparent; margin-bottom: -1px; }
  .tab-tools { display: flex; justify-content: flex-end; margin: -8px 0 12px; }
  .pick-rest { padding: 4px 12px; font-size: 0.75rem; color: theme('colors.moon.dim'); border: 1px solid theme('colors.night.300'); border-radius: 6px; }
  .pick-rest:hover:not(:disabled) { background: theme('colors.night.200'); color: theme('colors.moon.DEFAULT'); }
  .pick-rest:disabled { opacity: 0.4; cursor: default; }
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
  .rec-head { font-size: 0.75rem; color: theme('colors.moon.dim'); margin: 16px 0 8px; }
  .rec-head:first-of-type { margin-top: 0; }
  .rec-link { color: theme('colors.teal.DEFAULT'); text-decoration: underline; }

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
  .gear-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 4px; }
  .gear-col { display: flex; flex-direction: column; align-items: stretch; gap: 4px; }
  .gear-top { width: 36px; height: 36px; margin: 0 auto; border-radius: 4px; object-fit: contain; }
  .gear-top.all { display: flex; align-items: center; justify-content: center; width: auto; font-size: 0.68rem; color: theme('colors.moon.dim'); }
  .stage-btn { padding: 4px 0; font-size: 0.75rem; border-radius: 6px; border: 1px solid theme('colors.night.300'); color: theme('colors.slate.DEFAULT'); background: theme('colors.night.100'); }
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
  .got { font-size: 0.72rem; color: theme('colors.teal.DEFAULT'); padding: 2px 8px; border: 1px solid theme('colors.teal.DEFAULT / 40%'); border-radius: 4px; }
  .want-body { flex: 1; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .got-group { display: inline-flex; flex-shrink: 0; align-items: center; gap: 4px; }
  .got-lead { font-size: 0.72rem; color: theme('colors.slate.DEFAULT'); }
  .got:hover { background: theme('colors.teal.DEFAULT / 15%'); color: theme('colors.moon.light'); }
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
