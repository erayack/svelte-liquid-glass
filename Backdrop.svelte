<script>
  let { value = $bindable() } = $props()
</script>

<div>
  <select aria-label="Backdrop" bind:value>
    <option value="original">Original</option>
    <option value="white">White</option>
    <option value="gradient">Gradient</option>
    <option value="nature">Nature</option>
    <option value="city">City</option>
    <option value="dark">Dark</option>
  </select>
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14">
    <path d="m3 5 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
</div>

<style>
  div { position: relative; width: fit-content; color: #333746 }
  select { appearance: none; color: inherit; background: white; font: 500 13px system-ui; border: 1px solid #e1e4eb; border-radius: 24px; padding: 9px 34px 9px 14px; cursor: pointer; margin: 0 }
  select:hover { border-color: #a3adbf }
  select:focus-visible { outline: 2px solid #3454a4; outline-offset: 2px }
  svg { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); pointer-events: none }
</style>
