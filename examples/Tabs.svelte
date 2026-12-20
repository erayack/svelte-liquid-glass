<script>
  import { glass } from 'svelte-liquid-glass'
  const tabs = [
    ['Home', 'M3 10 12 3l9 7v11h-6v-7H9v7H3Z'],
    ['Explore', 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M16 8l-3 5-5 3 3-5Z'],
    ['Saved', 'M5 3h14v18l-7-5-7 5Z']
  ]
  let active = $state('Home')
</script>

<nav aria-label="Library" {@attach glass({ radius: 40, tint: '#ffffff98', blur: 8 })}>
  {#each tabs as [title, path]}
    <button type="button" aria-current={active === title ? 'page' : undefined}
      onclick={() => active = title}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d={path}/></svg>
      <span>{title}</span>
    </button>
  {/each}
</nav>

<style>
  nav { display: flex; padding: 6px; width: min(294px, 92%); box-sizing: border-box }
  button { display: grid; justify-items: center; gap: 4px; flex: 1; border: 0; padding: 8px; border-radius: 32px; color: #212538; background: none; cursor: pointer; font: 600 12px system-ui }
  button[aria-current] { background: #ffffffc9; color: #174aa6; box-shadow: 0 2px 5px #15284815 }
  @media (max-width: 480px) {
    button:not([aria-current]) span { position: absolute; clip-path: inset(50%) }
    button:not([aria-current]) { align-items: center; flex: .6 }
  }
</style>
