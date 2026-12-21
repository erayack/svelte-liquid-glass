import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [svelte()],
  // Share the scene, controls and library source with the parent gallery.
  server: { fs: { allow: [fileURLToPath(new URL('../', import.meta.url))] } },
  resolve: { dedupe: ['svelte'] },
  build: { license: { fileName: 'licenses.md' } }
})
