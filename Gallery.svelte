<script>
  import { tick } from 'svelte'
  import { items } from './catalog.js'
  import Backdrop from './Backdrop.svelte'
  import { backdrop } from './backdrops.js'
  import Copy from './Copy.svelte'

  let { detail, background = $bindable() } = $props()
  const groups = ['All', ...new Set(items.map(item => item.group)), 'Saved']
  const storageKey = 'liquid-glass:saved'
  function readSaved() {
    try {
      const ids = JSON.parse(localStorage.getItem(storageKey))
      if (Array.isArray(ids)) return ids
    } catch { /* Storage is optional. */ }
    return []
  }
  let saved = $state(readSaved())
  let filter = $state('All')
  let search = $state('')
  let compact = $state(false)
  let dialog, code
  let selected = $state(items[0])
  let focused = $derived(items.find(item => item.id === detail))
  let matches = $derived(items.filter(item => {
    const inGroup = filter === 'All' || (filter === 'Saved' ? saved.includes(item.id) : filter === item.group)
    return inGroup && (item.title + ' ' + item.description).toLowerCase().includes(search.trim().toLowerCase())
  }))
  const share = id => location.origin + location.pathname + '#example/' + id
  function favorite(id) {
    saved = saved.includes(id) ? saved.filter(key => key !== id) : [...saved, id]
    try { localStorage.setItem(storageKey, JSON.stringify(saved)) } catch { /* Session only. */ }
  }
  async function view(item) {
    selected = item
    await tick()
    dialog.showModal()
    code.scrollTop = 0
  }
  function exampleProps(id) {
    if (id === 'Camera') return { src: ({
      nature: '/scenes/hills.webp', city: '/scenes/city.webp', original: '/scenes/beach.webp'
    })[background] || '' }
    if (id === 'Video') return { src: '/scenes/lake.mp4' }
    if (id === 'Navigation') return { plain: background !== 'original' }
    return {}
  }
  let prompt = $derived('Integrate this ' + selected.title + ' example in my Svelte 5.29+ app. Install svelte-liquid-glass@^0.3.0 with the project package manager. Preserve native focus, keyboard and touch behavior, respect reduced motion and check contrast. Keep SSR enabled. Use a stable hit area for controls. Expect a CSS fallback on WebKit and Firefox. ' + selected.description + '\n\n' + selected.source)
</script>

