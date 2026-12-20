import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { fileURLToPath } from 'node:url'

import { siteResources } from './site-resources.js'

export default defineConfig({
  plugins: [siteResources(), svelte()],
  build: { license: { fileName: 'licenses.md' } },
  // Run the same Svelte files that the gallery offers for copying.
  resolve: { alias: { 'svelte-liquid-glass': fileURLToPath(new URL('./library/src/index.ts', import.meta.url)) } }
})
