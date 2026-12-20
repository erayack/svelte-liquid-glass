import { createServer } from 'node:http'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { handler } from './kit/build/handler.js'

const server = createServer(handler).listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = `http://127.0.0.1:${server.address().port}`
const output = new URL('../artifacts/', import.meta.url)
await mkdir(output, { recursive: true })

async function exercise(browser, name) {
  const page = await browser.newPage({ viewport: { width: 860, height: 640 }, reducedMotion: 'no-preference' })
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => {
    if (m.type() === 'error' || /hydration|mismatch/i.test(m.text())) errors.push(m.text())
  })
  // Hold the actual client bundle until we have a handle on the server-rendered node.
  let resume
  const gate = new Promise(resolve => { resume = resolve })
  await page.route('**/*.js', async route => { await gate; await route.continue() })
  const ready = () => page.waitForSelector('main[data-ready="true"]')
  const button = label => page.getByRole('button', { name: label, exact: true })
  const surface = page.locator('#surface')
  const panel = page.locator('#panel')
  const filters = count => page.waitForFunction(n => document.querySelectorAll('filter[id^="sgl-map-"]').length === n, count)
  const enhanced = name === 'chromium'
  try {
    await page.goto(origin, { waitUntil: 'commit' })
    const original = await surface.elementHandle()
    assert.equal(await original.textContent(), 'Continue 0')
    assert.equal(await page.locator('main').getAttribute('data-ready'), 'false')
    assert.equal(await page.locator('filter').count(), 0)
    resume()
    await ready()
    assert.ok(await original.evaluate(node => document.querySelector('#surface') === node), 'SSR node was replaced')
    await filters(+enhanced)
    assert.equal(await page.locator('feDisplacementMap').count(), enhanced ? 1 : 0)
    const css = await surface.evaluate(el => getComputedStyle(el).backdropFilter || getComputedStyle(el).webkitBackdropFilter)
    assert.match(css, enhanced ? /url\(/ : /blur\(/)
    assert.equal(await panel.evaluate(el => el.style.borderTopLeftRadius), '22px')
    const center = async suffix => {
      await page.waitForTimeout(180)
      const box = await surface.boundingBox()
      return page.screenshot({ clip: { x: box.x + 12, y: box.y + 10, width: 156, height: 60 },
        path: new URL(name + '-' + suffix + '.png', output).pathname })
    }
    const before = await center('rest')
    await page.locator('#stripes').evaluate(el => el.style.transform = 'translateX(19px)')
    assert.ok(!before.equals(await center('shift')), 'moving backdrop did not change the interior')
    await button('Radius').click()
    await page.waitForFunction(() => document.querySelector('#surface').style.borderTopLeftRadius === '12px')
    await filters(enhanced ? 2 : 0)
    await button('Radius').click()
    await filters(+enhanced)
    await button('Resize').click()
    await filters(enhanced ? 2 : 0)
    await button('Detach').click()
    await filters(+enhanced)
    assert.deepEqual(await panel.evaluate(el => [el.style.borderTopLeftRadius, el.style.getPropertyPriority('border-top-left-radius'), el.style.backgroundColor]), ['7px','important','navy'])
    await button('Detach').click()
    const host = page.locator('#control')
    const box = await host.boundingBox()
    await page.mouse.move(box.x + 30, box.y + box.height - 1)
    await page.waitForFunction(y => document.querySelector('#surface').getBoundingClientRect().top < y - 4, box.y)
    assert.deepEqual(await host.boundingBox(), box)
    await page.mouse.down()
    await page.waitForTimeout(180)
    await page.mouse.up()
    await button('Continue 1').waitFor()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => !document.querySelector('#surface').style.translate)
    await host.focus()
    await page.keyboard.press('Enter')
    await button('Continue 2').waitFor()
    if (enhanced) {
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Emulation.setEmulatedMedia', {
        features: [{name: 'prefers-reduced-transparency', value: 'reduce'}]
      })
      await filters(0)
      assert.equal(await surface.evaluate(el => el.style.backdropFilter), 'none')
      await cdp.send('Emulation.setEmulatedMedia', { features: [] })
      await cdp.detach()
      await filters(2)
      await page.emulateMedia({ forcedColors: 'active' })
      await filters(0)
      assert.equal(await surface.evaluate(el => el.style.backdropFilter), 'none')
      await page.emulateMedia({ forcedColors: 'none' })
      await filters(2)
    }
    await button('Toggle').click()
    await filters(0)
    assert.ok(await original.evaluate(node => !node.isConnected && !node.style.translate && !node.style.boxShadow))
    await button('Toggle').click()
    await filters(enhanced ? 2 : 0)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate(() => window.sameApp = true)
    await page.getByRole('link', {name:'Away'}).click()
    await page.getByRole('link', {name:'Return'}).waitFor()
    await filters(0)
    await page.getByRole('link', {name:'Return'}).click()
    await ready()
    assert.equal(await page.evaluate(() => window.sameApp), true, 'expected a client-side navigation')
    await filters(+enhanced)
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    await host.click()
    await button('Continue 1').waitFor()
    assert.deepEqual(errors, [])
    console.log(`${name} ${browser.version()}: SSR reuse, live ${enhanced ? 'SVG' : 'blur'}, updates, clicks, keyboard, reduced motion, teardown, navigation passed`)
  } catch (e) {
    console.error(name, errors)
    throw e
  } finally {
    resume()
    await page.close()
  }
}

try {
  const response = await fetch(origin)
  assert.equal(response.status, 200)
  const html = await response.text()
  assert.match(html, /id="surface"/)
  assert.doesNotMatch(html, /feDisplacementMap|backdrop-filter:/)
  for (const [name, engine] of Object.entries({ firefox, webkit, chromium })) {
    const browser = await engine.launch({ executablePath: name === 'chromium' ? process.env.CHROME_PATH : undefined })
    try { await exercise(browser, name) } finally { await browser.close() }
  }
} finally {
  server.closeAllConnections()
  server.close()
}
