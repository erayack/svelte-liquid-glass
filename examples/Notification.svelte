<script>
  import { glass } from 'svelte-liquid-glass'
  import { fade } from 'svelte/transition'

  let visible = $state(true)
  function duration() {
    return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 180
  }
</script>

<div aria-live="polite">
  {#if visible}
    <div class="toast" transition:fade={{ duration: duration() }}
      {@attach glass({ radius: 22, tint: '#ffffff88', blur: 8 })}>
      <svg aria-hidden="true" width="36" height="36" viewBox="0 0 36 36">
        <circle cx="18" cy="18" r="18" fill="#207657"/>
        <path d="m11 18 5 5 9-10" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" />
      </svg>
      <div><strong>Upload complete</strong><br/>3 photos saved</div>
      <button type="button" aria-label="Dismiss" onclick={() => visible = false}>×</button>
    </div>
  {:else}
    <button type="button" class="again" onclick={() => visible = true}
      {@attach glass({ tint: '#ffffff88' })}>Show notification</button>
  {/if}
</div>

<style>
  [aria-live] { width: min(294px, 94%); display: grid; place-items: center }
  [aria-live] > * { grid-area: 1 / 1 }
  .toast {
    display: flex; width: 100%; align-items: center; gap: 12px; padding: 16px 8px 16px 16px;
    box-sizing: border-box; color: #384547; font: 13px/1.55 system-ui;
  }
  strong { color: #102529; font-size: 14px }
  button { margin-left: auto; background: none; border: 0; cursor: pointer; color: #253739; font-size: 21px; min-width: 40px; min-height: 44px }
  .again { margin: 0; padding: 12px 20px; font: 600 14px system-ui }
</style>
