<script>
  import { glass } from 'svelte-liquid-glass'
  let expanded = $state(false)
  let pinned = $state(false)
  let archived = $state(false)
  let trigger

  function close() {
    expanded = false
    trigger.focus()
  }
</script>

<div class="file" {@attach glass({ radius: 18, tint: '#ffffffa6' })}>
  <button type="button" bind:this={trigger} aria-expanded={expanded}
    onclick={() => expanded = !expanded}
    oncontextmenu={event => { event.preventDefault(); expanded = true }}
    onkeydown={event => { if (event.key === 'Escape') close() }}>
    <span aria-hidden="true">▧</span> {archived ? 'Archived' : pinned ? 'Pinned' : 'Outline.pdf'}
    <b>•••</b>
  </button>
  {#if expanded}
    <div class="actions" {@attach glass({ radius: 14, tint: '#ffffffc0' })}>
      <button type="button" onclick={() => { pinned = !pinned; close() }}
        onkeydown={e => { if (e.key === 'Escape') close() }}>{pinned ? 'Unpin' : 'Pin file'}</button>
      <button type="button" onclick={() => { archived = !archived; close() }}
        onkeydown={e => { if (e.key === 'Escape') close() }}>{archived ? 'Restore' : 'Archive file'}</button>
    </div>
  {/if}
</div>

<style>
  .file { padding: 6px; width: min(218px, 90%) }
  button { display: flex; gap: 12px; align-items: center; padding: 0 13px; width: 100%; border: none; background: none; color: #17222e; font: 550 14px system-ui; cursor: pointer; height: 44px; border-radius: 12px }
  span { font-size: 22px }
  b { margin-left: auto }
  .actions { padding: 4px }
  button:hover { background: #ffffff80 }
</style>
