import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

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
  await page.locator('input').press('ArrowRight')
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
  assert.deepEqual(errors, [])
  console.log('Six scenes, shared backdrop control, filter reuse, resize, partial teardown and remount passed')
} finally {
  await browser?.close()
  await server.close()
}
