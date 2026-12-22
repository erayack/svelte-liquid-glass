<script>
  let { plain = false } = $props()
  import { glass, glare } from 'svelte-liquid-glass'

  const stops = [
    ['Alps', '#969cec', '#d9edff'],
    ['Coast', '#349ca5', '#cef9e5'],
    ['Dunes', '#df9b64', '#ffeed1']
  ]
  let viewport
  let current = $state(0)
  function select(index) {
    viewport.scrollTo({
      top: viewport.clientHeight * index,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    })
  }
</script>

<div class={{ window: true, plain }}>
  <div class="pages" bind:this={viewport} role="region" aria-label="Destinations"
    onscroll={() => current = Math.round(viewport.scrollTop / viewport.clientHeight)}>
    {#each stops as [name, ink, sky]}
      <div class="page" style:--ink={ink} style:--sky={sky}>
        <span>{name}</span>
      </div>
    {/each}
  </div>
  <nav aria-label="Jump to destination" {@attach glass({ radius: 32, tint: '#ffffff6e' })} {@attach glare({ intensity: 0.55 })}>
    {#each stops as [name], index}
      <button type="button" aria-current={current === index ? 'location' : undefined}
        onclick={() => select(index)}>{name}</button>
    {/each}
  </nav>
</div>

<style>
  .window { position: relative; width: 100%; height: var(--navigation-height, 260px); min-height: 220px; overflow: hidden; border-radius: 20px }
  .pages { height: 100%; overflow-y: auto; scroll-snap-type: y mandatory; scrollbar-width: none }
  .page {
    height: 100%; display: grid; place-items: center; scroll-snap-align: start;
    background:
      radial-gradient(ellipse 75% 60% at 90% 118%, var(--ink) 99%, transparent),
      radial-gradient(ellipse 66% 63% at 4% 105%, var(--ink) 99%, transparent),
      radial-gradient(circle at 75% 20%, #fff 0 7%, transparent 7.3%),
      linear-gradient(var(--sky), white);
  }
  .plain .page { background: transparent; text-shadow:0 1px 8px white }
  span { margin-bottom: 54px; font: italic 58px Georgia,serif; letter-spacing: -.07em; color: #192744 }
  nav { position: absolute; left: 50%; bottom: 20px; translate: -50%; display: flex; padding: 5px }
  button {
    min-height: 40px; padding: 0 16px; color: #182331; border: 0; border-radius: 24px;
    background: none; cursor: pointer; font: 600 14px system-ui;
  }
  button[aria-current] { background: white; box-shadow: 0 2px 5px #18304917 }
</style>
