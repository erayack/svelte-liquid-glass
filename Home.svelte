<script>
  import { tick } from 'svelte'
  import { glass, glare, motion } from 'svelte-liquid-glass'
  import { version } from './library/package.json'
  import Features from './Features.svelte'

  const scenes = [
    ['lake', 'Alpine lake'], ['beach', 'Sunset beach'], ['city', 'City lights'], ['hills', 'Mountain valley']
  ]
  let scene = $state(0)
  let playing = $state(false)
  let expanded = $state(false)
  let theater, expandButton
  async function closeView() {
    expanded = false
    await tick()
    expandButton?.focus({ preventScroll: true })
  }
  const lens = glass({ radius: 54, tint: '#142f3540' })
  const reflection = glare()
  const spring = motion()

  function select(index) {
    scene = (index + scenes.length) % scenes.length
  }
  $effect(() => {
    if (!playing) return
    const next = scene + 1
    const timer = setTimeout(() => select(next), 4000)
    return () => clearTimeout(timer)
  })
  async function toggleSize() {
    // An in-page dialog also works on phones without the fullscreen API.
    if (expanded) theater.close()
    else {
      expanded = true
      await tick()
      theater.showModal()
    }
  }
</script>

<section class="intro">
  <a class="release" href="#docs"><span></span> v{version}<b></b>What’s new <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg></a>
  <h1>Glass that <em>reacts</em> to you.</h1>
  <p>Real-time refraction, directional reflections and spring motion for Svelte 5.</p>
  <div class="actions">
    <a href="#docs">Get started <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a>
    <a href="#studio"><svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h3m6 0h9M3 17h9m6 0h3"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/></svg>Open Studio</a>
  </div>
</section>

