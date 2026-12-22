<script lang="ts">
  import { onMount } from 'svelte'
  import { createMaterial, glare, type GlareOptions, type GlassOptions, type MotionOptions } from 'svelte-liquid-glass'
  import { glass } from 'svelte-liquid-glass/glass'
  import { motion } from 'svelte-liquid-glass/motion'

  const options: GlassOptions = { material: 'clear', radius: 22 }
  const reflection = glare({ intensity: 0.7 } satisfies GlareOptions)
  const spring = motion({ lift: 5, press: 2 } satisfies MotionOptions)
  const material = glass(options)
  const panel = createMaterial(options)
  let hydrated = $state(false)
  let count = $state(0)
  let shown = $state(true)
  let enabled = $state(true)
  let radius = $state(22)
  let wide = $state(false)
  onMount(() => { hydrated = true })
</script>

<main data-ready={hydrated}>
  <div id="stripes"></div>
  {#if shown}
    <button id="control" {@attach spring} {@attach reflection} onclick={() => count++}>
      <span id="surface" data-motion-surface {@attach panel({ radius })}>Continue {count}</span>
    </button>
    <div id="panel" class={{ wide }} style="border-top-left-radius:7px!important;background-color:navy"
      {@attach enabled ? material : undefined}>Panel</div>
  {/if}
  <div class="actions">
    <button onclick={() => radius = radius === 22 ? 12 : 22}>Radius</button>
    <button onclick={() => wide = !wide}>Resize</button>
    <button onclick={() => enabled = !enabled}>Detach</button>
    <button onclick={() => shown = !shown}>Toggle</button>
    <a href="/away">Away</a>
  </div>
</main>

<style>
  :global(body) { margin:0; color:white; background:#1b314d; font:16px system-ui }
  main { display:grid; justify-items:center; gap:32px; padding:64px 8px; overflow:hidden; position:relative }
  #stripes { position:absolute; inset:0 -64px; z-index:-1;
    background:repeating-linear-gradient(90deg,#b2cfea80 0 5px,transparent 5px 40px),linear-gradient(110deg,#11224d,#743650) }
  #control { border:0; padding:0; background:none; color:inherit; font:inherit }
  #panel,#surface { display:grid; place-items:center; width:180px; height:80px }
  #panel.wide { width:230px }
  #surface { pointer-events:none }
  .actions { display:flex; flex-wrap:wrap; gap:12px }
  a { color:inherit }
</style>
