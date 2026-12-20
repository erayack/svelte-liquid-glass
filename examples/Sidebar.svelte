<script>
  import { glass } from 'svelte-liquid-glass'
  let expanded = $state(true)
  let active = $state('Inbox')
  const rows = [['Inbox', '✉'], ['Starred', '☆'], ['Archive', '▤']]
</script>

<aside {@attach glass({ radius: 20, tint: '#ffffffb8', blur: 8 })}>
  <button type="button" aria-expanded={expanded} aria-label="Toggle sidebar" onclick={() => expanded = !expanded}>
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
      <rect x="2" y="3" width="16" height="14" rx="3"/><path d="M8 3v14"/>
    </svg>
    {#if expanded}<b>Workspace</b>{/if}
  </button>
  {#each rows as [title, icon]}
    <button type="button" aria-label={title} aria-pressed={active === title} onclick={() => active = title}>
      <span aria-hidden="true">{icon}</span>{#if expanded}{title}{/if}
    </button>
  {/each}
</aside>

<style>
  aside { padding: 9px }
  button { background: none; display: flex; width: 100%; gap: 12px; color: #222841; border: 0; border-radius: 12px; cursor: pointer; font: 500 14px system-ui; align-items: center; height: 42px; padding: 0 13px }
  [aria-expanded=true] { width: 176px }
  [aria-pressed=true] { background: #ffffffc9; color: #3049b7 }
  span { width: 18px; font-size: 18px }
</style>
