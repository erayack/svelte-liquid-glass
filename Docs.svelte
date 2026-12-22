<script>
  import Copy from './Copy.svelte'
  import guide from './library/README.md?raw'
  const install = 'npm install svelte-liquid-glass'
  const [basic, motion] = [...guide.matchAll(/```svelte\n([\s\S]*?)\n```/g)].map(match => match[1])
  const fields = guide.split('\n').filter(line => line.startsWith('| `'))
    .map(line => line.slice(1,-1).replaceAll('`','').split('|'))
</script>

<h1>Using Svelte Liquid Glass</h1>
<p>Svelte 5.29+ · TypeScript · No runtime dependencies beyond Svelte</p>
<div class="layout">
  <div class="guide">
    <section>
      <div><h2>Install</h2><Copy text={install} label="Copy install" /></div>
      <pre>{install}</pre>
      <section class="release">
        <h3>What’s new in 0.3.0</h3>
        <p>Clear glass bends more of the backdrop near its edges, with less blur in the center. Add <code>glare()</code> for a reflection that follows the pointer, even while the glass moves.</p>
        <p>Upgrading? Set <code>thickness: 14, blur: 1.2</code> to keep the previous clear settings. The new defaults are 28 and 0.6. The rim shape has changed, so the pixels won’t be identical.</p>
        <a href="#example/Glare">Try directional glare →</a>
      </section>
      <p>Attach glass to a normal HTML element. Place an image, gradient or moving content behind it. Use createMaterial to share defaults and override them per element.</p>
      <div><h3>Panel.svelte</h3><Copy text={basic} /></div>
      <pre>{basic}</pre>
    </section>
    <details open>
      <summary>Glass API</summary>
      <p>glass(options?) and createMaterial(defaults)(overrides?) return attachments. Import GlassOptions and Material with import type. Use finite, non-negative numbers.</p>
      <dl>
        {#each fields as [name, value, meaning]}
          <dt>{name}</dt><dd>{meaning} · Default: {value}</dd>
        {/each}
      </dl>
      <a href="#studio">Tune these settings in Studio →</a>
    </details>
    <details>
      <summary>Glare, motion & accessibility</summary>
      <p>Attach <code>glare()</code> alongside <code>glass()</code> on a panel, or next to <code>motion()</code> on the stationary button below. Intensity ranges from 0 to 1 (default 0.76). Zero disables the effect.</p>
      <p>The reflection fades at the center and stays off for touch, reduced motion, reduced transparency and forced colors. Keep the face axis-aligned and allow an inert, decorative last child. Put scrolling content inside the glass rather than on it.</p>
      <p>Keep the native button and focus ring stationary. Mark one direct, non-interactive child as the moving surface. Avoid CSS translate transitions. Lift and press default to 6 and 2 CSS pixels; both accept 0–10,000.</p>
      <Copy text={motion} label="Copy motion example" />
      <pre>{motion}</pre>
      <p>The spring respects reduced motion. With forced colors or supported reduced transparency preferences, glass becomes opaque. Test contrast, keyboard focus and touch targets over the actual background.</p>
    </details>
    <details>
      <summary>SvelteKit & hydration</summary>
      <p>Import directly in a .svelte file. Keep SSR enabled. The factories are server-safe and attachments run after mount. Give the element readable colors and stable dimensions before hydration. No onMount wrapper or global stylesheet is needed.</p>
    </details>
    <details>
      <summary>Optics & browser support</summary>
      <p>On eligible Chromium builds a displacement map bends backdrop pixels near the curved edge. Thickness controls the offset; the index of refraction sets the strength of bending. The content inside stays sharp.</p>
      <p>Firefox and WebKit use a CSS fallback that requests blur and tint. Some browsers report blur support without painting it. Check a detailed backdrop on your target device. Zero thickness or an index of 1 disables refraction. A restrictive image policy can block the map. Avoid opaque layers and ancestor filters that isolate the backdrop.</p>
      <a href="#compare">Compare with CSS blur →</a>
    </details>
    <details>
      <summary>Performance & benchmarks</summary>
      <p>Matching geometries can share filters. Prefer stable sizes, avoid animating radius and blur continuously, and test scrolling on your target devices. Import just svelte-liquid-glass/glass or svelte-liquid-glass/motion when appropriate.</p>
      <p>The optional local benchmark suite measures six renderers in isolation. Neither frame intervals nor desktop emulation measure mobile GPU time.</p>
      <a href="https://github.com/erayack/svelte-liquid-glass/blob/main/DEVELOPMENT.md">Benchmark protocol and historical results ↗</a>
    </details>
  </div>
  <aside>
    <h3>For coding agents</h3>
    <p>Use Copy for AI in any example, or give your agent one of these files.</p>
    <a href="/skills/svelte-liquid-glass/SKILL.md">Agent skill ↗</a>
    <a href="/llms.txt">Resource index ↗</a>
    <a href="/llms-full.txt">Docs + all examples ↗</a>
    <a href="/examples/button.svelte">Raw button example ↗</a>
    <a href="https://www.npmjs.com/package/svelte-liquid-glass">npm package ↗</a>
  </aside>
</div>
<style>
  .release {background:#edf4f1;padding:20px 24px;margin:22px 0;border-radius:16px}
  .release p {margin:8px 0;color:#3b514d}
  .release a {padding:4px 0;color:#135b50}
  .guide {min-width:0}
  .layout { display:grid; grid-template-columns:minmax(0,1fr) 270px; align-items:start; gap:clamp(20px,5vw,84px); margin-top:36px; max-width:1140px }
  section div { display:flex; justify-content:space-between; align-items:center; gap:12px }
  h3 { font-size:17px; margin:0 }
  pre,aside { border-radius:18px; background:#f6f7fa; padding:20px; font:14px/1.7 ui-monospace,monospace; overflow:auto; color:#232950 }
  aside { font:15px system-ui; color:inherit; padding:24px }
  code { overflow-wrap:anywhere }
  a { color:#4658af; font-size:14px }
  details { border-top:1px solid #e3e6eb; padding:22px 0 }
  summary { cursor:pointer; font-weight:580; font-size:19px; letter-spacing:-.03em }
  dl { display:grid; grid-template-columns:auto 1fr; gap:16px; font-size:14px; line-height:1.6 }
  dt { font-family:ui-monospace,monospace }
  dd { margin:0; color:#555c69 }
  @media(max-width:790px){ .layout {grid-template-columns:minmax(0,1fr)} }
</style>
