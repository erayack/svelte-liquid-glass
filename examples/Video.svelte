<script>
  import { glass } from 'svelte-liquid-glass'
  import { onDestroy } from 'svelte'

  // Pass a local clip as src, or choose a file on this device.
  let { src = '' } = $props()
  let file = $state('')
  let paused = $state(true)
  let time = $state(0)
  let duration = $state(0)
  let video = $state(), error = $state('')
  function choose(event) {
    const clip = event.currentTarget.files?.[0]
    if (!clip) return
    if (file) URL.revokeObjectURL(file)
    file = URL.createObjectURL(clip)
    error = ''
  }
  onDestroy(() => { if (file) URL.revokeObjectURL(file) })
</script>

<div>
  {#if (file || src) && !error}
    <video src={file || src} muted playsinline loop aria-label="Silent preview"
      bind:this={video} bind:paused bind:currentTime={time} bind:duration
      onerror={() => error = 'Choose a supported video'}></video>
    <div class="controls" {@attach glass({ radius: 28, tint: '#111827a6', blur: 6 })}>
      <button type="button" aria-label={paused ? 'Play video' : 'Pause video'} onclick={() => paused = !paused}>
        <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d={paused ? 'M4 2v16l14-8Z' : 'M4 2h4v16H4ZM12 2h4v16h-4Z'}/>
        </svg>
      </button>
      <input type="range" aria-label="Seek" min="0" max={duration || 1} step="0.01"
        value={time} oninput={e => video.currentTime = e.currentTarget.valueAsNumber} />
      <output>{Math.floor(time)}s</output>
    </div>
  {:else}
    <label {@attach glass({ tint: '#ffffffcc' })}>
      {error || 'Choose a video'}
      <input type="file" accept="video/*" onchange={choose}/>
    </label>
  {/if}
</div>

<style>
  div:not(.controls) { position: relative; display: grid; place-items: center; width: 100%; height: var(--clip-height, 260px); overflow: hidden; border-radius: 20px }
  video { width: 100%; height: 100%; position: absolute; object-fit: cover }
  .controls { display: flex; gap: 10px; align-items: center; color: white; position: absolute; bottom: 18px; width: min(86%,320px); padding: 4px 16px 4px 4px; box-sizing: border-box }
  button { background: none; border: 0; color: inherit; width: 42px; height: 42px; cursor: pointer; display: grid; place-items: center }
  input[type=range] { min-width: 0; flex: 1; accent-color: white }
  output { font: 13px system-ui; min-width: 24px }
  label { display: grid; gap: 12px; max-width: 85%; padding: 16px; color: #222 }
  input[type=file] { width: 100% }
</style>
