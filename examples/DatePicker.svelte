<script>
  import { glass } from 'svelte-liquid-glass'
  let date = $state('')
</script>

<label {@attach glass({ radius: 22, tint: '#ffffffac', blur: 5 })}>
  <span>Departure</span>
  <input type="date" aria-label="Departure date" bind:value={date} />
  {#if date}
    <output>{new Date(date + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long' })}</output>
  {/if}
</label>

<style>
  label { display: grid; padding: 18px 22px; gap: 9px; color: #172037; font: 600 14px system-ui }
  input { color-scheme: light; color: #15203a; border: 1px solid #27213b26; background: #ffffff8c; border-radius: 12px; font: 500 17px system-ui; padding: 10px; min-height: 24px }
  output { font-size: 13px }
</style>
