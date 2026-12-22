<script>
  import { glass, glare, motion } from 'svelte-liquid-glass'

  let liked = $state(false)
</script>

<button type="button" aria-pressed={liked} onclick={() => liked = !liked}
  {@attach motion({ lift: 5, press: 2 })} {@attach glare()}>
  <span data-motion-surface {@attach glass({ radius: 36, tint: '#ffffff5c' })}>
    <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"
      fill={liked ? '#e12859' : 'none'} stroke={liked ? '#e12859' : 'currentColor'}
      stroke-width="1.8" stroke-linejoin="round">
      <path d="M12 21 3.7 12.6C-2 6.6 6.1-1 12 5.6 17.9-1 26 6.6 20.3 12.6Z"/>
    </svg>
    {liked ? 'Liked' : 'Like'}
  </span>
</button>

<style>
  button {
    padding: 0; border: 0; background: none; cursor: pointer;
    color: #281427; font: 600 18px system-ui; border-radius: 36px;
  }
  span {
    display: flex; gap: 10px; align-items: center; justify-content: center;
    pointer-events: none; width: 144px; height: 68px;
  }
</style>
