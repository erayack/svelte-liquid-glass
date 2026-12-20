<script>
  import { glass } from 'svelte-liquid-glass'
  let settings = $state([
    { name: 'Wi-Fi', on: true }, { name: 'Bluetooth', on: true },
    { name: 'Airplane', on: false }, { name: 'Focus', on: false }
  ])
</script>

<div aria-label="Control center" role="group" {@attach glass({ radius: 30, tint: '#ffffff54' })}>
  {#each settings as setting}
    <button type="button" aria-pressed={setting.on} onclick={() => setting.on = !setting.on}>
      {setting.name}
      <span>{setting.on ? 'On' : 'Off'}</span>
    </button>
  {/each}
</div>

<style>
  div { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 12px; width: min(246px, 90%); box-sizing: border-box }
  button { color: #28364c; padding: 14px; border: none; text-align: left; cursor: pointer; background: #ffffffbf; border-radius: 20px; font: 600 14px system-ui }
  button[aria-pressed=true] { background: #205ade; color: white }
  span { display: block; margin-top: 5px; font: 13px system-ui }
</style>
