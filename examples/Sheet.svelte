<script>
  import { glass } from 'svelte-liquid-glass'
  let sheet
  let speed = $state('Standard')
</script>

<button type="button" aria-haspopup="dialog" onclick={() => sheet.showModal()}
  {@attach glass({ radius: 28, tint: '#ffffffa8' })}>Delivery · {speed} ↑</button>
<dialog bind:this={sheet} aria-label="Delivery speed"
  {@attach glass({ material: 'frosted', radius: 26, tint: '#ffffffeb' })}>
  <form method="dialog">
    <strong>Delivery speed</strong>
    {#each ['Standard', 'Express', 'Overnight'] as option}
      <button onclick={() => speed = option}>{option} {speed === option ? '✓' : ''}</button>
    {/each}
    <button>Cancel</button>
  </form>
</dialog>

<style>
  button { font: 600 15px system-ui; padding: 16px 22px; cursor: pointer; color: #161a2b; background: none; border: none }
  dialog { position: fixed; inset: auto 0 0; margin: 0 auto 14px; border: 0; width: min(92%, 460px); box-sizing: border-box; padding: 22px 22px calc(12px + env(safe-area-inset-bottom)); color: #161a2b }
  dialog::backdrop { background: #10182640 }
  form { display: grid; text-align: center; font: 20px system-ui }
  strong { margin-bottom: 16px }
  form button { border-top: 1px solid #15162916 }
  form button:hover { background: #ffffffbb }
  @media (prefers-reduced-motion: no-preference) {
    dialog[open] { animation: rise .23s ease-out }
    @keyframes rise { from { transform: translateY(100%) } }
  }
</style>
