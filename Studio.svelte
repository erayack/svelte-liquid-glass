<script>
  import { glass, glare, motion } from 'svelte-liquid-glass'
  import Landscape from './Landscape.svelte'
  import Backdrop from './Backdrop.svelte'
  import Copy from './Copy.svelte'
  import { backdrop, scenes } from './backdrops.js'

  let { background = $bindable() } = $props()
  const presets = {
    clear: { thickness: 28, blur: 0.6, tint: '#ffffff', opacity: 10 },
    frosted: { thickness: 14, blur: 12, tint: '#f4f9ff', opacity: 31 },
    tinted: { thickness: 14, blur: 6, tint: '#131c35', opacity: 52 }
  }
  const controls = [
    ['radius','Radius',0,96,1,'px'], ['thickness','Thickness',0,36,1,'px'],
    ['ior','Refraction',1,2.4,.01,''], ['blur','Blur',0,24,.1,'px'],
    ['saturation','Saturation',0,3,.05,'×'], ['opacity','Tint strength',0,100,1,'%'],
    ['width','Width',160,560,1,'px'], ['height','Height',130,380,1,'px']
  ]
  const defaultSplit = 0.22
  let lastSplit = defaultSplit
  const effects = [
    ['intensity','Intensity',0,100,1,'%'],
    ['lift','Hover lift',0,24,1,'px'],
    ['press','Press depth',0,12,1,'px']
  ]
  const defaults = { material: 'clear', radius: 24, ior: 1.46,
    glare: true, intensity: 76, motion: true, lift: 6, press: 2,
    dispersion: 0, saturation: 1.3, ...presets.clear, width: 310, height: 240, x: .5, y: .5 }
  function readSettings() {
    const q = new URLSearchParams(location.hash.split('?')[1])
    const material = Object.hasOwn(presets, q.get('material')) ? q.get('material') : 'clear'
    const opts = { ...defaults, material, ...presets[material] }
    for (const key of ['glare', 'motion']) {
      if (q.has(key)) opts[key] = q.get(key) === 'true'
      else if (q.has('x')) opts[key] = false // Older shared surfaces had neither effect.
    }
    for (const [key,, min, max] of [...controls, ...effects, ['dispersion','',0,1], ['x','',0,1], ['y','',0,1]]) {
      const value = Number(q.get(key))
      if (q.has(key) && value >= min && value <= max) opts[key] = value
    }
    if (/^#[a-f0-9]{6}$/i.test(q.get('tint'))) opts.tint = q.get('tint')
    const scene = q.get('background')
    if (scene === 'original' || Object.hasOwn(scenes, scene)) background = scene
    return opts
  }
  let state = $state(readSettings())
  let enabled = $state(true)
  let preview, host, surface, drag
  let renderer = $state('')
  let options = $derived({
    material: state.material, radius: state.radius, thickness: state.thickness,
    ior: state.ior, saturation: state.saturation,
    // Preserve the clear preset's 5px fallback when no custom blur is needed.
    ...(state.blur === presets[state.material].blur ? {} : { blur: state.blur }),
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
  let snippet = $derived.by(() => {
    const names = ['glass']
    if (state.glare) names.push('glare')
    if (state.motion) names.push('motion')
    const imports = '<script>\n  import { ' + names.join(', ') + " } from 'svelte-liquid-glass'\n</" + 'script>\n\n'
    const material = '{@attach glass(' + JSON.stringify(options, null, 2) + ')}'
    const light = state.glare ? ' {@attach glare({ intensity: ' + state.intensity / 100 + ' })}' : ''
    if (!state.motion) return imports + '<section ' + material + light + '>\n  Your content\n</section>'
    const spring = '{@attach motion({ lift: ' + state.lift + ', press: ' + state.press + ' })}'
    return imports + '<button type="button" ' + spring + light + '>\n' +
      '  <span data-motion-surface ' + material.replaceAll('\n', '\n  ') + '>Continue</span>\n</button>\n\n' +
      '<style>\n  button { border: 0; padding: 0; background: none }\n' +
      '  span { display: block; padding: 1rem 2rem; pointer-events: none }\n</style>'
  })
  let url = $derived(location.origin + location.pathname + '#studio?' + new URLSearchParams({
    ...state, background
  }))

  $effect(() => {
    const inspect = () => {
      const style = getComputedStyle(surface)
      const paint = style.backdropFilter || style.webkitBackdropFilter || ''
      renderer = paint.includes('url(') ? 'SVG refraction' : paint.includes('blur(') ? 'CSS fallback' : 'Solid tint'
    }
    const observer = new MutationObserver(inspect)
    observer.observe(surface, { attributes: true, attributeFilter: ['style'] })
    inspect()
    return () => observer.disconnect()
  })

  // Keep the numeric URL option as the single source of truth for older links.
  function setSplit(value) {
    if (state.dispersion > 0) lastSplit = state.dispersion
    state.dispersion = value
  }

  function start(event) {
    if (!event.isPrimary || event.button !== 0) return
    host.setPointerCapture(event.pointerId)
    drag = { x: event.clientX, y: event.clientY, left: state.x, top: state.y }
  }
  const clamp = n => Math.min(1, Math.max(0, n))
  function move(event) {
    if (!drag || !host.hasPointerCapture(event.pointerId)) return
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
    <button onclick={() => { state = { ...defaults }; lastSplit = defaultSplit; background = 'original'; enabled = true }}>Reset</button>
    <Copy text={url} label="Share settings" />
  </div>
</div>
<div class="studio">
  <div class="preview" bind:this={preview} style:background={backdrop(background) || undefined}>
    {#if background === 'original'}<Landscape />{/if}
    <button class="postcard" bind:this={host}
      {@attach enabled && state.motion ? motion({ lift: state.lift, press: state.press }) : undefined}
      {@attach enabled && state.glare ? glare({ intensity: state.intensity / 100 }) : undefined}
      aria-label="Glass surface. Drag or use arrow keys to move. Activate to center."
      onpointerdown={start} onpointermove={move} onlostpointercapture={() => drag = null}
      onkeydown={key} onclick={e => { if (e.detail === 0) { state.x = .5; state.y = .5 } }}
      style:width={state.width + 'px'} style:height={state.height + 'px'}
      style:left={state.x * 100 + '%'} style:top={state.y * 100 + '%'}
      style:transform={'translate(' + -state.x * 100 + '%, ' + -state.y * 100 + '%)'}
      style:color={darkText ? '#1d2236' : 'white'}>
      <span class="face" data-motion-surface bind:this={surface} {@attach enabled ? glass(options) : undefined}>
      <svg width="44" height="30" viewBox="0 0 44 30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
        <path d="M2 26 17 3l15 23H2Zm23-12 6-8 11 20H32M10 14l5 1 3-4 5 2"/>
      </svg>
      <strong>Dolomites</strong>
      <span>46°31′ N · 12°03′ E</span>
      </span>
    </button>
    <div class="compare">
      <button aria-pressed={!enabled} onclick={() => enabled = false}>Before</button>
      <button aria-pressed={enabled} onclick={() => enabled = true}>After</button>
    </div>
  </div>
  <div class="settings">
    <h2>Material</h2>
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
    <label class="switch">
      <span class="rgb">RGB split
        <svg width="26" height="14" viewBox="0 0 26 14" aria-hidden="true">
          <circle cx="7" cy="7" r="6" fill="#ed4759" />
          <circle cx="13" cy="7" r="6" fill="#24bd80" />
          <circle cx="19" cy="7" r="6" fill="#4285ff" />
        </svg>
      </span>
      <input type="checkbox" role="switch" checked={state.dispersion > 0}
        onchange={e => setSplit(e.currentTarget.checked ? lastSplit : 0)} />
    </label>
    <label>Dispersion
      <input type="range" aria-label="Dispersion" min="0" max="1" step="0.01"
        value={state.dispersion} oninput={e => setSplit(e.currentTarget.valueAsNumber)} />
      <output>{Math.round(state.dispersion * 100)}%</output>
    </label>
    <small role="status">
      {#if !enabled}Select After to see the glass and its effects.
      {:else if state.thickness === 0 || state.ior === 1}Set thickness above 0 and refraction above 1 to see the split.
      {:else if renderer !== 'SVG refraction'}RGB split requires SVG refraction. This view uses {renderer}.
      {:else if !state.dispersion}Turn on RGB split to separate colors along the rim of the glass.
      {:else}Drag the glass across a high-contrast edge to see the colors separate.{/if}
    </small>
    {#each ['glare','motion'] as effect}
      <label class="switch">{effect === 'glare' ? 'Reflection' : 'Motion'}
        <input type="checkbox" role="switch" bind:checked={state[effect]} />
      </label>
      {#each (effect === 'glare' ? effects.slice(0,1) : effects.slice(1)) as [key, label, min, max, step, suffix]}
        <label>{label}
          <input type="range" aria-label={label} {min} {max} {step} disabled={!state[effect]} bind:value={state[key]} />
          <output>{state[key]}{suffix}</output>
        </label>
      {/each}
    {/each}
  </div>
</div>
<div class="tools">
  <span>{enabled ? renderer : 'No effect'} · Drag the surface or use the arrow keys.</span>
  <Copy text={snippet} />
</div>
<pre>{snippet}</pre>

<style>
  .tools,.buttons,.compare,.modes { display: flex; align-items:center; gap:8px; flex-wrap:wrap }
  .tools { justify-content:space-between; margin:20px 0; font-size:14px; color:#535669 }
  .studio { display:grid; grid-template-columns:minmax(0,1fr) 340px; gap:24px }
  .preview { isolation:isolate; position:relative; overflow:hidden; border-radius:24px; min-height:520px; background:#363451; box-shadow:inset 0 0 0 1px #23243316 }
  button { cursor:pointer; font:550 14px system-ui; border:0; background:none; color:#282e3c; padding:10px 16px; border-radius:30px }
  .postcard { position:absolute; padding:0; touch-action:none; cursor:grab; user-select:none; background:transparent; max-width:92%; max-height:92%; text-shadow:0 1px 5px #20162c6b }
  .face { width:100%;height:100%;display:grid;align-content:center;justify-items:center;gap:8px;pointer-events:none }
  .postcard:active {cursor:grabbing}
  strong { font:normal clamp(22px,4vw,48px) Georgia,serif; letter-spacing:-.05em; max-width:100%; overflow-wrap:anywhere }
  .postcard span { font:11px ui-monospace,monospace }
  .compare { position:absolute; bottom:14px; left:50%; translate:-50%; flex-wrap:nowrap }
  .compare,.modes { border-radius:30px; background:#f3f4f9ee; padding:4px; justify-content:center; gap:2px }
  [aria-pressed=true] { background:#232633; color:white }
  .settings { display:grid; gap:9px; padding:20px; border:1px solid #e4e6eb; border-radius:22px;background:white }
  .settings h2,.switch {font:600 16px system-ui;letter-spacing:-.03em}
  .switch {border-top:1px solid #e4e6eb;padding-top:12px;margin-top:3px;grid-template-columns:1fr auto;cursor:pointer}
  .switch input {appearance:none;width:36px;height:21px;padding:3px;border-radius:20px;background:#d6dcda}
  .switch input:checked {background:#216058}
  .switch input:before {content:'';display:block;width:15px;height:15px;border-radius:50%;background:white}
  .switch input:checked:before {translate:15px 0}
  @media(forced-colors:active){.switch input{appearance:auto}.switch input:before{display:none}}
  .settings button { text-transform:capitalize; flex:1; padding:10px 6px }
  label { display:grid; align-items:center; grid-template-columns:100px minmax(0,1fr) 62px; font-size:14px; gap:5px }
  input { margin:0; width:100%; cursor:pointer }
  output { text-align:right; color:#272a38; font:12px ui-monospace,monospace }
  .rgb {display:flex;align-items:center;gap:8px}
  .rgb circle {mix-blend-mode:multiply}
  small {font-size:13px;color:#535d68;line-height:1.45;min-height:2lh}
  pre { padding:20px; font-size:14px; background:#f5f6fa; color:#223256; border-radius:16px; overflow:auto }
  @media(max-width:830px) { .studio { grid-template-columns:minmax(0,1fr) } .preview {min-height:360px} }
</style>
