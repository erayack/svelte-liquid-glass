<script>
  import Home from './Home.svelte'
  import Compare from './Compare.svelte'
  let { engines } = $props()
  const pages = { examples:'Gallery', showcases:'Showcases', studio:'Studio', compare:'Compare', docs:'Docs' }
  let hash = $state(location.hash)
  let route = $derived(hash.slice(1).split('?')[0])
  let active = $derived(route === 'materials' ? 'studio' : route.startsWith('example/') ? 'examples' :
    Object.hasOwn(pages, route) ? route : 'home')
  let background = $state('original')
</script>

<svelte:window onhashchange={() => { hash = location.hash; window.scrollTo(0,0) }} />
<svelte:head><title>{active === 'home' ? 'Svelte Liquid Glass · Glass that reacts to you' : pages[active] + ' · Svelte Liquid Glass'}</title></svelte:head>
<main>
  <header class="masthead">
    <a class="brand" href="#home"><img src="/mark.svg" width="34" height="34" alt="" />Liquid Glass</a>
    <nav aria-label="Playground">
      {#each Object.entries(pages) as [key, title]}
        <a href={'#' + key} aria-current={active === key ? 'page' : undefined}>{title}</a>
      {/each}
    </nav>
    <a class="github" href="https://github.com/erayack/svelte-liquid-glass">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 .7a11.6 11.6 0 0 0-3.67 22.6c.58.1.8-.25.8-.56v-2.17c-3.22.7-3.9-1.37-3.9-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.71.08-.71 1.17.08 1.78 1.19 1.78 1.19 1.03 1.77 2.71 1.26 3.37.97.1-.75.4-1.26.74-1.55-2.57-.29-5.27-1.28-5.27-5.73 0-1.27.45-2.3 1.19-3.12-.12-.29-.52-1.47.11-3.07 0 0 .98-.31 3.19 1.2a11 11 0 0 1 5.8 0c2.21-1.51 3.18-1.2 3.18-1.2.64 1.6.24 2.78.12 3.07a4.5 4.5 0 0 1 1.19 3.12c0 4.46-2.72 5.43-5.3 5.72.42.36.79 1.07.79 2.16v3.2c0 .31.21.67.8.56A11.6 11.6 0 0 0 12 .7"/>
      </svg>GitHub <span aria-hidden="true">↗</span>
    </a>
  </header>
  {#if active === 'home'}
    <Home />
  {:else if active === 'compare'}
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
