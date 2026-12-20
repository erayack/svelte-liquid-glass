<script lang="ts">
  import { glass, motion, type Material } from './library/src/index.js'
  import Landscape from './Landscape.svelte'
  const choices: Material[] = ['clear','frosted','tinted']
  let material = $state<Material>('clear')
  let saved = $state(false)
  let radius = $state(28)
  let thickness = $state(16)
  let snippet = $derived(`{@attach glass({ material: '${material}', radius: ${radius}, thickness: ${thickness} })}`)
</script>

<div class="preview">
  <Landscape />
  <div class="postcard" {@attach glass({ material, radius, thickness })}>
    <div class="coordinates">
      <svg width="44" height="30" viewBox="0 0 44 30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
        <path d="M2 26 17 3l15 23H2Zm23-12 6-8 11 20H32M10 14l5 1 3-4 5 2"/>
      </svg>
      <span>46°31′ N &nbsp; 12°03′ E</span>
    </div>
    <div class="region">ITALY &nbsp; / &nbsp; SOUTH TYROL</div>
    <div class="place">Dolomites</div>
    <button class="save" aria-pressed={saved} onclick={() => saved = !saved} {@attach motion({lift:3})}>
      <span data-motion-surface>
        <svg width="15" height="18" viewBox="0 0 15 18" stroke="currentColor" stroke-width="1.5" fill={saved?'currentColor':'none'} aria-hidden="true">
          <path d="M2 2h11v14l-5.5-4L2 16Z"/>
        </svg>
        {saved ? 'Saved' : 'Save place'}
      </span>
    </button>
  </div>
</div>
<div class="settings">
  <div class="modes" role="group" aria-label="Glass material">
    {#each choices as choice}
      <button aria-pressed={material === choice} onclick={() => material = choice}>{choice}</button>
    {/each}
  </div>
  <label>Radius <input type="range" min="0" max="72" bind:value={radius}/> <output>{radius}px</output></label>
  <label>Thickness <input type="range" min="0" max="30" bind:value={thickness}/> <output>{thickness}px</output></label>
</div>
<code>{snippet}</code>

<style>
  .preview { isolation:isolate; position:relative; display:grid; place-items:center; overflow:hidden; border-radius:24px; min-height:420px; height:clamp(420px,42vw,550px); background:#363451 }
  .postcard { position:relative; width:min(340px,88%); padding:32px; font-weight:500; color:white; text-shadow:0 1px 7px #21172c77; background:#30254044 }
  .coordinates,.settings,label,.save span,.modes { display:flex; align-items:center }
  .coordinates { justify-content:space-between; font:12px ui-monospace,monospace }
  .region { margin-top:68px; font-size:10px; font-weight:650; letter-spacing:.17em }
  .place { letter-spacing:-.05em; margin:2px 0 25px; font:normal clamp(36px,5vw,56px)/1.1 Georgia,serif }
  button { cursor:pointer; font:inherit; border:0; background:none; padding:0; border-radius:30px }
  .save span { min-width:125px; justify-content:center; gap:9px; background:#fff; color:#202335; font-size:14px; padding:11px 16px; border-radius:30px }
  .settings { flex-wrap:wrap; gap:20px 36px; padding:24px 0 18px }
  .modes { padding:4px; background:#eff1f5; border-radius:28px }
  .modes button { padding:9px 18px; font-size:14px; color:#525969; text-transform:capitalize }
  .modes button[aria-pressed=true] { background:white; color:#171b26; box-shadow:0 1px 5px #17243a22 }
  label { gap:12px; font-size:14px; flex:1; justify-content:space-between }
  input { flex:1; max-width:220px; min-width:90px; width:100%; }
  output { font-variant-numeric:tabular-nums; color:#171b26; min-width:38px }
  code { display:block; user-select:all; padding:18px 22px; color:#354269; background:#f5f6fa; border-radius:14px; font:14px/1.6 ui-monospace,monospace; overflow-wrap:anywhere }
  @media (max-width:600px) {
    .modes { width:100% }
    .modes button { flex:1; padding-inline:4px }
    .postcard { padding:24px }
    .settings { gap:12px }
    .settings label { flex-basis:100% }
  }
</style>
