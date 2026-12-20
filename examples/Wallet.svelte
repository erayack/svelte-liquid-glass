<script>
  import { glass } from 'svelte-liquid-glass'
  const cards = [
    ['Everyday', '4821', '#16204dd9'],
    ['Travel', '9250', '#433187d9'],
    ['Savings', '3047', '#105655d9']
  ]
  let { index = $bindable(0) } = $props()
  let card = $derived(cards[index])
</script>

<div>
  <button type="button" class="card" onclick={() => index = (index + 1) % cards.length}
    {@attach glass({ tint: card[2], radius: 20, blur: 5 })}>
    <span>{card[0]} <i aria-hidden="true"></i></span>
    <strong>•••• &nbsp; •••• &nbsp; •••• &nbsp; {card[1]}</strong>
    <span>Alex Smith <b>VISA</b></span>
  </button>
  <div class="dots">
    {#each cards as entry, i}
      <button type="button" aria-label={entry[0] + ' card'} aria-pressed={index === i}
        onclick={() => index = i}></button>
    {/each}
  </div>
</div>

<style>
  div { width: min(262px,90%) }
  button { cursor: pointer; border: none }
  .card { width: 100%; text-align: left; padding: 18px; color: white; font: 500 13px system-ui }
  span { display: flex; justify-content: space-between; align-items: center }
  i { width: 29px; height: 21px; background: linear-gradient(130deg,#ffeda8,#b89154); border-radius: 5px }
  strong { display: block; font: 15px ui-monospace,monospace; margin: 30px 0 18px }
  b { font: italic 800 16px system-ui }
  .dots { display: flex; width: fit-content; border-radius: 24px; background: #ffffffbd; margin: 10px auto 0; padding: 0 4px }
  .dots button { width: 28px; height: 26px; background: none; padding: 0 }
  .dots button::before { content: ''; display: block; border-radius: 4px; width: 7px; height: 7px; margin: auto; background: #b4b4c6 }
  .dots button[aria-pressed=true]::before { background: #161729 }
</style>
