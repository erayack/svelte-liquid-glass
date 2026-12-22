import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright'

test('clear glass shares like filters and only bends the rim of a live backdrop', async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 760, height: 360 } })
  page.setDefaultTimeout(5000)
  await page.setContent(`<style>
    body { margin: 20px; display: grid; grid-template-columns: repeat(3, 240px) }
    section { padding: 10px; background: repeating-linear-gradient(48deg, #123 0 8px, #def 8px 15px) }
    div { height: 140px }
  </style>`)
  const { outputFiles } = await build({
    entryPoints: ['library/dist/index.js'], globalName: 'lib', bundle: true, write: false
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  await page.evaluate(() => {
    const specs = [undefined, { thickness: 28, blur: 0.6 }, { blur: 0 }, { dispersion: 0.08 }]
    window.off = specs.map(options => {
      const scene = document.body.appendChild(document.createElement('section'))
      return lib.glass(options)(scene.appendChild(document.createElement('div')))
    })
  })
  const filters = page.locator('filter')
  await page.waitForFunction(() => [...document.querySelectorAll('div')].every(el => el.style.backdropFilter.includes('url')))
  assert.equal(await filters.count(), 3)
  assert.equal(await page.locator('feDisplacementMap').count(), 5)
  const [bare, explicit, sharp] = await page.locator('div').evaluateAll(els => els.map(el => el.style.backdropFilter))
  assert.equal(bare, explicit)
  assert.notEqual(bare.split(' blur')[0], sharp.split(' blur')[0])

  const box = await page.locator('div').first().boundingBox()
  const snap = (dy, height) => page.screenshot({
    clip: { x: box.x + 40, y: box.y + dy, width: box.width - 80, height }
  })
  const rim = await snap(2, 16)
  const core = await snap(40, 60)
  const css = await page.locator('div').first().evaluate(el => {
    el.style.backdropFilter = el.style.backdropFilter.replace(/url\([^)]*\)/, '')
    return el.style.backdropFilter
  })
  assert.equal(css, bare.slice(bare.indexOf('blur(')))
  assert.ok(!rim.equals(await snap(2, 16)), 'the lens should not look identical to CSS blur')
  assert.ok(core.equals(await snap(40, 60)), 'the flat core should match the CSS-only reference')
  await page.evaluate(() => window.off[0]())
  assert.equal(await filters.count(), 3)
  await page.evaluate(() => window.off.slice(1).forEach(detach => detach()))
  assert.equal(await filters.count(), 0)
})
