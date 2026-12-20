<script>
  let { engines } = $props()
  const pages = { examples:'Gallery', showcases:'Showcases', studio:'Studio', docs:'Docs', compare:'Compare' }
  let hash = $state(location.hash)
  let route = $derived(hash.slice(1).split('?')[0])
  let active = $derived(route === 'materials' ? 'studio' : Object.hasOwn(pages, route) ? route : 'examples')
  let background = $state('original')
  let count = $state(1)
  let offset = $state(0)
  function move(event) {
    offset = event.currentTarget.valueAsNumber
    for (const panel of document.querySelectorAll('iframe')) panel.contentWindow.shift?.(offset)
  }
  const scene = engine => '?engine=' + engine + '&n=' + count
</script>

<svelte:window onhashchange={() => { hash = location.hash; window.scrollTo(0,0) }} />
<svelte:head><title>{pages[active]} · Svelte Liquid Glass</title></svelte:head>
<main>
  <header class="masthead">
    <a class="brand" href="#examples"><span aria-hidden="true"></span> Liquid Glass</a>
    <nav aria-label="Playground">
      {#each Object.entries(pages) as [key, title]}
        <a href={'#' + key} aria-current={active === key ? 'page' : undefined}>{title}</a>
      {/each}
    </nav>
    <a class="version" href="https://github.com/erayack/svelte-liquid-glass">GitHub ↗</a>
  </header>
  {#if active === 'compare'}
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
  {:else if active === 'studio'}
    <h1>Material studio</h1>
    <p>Move the lens over a scene, tune the material and copy the Svelte attachment.</p>
    {#await import('./Studio.svelte') then studio}
      {#key hash}<studio.default bind:background />{/key}
    {/await}
  {:else if active === 'showcases'}
    {#await import('./Showcases.svelte') then demos}<demos.default />{/await}
  {:else if active === 'docs'}
    {#await import('./Docs.svelte') then docs}<docs.default />{/await}
  {:else}
    {#await import('./Gallery.svelte') then gallery}
      <gallery.default detail={route.startsWith('example/') ? route.slice(8) : ''} bind:background />
    {/await}
  {/if}
  <footer>
    <a href="#docs">API documentation</a>
    <a href="/skills/svelte-liquid-glass/SKILL.md">Agent skill</a>
    <a href="/llms.txt">llms.txt</a>
    <a href="/scenes/credits.txt">Photography</a>
    {#if import.meta.env.PROD}<a href="/licenses.md">Third-party licenses</a>{/if}
  </footer>
</main>
