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
      <p>RGB dispersion requires 0.2.0 or later. If npm installs 0.1.0, omit dispersion or build the preview with <code>npm run pack:lib</code> in this repository. Install <code>artifacts/svelte-liquid-glass-0.2.0.tgz</code> in your app.</p>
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
      <summary>Motion & accessibility</summary>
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
      <p>Firefox and WebKit use live CSS blur and tint, not identical refraction. Zero thickness or an index of 1 disables refraction. A restrictive image policy can block the map. Avoid opaque layers and ancestor filters that isolate the backdrop.</p>
      <a href="#compare">Compare six renderers →</a>
    </details>
    <details>
      <summary>Performance & benchmarks</summary>
      <p>Matching geometries can share filters. Prefer stable sizes, avoid animating radius and blur continuously, and test scrolling on your target devices. Import just svelte-liquid-glass/glass or svelte-liquid-glass/motion when appropriate.</p>
      <p>Run npm run bench in the repository for isolated frame intervals. The comparison grid runs six engines at once. Neither frame intervals nor desktop emulation measure mobile GPU time.</p>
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
