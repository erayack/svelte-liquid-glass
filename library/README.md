# svelte-liquid-glass

[Interactive playground](https://svelte-liquid-glass.erayackgoz.workers.dev/) · [Examples](https://github.com/erayack/svelte-liquid-glass/tree/main/examples) · [Agent skill](https://github.com/erayack/svelte-liquid-glass/blob/main/.agents/skills/svelte-liquid-glass/SKILL.md)

Glass materials and spring motion for **Svelte 5.29+**. ESM, typed, no runtime dependencies other than the Svelte peer. No stylesheet or wrapper is required for static glass.

Install in a Svelte project:

```sh
npm install svelte-liquid-glass
```

Testing a local build instead? Run `npm install /path/to/svelte-liquid-glass-0.2.0.tgz`.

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
| `thickness` | 14 | Optical thickness, CSS px. Zero disables refraction. |
| `ior` | 1.46 | Index of refraction, at least 1. One disables refraction. |
| `blur` | preset | CSS px; clear 1.2 (5 on CSS fallback), frosted 12, tinted 6 |
| `dispersion` | 0 | Since 0.2.0. Zero keeps single-pass refraction. Positive values up to 1 separate RGB at refracted edges using three passes. No effect on CSS fallbacks. |
| `saturation` | 1.3 | Color multiplier |
| `tint` | preset | CSS background color; use an alpha channel to keep the backdrop visible |

All numeric options must be finite and non-negative. Put detail **behind** the glass, not on the element itself. Opaque backgrounds and ancestor backdrop roots can hide the effect. While attached, glass controls the corner radii, background color, shadow and backdrop filter. Do not animate those properties independently. Foreground content stays in the DOM. Filters are shared for matching geometries and released on detach.

## Accessible motion

```svelte
<script lang="ts">
  import { glass } from 'svelte-liquid-glass/glass'
  import { motion } from 'svelte-liquid-glass/motion'
</script>

<button type="button" {@attach motion({ lift: 6, press: 2 })}>
  <span data-motion-surface {@attach glass({ material: 'tinted' })}>Continue</span>
</button>

<style>
  button { padding: 0; border: 0; background: transparent; color: white }
  span { display: block; pointer-events: none; padding: 1rem 2rem }
</style>
```

Keep the button's native hit area and focus ring stationary. Mark **one direct, non-interactive child** with `data-motion-surface`; the spring translates only this child. Otherwise the host itself moves, which can lose hits near clipped or transformed edges. Don't transition or change CSS `translate` while motion owns it. Lift and press are CSS px in [0, 10000], defaulting to 6 and 2. The spring sleeps at rest and resets when reduced motion is requested.

## Rendering and accessibility

- Chromium uses live SVG displacement when eligible. This is a conservative engine and syntax check, not a guarantee that every embedded browser paints the filter.
- Firefox and WebKit use live CSS blur and tint, **not** identical refraction. The CSS path also applies at zero thickness or unit index. Very restrictive CSPs that disallow data images can prevent the SVG map from loading.
- Forced colors or reduced transparency switch to an opaque system color where the media query is supported. Check text contrast on your actual backdrop, including nested controls.
- SvelteKit SSR needs no client-only import. Sizes and preferences are observed after hydration. Use the root export or the `/glass` and `/motion` subpaths. Types: `GlassOptions`, `Material`, `MotionOptions`.

ISC licensed.
