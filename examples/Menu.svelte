<script>
  import { glass } from 'svelte-liquid-glass'
  const options = ['Newest first', 'Oldest first', 'Most popular']
  let sort = $state(options[0])
</script>

<label {@attach glass({ tint: '#ffffffa0', radius: 24 })}>
  <span>Sort by</span>
  <select aria-label="Sort by" bind:value={sort}>
    {#each options as option}<option>{option}</option>{/each}
  </select>
</label>

<style>
  label { display: flex; align-items: center; gap: 8px; padding: 6px 16px; font: 14px system-ui; color: #424555 }
  select { margin: 0; cursor: pointer; font: 600 14px system-ui; background: transparent; color: #15192b; border: none; height: 42px }
  option { color: #101220; background: white }
</style>
