# Svelte Liquid Glass

[Live gallery](https://svelte-liquid-glass.erayackgoz.workers.dev/) · [API documentation](library/README.md) · [Agent skill](.agents/skills/svelte-liquid-glass/SKILL.md)

Typed glass materials and optional spring motion for Svelte 5.29+. No additional runtime dependencies. Chromium can refract live backgrounds; Firefox and WebKit use CSS blur and tint.

```sh
npm install svelte-liquid-glass
```

```svelte
<script lang="ts">
  import { glass } from 'svelte-liquid-glass'
</script>

<nav {@attach glass({ material: 'frosted', radius: 24 })}>Navigation</nav>
```

For an AI coding assistant, copy the [svelte-liquid-glass skill directory](.agents/skills/svelte-liquid-glass) into your app’s `.agents/skills/` directory. Agents that support project skills can then use it to pick presets, wire accessible controls and verify SSR. In Pi, invoke `/skill:svelte-liquid-glass` after discovery.

The npm package is built from `library/`. React and the comparison engines are dev dependencies of the lab, never dependencies of the library.

![Live Svelte examples](public/gallery.png)

## Component gallery

The white playground opens with nine interactive examples. Filter by category, switch on **White backdrop** to remove the artwork, or open **Code** on any tile. The preview and copy button use the same standalone file from [examples/](examples/). Each imports the public `svelte-liquid-glass` package; the lab resolves this name to local TypeScript during development. The music player synthesizes its loops in the browser after you press play.

Install the library first, then copy a file into your Svelte 5 project. Glass needs some detail behind it to show refraction. The examples, artwork and clipboard tools are not part of the package.

![Liquid Glass playground](results/materials.png)

## Develop and verify

Use Node 22.12+ and npm from this directory:

```sh
npm ci
npx playwright install chromium firefox webkit
npm run dev           # material playground and renderer comparison
npm test              # strict TypeScript build, optics and server-safe factories
npm run check         # unit tests, native pointer and Chromium lab checks
npm run pack:lib      # creates artifacts/svelte-liquid-glass-0.1.0.tgz
npm run test:kit      # pack, install locally, typecheck, build Kit, test three engines
npm run verify        # all of the above; does not publish
```

Install the tarball into a separate consumer with `npm install /absolute/path/to/artifacts/svelte-liquid-glass-0.1.0.tgz`. The package has no framework adapters or stylesheets to register. See [library options, usage, and rendering limits](library/README.md). The private root is **not** the npm package.

The release check also bundles the installed ESM exports with esbuild (ES2022, minified) and enforces gzip limits of 3,000 bytes for glass, 1,500 for motion and 5,000 for the combined entry. These are consumer bundle budgets, not tarball sizes.

The SvelteKit fixture consumes an npm-installed tarball from its own node_modules. Playwright holds client scripts to capture server-rendered elements, verifies hydration preserves their identity, and exercises live backdrop changes, reactive updates, native clicks and keyboard activation, reduced motion, teardown and client navigation. Chromium also checks filter sharing and forced colors. Narrow viewports are not physical mobile GPU tests. Playwright WebKit is not a substitute for testing Safari on real hardware.

## Deploy the gallery

The live gallery uses Cloudflare Workers Static Assets. From the repository root, run `npm run build` followed by `npx wrangler@4 deploy --config wrangler.jsonc --no-autoconfig` with the appropriate Cloudflare account. This uploads only `dist/` and does not publish the npm package.

## Renderer lab

Drag **Move backdrop** to compare the stripe patterns. Click a renderer name for an isolated scene. Use `?engine=prototype&motion` for a motion-only demo. The comparison grid is not a performance measurement: six frames run concurrently.

```sh
npm run bench                              # overwrites results/run.json
ENGINE=prototype COUNTS=1,100 npm run bench # overwrites results/prototype.json
```

Use counts from 1, 10, 50, 100. Keep other heavy workloads idle. The historical measurements below predate the TypeScript package and do not describe the current build.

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
