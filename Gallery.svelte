<script>
  const components = import.meta.glob('./examples/*.svelte', { eager: true, import: 'default' })
  const sources = import.meta.glob('./examples/*.svelte', { eager: true, query: '?raw', import: 'default' })
  const items = [
    ['Button', 'Like button', 'Controls'],
    ['Segments', 'Segmented control', 'Controls'],
    ['Toggle', 'Toggle switch', 'Controls'],
    ['Player', 'Music player', 'Media'],
    ['Dock', 'Floating dock', 'Navigation'],
    ['Slider', 'Brightness slider', 'Controls'],
    ['Navigation', 'Floating navigation', 'Navigation'],
    ['Notification', 'Notification', 'Feedback'],
    ['Dialog', 'Rename dialog', 'Feedback']
  ].map(([id, title, group]) => {
    const file = './examples/' + id + '.svelte'
    return { id, title, group, Example: components[file], source: sources[file] }
  })
  const groups = ['All', 'Controls', 'Navigation', 'Feedback', 'Media']
  let filter = $state('All')
  let plain = $state(false)
  let selected = $state(items[0])
  let dialog
  let code
  let status = $state('Copy code')

  function view(item) {
    selected = item
    status = 'Copy code'
    dialog.showModal()
    code.scrollTop = 0
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(selected.source)
      status = 'Copied!'
    } catch {
      code.focus()
      code.select()
      status = 'Selected — copy manually'
    }
  }
</script>

<div class="toolbar">
  <div class="groups" role="group" aria-label="Filter examples">
    {#each groups as group}
      <button type="button" aria-pressed={group === filter} onclick={() => filter = group}>{group}</button>
    {/each}
  </div>
  <button type="button" class="paper" aria-pressed={plain} onclick={() => plain = !plain}>
    <span aria-hidden="true"></span> White backdrop
  </button>
</div>

<div class={{ gallery: true, plain }}>
  {#each items.filter(item => filter === 'All' || item.group === filter) as item (item.id)}
    <div class="tile" data-example={item.id}>
      <div class={'canvas ' + item.id}>
        <item.Example {...(item.id === 'Navigation' ? { plain } : {})} />
      </div>
      <div class="caption">
        <h3>{item.title}</h3>
        <button type="button" aria-label={'View ' + item.title + ' source'} onclick={() => view(item)}>
          <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <path d="M6 5 1 10l5 5M14 5l5 5-5 5M12 2 8 18"/>
          </svg>
          Code
        </button>
      </div>
    </div>
  {/each}
</div>

<dialog bind:this={dialog} aria-labelledby="source-title">
  <div class="bar">
    <strong id="source-title">{selected.id}.svelte</strong>
    <button class="copy" onclick={copy} aria-live="polite">{status}</button>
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
  .groups [aria-pressed=true],.copy { color: white; background: #202126 }
  .paper { font-size: 13px; border: 1px solid #e3e4e9 }
  .paper span { width: 15px; height: 15px; border-radius: 50%; background: conic-gradient(#9c96ff,#f896ad,#ffc973,#94ddcf,#9c96ff) }
  .paper[aria-pressed=true] { background: #eff2f8; color: #1f2431 }
  .paper[aria-pressed=true] span { background: white; border: 1px solid #c5c9d3 }
  .gallery { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 22px }
  .canvas {
    position: relative; display: grid; place-items: center; width: 100%; height: clamp(246px,21vw,320px);
    border-radius: 20px; isolation: isolate; box-shadow: inset 0 0 0 1px #20233607;
  }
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
  .plain .canvas { background: white; box-shadow: inset 0 0 0 1px #e2e5ea }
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
</style>
