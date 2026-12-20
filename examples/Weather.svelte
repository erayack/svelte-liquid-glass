<script>
  import { glass } from 'svelte-liquid-glass'
  let { city = 'Lisbon', degrees = 22, condition = 'Sunny', fahrenheit = $bindable(false) } = $props()
  const temp = c => Math.round(fahrenheit ? c * 1.8 + 32 : c) + '°'
</script>

<button type="button" onclick={() => fahrenheit = !fahrenheit}
  aria-label={'Weather in ' + city + ': ' + temp(degrees) + (fahrenheit ? 'F' : 'C') + '. Change units'}
  {@attach glass({ material: 'tinted', radius: 30, blur: 5 })}>
  <span>{city}<span>°{fahrenheit ? 'F' : 'C'}</span></span>
  <strong>{temp(degrees)}</strong>
  <span>{condition} <span>H {temp(degrees + 2)} · L {temp(degrees - 7)}</span></span>
</button>

<style>
  button { width: min(254px, 88%); color: white; text-align: left; padding: 22px; border: none; font: 500 14px system-ui; cursor: pointer }
  button > span { display: flex; align-items: center; justify-content: space-between }
  button > span:first-child { font-size: 18px }
  strong { display: block; font: 300 64px/1.4 system-ui; letter-spacing: -.07em }
</style>
