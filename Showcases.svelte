<script>
  import { glass, glare } from 'svelte-liquid-glass'
  import Player from './examples/Player.svelte'
  import Weather from './examples/Weather.svelte'
  import Wallet from './examples/Wallet.svelte'

  const apps = ['Travel', 'Weather', 'Music', 'Finance']
  const examples = ['Flight', 'Weather', 'Player', 'Wallet']
  const places = [
    ['lake', 'Lakeside', 'A quiet weekend', 'Walk the shore', 'Picnic by the water', 'Row at sunset'],
    ['beach', 'The coast', 'A day by the sea', 'Swim at sunrise', 'Visit the harbour', 'Dinner on the beach'],
    ['hills', 'High country', 'An alpine escape', 'Follow the ridge', 'Lunch at the lodge', 'Photograph the peaks']
  ]
  const cities = [
    ['Lisbon','beach',22,'Sunny'], ['New York','city',15,'Cloudy'], ['Lucerne','lake',18,'Clear']
  ]
  const accounts = [
    ['2,840.60', ['Coffee', '−4.50'], ['Market', '−38.90'], ['Deposit', '+650.00']],
    ['914.32', ['Hotel', '−214.00'], ['Train', '−34.50'], ['Taxi', '−21.18']],
    ['8,611.12', ['Interest', '+11.12'], ['Transfer', '+500.00'], ['Deposit', '+100.00']]
  ]
  let app = $state(0)
  let trip = $state(0)
  let saved = $state([])
  let itinerary = $state(false)
  let place = $derived(places[trip])
  let city = $state(0)
  let fahrenheit = $state(false)
  let weather = $derived(cities[city])
  const temp = c => Math.round(fahrenheit ? c*1.8+32 : c)
  let track = $state(0)
  let account = $state(0)
  let scene = $derived([place[0], weather[1], ['hills','beach','city'][track], 'city'][app])
  const panel = glass({ material:'tinted', tint:'#12192b99', radius:26, blur:10 })
</script>

<h1>Interface showcases</h1>
<p>Try four small apps built with the gallery examples. Places, forecasts and balances are sample data.</p>
<div class="picker" role="group" aria-label="Showcase">
  {#each apps as name, i}
    <button aria-pressed={app === i} onclick={() => app = i}>{name}</button>
  {/each}
</div>

<div class={{scene:true, travel:app === 0}} style:background-image={'linear-gradient(#14203808,#07153277),url(/scenes/' + scene + '.webp)'}>
  {#if app === 0}
    <div class="travel-card" {@attach panel} {@attach glare({ intensity: 0.48 })}>
      <small>0{trip + 1} / 03 &nbsp; · &nbsp; {place[2]}</small>
      <h2>{place[1]}</h2>
      {#if itinerary}
        <ol>{#each place.slice(3) as stop}<li>{stop}</li>{/each}</ol>
      {/if}
      <div class="actions">
        <button aria-pressed={saved.includes(trip)}
          onclick={() => saved = saved.includes(trip) ? saved.filter(i => i !== trip) : [...saved,trip]}>
          {saved.includes(trip) ? 'Saved' : 'Save place'}
        </button>
        <button aria-expanded={itinerary} onclick={() => itinerary = !itinerary}>{itinerary ? 'Hide itinerary' : 'Itinerary'}</button>
      </div>
    </div>
    <div class="actions">
      <button aria-label="Previous destination" onclick={() => trip = (trip + 2) % 3}>←</button>
      <button aria-label="Next destination" onclick={() => trip = (trip + 1) % 3}>→</button>
    </div>
  {:else if app === 1}
    <div class="stack">
      <div class="actions">
        {#each cities as entry, i}
          <button aria-pressed={city === i} onclick={() => city = i}>{entry[0]}</button>
        {/each}
      </div>
      <Weather city={weather[0]} degrees={weather[2]} condition={weather[3]} bind:fahrenheit />
      <div class="hours" {@attach panel}>
        {#each [0,1,2,1,-1] as delta, i}
          <span>{12+i}:00<b>{temp(weather[2] + delta)}°</b></span>
        {/each}
      </div>
    </div>
  {:else if app === 2}
    <div class="stack">
      <div class="art" style:--hue={[18,188,268][track]}><small>Field notes • Vol. 0{track+1}</small>
        <h2>{['Dawn','Ocean','Dusk'][track]}</h2>
      </div>
      <Player bind:index={track} />
    </div>
  {:else}
    <div class="stack">
      <Wallet bind:index={account} />
      <div class="statement" {@attach panel}>
        <small>Available balance</small>
        <strong>${accounts[account][0]}</strong>
        {#each accounts[account].slice(1) as [label,amount]}
          <div>{label}<span>{amount}</span></div>
        {/each}
      </div>
    </div>
  {/if}
</div>
<a href={'#example/' + examples[app]}>Explore the {['flight tracker','weather widget','music player','card wallet'][app]} →</a>

<style>
  .picker,.actions,.scene,.hours,.statement div { display:flex; gap:8px; flex-wrap:wrap }
  .picker { margin:24px 0 16px }
  button { padding:11px 17px; cursor:pointer; background:#f3f4f7; border:0; border-radius:40px; font:550 14px system-ui; color:#191b28 }
  .picker button[aria-pressed=true] { background:#1b1c22; color:white }
  .scene { min-height:clamp(490px,66vh,790px); background-size:cover; background-position:center; border-radius:26px; align-items:center; justify-content:center; color:white; padding:24px 10px; isolation:isolate }
  .travel { align-items:flex-end; justify-content:space-between; padding:clamp(18px,4vw,64px); gap:20px }
  .travel-card { padding:clamp(20px,3vw,44px) }
  .scene button { color:white; background:#141a30aa; border:1px solid #ffffff50 }
  .scene button[aria-pressed=true],.travel button:first-child { color:#22253a; background:white }
  .travel button[aria-pressed=true] { background:#c1ffda }
  .travel > .actions button { font-size:22px }
  small { font:500 12px system-ui; letter-spacing:.06em }
  h2 { font:normal clamp(40px,6vw,84px) Georgia,serif; margin:8px 0 24px; letter-spacing:-.05em }
  ol { padding-left:20px; line-height:1.8 }
  .stack { display:grid; justify-items:center; width:min(100%,340px); gap:18px }
  .hours,.statement { padding:20px; width:100%; font-size:14px; font-variant-numeric:tabular-nums }
  .hours,.statement div { justify-content:space-between }
  .hours span { font-size:12px; text-align:center }
  b { display:block; font-size:19px; margin-top:12px }
  strong { display:block; font:400 36px system-ui; letter-spacing:-.04em; margin:4px 0 14px }
  .statement div { padding:9px 0; border-top:1px solid #ffffff33 }
  .art { width:min(92%,262px); aspect-ratio:1; padding:24px; border-radius:22px; box-shadow:0 16px 42px #0b132744;
    background:linear-gradient(-22deg,#201833 12%,transparent 12.5%),linear-gradient(26deg,#412949 27%,transparent 27.5%),radial-gradient(circle at 66% 68%,#fff3ca 19%,transparent 19.6%),linear-gradient(hsl(var(--hue) 68% 45%),#ffc598) }
  .art h2 {font-size:56px}
  a { margin-top:10px; font-size:15px }
  @media(max-width:520px) {
    .travel { align-content:flex-end }
    .travel-card { width:100% }
    button {font-size:13px;padding:10px} .picker,.actions {gap:4px} .hours {padding:14px} }
</style>
