<script>
  import { glass, glare, motion } from 'svelte-liquid-glass'
  let enabled = $state(true)
</script>

<button type="button" aria-label="Directional reflection" aria-pressed={enabled}
  onclick={() => enabled = !enabled}
  {@attach motion()} {@attach enabled ? glare() : undefined}>
  <span data-motion-surface {@attach glass({ radius: 48, tint: '#17344b66' })}>
    <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true" fill="none"
      stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">
      <path d="M10 3c1 7 2 8 9 9-7 1-8 2-9 9-1-7-2-8-9-9 7-1 8-2 9-9Z M19 1v7m-3.5-3.5h7"/>
    </svg>
    Glare {enabled ? 'on' : 'off'}
  </span>
</button>

<style>
  button { background: none; padding: 0; border: 0; border-radius: 48px; color: white; cursor: pointer }
  span { display: flex; align-items: center; justify-content: center; gap: 12px; width: 184px; height: 74px;
    font: 580 20px system-ui; letter-spacing: -.03em; text-shadow: 0 1px 5px #101f35; pointer-events: none }
</style>
