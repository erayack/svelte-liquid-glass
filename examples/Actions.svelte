<script>
  import { glass } from 'svelte-liquid-glass'
  let open = $state(false)
  let selection = $state('')
  let trigger
</script>

<div>
  {#if open}
    <div class="options" {@attach glass({ radius: 22, tint: '#ffffffbf' })}>
      {#each ['Note', 'Task', 'Event'] as kind}
        <button type="button" onclick={() => { selection = kind; open = false; trigger.focus() }}>
          + {kind}
        </button>
      {/each}
    </div>
  {:else if selection}
    <output>{selection} added</output>
  {/if}
  <button type="button" class="fab" aria-label="Add item" aria-expanded={open}
    bind:this={trigger} onclick={() => open = !open} {@attach glass({ radius: 34, tint: '#ffffff99' })}>
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="2">
      <path d="M3 12h18M12 3v18"/>
    </svg>
  </button>
</div>

<style>
  div { display: grid; gap: 10px; justify-items: center }
  button, output { border: 0; background: transparent; color: #112c2e; font: 600 14px system-ui }
  button { cursor: pointer; min-height: 36px }
  .fab { width: 64px; height: 64px; display: grid; place-items: center }
  .options { gap: 0; padding: 6px 26px }
  [aria-expanded=true] svg { transform: rotate(45deg) }
  @media (prefers-reduced-motion: no-preference) { svg { transition: transform .2s } }
  output { padding: 6px 12px; background: white; border-radius: 30px }
</style>
