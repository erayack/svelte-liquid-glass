<script>
  import { glass } from 'svelte-liquid-glass'

  let enabled = $state(true)
</script>

<button type="button" role="switch" aria-label="Focus mode"
  aria-checked={enabled} onclick={() => enabled = !enabled}>
  <span {@attach glass({ radius: 26, thickness: 10, tint: '#ffffffb8' })}></span>
</button>

<style>
  button {
    display: flex; align-items: center; width: 104px; height: 58px;
    border: 1px solid #102d3020; border-radius: 40px; padding: 0 3px;
    cursor: pointer; background: #78838e80; box-shadow: inset 0 2px 6px #112b382c;
  }
  button[aria-checked=true] { background: #06ac77dc }
  span { width: 50px; height: 50px }
  button[aria-checked=true] span { transform: translateX(46px) }
  @media (prefers-reduced-motion: no-preference) {
    button { transition: background .2s }
    span { transition: transform .28s cubic-bezier(.2,.85,.28,1.16) }
  }
  @media (forced-colors: active) { span { border: 2px solid ButtonText } }
</style>
