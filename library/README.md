# svelte-liquid-glass

[Interactive playground](https://svelte-liquid-glass.erayackgoz.workers.dev/) · [Examples](https://github.com/erayack/svelte-liquid-glass/tree/main/examples) · [Agent skill](https://github.com/erayack/svelte-liquid-glass/blob/main/.agents/skills/svelte-liquid-glass/SKILL.md)

Refractive glass, directional glare and spring motion for **Svelte 5.29+**. ESM, typed, no runtime dependencies other than the Svelte peer. No stylesheet or wrapper is required for static glass.

Install in a Svelte project:

```sh
npm install svelte-liquid-glass
```

**Upgrading to 0.3.0:** Clear glass now uses 28px thickness and 0.6px blur, with smoothing at the rim. To retain the earlier clear settings, set `thickness: 14, blur: 1.2` explicitly. The edge model has also changed, so the pixels will not be identical. Frosted and tinted presets keep their defaults. Directional reflections are opt-in through `glare()`.

```svelte
<script lang="ts">
  import { glass, createMaterial, type Material } from 'svelte-liquid-glass'

  let material = $state<Material>('clear')
  const panel = createMaterial({ radius: 20, thickness: 12 })
</script>

<nav {@attach glass({ material: 'frosted' })}>Navigation</nav>
<section {@attach panel({ material })}>
  <button onclick={() => material = 'tinted'}>Darken</button>
</section>
```

## Materials

`glass(options?)` returns a Svelte attachment. `createMaterial(defaults)` returns a reusable function that accepts per-instance overrides. Both are safe to construct on the server. The browser applies the material after mount; give the host readable base styles for the server-rendered page.

| Option | Default | Meaning |
| --- | --- | --- |
| `material` | `'clear'` | `'clear'`, `'frosted'` or `'tinted'` |
| `radius` | 24 | Corner radius, CSS px |
| `thickness` | 28 clear, 14 otherwise | Optical thickness, CSS px. Zero disables refraction. |
| `ior` | 1.46 | Index of refraction, at least 1. One disables refraction. |
| `blur` | preset | CSS px; clear 0.6 (5 on CSS fallback), frosted 12, tinted 6. Zero also disables rim smoothing. |
| `dispersion` | 0 | Zero uses one displacement map pass. Positive values up to 1 separate RGB at refracted edges using three passes. No effect on CSS fallbacks. |
| `saturation` | 1.3 | Color multiplier |
| `tint` | preset | CSS background color; use an alpha channel to keep the backdrop visible |

All numeric options must be finite and non-negative. Put detail **behind** the glass, not on the element itself. Opaque backgrounds and ancestor backdrop roots can hide the effect. While attached, glass controls the corner radii, background color, shadow and backdrop filter. Do not animate those properties independently. Foreground content stays in the DOM. Surfaces with the same size and optical settings share a filter within their document or shadow root. The last detach releases it.

## Motion and pointer glare

For an existing static panel use `{@attach glass()} {@attach glare()}`. For a moving button, put both input attachments on the button:

```svelte
<script lang="ts">
  import { glass, glare, motion } from 'svelte-liquid-glass'
</script>

<button type="button" {@attach motion({ lift: 6, press: 2 })} {@attach glare()}>
  <span data-motion-surface {@attach glass({ material: 'tinted' })}>Continue</span>
</button>

<style>
  button { padding: 0; border: 0; background: transparent; color: white }
  span { display: block; pointer-events: none; padding: 1rem 2rem }
</style>
```

Keep the button's native hit area and focus ring stationary. Mark **one direct, non-interactive child** with `data-motion-surface`; the spring translates only this child. Otherwise the host itself moves, which can lose hits near clipped or transformed edges. Don't transition or change CSS `translate` while motion owns it. Lift and press are CSS px in [0, 10000], defaulting to 6 and 2. The spring sleeps at rest and resets when reduced motion is requested.

`glare({ intensity: 0.76 })` lights the rim in the direction from the center of the glass to the pointer. It fades out near the center. Intensity is 0–1; zero disables it. Touch, reduced motion, reduced transparency and forced colors suppress the highlight. Browsers without conic masks or `ResizeObserver` skip it.

The glass face must accept an inert final `span` during hover. Keep it axis-aligned and avoid styling its last child. Supported faces are `button`, `a`, `div`, `span`, `section`, `article`, `aside`, `main`, `header`, `footer`, `nav`, `figure`, `li`, `label` and `form`. Put other content, such as an icon or image, inside a supported face.

The reflection follows a stationary pointer during spring lift, press, resizing and ancestor scrolling. It watches the scroll containers present at hover entry rather than polling for layout changes. If you animate an ancestor or replace the face, the direction may not update until the next pointer event.

For a scrollable panel, put `overflow: auto` on a child and attach `glass()` and `glare()` to the stationary outer panel. If the glass element itself scrolls, glare hides while its content is offset so the highlight doesn't move across the text.

The highlight adds white light, so it can be hard to see on a bright backdrop. Keep a visible focus indicator and don't rely on glare alone to show that a control is interactive.

## Rendering and accessibility

- Chromium uses live SVG displacement when eligible. This is a conservative engine and syntax check, not a guarantee that every embedded browser paints the filter.
- Firefox and WebKit request CSS backdrop blur and tint, **not** identical refraction. Zero thickness and unit index also select the CSS path. Some headless or embedded browsers report blur support without painting it. Check a detailed backdrop in your target browser. A CSP blocking data images can prevent the SVG map from loading.
- Forced colors or reduced transparency switch to an opaque system color where the media query is supported. Check text contrast on your actual backdrop, including nested controls.
- SvelteKit SSR needs no client-only import. Sizes and preferences are observed after hydration. Use the root export or the `/glass` and `/motion` subpaths. Types: `GlassOptions`, `Material`, `MotionOptions`, `GlareOptions`.

ISC licensed.
