<script>
  import { glass } from 'svelte-liquid-glass'

  let dialog
  let title = $state('Summer trips')
  let draft = $state('')
  function open() {
    draft = title
    dialog.showModal()
  }
</script>

<button type="button" class="edit" onclick={open} aria-haspopup="dialog"
  {@attach glass({ radius: 28, tint: '#ffffff89' })}>
  <span>{title}</span>
  <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor"
    fill="none" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
    <path d="m4 16 13-13 4 4L8 20l-5 1zM14 6l4 4"/>
  </svg>
</button>

<dialog bind:this={dialog} aria-label="Rename collection"
  {@attach glass({ material: 'frosted', tint: '#fffffff0', radius: 24 })}>
  <form method="dialog" onsubmit={() => title = draft.trim()}>
    <label>Rename collection
      <input maxlength="32" required bind:value={draft} />
    </label>
    <div>
      <button type="button" onclick={() => dialog.close()}>Cancel</button>
      <button type="submit" disabled={!draft.trim()}>Save</button>
    </div>
  </form>
</dialog>

<style>
  button {
    padding: 12px 18px; background: #eef0f4; border: 0; border-radius: 30px;
    cursor: pointer; font: 600 15px system-ui; color: #242434;
  }
  .edit { display: flex; align-items: center; gap: 18px; padding: 18px 24px; max-width: 90% }
  span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
  svg { flex: none }
  dialog { border: 0; padding: 26px; color: #151925; width: min(320px, 70vw) }
  dialog::backdrop { background: #11172e44 }
  label { display: grid; gap: 16px; color: inherit; font: 600 20px system-ui }
  input { min-width: 0; width: 100%; box-sizing: border-box; padding: 12px; font: 16px system-ui; border: 1px solid #adb2bc; border-radius: 12px }
  form div { margin-top: 20px; display: flex; justify-content: end; gap: 8px }
  [type=submit] { color: white; background: #1d2639 }
  button:disabled { opacity: .5; cursor: default }
</style>
