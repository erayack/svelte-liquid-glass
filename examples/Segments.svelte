<script>
  import { glass } from 'svelte-liquid-glass'

  const periods = ['Day', 'Week', 'Month']
  const name = $props.id()
  let period = $state('Week')
</script>

<div role="radiogroup" aria-label="Time period">
  <span aria-hidden="true" style:transform={'translateX(' + periods.indexOf(period) * 100 + '%)'}
    {@attach glass({ radius: 26, thickness: 10, tint: '#ffffff87' })}></span>
  {#each periods as option}
    <label>
      <input type="radio" {name} value={option} bind:group={period} />
      {option}
    </label>
  {/each}
</div>

<style>
  div {
    position: relative; display: flex; padding: 4px; width: min(274px, 92%);
    background: #3740771a; border-radius: 32px; box-shadow: inset 0 1px 3px #32397024;
  }
  span { position: absolute; width: calc((100% - 8px) / 3); height: 44px }
  label {
    display: grid; place-items: center; position: relative; flex: 1; height: 44px;
    color: #192249; font: 500 14px system-ui; border-radius: 24px;
  }
  input { position: absolute; inset: 0; margin: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer }
  label:has(:checked) { font-weight: 700 }
  label:has(:focus-visible) { outline: 2px solid #164ecd }
  @media (prefers-reduced-motion: no-preference) {
    span { transition: transform .28s cubic-bezier(.25,.9,.25,1) }
  }
</style>
