<script>
  import { onDestroy } from 'svelte'
  import { glass, glare } from 'svelte-liquid-glass'

  // Generate short, original loops locally. No audio files or network calls.
  const tracks = [
    { name: 'Daybreak', notes: [262, 392, 494, 587, 523, 392, 330, 294], hue: 14 },
    { name: 'Low tide', notes: [220, 330, 440, 523, 392, 330, 294, 247], hue: 188 },
    { name: 'Afterglow', notes: [294, 370, 440, 554, 494, 440, 370, 330], hue: 270 }
  ]
  let { index = $bindable(0) } = $props()
  let track = $derived(tracks[index])
  let playing = $state(false)
  let error = $state(false)
  let audio, source

  function play() {
    try {
      error = false
      audio ??= new AudioContext()
      const buffer = audio.createBuffer(1, 4 * audio.sampleRate, audio.sampleRate)
      const samples = buffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++) {
        const t = i / audio.sampleRate
        const local = t % 0.5
        const frequency = track.notes[Math.floor(t * 2)]
        const envelope = Math.min(1, local * 80, (0.5 - local) * 25) * Math.exp(-5 * local)
        samples[i] = 0.13 * envelope * Math.sin(2 * Math.PI * frequency * local)
      }
      source = audio.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.connect(audio.destination)
      source.start()
      playing = true
      audio.resume().catch(stop)
    } catch {
      error = true
      stop()
    }
  }

  function stop() {
    source?.stop()
    source?.disconnect()
    source = undefined
    playing = false
  }

  function skip(step) {
    const restart = playing
    stop()
    index = (index + step + tracks.length) % tracks.length
    if (restart) play()
  }

  onDestroy(() => { stop(); audio?.close() })
</script>

<div class="player" {@attach glass({ radius: 26, tint: '#ffffff85', blur: 9 })} {@attach glare({ intensity: 0.55 })}>
  <div class="cover" style:--hue={track.hue}></div>
  <div>
    <strong aria-live="polite">{error ? 'Audio unavailable' : track.name}</strong>
    <div class="buttons">
      <button type="button" aria-label="Previous loop" onclick={() => skip(-1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h3v14H4zM20 5v14L8 12Z"/></svg>
      </button>
      <button type="button" aria-label={playing ? 'Stop loop' : 'Play loop'} onclick={() => playing ? stop() : play()}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={playing ? 'M5 5h14v14H5z' : 'M5 3v18l16-9Z'}/></svg>
      </button>
      <button type="button" aria-label="Next loop" onclick={() => skip(1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 5h3v14h-3zM4 5v14l12-7Z"/></svg>
      </button>
    </div>
  </div>
</div>

<style>
  .player { display: flex; align-items: center; gap: 16px; padding: 15px; color: #211d29; font: 16px system-ui }
  .cover {
    width: clamp(64px, 20vw, 80px); aspect-ratio: 1; border-radius: 14px;
    background: radial-gradient(circle at 55% 43%, #fff6c5 0 19%, transparent 20%),
      linear-gradient(20deg, #201e38 20%, transparent 21%),
      linear-gradient(-17deg, #49384e 30%, transparent 31%),
      linear-gradient(hsl(var(--hue) 87% 59%), #ffde91);
  }
  strong { display: block; padding: 6px 0 0 10px }
  .buttons { display: flex }
  button { background: none; border: none; color: inherit; cursor: pointer; padding: 10px }
  svg { display: block; width: 22px; height: 22px; fill: currentColor }
</style>