{#snippet tile(item, large = false)}
  <div class="tile" data-example={item.id}>
    <div class={'canvas ' + item.id} style:background={backdrop(background) || undefined}>
      <item.Example {...exampleProps(item.id)} />
    </div>
    <div class="caption">
      <h3><a href={'#example/' + item.id}>{item.title}</a></h3>
      <button type="button" class="heart" aria-pressed={saved.includes(item.id)}
        aria-label={'Favorite ' + item.title} onclick={() => favorite(item.id)}>
        <svg viewBox="0 0 20 20" width="16" height="16" stroke="currentColor" fill={saved.includes(item.id) ? 'currentColor' : 'none'} aria-hidden="true">
          <path d="M5 2h10v16l-5-4-5 4Z" stroke-width="1.6" stroke-linejoin="round"/>
        </svg>
      </button>
      {#if !large}
        <a class="expand" href={'#example/' + item.id} aria-label={'Expand ' + item.title}>
          <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M3 9V3h6m2 14h6v-6M3 3l5 5m9 9-5-5"/>
          </svg>
        </a>
      {/if}
      <button type="button" aria-label={'View ' + item.title + ' source'} onclick={() => view(item)}>
        <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <path d="M6 5 1 10l5 5M14 5l5 5-5 5M12 2 8 18"/>
        </svg>
        Code
      </button>
    </div>
  </div>
{/snippet}

{#if focused}
  <a href="#examples">← All examples</a>
  <h1>{focused.title}</h1>
  <p>{focused.description}</p>
  <div class="toolbar">
    <Backdrop bind:value={background} />
    <Copy text={share(focused.id)} label="Copy link" />
  </div>
  <div class="large">
    {#key focused.id}{@render tile(focused, true)}{/key}
  </div>
  <h2>Related examples</h2>
  <div class="related">
    {#each items.filter(item => item.group === focused.group && item !== focused) as sibling}
      <a href={'#example/' + sibling.id}>{sibling.title} ↗</a>
    {/each}
  </div>
{:else}
  <div class="intro">
    <div>
      <h1>Component gallery</h1>
      <p>Try {items.length} interactive examples. Open Code to copy the Svelte source.</p>
    </div>
    <input type="search" aria-label="Search examples" placeholder="Search examples…" bind:value={search}/>
  </div>
  <div class="toolbar">
    <div class="groups" role="group" aria-label="Filter examples">
      {#each groups as group}
        <button type="button" aria-pressed={group === filter} onclick={() => filter = group}>{group}</button>
      {/each}
    </div>
    <div class="tools">
      <Backdrop bind:value={background} />
      <button class="density" aria-pressed={compact} aria-label="Compact grid" title="Compact grid"
        onclick={() => compact = !compact}>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
          {#each Array(9) as _, i}<rect x={i%3*6+1} y={Math.floor(i/3)*6+1} width="4" height="4" rx=".8"/>{/each}
        </svg>
      </button>
    </div>
  </div>
  <div class={{ gallery: true, compact }}>
    {#each matches as item (item.id)}
      {@render tile(item)}
    {:else}
      <div><p>{filter === 'Saved' && !saved.length ? 'Bookmark an example to save it here.' : 'No matching examples.'}</p>
      <button onclick={() => { filter = 'All'; search = '' }}>Show all examples</button></div>
    {/each}
  </div>
{/if}

<dialog bind:this={dialog} aria-labelledby="source-title">
  <div class="bar">
    <strong id="source-title">{selected.id}.svelte</strong>
    {#key selected.id}
      <Copy text={prompt} label="Copy for AI" />
      <Copy text={selected.source} />
    {/key}
    <button aria-label="Close source" onclick={() => dialog.close()}>×</button>
  </div>
  <textarea aria-label="Svelte source" readonly wrap="off" bind:this={code} value={selected.source}></textarea>
</dialog>

<style>
  .toolbar,.groups,.caption,.bar,button { display: flex; align-items: center }
  .toolbar,.caption { justify-content: space-between }
  .toolbar { gap: 12px; flex-wrap: wrap; margin: 28px 0 18px }
  .groups { gap: 4px; flex-wrap: wrap }
  button {
    cursor: pointer; color: #555b67; font: 500 14px system-ui; background: transparent;
    border-radius: 24px; border: 0; padding: 9px 15px; gap: 7px;
  }
  button:hover { color: #101217; background: #f3f4f7 }
  .groups [aria-pressed=true] { color: white; background: #202126 }

  .gallery { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 22px }
  .canvas {
    position: relative; display: grid; place-items: center; width: 100%; height: clamp(246px,21vw,320px);
    border-radius: 20px; isolation: isolate; box-shadow: inset 0 0 0 1px #20233607;
  }
  .Glare {background: linear-gradient(110deg,#13313d5c,#14354c36),url(/scenes/hills.webp) center/cover}
  .Dispersion { background: radial-gradient(ellipse at 36% 40%, #2a2a31, #09090b 68%) }
  .Button {
    background: radial-gradient(ellipse 42% 85% at 18% 94%,#ffe2e6,#ff9eac 63%,#ff678d 73%,transparent 74%),
      radial-gradient(ellipse 50% 74% at 74% 7%,#fff6e5,#ffd8d1 54%,#f69 84%,transparent 85%),
      linear-gradient(130deg,#fffafa,#ffbfd3);
  }
  .Segments {
    background: repeating-linear-gradient(125deg,#e7f2ff88 0 1px, transparent 1px 8px),
      linear-gradient(125deg,#e5ebff 5%,#f8faff 30%,#abc1ff 30.4%,#627ff1 48%,#e5f4ff 48.4%,#abcaff 79%,#eff7ff 79.4%);
  }
  .Toggle {
    background: radial-gradient(ellipse 60% 112% at 100% 100%,#edffdf,#c9f3d0 62%,#93dacc 82%,transparent 83%),
      radial-gradient(ellipse 56% 93% at 3% 15%,#faffea,#d4f8ca 56%,#78d5b9 94%,transparent 95%),#eefaf5;
  }
  .Player {
    background: radial-gradient(circle at 70% 33%,#fff8c9 0 14%,transparent 14.4%),
      linear-gradient(30deg,#553b68 8%,#aa6b98 33%,transparent 33.3%),
      linear-gradient(-28deg,#c8747b 20%,#e99282 41%,transparent 41.3%),
      linear-gradient(#fa8d74,#ffdcaa 63%,#f6be9d);
  }
  .Dock {
    background: radial-gradient(ellipse 70% 75% at 85% 85%,#c3e4ff,#98acff 52%,transparent 53%),
      radial-gradient(ellipse 83% 94% at 14% 7%,#e3f0ff,#e1d9ff 65%,#ae82ff 86%,transparent 87%),#ebeaff;
  }
  .Slider {
    background: repeating-radial-gradient(circle at 80% 73%,transparent 0 18px,#fff7 19px 20px),
      radial-gradient(circle at 80% 73%,#fffac8 15%,#ffbc45 48%,#ffe289 49%,#fffbe6 84%);
  }
  .Navigation { --navigation-height: 100% }
  .Notification {
    background: repeating-linear-gradient(63deg,transparent 0 40px,#ffffff69 40px 42px),
      linear-gradient(135deg,#e8ffff,#83dcca 40%,#bbf0e6 40.5%,#e4fff0 75%,#82d3bc 75.4%);
  }
  .Dialog {
    background: radial-gradient(ellipse at 38% 74%,#f8fbff,#f0dafa 50%,#d29aea 69%,transparent 69.4%),
      linear-gradient(150deg,#e3d3ff,#fef6ff);
  }

  .caption { padding: 7px 0 0 3px }
  h3 { font-size: 15px; font-weight: 550; margin: 0; letter-spacing: -.025em }
  .caption button { padding: 8px 10px; font-size: 13px; color: #616779 }
  dialog { width: min(760px,92vw); padding: 0; border: none; border-radius: 18px; box-shadow: 0 24px 100px #15163144; color: inherit }
  dialog::backdrop { background: #16182a45; backdrop-filter: blur(4px) }
  .bar { padding: 14px 18px; gap: 8px; border-bottom: 1px solid #e4e6ed }
  .bar strong { margin-right: auto; font-size: 14px }
  .bar button:last-child { font-size: 22px; padding: 4px 10px }
  textarea { display: block; width: 100%; height: 66vh; border: 0; resize: none; margin: 0; padding: 20px; overflow: auto; color: #222d56; font: 13px/1.65 ui-monospace, monospace }
  @media (max-width: 1020px) { .gallery { grid-template-columns: repeat(2,minmax(0,1fr)) } }
  @media (max-width: 690px) {
    .gallery { grid-template-columns: minmax(0,1fr); gap: 15px }
    .toolbar { margin-top: 20px }
    .groups button { font-size: 13px; padding: 8px }
    .groups { gap: 0 }
    .bar { padding: 10px; flex-wrap: wrap }
  }

  .intro,.tools,.related { display:flex; align-items:center; flex-wrap:wrap; gap:8px }
  .intro { justify-content:space-between }
  .intro input { width:min(100%,260px); color:#212631; padding:12px 18px; font:14px system-ui; border:1px solid #e1e4eb; background:#f9fafb; border-radius:30px }
  .density { border:1px solid #e1e4eb; padding:9px }
  .density[aria-pressed=true] { background:#252638; color:white }
  .caption h3 { margin-right:auto }
  .caption a { padding: 8px 0 }
  .caption .expand { padding:8px; display:flex; color:#616779 }
  .caption .heart[aria-pressed=true] { color:#4c55da }
  .large .canvas { height:clamp(350px,58vh,740px) }
  .large { margin-bottom:32px }
  .related { gap:24px }
  .related a { font-size:15px }
  .gallery.compact { grid-template-columns: repeat(auto-fill,minmax(min(100%,280px),1fr)); gap:16px }
  .compact .canvas { height:240px }
  .Flight { background: url('/scenes/hills.webp') center 33% / cover }
  .Weather { background: radial-gradient(circle at 78% 25%,#fff7ca 0 12%,transparent 12.4%),linear-gradient(154deg,transparent 59%,#ffffff83 60% 64%,transparent 65%), linear-gradient(170deg,#548bd6,#afdffd 56%,#ffcea1) }
  .Camera { --camera-height:100% }
  .Video { --clip-height:100% }
  .Wallet { background: radial-gradient(ellipse at 100% 20%,#ffc57a,#ffdee1 45%,transparent 45.5%),linear-gradient(140deg,#efd2ff,#ffafa5) }
  .Search { background: url('/scenes/city.webp') center 65% / cover }
  .Sidebar { background: linear-gradient(45deg,#cde3fa 32%,#c5bdf8 32.3%,#ffe6cf) }
  .Center { background: linear-gradient(135deg,#f7cb86,#d9f2fb 50%,#c8cafe) }
  .Context { background: linear-gradient(35deg,#f8c479 30%,#ffdfaa 30.4% 64%,#f7f6f2 64.4%) }
  .Menu { background: repeating-linear-gradient(45deg,#efeaff 0 36px,#fff 36px 38px,#d5dbff 38px 78px) }
  .Tabs { background: radial-gradient(ellipse at 20% 85%,#efdeff 40%,transparent 40.5%),linear-gradient(130deg,#fbdbff,#b29bff) }
  .Sheet { background: linear-gradient(125deg,#f7e6df 20%,#f6afa8 20.3%,#ffcfa0 70%,#faf4ef 70.3%) }
  .Actions { background: repeating-radial-gradient(circle at center,#ffffff77 0 1px,transparent 2px 28px),linear-gradient(135deg,#99dcfc,#a9a7ff) }
  .DatePicker { background: radial-gradient(ellipse at 70% 80%,#b6f4db,#91dfd0 64%,#e4f6fc 64.4%) }
  .Command { background: linear-gradient(145deg,#4a5cb7,#abbfff 55%,#7474d6 55.5%,#baa0eb) }
  @media (max-width:690px) { .density {display:none} .caption button {padding-inline:7px} .bar strong {flex-basis:100%} }
</style>
