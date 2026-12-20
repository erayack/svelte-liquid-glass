<script>
  import { glass } from 'svelte-liquid-glass'

  let value = $state(62)
</script>

<label {@attach glass({ radius: 24, blur: 6, tint: '#ffffff61' })}>
  <span>Brightness <output>{value}%</output></span>
  <span class="track" style:--level={value + '%'}>
    <span class="rail"></span>
    <span class="lens" {@attach glass({ radius: 16, thickness: 8, tint: '#ffffff94' })}></span>
    <input type="range" aria-label="Brightness" min="0" max="100"
      aria-valuetext={value + '%'} bind:value={value} />
  </span>
</label>

<style>
  label {
    box-sizing: border-box; display: block; width: min(270px, 92%); padding: 18px 20px 12px;
    color: #25202d; font: 600 14px system-ui;
  }
  span { display: flex; justify-content: space-between }
  output { font-variant-numeric: tabular-nums }
  .track { position: relative; align-items: center; height: 44px; margin-top: 5px }
  .rail {
    position: absolute; left: 15px; right: 15px; height: 7px; border-radius: 8px;
    background: linear-gradient(to right, #25202d var(--level), #25202d29 var(--level));
  }
  .lens { position: absolute; left: var(--level); width: 30px; height: 30px; translate: calc(-1 * var(--level)) }
  input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; appearance: none }
  input::-webkit-slider-thumb { appearance: none; width: 30px; height: 30px }
  input::-moz-range-thumb { width: 30px; height: 30px; border: none }
  label:has(:focus-visible) { outline: 2px solid #164ecd }
  @media (forced-colors: active) { input { opacity: 1; appearance: auto } }
</style>
