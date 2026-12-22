import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'

const manifest = JSON.parse(readFileSync('library/package.json', 'utf8'))
assert.equal(manifest.dependencies, undefined, 'No runtime packages')
assert.deepEqual(Object.keys(manifest.peerDependencies), ['svelte'])
mkdirSync('artifacts', { recursive: true })
const archive = resolve('artifacts', manifest.name + '-' + manifest.version + '.tgz')
const npm = (...args) => execFileSync(process.execPath, [process.env.npm_execpath, ...args], { stdio: 'inherit' })
npm('pack', './library', '--pack-destination', 'artifacts')
const paths = execFileSync('tar', ['-tzf', archive], {encoding:'utf8'}).trim().split('\n')
for (const file of paths) assert.match(file, /^package\/(package\.json|README\.md|LICENSE|dist\/(index|glass|motion|optics)(\.d\.ts|\.js))$/)
// Install the tarball, not a workspace symlink. The host supplies Svelte.
npm('install', '--prefix', 'tests/kit', '--ignore-scripts', '--no-save', '--no-package-lock',
  '--legacy-peer-deps', '--offline', '--no-audit', '--no-fund', archive)
const consumer = resolve('tests/kit')
for (const path of paths) {
  const file = path.slice('package/'.length)
  assert.deepEqual(readFileSync(resolve(consumer, 'node_modules', manifest.name, file)),
    readFileSync(resolve('library', file)), 'stale or missing packed file: ' + file)
}

for (const [exports, maxBytes] of [
  ['glass', 3000],
  ['motion', 1500],
  ['glare', 1500],
  ['glass, motion, createMaterial', 5000],
  ['glass, motion, glare, createMaterial', 5000]
]) {
  const out = await build({
    stdin: { contents: `export { ${exports} } from 'svelte-liquid-glass'`, resolveDir: consumer },
    bundle: true, format: 'esm', target: 'es2022', minify: true, write: false
  })
  const bytes = gzipSync(out.outputFiles[0].contents, { level: 9 }).length
  console.log(`${exports}: ${bytes} bytes gzip (budget ${maxBytes})`)
  assert.ok(bytes <= maxBytes, 'Bundle budget exceeded: ' + exports)
}
