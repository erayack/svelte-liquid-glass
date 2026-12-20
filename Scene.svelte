<script>
  let {id, attach, Card, move} = $props()
  let clicks = $state(0)
  let count = $state(0)
  export function setCount(n) { count = n }
</script>
<div class="stage">
  <div class="field" aria-hidden="true">
    {#each Array(50) as _, i}<i style:left={i * 32 + 'px'}></i>{/each}
  </div>
  <div class="samples">
    {#each Array(count) as _}
      <div class="slot">
        {#if move}
          <button type="button" {@attach move} onclick={() => clicks++}>
            <span class="label" data-motion-surface {@attach attach}>Clicks: {clicks}</span>
          </button>
        {:else if Card}
          <Card live tint={0.14} style="width:120px;height:72px;border-radius:24px;padding:0"><span class="label">Aa</span></Card>
        {:else if id === 'shulya'}
          <div class="surface" style="position:absolute;inset:0" {@attach attach}></div>
          <span class="label" style="z-index:10000">Aa</span>
        {:else}
          <div class="surface {id}" {@attach attach}>
            {#if id !== 'react'}<span class="label">Aa</span>{/if}
          </div>
        {/if}
      </div>
    {/each}
  </div>
</div>