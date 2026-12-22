<script>
  import { glass, glare } from 'svelte-liquid-glass'
  let { engines } = $props()
  const samples = [
    ['CSS blur', '5px blur · No refraction', undefined],
    ['Earlier settings', '14px thickness · 1.2px blur', glass({ thickness: 14, blur: 1.2 })],
    ['Clear in 0.3.0', '28px thickness · 0.6px blur', glass()]
  ]
  const light = glare()
  let backdrop = $state('city')
  let reflection = $state(true)
  let pan = $state(0)
  let video = $state(), row
  let paused = $state(true)
  let failed = $state(false)

  // Decode once, then show the exact same frame behind all three samples.
  function paint() {
    for (const canvas of row.querySelectorAll('canvas')) {
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
      }
      canvas.getContext('2d').drawImage(video, 0, 0)
    }
  }
  $effect(() => {
    if (backdrop !== 'video' || paused) return
    const source = video
    const request = callback => source.requestVideoFrameCallback
      ? source.requestVideoFrameCallback(callback) : requestAnimationFrame(callback)
    function draw() {
      paint()
      frame = request(draw)
    }
    let frame = request(draw)
    return () => source.cancelVideoFrameCallback
      ? source.cancelVideoFrameCallback(frame) : cancelAnimationFrame(frame)
  })
  let count = $state(1)
  let offset = $state(0)
  function move(event) {
    offset = event.currentTarget.valueAsNumber
    for (const panel of document.querySelectorAll('iframe')) panel.contentWindow.shift?.(offset)
  }
  const scene = engine => '?engine=' + engine + '&n=' + count
</script>

<h1>Compare materials</h1>
<p>Move the same scene under all three lenses. Look for bent lines at the rim and detail through the center.</p>
<div class="bar">
  <label>Backdrop
    <select bind:value={backdrop} onchange={() => { paused = true; failed = false }}>
      <option value="city">City lights</option>
      <option value="lake">Alpine lake</option>
      <option value="beach">Sunset beach</option>
      <option value="grid">Grid</option>
      <option value="video">Lake video</option>
    </select>
  </label>
  {#if backdrop === 'video'}
    <video hidden muted loop playsinline src="/scenes/lake.mp4" bind:this={video}
      onloadeddata={paint} onpause={() => paused = true} onplaying={() => paused = false}
      onerror={() => failed = true}></video>
    {#if failed}
      <span role="status">Video unavailable. Choose a photo or the grid.</span>
    {:else}
      <button onclick={() => paused ? video.play().catch(() => failed = true) : video.pause()}>
        {paused ? 'Play video' : 'Pause video'}
      </button>
    {/if}
  {/if}
  <label>Pan <input type="range" min="-64" max="64" bind:value={pan} /></label>
  <label><input type="checkbox" bind:checked={reflection} /> Reflection on 0.3.0</label>
</div>
<section class="plates" aria-label="Material comparisons" bind:this={row}>
  {#each samples as [name, info, material], i}
    <article>
      <div class="plate">
        {#if backdrop === 'video'}
          <canvas style:translate={pan + 'px 0'} aria-hidden="true"></canvas>
        {:else}
          <div class={['photo', {grid: backdrop === 'grid'}]} style:translate={pan + 'px 0'}
            style:background-image={backdrop !== 'grid' ? 'url(/scenes/' + backdrop + '.webp)' : undefined}></div>
        {/if}
        <div class={['glass', {plain: !material}]} {@attach material}
          {@attach i === 2 && reflection ? light : undefined}>Glass</div>
      </div>
      <h3>{name}</h3>
      <p>{info}</p>
    </article>
  {/each}
</section>
<p>Both glass samples use the 0.3.0 renderer. “Earlier settings” applies the previous clear values.
  SVG refraction requires a supported Chromium browser. Other browsers use CSS fallback.</p>

<header>
  <h2>Renderer lab</h2>
  <label>Surfaces per view
    <select bind:value={count}>
      {#each [1, 10, 50, 100] as n}<option value={n}>{n}</option>{/each}
    </select>
  </label>
</header>
<p>Compare the grid at the rim and the text at the center. Open a scene to test it in isolation.</p>
<label>Move backdrop <input id="shift" type="range" min="0" max="32" value={offset} oninput={move}> {offset}px</label>
<a href="?engine=prototype&motion">Try glass motion</a>
<section class="renderers" aria-label="Renderer comparisons">
  {#each Object.entries(engines) as [engine, name]}
    <article>
      <a href={scene(engine)}>{name} ↗</a>
      <iframe data-offset={offset} title={name} src={scene(engine)}></iframe>
    </article>
  {/each}
</section>
<a href="https://github.com/erayack/svelte-liquid-glass/blob/main/DEVELOPMENT.md">How to run the benchmarks ↗</a>

<style>
  .bar,.bar label {display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .bar {gap:12px 26px;margin:26px 0 18px;font-size:14px}
  select,input {margin:0;cursor:pointer}
  button {border:none;background:#1f514b;color:white;padding:9px 16px;border-radius:22px;cursor:pointer;font:inherit}
  .plates {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
  .plate {position:relative;isolation:isolate;display:grid;place-items:center;overflow:hidden;border-radius:22px;height:clamp(240px,25vw,370px);background:#253e44}
  canvas,.photo {position:absolute;inset:0 -64px;width:calc(100% + 128px);height:100%;object-fit:cover;background:center/cover;z-index:-1}
  .grid {background:linear-gradient(#fffd 1px,transparent 1px),linear-gradient(90deg,#fffd 1px,transparent 1px),linear-gradient(140deg,#183d68,#178079);background-size:24px 24px,24px 24px,cover}
  .glass {width:70%;height:52%;display:grid;place-items:center;color:white;font:clamp(32px,3.8vw,56px) Georgia,serif;letter-spacing:-.05em;text-shadow:0 2px 6px #05113599}
  .plain {border-radius:24px;backdrop-filter:blur(5px) saturate(1.3);background:#ffffff1a;box-shadow:inset 0 1px 1px #ffffffb8,inset 0 -1px 2px #ffffff52,inset 0 0 0 1px #ffffff24,0 6px 18px #12203526}
  h3 {margin:14px 0 4px;letter-spacing:-.03em}
  article p {margin-top:0;font-size:14px}
  header {margin:44px 0 0;padding-top:32px;border-top:1px solid #dfe4e1}
  @media(max-width:740px){.plates {grid-template-columns:1fr;gap:8px}.plate {height:210px}.bar {gap:14px}}
  @media(prefers-reduced-transparency:reduce),(forced-colors:active){.plain {background:Canvas;color:CanvasText;backdrop-filter:none}}
</style>
