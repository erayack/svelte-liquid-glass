# Svelte Liquid Glass

Refractive glass, directional glare and optional spring motion for Svelte 5.29+. Typed, SSR-safe, and free of extra runtime dependencies.

[Playground](https://svelte-liquid-glass.erayackgoz.workers.dev/) · [API](library/README.md) · [Examples](examples/) · [Agent skill](.agents/skills/svelte-liquid-glass/SKILL.md) · [Development](DEVELOPMENT.md)

```sh
npm install svelte-liquid-glass
```

```svelte
<script>
  import { glass, glare } from 'svelte-liquid-glass'
</script>

<section {@attach glass()} {@attach glare()}>Move your pointer across the glass.</section>
```

Choose `clear`, `frosted`, or `tinted`. Chromium supports live refraction on eligible surfaces. Firefox and Safari use a CSS fallback. In 0.3.0, clear glass defaults to 28px thickness and 0.6px blur. See the [migration guide](library/README.md) for details.

[![Nine interactive Svelte examples](public/gallery.png)](https://svelte-liquid-glass.erayackgoz.workers.dev/)
