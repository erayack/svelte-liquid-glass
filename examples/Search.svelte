<script>
  import { glass } from 'svelte-liquid-glass'
  import { tick } from 'svelte'
  let open = $state(false)
  let selected = $state('')
  let query = $state('')
  let input = $state(), trigger
  const cities = ['Amsterdam', 'Athens', 'Lisbon', 'London', 'Paris', 'Porto', 'Tokyo']
  let matches = $derived(cities.filter(city => city.toLowerCase().includes(query.trim().toLowerCase())))

  async function toggle() {
    query = ''
    open = !open
    await tick()
    if (open) input.focus()
    else trigger.focus()
  }
</script>

<div class={{ search: true, open }} {@attach glass({ tint: '#ffffffe0', radius: 26, blur: 6 })}>
  <div class="row">
    <button type="button" bind:this={trigger} aria-expanded={open} aria-label="Search cities" onclick={toggle}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
      </svg>
      {#if !open}{selected || 'Search'}{/if}
    </button>
    {#if open}
      <input type="search" aria-label="Find a city" placeholder="Find a city" bind:this={input}
        bind:value={query} onkeydown={e => { if (e.key === 'Escape') toggle() }} />
    {/if}
  </div>
  {#if open}
    {#each matches.slice(0, 3) as city}
      <button type="button" onclick={() => { selected = city; toggle() }}>{city}</button>
    {:else}
      <p>No cities found</p>
    {/each}
  {/if}
</div>

<style>
  .search { box-sizing: border-box; max-width: 92%; padding: 4px }
  .open { width: 264px }
  .open .row { border-radius: 22px; padding-right: 12px }
  .open .row:focus-within { background: #ffffffad; outline: 2px solid #3454a4; outline-offset: -2px }
  .open .row button { flex: 0 0 44px; height: 44px; padding: 0; justify-content: center }
  .row, button { display: flex; align-items: center; gap: 8px }
  input { border: 0; font: 16px system-ui; flex: 1; min-width: 0; width: 0; outline: none; background: transparent; color: #172133 }
  button { width: 100%; cursor: pointer; border: 0; border-radius: 24px; padding: 12px 18px; background: transparent; font: 550 15px system-ui; color: #172133 }
  button:hover { background: #ffffffb0 }
  p { padding: 0 14px; color: #172133 }
</style>
