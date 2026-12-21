<script>
  import Compare from './Compare.svelte'
  let { engines } = $props()
  const pages = { examples:'Gallery', showcases:'Showcases', studio:'Studio', docs:'Docs', compare:'Compare' }
  let hash = $state(location.hash)
  let route = $derived(hash.slice(1).split('?')[0])
  let active = $derived(route === 'materials' ? 'studio' : Object.hasOwn(pages, route) ? route : 'examples')
  let background = $state('original')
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
    <Compare {engines} />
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
    {#if import.meta.env.PROD}<a href="/licenses.md">Licenses</a>{/if}
  </footer>
</main>
