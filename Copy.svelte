<script>
  import { onDestroy } from 'svelte'
  let { text, label = 'Copy code' } = $props()
  let copied = $state(false)
  let manual = $state('')
  let timer, fallback, field

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      copied = true
      clearTimeout(timer)
      timer = setTimeout(() => copied = false, 1700)
    } catch {
      manual = text
      field.value = text
      fallback.showModal()
      field.select()
    }
  }
  onDestroy(() => clearTimeout(timer))
</script>

<button type="button" onclick={copy} aria-live="polite">{copied ? 'Copied!' : label}</button>
<dialog bind:this={fallback} aria-label="Copy manually">
  <p>Clipboard unavailable. Copy the selected text.</p>
  <textarea bind:this={field} readonly value={manual} aria-label="Text to copy"></textarea>
  <button type="button" onclick={() => fallback.close()}>Close</button>
</dialog>

<style>
  button { border: 1px solid #dde0e6; border-radius: 22px; background: white; color: #272835; padding: 9px 15px; font: 550 13px system-ui; cursor: pointer }
  button:hover { background: #f2f4f9 }
  dialog { border: none; border-radius: 16px; width: min(510px, 90vw) }
  dialog::backdrop { background: #18203744 }
  textarea { width: 100%; height: 160px; margin: 12px 0 }
</style>
