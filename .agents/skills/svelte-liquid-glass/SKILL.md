---
name: svelte-liquid-glass
description: Use when adding, styling, or debugging svelte-liquid-glass in Svelte 5 or SvelteKit. Covers glass, glare and motion attachments, reusable material presets, SSR, accessible controls, and browser fallbacks.
---

# Svelte Liquid Glass

Use the existing HTML and design system. This is a material library, not a component kit. Keep labels, focus, event handlers and form semantics on native elements.

## Choose the integration

1. Check the app's package manager and Svelte version. Attachments require Svelte 5.29 or later in the 5.x line. Do not silently upgrade an older app.
2. In a consumer app, add `svelte-liquid-glass` (for npm: `npm install svelte-liquid-glass`). Do not install the gallery's dependencies. In the source repository, the Vite playground resolves this import locally; no self-install is needed.
3. Use `glass()` for a static surface. Add `motion()` only for interactive elements. Use `createMaterial()` for shared defaults. No provider, stylesheet, wrapper component or `onMount` import is required.

## Static or reactive surface

```svelte
<script lang="ts">
  import { createMaterial, type Material } from 'svelte-liquid-glass'
  const panel = createMaterial({ radius: 22, thickness: 12 })
  let material = $state<Material>('frosted')
</script>

<section {@attach panel({ material })}>
  <button type="button" onclick={() => material = 'clear'}>Clear glass</button>
</section>
```

RGB dispersion is opt-in. Omit `dispersion` for single-pass refraction or older versions. CSS fallback renderers do not show RGB separation.

For a one-off surface, import `glass` and use `{@attach glass({ material: 'clear' })}`. Pass reactive values in the attachment expression. Use `{@attach enabled ? glass() : undefined}` to detach and restore styles.

- Start with `clear` for visible edge bending, `frosted` for busier backgrounds, or `tinted` for a darker surface. Pair each with readable text and an appropriate base style before hydration.
- Override `radius` (24), `thickness` (28 for clear, 14 otherwise), `blur` (clear: 0.6; 5 on CSS fallback) in CSS pixels; `ior` (1.46, minimum 1); `saturation` (1.3); and `tint` (a CSS color with alpha, e.g. `'#ffffff66'`). Use finite non-negative numbers, not CSS lengths. `thickness: 0` or `ior: 1` disables displacement, not the rest of the material.
- Keep a detailed backdrop **behind** the element. Avoid opaque background images on the host, competing backdrop filters, and independently animating its corner radii, background color or shadow. Match geometry across repeated surfaces to reuse filters.

## Interactive controls

Keep the hit area stationary. Attach motion to the button and glass to one non-interactive direct child. Do not move the click target itself or put a link inside the button.

```svelte
<script lang="ts">
  import { glass, glare, motion } from 'svelte-liquid-glass'
  let saved = $state(false)
</script>

<button type="button" aria-pressed={saved} onclick={() => saved = !saved}
  {@attach motion({ lift: 5, press: 2 })} {@attach glare()}>
  <span data-motion-surface {@attach glass({ material: 'tinted' })}>
    {saved ? 'Saved' : 'Save'}
  </span>
</button>

<style>
  button { padding: 0; border: 0; background: transparent; color: white }
  span { display: block; padding: .875rem 1.5rem; pointer-events: none; background: #263047 }
</style>
```

Check that the installed package exports `glare` before using it (0.3.0 or newer). Import `glare` from the root and add `{@attach glare()}` next to `motion()` on the **button**, not the pointer-inert face. For a stationary panel, add it alongside `glass()`. Intensity ranges from 0 to 1 (default 0.76). Allow an inert decorative span as the final child during hover. Touch and supported reduced motion, reduced transparency or forced colors suppress it.

`lift` and `press` default to 6 and 2 CSS pixels. Do not transition CSS `translate` on the moving surface. Preserve native keyboard activation and visible focus. The spring respects reduced motion. Glass switches to system colors under forced colors or supported reduced-transparency settings.

## Verify the result

- In SvelteKit, hard-load the route, confirm the text is present before JS, check for hydration warnings, then navigate away and back. Verify updates and cleanup after a resize or conditional removal.
- Check clicks near **both** vertical edges after hovering, Enter/Space, focus, touch, reduced motion and contrast. Check that text stays sharp while moving content behind it.
- Expect SVG backdrop displacement on eligible Chromium browsers and CSS blur/tint on WebKit and Firefox. A uniform backdrop can look flat. Computed CSS alone does not prove the effect was painted. Compare the same scene with and without the filter, keeping tint and content fixed. For missing refraction check the browser, thickness, index, ancestor clipping/backdrop roots and CSP blocks on data images. Do not weaken a site's CSP to hide a rendering issue.
- In this repository, run `npm run verify` after installing dev dependencies and the Playwright browsers. In consumer apps run their own type, build, and browser checks. Report what was tested; desktop emulation is not a physical phone test.

[Package API](https://github.com/erayack/svelte-liquid-glass/blob/main/library/README.md) · [Standalone Svelte examples](https://github.com/erayack/svelte-liquid-glass/tree/main/examples)