{#snippet control(kind, label, action)}
  <button class={['control', {primary: kind === 'play'}]} aria-label={label} onclick={action} {@attach spring} {@attach reflection}>
    <span data-motion-surface {@attach lens}>
      {#if kind === 'play'}
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d={playing ? 'M5 4h5v16H5zm9 0h5v16h-5z' : 'M5 4.7Q5 2 7.4 3.4l13 7.4q2 1.2 0 2.4l-13 7.4Q5 22 5 19.3Z'}/></svg>
        {label}
      {:else}
        <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d={kind === 'prev' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}/></svg>
      {/if}
    </span>
  </button>
{/snippet}

{#snippet viewer(full)}
  <div class={['viewer', {full}]} role="group" aria-label="Interactive glass slideshow">
    {#each scenes as [image], i}
      <img class={['photo', {active: scene === i}]} src={'/scenes/' + image + '.webp'} alt="" fetchpriority={i === 0 ? 'high' : 'low'} />
    {/each}
    <button class="expand" bind:this={expandButton} aria-label={full ? 'Close full view' : 'Expand demo'} onclick={toggleSize}>
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d={full ? 'M5 5l14 14M5 19 19 5' : 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5'}/></svg>
    </button>
    <div class="controls">
      {@render control('prev', 'Previous scene', () => select(scene - 1))}
      {@render control('play', playing ? 'Pause' : 'Play scenes', () => playing = !playing)}
      {@render control('next', 'Next scene', () => select(scene + 1))}
    </div>
    <div class="caption">
      <div class="hint">
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="m4 3 6 18 2.8-7.5L21 10Z M13 14l6 6"/></svg>
        <span>Hover or press the glass</span>
      </div>
      <div class="thumbs" role="group" aria-label="Choose a scene">
        {#each scenes as [image, name], i}
          <button aria-pressed={i === scene} aria-label={name} title={name} onclick={() => select(i)}><img alt="" src={'/scenes/' + image + '.webp'} /></button>
        {/each}
      </div>
    </div>
  </div>
{/snippet}

<div class="stage-frame">
  {#if !expanded}{@render viewer(false)}{/if}
</div>
<dialog bind:this={theater} aria-label="Glass slideshow" onclose={closeView}>
  {#if expanded}{@render viewer(true)}{/if}
</dialog>

<div class="specs">
  <span><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5"/></svg>Under 5 KB gzip</span>
  <span><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M6 18 18 6"/></svg>Zero runtime dependencies</span>
  <span><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 6-5 6 5 6m10-12 5 6-5 6m-3-15-4 18"/></svg>Svelte 5.29+</span>
</div>
<Features />

<style>
  svg {fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;flex:none}
  .intro {text-align:center;margin:clamp(36px,3.3vw,56px) auto 34px}
  .release,.actions,.actions a,.specs,.specs span,.caption,.thumbs,.hint,.controls,.control span {display:flex;align-items:center;justify-content:center}
  .release {width:max-content;margin:auto;gap:8px;font-size:12px;line-height:1;font-weight:550;letter-spacing:-.01em;color:#3b4c4a;background:#f2f5f3;border:1px solid #dfe6e2;padding:7px 10px 7px 13px;border-radius:20px}
  .release:hover {background:#e8f0ed}
  .release span {width:6px;height:6px;border-radius:50%;background:#148570;box-shadow:0 0 0 3px #19897015}
  .release b {height:12px;width:1px;background:#cdd5d3;margin:0 2px}
  .release svg {margin-left:-5px}
  h1 {font-size:clamp(58px,6.45vw,95px);font-weight:550;letter-spacing:-.055em;word-spacing:.04em;line-height:1.1;margin:16px 0 12px;text-wrap:balance}
  em {font:italic 1.085em/.85 Georgia,serif;color:#215b52;letter-spacing:-.06em}
  .intro p {font-size:clamp(17px,1.4vw,20px);line-height:1.5;letter-spacing:-.025em;color:#586060;margin:0 auto;text-wrap:balance}
  .actions {gap:12px;margin:26px auto 0}
  .actions a {padding:0 22px;gap:10px;font-size:15px;letter-spacing:-.015em;font-weight:570;min-height:48px;border-radius:40px;border:1px solid #d4d9d7;background:white;box-shadow:0 2px 3px #18201c08}
  .actions a:hover {background:#f0f3f2;color:#182722}
  .actions a:first-child {background:#171c1b;color:white;border-color:transparent;box-shadow:0 3px 6px #15211d1a}
  .actions a:first-child:hover {background:#25463f}
  .stage-frame {height:clamp(340px,min(32vw,48svh),474px)}
  .viewer {position:relative;isolation:isolate;overflow:hidden;height:100%;border-radius:30px;background:#425960;color:white;display:grid;place-items:center;--inset:24px}
  .photo,.viewer::after {position:absolute;inset:0;width:100%;height:100%;z-index:-2;object-fit:cover;opacity:0}
  .photo.active {opacity:1}
  .photo:first-child {object-position:center 64%}
  .viewer::after {content:'';opacity:1;z-index:-1;background:linear-gradient(180deg,transparent 58%,#03141066)}
  button {padding:0;border:none;color:inherit;cursor:pointer;background:transparent;font:inherit}
  button:focus-visible {outline-color:white;box-shadow:0 0 0 7px #122623}
  .controls {gap:18px}
  .control {border-radius:80px}
  .control svg {filter:drop-shadow(0 1px 3px #001c2490)}
  .control span {width:76px;height:76px;outline:1px solid #ffffff73;outline-offset:-1px}
  .primary span {width:246px;height:94px;gap:14px;font-weight:565;font-size:25px;letter-spacing:-.04em;text-shadow:0 1px 5px #03191875}
  .expand {position:absolute;right:var(--inset);top:var(--inset);width:40px;height:40px;background:#071e2252;backdrop-filter:blur(10px);border:1px solid #ffffff4d;display:grid;place-items:center;border-radius:50%}
  .expand:hover {background:#071e2280}
  .caption {position:absolute;left:var(--inset);right:var(--inset);bottom:20px;justify-content:space-between}
  .hint {gap:8px;font-size:14px;letter-spacing:-.01em;font-weight:500;text-shadow:0 1px 5px #001c22}
  .thumbs {gap:9px}
  .thumbs button {padding:3px;border-radius:14px;border:2px solid transparent}
  .thumbs button[aria-pressed=true] {border-color:white}
  .thumbs button:hover {border-color:#fffc}
  .thumbs img {display:block;width:52px;height:36px;border-radius:8px;object-fit:cover;box-shadow:0 0 0 1px #fff5}
  dialog {position:fixed;inset:0;max-width:none;max-height:none;width:100%;height:100%;border:0;padding:0;background:#11201e}
  .full {border-radius:0}
  .specs {padding:30px 0 36px;gap:34px;border-bottom:1px solid #dde4e2;color:#555f5d;font-size:14px;font-weight:485;letter-spacing:-.01em}
  .specs span {gap:9px}
  @media (prefers-reduced-motion:no-preference) {
    .photo {transition:opacity .5s ease}
    .actions a {transition:background .18s}
  }
  @media (max-width:760px) {
    .intro {margin:36px auto 30px}
    h1 {font-size:clamp(46px,8.5vw,64px);max-width:10em;margin:19px auto 14px}
    .intro p {max-width:28em;font-size:16px}
    .stage-frame {height:365px}
    .viewer:not(.full) {border-radius:22px;--inset:14px}
    .controls {gap:10px}
    .control span {width:clamp(42px,13vw,64px);height:clamp(42px,13vw,64px)}
    .primary span {width:clamp(140px,43vw,216px);height:clamp(58px,17vw,80px);gap:8px;font-size:clamp(16px,4.6vw,21px)}
    .control svg {width:20px;height:20px}
    .hint {display:none}
    .caption {justify-content:center;bottom:14px}
    .viewer.full {--inset:14px}
    .thumbs {gap:4px}
    .thumbs img {width:46px;height:33px}
    .actions {gap:8px;margin-top:22px}
    .actions a {padding:0 clamp(11px,3.8vw,20px);font-size:14px;gap:7px;min-height:45px}
    .specs {gap:10px;justify-content:space-evenly;padding:23px 0}
    .specs span {flex-direction:column;text-align:center;gap:6px;font-size:12px;line-height:1.4;max-width:100px}
  }
  @media(max-width:530px) {h1 {max-width:7em;font-size:clamp(46px,13vw,68px)}}
  @media(prefers-reduced-transparency:reduce),(forced-colors:active) {.control span {text-shadow:none}
    .control svg {filter:none}}
</style>
