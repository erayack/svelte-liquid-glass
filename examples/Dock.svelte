<script>
  import { glass, glare, motion } from 'svelte-liquid-glass'

  const apps = [
    ['Mail', '#197df5', 'M3 5h18v14H3z M3 6l9 7 9-7'],
    ['Photos', '#eb5365', 'M3 4h18v16H3z M3 17l6-6 4 4 3-3 5 5 M15 8h1'],
    ['Music', '#803fde', 'M8 17V6l12-3v12 M8 17a3 3 0 1 1-3-3h3 M20 15a3 3 0 1 1-3-3h3'],
    ['Notes', '#009376', 'M5 3h14v18H5z M9 8h6 M9 12h6 M9 16h3']
  ]
  let active = $state('Mail')
</script>

<div role="group" aria-label="Active app" {@attach glass({ radius: 26, tint: '#ffffff55' })} {@attach glare()}>
  {#each apps as [name, color, path]}
    <button type="button" aria-label={name} aria-pressed={active === name}
      onclick={() => active = name} {@attach motion({ lift: 9 })}>
      <span data-motion-surface style:background={color}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white"
          stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true">
          <path d={path} />
        </svg>
      </span>
    </button>
  {/each}
</div>

<style>
  div { display: flex; gap: 10px; padding: 12px 12px 16px }
  button {
    position: relative; background: none; border: 0; padding: 0;
    cursor: pointer; border-radius: 14px;
  }
  span {
    display: grid; place-items: center; width: clamp(40px, 12vw, 48px); aspect-ratio: 1;
    border-radius: 14px; pointer-events: none; box-shadow: inset 0 1px 2px #fffd, 0 3px 6px #23233824;
  }
  button[aria-pressed=true]::after {
    content: ''; width: 5px; height: 5px; border-radius: 50%; background: #202436;
    position: absolute; bottom: -10px; left: calc(50% - 2.5px);
  }
</style>
