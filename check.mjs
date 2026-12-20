import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { checkGallery } from './tests/gallery.mjs'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
let browser
try {
  const base = server.resolvedUrls.local[0]
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(base)
  await page.waitForFunction(() => {
    const panels = Array.from(document.querySelectorAll('iframe'))
    return panels.length === 6 && panels.every(p => p.contentWindow.shift && p.contentDocument.querySelector('.label'))
  })
  await checkGallery(page)
  const card = page.locator('.postcard')
  await card.waitFor()
  const clear = await card.evaluate(el => getComputedStyle(el).backgroundColor)
  for (const name of ['frosted','tinted','clear']) {
    await page.getByRole('button', { name, exact: true }).click()
    const color = await card.evaluate(el => getComputedStyle(el).backgroundColor)
    assert.equal(color === clear, name === 'clear')
  }
  await page.getByRole('button', {name: 'Save place'}).click()
  await page.getByRole('button', {name: 'Saved'}).waitFor()
  await page.locator('#shift').press('ArrowRight')
  assert.ok(await page.evaluate(() => Array.from(document.querySelectorAll('iframe')).every(p =>
    p.contentDocument.querySelector('.field').style.transform === 'translateX(-1px)')))
  await page.goto(base + '?engine=prototype&n=10')
  await page.waitForFunction(() => window.mountMs !== undefined)
  const filters = page.locator('filter')
  assert.equal(await filters.count(), 1)
  const first = page.locator('.surface').first()
  await first.evaluate(el => { el.style.width = '92px' })
  await page.waitForFunction(() => document.querySelector('filter[width="92"]'))
  assert.equal(await filters.count(), 2)
  await page.evaluate(() => window.setCount(1))
  assert.equal(await filters.count(), 1)
  assert.equal(await filters.getAttribute('width'), '92')
  await page.evaluate(() => window.setCount(0))
  assert.equal(await filters.count(), 0)
  await page.evaluate(() => window.setCount(100))
  assert.equal(await filters.count(), 1)
  await page.evaluate(() => window.setCount(0))
  assert.equal(await filters.count(), 0)
  await page.goto(base)
  await page.getByRole('link', { name: 'Try glass motion' }).click({ timeout: 3000 })
  const host = page.getByRole('button')
  const face = host.locator('[data-motion-surface]')
  await page.waitForSelector('feDisplacementMap', { state: 'attached' })
  assert.equal(await face.evaluate(el => getComputedStyle(el).pointerEvents), 'none')
  const box = await host.boundingBox()
  await page.mouse.move(box.x + 60, box.y + box.height - 1)
  await page.waitForFunction(y => document.querySelector('[data-motion-surface]').getBoundingClientRect().top === y - 6, box.y)
  await page.mouse.down()
  await page.waitForFunction(y => document.querySelector('[data-motion-surface]').getBoundingClientRect().top > y, box.y)
  assert.deepEqual(await host.boundingBox(), box)
  await page.mouse.up()
  assert.equal(await host.textContent(), 'Clicks: 1')
  const detached = await face.elementHandle()
  await page.evaluate(() => window.setCount(0))
  assert.equal(await filters.count(), 0)
  assert.deepEqual(await detached.evaluate(el => [el.isConnected, el.style.translate, el.style.backdropFilter]), [false, '', ''])
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.evaluate(() => window.setCount(1))
  await host.hover()
  await host.click()
  assert.equal(await face.evaluate(el => el.style.translate), '')
  assert.deepEqual(errors, [])
  console.log('Six scenes, shared backdrop control, filter reuse, resize, partial teardown and remount passed')
} finally {
  await browser?.close()
  await server.close()
}
