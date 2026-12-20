# Svelte Liquid Glass

Glass materials and optional spring motion for Svelte 5.29+. Typed, SSR-safe, and free of extra runtime dependencies.

[Live gallery](https://svelte-liquid-glass.erayackgoz.workers.dev/) · [API](library/README.md) · [Examples](examples/) · [Agent skill](.agents/skills/svelte-liquid-glass/SKILL.md) · [Development](DEVELOPMENT.md)

```sh
npm install svelte-liquid-glass
```

```svelte
<script>
  import { glass } from 'svelte-liquid-glass'
</script>

<nav {@attach glass({ material: 'frosted', radius: 24 })}>Navigation</nav>
```

Choose `clear`, `frosted`, or `tinted`. Chromium supports live refraction on eligible surfaces. Firefox and Safari use blur and tint.

[![Nine interactive Svelte examples](public/gallery.png)](https://svelte-liquid-glass.erayackgoz.workers.dev/)
