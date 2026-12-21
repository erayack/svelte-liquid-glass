<script>
  let { engines } = $props()
  let count = $state(1)
  let offset = $state(0)
  function move(event) {
    offset = event.currentTarget.valueAsNumber
    for (const panel of document.querySelectorAll('iframe')) panel.contentWindow.shift?.(offset)
  }
  const scene = engine => '?engine=' + engine + '&n=' + count
</script>

<header>
  <h1>Renderer lab</h1>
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
