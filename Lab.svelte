<script>
  let { engines } = $props()
  const preview = import('./Showcase.svelte')
  const gallery = import('./Gallery.svelte')
  let count = $state(1)
  let offset = $state(0)
  function move(event) {
    offset = event.currentTarget.valueAsNumber
    for (const panel of document.querySelectorAll('iframe')) panel.contentWindow.shift?.(offset)
  }
  const scene = engine => '?engine=' + engine + '&n=' + count
</script>
<main>
  <header class="masthead">
    <a class="brand" href="#examples">
      <span aria-hidden="true"></span> Liquid Glass
    </a>
    <nav aria-label="Playground">
      <a href="#examples">Gallery</a>
      <a href="#materials">Materials</a>
      <a href="#compare">Compare</a>
    </nav>
    <span class="version">Svelte 5</span>
  </header>
  <div id="examples">
    <h1>Component gallery</h1>
    <p>Try the controls, then open Code to copy a complete Svelte example.</p>
    {#await gallery then demo}
      <demo.default />
    {/await}
  </div>
  <header id="materials"><h2>Material playground</h2></header>
  {#await preview then demo}
    <demo.default />
  {/await}
  <header id="compare">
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
</main>