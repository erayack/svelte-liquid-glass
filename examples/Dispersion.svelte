<script>
  import { glass } from 'svelte-liquid-glass'
  // Requires svelte-liquid-glass 0.2.0+. The library defaults to single-pass.
  let split = $state(true)
  let fallback = $state('Loading…')

  // Follow the applied filter, including changes to accessibility preferences.
  function watchRenderer(node) {
    function inspect() {
      const paint = node.style.backdropFilter || node.style.webkitBackdropFilter || ''
      const id = paint.match(/url\(["']?#([^"')]+)/)?.[1]
      if (!id) {
        fallback = paint.includes('blur(') ? 'Blur only' : 'Solid tint'
        return
      }
      const filter = node.getRootNode().getElementById(id)
      fallback = split && !filter?.querySelector('feBlend') ? 'Needs 0.2.0+' : ''
    }
    const observer = new MutationObserver(inspect)
    observer.observe(node, { attributes: true, attributeFilter: ['style'] })
    inspect()
    return () => observer.disconnect()
  }
</script>

<button type="button" aria-label={fallback ? 'RGB dispersion unavailable: ' + fallback : 'RGB dispersion'}
  aria-disabled={!!fallback} aria-pressed={fallback ? undefined : split}
  onclick={() => { if (!fallback) split = !split }}>
  <span class="lamp">
    <span class="lens" {@attach glass({ radius: 60, thickness: 23, blur: 0.45, saturation: 1.6,
      dispersion: split ? 0.22 : 0, tint: '#ffffff0a' })} {@attach watchRenderer}>
      <svg width="46" height="46" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="currentColor" d="M3 23 22 5q2-2 4 0l19 18q2 2-1 2h-4v15q0 3-3 3H28V29h-8v14h-9q-3 0-3-3V25H4q-3 0-1-2" />
      </svg>
    </span>
  </span>
  <span>Home<small>{fallback || (split ? 'RGB split' : 'No split')}</small></span>
</button>

<style>
  button {
    display: flex; align-items: center; gap: 18px; padding: 12px 32px 12px 12px;
    background: linear-gradient(155deg,#343439de,#101013ed); color: white; border-radius: 90px;
    border: 1px solid #ffffff26; box-shadow: inset 0 1px 2px #ffffff38, 0 12px 28px #0005;
    font: 500 30px/1.2 system-ui; letter-spacing: -.04em; text-align: left; cursor: pointer;
  }
  button[aria-disabled=true] { cursor: default }
  button:focus-visible { outline: 3px solid #829dff; outline-offset: 5px }
  small { display: block; margin-top: 5px; color: #c6c6cd; font: 500 12px system-ui; letter-spacing: .03em }
  .lamp, .lens { display: grid; place-items: center; border-radius: 50%; width: 112px; height: 112px }
  .lamp {
    position: relative;
    /* A monochrome light source behind the lens, not a painted rainbow. */
    background: radial-gradient(circle at 52% 50%, #29292e 0 45px, transparent 46px 49px, #15151a 50px),
      conic-gradient(white, #101014 40deg, #111 66deg, white 86deg, black 108deg, white 183deg, white 218deg, black 250deg, #111 279deg, white);
  }
  .lens { background-image: linear-gradient(150deg,#ffffff22,transparent 55%,#ffffff09) }
  .lamp::after {
    content: ''; position: absolute; inset: -16px; border-radius: 50%; pointer-events: none;
    background: radial-gradient(circle at 48% 12%, #fffb 0, #fff2 8%, transparent 22%),
      radial-gradient(circle at 29% 82%, #fff8, transparent 16%);
    filter: blur(4px);
  }
  svg { filter: drop-shadow(0 3px 5px #0009) }
</style>
