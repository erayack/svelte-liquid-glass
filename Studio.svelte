<script>
  import { glass } from 'svelte-liquid-glass'
  import Landscape from './Landscape.svelte'
  import Backdrop from './Backdrop.svelte'
  import Copy from './Copy.svelte'
  import { backdrop, scenes } from './backdrops.js'

  let { background = $bindable() } = $props()
  const presets = {
    clear: { blur: 1.2, tint: '#ffffff', opacity: 10 },
    frosted: { blur: 12, tint: '#f4f9ff', opacity: 31 },
    tinted: { blur: 6, tint: '#131c35', opacity: 52 }
  }
  const controls = [
    ['radius','Radius',0,96,1,'px'], ['thickness','Thickness',0,36,1,'px'],
    ['ior','Refraction',1,2.4,.01,''], ['blur','Blur',0,24,.1,'px'],
    ['dispersion','Dispersion',0,1,.01,''],
    ['saturation','Saturation',0,3,.05,'×'], ['opacity','Tint strength',0,100,1,'%'],
    ['width','Width',160,560,1,'px'], ['height','Height',130,380,1,'px']
  ]
  const defaults = { material: 'clear', radius: 30, thickness: 16, ior: 1.46,
    dispersion: 0, saturation: 1.3, ...presets.clear, width: 310, height: 240, x: .5, y: .5 }
  function readSettings() {
    const q = new URLSearchParams(location.hash.split('?')[1])
    const opts = { ...defaults }
    for (const [key,, min, max] of [...controls, ['x','',0,1], ['y','',0,1]]) {
      const value = Number(q.get(key))
      if (q.has(key) && value >= min && value <= max) opts[key] = value
    }
    if (Object.hasOwn(presets, q.get('material'))) opts.material = q.get('material')
    if (/^#[a-f0-9]{6}$/i.test(q.get('tint'))) opts.tint = q.get('tint')
    const scene = q.get('background')
    if (scene === 'original' || Object.hasOwn(scenes, scene)) background = scene
    return opts
  }
  let state = $state(readSettings())
  let enabled = $state(true)
  let preview, surface, drag
  let renderer = $state('')
  let options = $derived({
    material: state.material, radius: state.radius, thickness: state.thickness,
    ior: state.ior, blur: state.blur, saturation: state.saturation,
    ...(state.dispersion > 0 ? { dispersion: state.dispersion } : {}),
    tint: state.tint + Math.round(state.opacity * 255 / 100).toString(16).padStart(2,'0')
  })
  // Keep the sample label legible when a light tint covers the backdrop.
  let darkText = $derived.by(() => {
    const [r, g, b] = state.tint.slice(1).match(/../g).map(channel => parseInt(channel, 16))
    const brightness = (.299 * r + .587 * g + .114 * b) / 255
    const base = background === 'white' || background === 'gradient' ? .95 : .32
    return base + (brightness - base) * state.opacity / 100 > .65
  })
  let snippet = $derived((options.dispersion ? '<!-- Requires svelte-liquid-glass 0.2.0+ -->\n' : '') + '<script>\n  import { glass } from \'svelte-liquid-glass\'\n</' + 'script>\n\n<section {@attach glass(' + JSON.stringify(options, null, 2) + ')}>\n  Your content\n</section>')
  let url = $derived(location.origin + location.pathname + '#studio?' + new URLSearchParams({
    ...state, background
  }))

  $effect(() => {
    const inspect = () => {
      const style = getComputedStyle(surface)
      const paint = style.backdropFilter || style.webkitBackdropFilter || ''
      renderer = paint.includes('url(') ? 'SVG refraction' : paint.includes('blur(') ? 'CSS blur' : 'Solid tint'
    }
    const observer = new MutationObserver(inspect)
    observer.observe(surface, { attributes: true, attributeFilter: ['style'] })
    inspect()
    return () => observer.disconnect()
  })

  function start(event) {
    if (!event.isPrimary || event.button !== 0) return
    surface.setPointerCapture(event.pointerId)
    drag = { x: event.clientX, y: event.clientY, left: state.x, top: state.y }
  }
  const clamp = n => Math.min(1, Math.max(0, n))
  function move(event) {
    if (!drag || !surface.hasPointerCapture(event.pointerId)) return
    state.x = clamp(drag.left + (event.clientX - drag.x) / Math.max(1, preview.clientWidth - surface.offsetWidth))
    state.y = clamp(drag.top + (event.clientY - drag.y) / Math.max(1, preview.clientHeight - surface.offsetHeight))
  }
  function key(event) {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return
    event.preventDefault()
    if (event.key === 'ArrowLeft') state.x = clamp(state.x - .05)
    if (event.key === 'ArrowRight') state.x = clamp(state.x + .05)
    if (event.key === 'ArrowUp') state.y = clamp(state.y - .05)
    if (event.key === 'ArrowDown') state.y = clamp(state.y + .05)
  }
</script>

<div class="tools">
  <Backdrop bind:value={background} />
  <div class="buttons">
    <button onclick={() => { state = { ...defaults }; background = 'original'; enabled = true }}>Reset</button>
    <Copy text={url} label="Share settings" />
  </div>
</div>
<div class="studio">
  <div class="preview" bind:this={preview} style:background={backdrop(background) || undefined}>
    {#if background === 'original'}<Landscape />{/if}
    <button class="postcard" bind:this={surface}
      aria-label="Glass surface. Drag or use arrow keys to move. Activate to center."
      onpointerdown={start} onpointermove={move} onlostpointercapture={() => drag = null}
      onkeydown={key} onclick={e => { if (e.detail === 0) { state.x = .5; state.y = .5 } }}
      style:width={state.width + 'px'} style:height={state.height + 'px'}
      style:left={state.x * 100 + '%'} style:top={state.y * 100 + '%'}
      style:transform={'translate(' + -state.x * 100 + '%, ' + -state.y * 100 + '%)'}
      style:color={darkText ? '#1d2236' : 'white'}
      {@attach enabled ? glass(options) : undefined}>
      <svg width="44" height="30" viewBox="0 0 44 30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
        <path d="M2 26 17 3l15 23H2Zm23-12 6-8 11 20H32M10 14l5 1 3-4 5 2"/>
      </svg>
      <strong>Dolomites</strong>
      <span>46°31′ N · 12°03′ E</span>
    </button>
    <div class="compare">
      <button aria-pressed={!enabled} onclick={() => enabled = false}>Before</button>
      <button aria-pressed={enabled} onclick={() => enabled = true}>After</button>
    </div>
  </div>
  <div class="settings">
    <div class="modes" role="group" aria-label="Glass material">
      {#each Object.keys(presets) as material}
        <button aria-pressed={state.material === material}
          onclick={() => { Object.assign(state, presets[material], { material }); enabled = true }}>{material}</button>
      {/each}
    </div>
    {#each controls as [key, label, min, max, step, suffix]}
      <label>{label}
        <input type="range" aria-label={label} {min} {max} {step} bind:value={state[key]} />
        <output>{state[key]}{suffix}</output>
      </label>
    {/each}
    <label>Tint <input type="color" bind:value={state.tint} /><output>{state.tint}</output></label>
  </div>
</div>
<div class="tools">
  <span>{enabled ? renderer : 'No effect'} · Drag the surface or use the arrow keys.</span>
  <Copy text={snippet} />
</div>
{#if options.dispersion}
  <p>RGB dispersion requires svelte-liquid-glass 0.2.0+.
    {#if !enabled || renderer !== 'SVG refraction'}This preview is not refracting, so RGB splitting is not visible.{/if}
    <a href="#docs">Installation details →</a>
  </p>
{/if}
<pre>{snippet}</pre>

<style>
  .tools,.buttons,.compare,.modes { display: flex; align-items:center; gap:8px; flex-wrap:wrap }
  .tools { justify-content:space-between; margin:20px 0; font-size:14px; color:#535669 }
  .studio { display:grid; grid-template-columns:minmax(0,1fr) 340px; gap:24px }
  .preview { isolation:isolate; position:relative; overflow:hidden; border-radius:24px; min-height:520px; background:#363451; box-shadow:inset 0 0 0 1px #23243316 }
  button { cursor:pointer; font:550 14px system-ui; border:0; background:none; color:#282e3c; padding:10px 16px; border-radius:30px }
  .postcard { position:absolute; touch-action:none; cursor:grab; user-select:none; display:grid; align-content:center; justify-items:center; gap:8px; background:transparent; max-width:92%; max-height:92%; text-shadow:0 1px 5px #20162c6b }
  .postcard:active {cursor:grabbing}
  strong { font:normal clamp(22px,4vw,48px) Georgia,serif; letter-spacing:-.05em; max-width:100%; overflow-wrap:anywhere }
  .postcard span { font:11px ui-monospace,monospace }
  .compare { position:absolute; bottom:14px; left:50%; translate:-50%; flex-wrap:nowrap }
  .compare,.modes { border-radius:30px; background:#f3f4f9ee; padding:4px; justify-content:center; gap:2px }
  [aria-pressed=true] { background:#232633; color:white }
  .settings { display:grid; gap:14px; padding:18px; border:1px solid #e4e6eb; border-radius:22px }
  .settings button { text-transform:capitalize; flex:1; padding:10px 6px }
  label { display:grid; align-items:center; grid-template-columns:100px minmax(0,1fr) 62px; font-size:14px; gap:5px }
  input { margin:0; width:100%; cursor:pointer }
  output { text-align:right; color:#272a38; font:12px ui-monospace,monospace }
  p a { display:inline; color:#4658af }
  pre { padding:20px; font-size:14px; background:#f5f6fa; color:#223256; border-radius:16px; overflow:auto }
  @media(max-width:830px) { .studio { grid-template-columns:1fr } .preview {min-height:410px} }
</style>
