<script lang="ts">
  // 装備のマス目：セットごとに「全部位＋5部位」のアイコンを横に並べ、その下に 0 / +1 / +2 / +3 のボタン。
  // 欲しいもの（目標の段階）と手持ちのメモ（今の段階）の両方で使う。
  import { SLOTS, GEAR, GEAR_ICONS } from '../../data/checker';

  export let kind: 'south' | 'north';
  export let sets: { id: string; name: string }[];
  // ボタンの状態：'on'＝選ばれている、'done'＝手持ちで足りている（押せない）、''＝ふつう
  export let state: (set: string, slot: string, stage: number) => '' | 'on' | 'done';
  export let pick: (set: string, slot: string, stage: number) => void;
  export let pickAll: (set: string, stage: number) => void;
  export let verb = 'に';   // ボタンの説明（title）の言い回し

  const BASE = '/crescent-isle';
  const short = (st: string) => (st === '未強化' ? '0' : st);
  const icon = (set: string, slot: string) => `${BASE}/icons/gear/${String(GEAR_ICONS[kind][set][slot]).padStart(6, '0')}.png`;
  $: stages = GEAR[kind].stages;
  $: allState = (set: string, i: number) => {
    const s = SLOTS.map(sl => state(set, sl, i));
    return s.every(x => x === 'done') ? 'done' : s.every(x => x === 'on' || x === 'done') ? 'on' : '';
  };
</script>

{#each sets as set (set.id)}
  <div class="set-row">
    <div class="set-head">{set.name}</div>
    <div class="gear-grid">
      <div class="gear-col">
        <span class="gear-top all">全部位</span>
        {#each stages as st, i}{#if i > 0}
          <button class="stage-btn" class:on={allState(set.id, i) === 'on'} class:done={allState(set.id, i) === 'done'}
            disabled={allState(set.id, i) === 'done'} title={`全部位を${st}${verb}`} on:click={() => pickAll(set.id, i)}>{short(st)}</button>
        {/if}{/each}
      </div>
      {#each SLOTS as sl}
        <div class="gear-col">
          <img src={icon(set.id, sl)} alt={sl} title={`${set.name}・${sl}`} class="gear-top" />
          {#each stages as st, i}{#if i > 0}
            <button class="stage-btn" class:on={state(set.id, sl, i) === 'on'} class:done={state(set.id, sl, i) === 'done'}
              disabled={state(set.id, sl, i) === 'done'} aria-pressed={state(set.id, sl, i) === 'on'}
              title={`${sl}を${st}${verb}`} on:click={() => pick(set.id, sl, i)}>{short(st)}</button>
          {/if}{/each}
        </div>
      {/each}
    </div>
  </div>
{/each}

<style>
  .set-row + .set-row { margin-top: 16px; }
  .set-head { font-size: 0.8rem; color: theme('colors.moon.dim'); margin-bottom: 4px; }
  .gear-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 4px; }
  .gear-col { display: flex; flex-direction: column; align-items: stretch; gap: 4px; }
  .gear-top { width: 36px; height: 36px; margin: 0 auto; border-radius: 4px; object-fit: contain; }
  .gear-top.all { display: flex; align-items: center; justify-content: center; width: auto; font-size: 0.68rem; color: theme('colors.moon.dim'); }
  .stage-btn { padding: 4px 0; font-size: 0.75rem; border-radius: 6px; border: 1px solid theme('colors.night.300'); color: theme('colors.slate.DEFAULT'); background: theme('colors.night.100'); }
  .stage-btn:hover:not(:disabled) { background: theme('colors.night.200'); color: theme('colors.moon.DEFAULT'); }
  .stage-btn.on { border-color: theme('colors.teal.DEFAULT'); background: theme('colors.teal.DEFAULT / 15%'); color: theme('colors.moon.light'); }
  .stage-btn.done { opacity: 0.35; cursor: default; }
</style>
