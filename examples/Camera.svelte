<script>
  import { glass } from 'svelte-liquid-glass'
  import { onDestroy } from 'svelte'

  // Optional starting image. Local files never leave the device.
  let { src = '' } = $props()
  let file = $state('')
  let zoom = $state(1)
  let mono = $state(false)
  let picker
  function pick(event) {
    const photo = event.currentTarget.files?.[0]
    if (!photo) return
    if (file) URL.revokeObjectURL(file)
    file = URL.createObjectURL(photo)
    zoom = 1
  }
  onDestroy(() => { if (file) URL.revokeObjectURL(file) })
</script>

<div>
  {#if file || src}
    <img src={file || src} alt="Viewfinder" style:transform={'scale(' + zoom + ')'}
      style:filter={mono ? 'grayscale(1)' : 'none'} />
  {/if}
  <input hidden type="file" accept="image/*" capture="environment" onchange={pick} bind:this={picker} />
  <div class="tools" {@attach glass({ radius: 40, tint: '#10182799', blur: 4 })}>
    <button type="button" aria-label="Zoom" disabled={!file && !src} onclick={() => zoom = zoom === 3 ? 1 : zoom + 1}>{zoom}×</button>
    <button type="button" aria-label="Choose photo" class="shutter" onclick={() => picker.click()}></button>
    <button type="button" aria-pressed={mono} aria-label="Monochrome" disabled={!file && !src} onclick={() => mono = !mono}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="none" stroke="white" stroke-width="2"/>
        <path d="M12 2a10 10 0 0 1 0 20Z" fill="white"/>
      </svg>
    </button>
  </div>
</div>

<style>
  div:not(.tools) { position: relative; display: grid; place-items: center; width: 100%; height: var(--camera-height,260px); overflow: hidden; border-radius: 20px }
  img { position: absolute; width: 100%; height: 100%; object-fit: cover }
  .tools { display: flex; position: absolute; bottom: 16px; gap: 12px; padding: 8px 14px; align-items: center }
  button { display: grid; place-items: center; border-radius: 50%; background: none; border: none; color: white; width: 40px; height: 40px; font: 600 16px system-ui; cursor: pointer }
  button[aria-pressed=true] { background: #777 }
  button:disabled { opacity:.5; cursor:default }
  .shutter { background: white; width: 48px; height: 48px; outline: 2px solid white; outline-offset: 2px }
  @media (prefers-reduced-motion: no-preference) { img { transition: transform .3s } }
</style>
