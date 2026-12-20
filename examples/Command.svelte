<script>
  import { glass } from 'svelte-liquid-glass'
  let dialog
  let query = $state('')
  let result = $state('')
  let index = $state(0)
  const actions = ['New note', 'New folder', 'Open calendar', 'Find in files']
  let matches = $derived(actions.filter(item => item.toLowerCase().includes(query.toLowerCase())))
  function choose(item) {
    result = item
    dialog.close()
  }
  function navigate(e) {
    if (!matches.length) return
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault()
      choose(matches[index])
    }
    if (['ArrowDown','ArrowUp'].includes(e.key)) {
      e.preventDefault()
      index = (index + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length
    }
  }
</script>

<button type="button" aria-haspopup="dialog"
  onclick={() => { query = ''; index = 0; dialog.showModal() }}
  {@attach glass({ tint: '#ffffffa6', radius: 20 })}>
  {result || 'Run command'} <span>⌘</span>
</button>

<dialog aria-label="Command palette" bind:this={dialog} {@attach glass({ radius: 20, tint: '#fffffff2', blur: 14 })}>
  <input aria-label="Filter commands" placeholder="Type a command" bind:value={query}
    oninput={() => index = 0} onkeydown={navigate} />
  {#each matches as action, i}
    <button type="button" aria-current={index === i} onclick={() => choose(action)}>{action}</button>
  {:else}
    <p>No commands found</p>
  {/each}
  <button type="button" onclick={() => dialog.close()}>Close</button>
</dialog>

<style>
  button, input { background: transparent; color: #1b223a; font: 550 15px system-ui; padding: 12px 18px; border: none }
  button { cursor: pointer }
  span { display: inline-block; padding: 3px 6px; border: 1px solid #0002; border-radius: 6px; margin-left: 12px }
  dialog { width: min(92%, 440px); border: 0; padding: 14px; box-sizing: border-box }
  dialog::backdrop { background: #13183155 }
  dialog button, input { display: block; width: 100%; text-align: left; box-sizing: border-box; border-radius: 12px }
  [aria-current=true], dialog button:hover { background: #dadffd }
</style>
