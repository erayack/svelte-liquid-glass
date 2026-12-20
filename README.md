# Svelte glass lab

Standalone Svelte 5 research playground, not a published package. The original prototype lives in `prototype/` and imports no runtime packages. The competing libraries and React are dev dependencies of the lab only.

![Six renderer comparison](results/playground.png)

## Reproduce

Use Node 22.12+ and `npm ci`, then `npm run dev`. Drag **Move backdrop** to see whether the glass follows the stripes. Click a renderer name to view it in isolation. The comparison grid is for visual inspection, not measurement: all six frames run concurrently there.

```sh
npx playwright install chromium  # or export CHROME_PATH pointing to a Chromium executable
npm test                         # pure optical math
npm run check                    # tests, build, browser integration
npm run bench                    # production build, isolated cases; overwrites results/run.json
ENGINE=prototype COUNTS=1,100 npm run bench  # results/prototype.json
```

Use counts from 1, 10, 50, 100. Keep other heavy workloads idle when benchmarking. The lab is private; do not install this directory as a library.

## Prototype

```svelte
<script>
  import { glass } from './prototype/glass.js'
</script>

<button {@attach glass({ radius: 24, thickness: 14, ior: 1.46, blur: 1.2 })}>
  Continue
</button>
```

A rounded-rectangle signed distance calculation gives the inward normal. A circular bevel and Snell's law approximate a ray offset, capped for small surfaces. Only the bevel bends; foreground DOM stays sharp. The generated map is bounded to 512 pixels per axis. Live elements with matching dimensions and optical parameters share one SVG filter per root; the last release removes it. The attachment observes border-box size and doesn't run an animation loop.

**Limitations:** Chromium is selected conservatively using a UA and CSS syntax check, not a rendering proof. Other browsers get a CSS blur approximation. Safari, Firefox, mobile, SSR/hydration, strict CSP, arbitrary shapes and nested backdrop roots are not verified. Inline styles override radius, background color, box shadow and backdrop filtering while mounted. The effect needs a non-opaque host. There is no WebGL backend, dispersion, fusion or production API yet.

### Optional motion

Choose **Try glass motion** (`?engine=prototype&motion`). Only this example loads the separate motion module; the six benchmark scenes stay static.

```svelte
<script>
  import { glass } from './prototype/glass.js'
  import { motion } from './prototype/motion.js'
</script>

<button type="button" style="padding:0;border:0;background:transparent" {@attach motion({ lift: 6, press: 2 })}>
  <span data-motion-surface style="display:block;padding:1rem;pointer-events:none" {@attach glass()}>Continue</span>
</button>
```

The button keeps its native hit area and focus while its non-interactive child moves. Distances are CSS pixels. The spring owns CSS translate during displacement, sleeps at rest and resets when reduced motion is requested. Without a marked direct child, motion moves the host itself and limits travel near vertical edges. That approximation can still lose pointer hits on transformed, clipped or rounded controls; use the stable host for buttons.

## First measurements

Headless Chromium 159.0.8154.6 on macOS, 1440 × 900, DPR 1. Each entry is **median / p95 frame interval (ms)**, lower is better. One pass per case, not a performance guarantee. [Baseline data](results/run.json) and [subsequent prototype pass](results/prototype.json) were collected separately using the same workload. Values rounded to one decimal.

| Renderer | 1 | 10 | 50 | 100 | Center changed after shift? |
|---|---:|---:|---:|---:|---|
| CSS control | 16.7 / 16.7 | 16.7 / 16.7 | 16.7 / 16.8 | 16.7 / 16.8 | yes |
| Prototype | 16.7 / 16.8 | 16.7 / 16.7 | 16.7 / 16.7 | 16.7 / 50.0 | yes |
| Surdeddd | 16.7 / 16.7 | 16.7 / 16.7 | 16.7 / 16.7 | 33.3 / 33.4 | yes |
| Shulya | 16.7 / 16.7 | 16.7 / 16.7 | 16.8 / 33.4 | 50.1 / 66.7 | no |
| crqch | 16.7 / 16.7 | 33.2 / 33.4 | 133.2 / 133.4 | 250.0 / 266.7 | yes |
| rdev React | 16.7 / 16.7 | 16.7 / 16.8 | 116.6 / 116.8 | 216.7 / 233.4 | yes |

The prototype used one filter for 100 equal-size surfaces and no filter after teardown. At 100 surfaces, **22 of 60** intervals exceeded 25 ms. Surdeddd had a lower p95 despite its higher median. Test mixed sizes and repeated runs before drawing conclusions about reuse or superiority.

### Protocol and caveats

- Each case loads a fresh browser context with one engine, 120 × 72 slots, a gradient and vertical DOM stripes. For timing, JS translates the stripes 1 CSS pixel per animation frame. Skip five warm-up intervals, then record 60 rAF intervals. These are page scheduling metrics, not GPU time or proof of displayed frames. Two-frame mount timing excludes imports and is not proof of visual readiness.
- For one surface, compare PNG bytes of the 80 × 40 interior at rest, then 400 ms after a 16 px shift. Check the paired `results/*.png` and `*-shift.png` images. Changed pixels don't prove accurate refraction (even CSS blur passes). Shulya's unchanged interior is specific to this transformed DOM fixture and default action configuration, not a claim about all its modes. One canvas remained after teardown in that case; a retained DOM node alone is not a leak diagnosis.
- These are practical presets, not optically equivalent shaders. Surdeddd uses `clear`, Shulya its default action with the label above its drawing layer, crqch uses `GlassCard` with `live` and tint 0.14, rdev uses its standard mode with radius 24 and no padding. Different costs include different work. No comparison of framework overhead or universal ranking is implied.

## Design references

| Reference | Decision |
|---|---|
| [WebGlass](https://github.com/eirasmx/webglass) and [Kube](https://kube.io/blog/liquid-glass-css/) | Use a curved refractive bevel rather than noise. Test equal refractive indices and symmetry. |
| [kwlck](https://github.com/kwlck/liquid-glass-web) and [XFlexDev](https://github.com/XFlexDev/liquidglass) | Bound allocation and tie resources to live surfaces. Test resize, different geometry and teardown. |
| [Surdeddd](https://github.com/Surdeddd/liquidglassjs) | Benchmark a Svelte integration with live SVG refraction; compare against CSS first. |
| [Shulya](https://github.com/shulya-tech/liquid-glass) and [crqch](https://github.com/crqch/liquid-glass-sv) | Check moving DOM separately from cadence before considering a canvas compositor. |
| [rdev React](https://github.com/rdev/liquid-glass-react) and [Rizzy](https://github.com/rizzytoday/liquid-glass) | Keep interaction and color splitting optional; don't require a multi-pass pipeline for plain glass. |
| [Ragnarok Solid](https://github.com/Ragnarok-Systems/solid-liquid-glass) | A repeated wallpaper can be useful for controlled backgrounds but is not equivalent to a live backdrop. |

Next experiment: repeat on real devices, include scrolling text and irregular sizes, then compare the same shader with and without filter reuse. Track p95 and visible motion together.
