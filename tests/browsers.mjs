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
    // A live backdrop can change through transparent tint alone. Check the
    // selected renderer against the exact same scene with only that stage off.
    const saved = await surface.evaluate((el, svg) => {
      const prop = 'backdropFilter' in el.style ? 'backdropFilter' : 'webkitBackdropFilter'
      const value = el.style[prop]
      el.style[prop] = value.replace(svg ? /url\([^)]*\)/ : /blur\([^)]*\)/, '')
      return { prop, value, control: el.style[prop] }
    }, enhanced)
    assert.notEqual(saved.value, saved.control)
    const painted = !before.equals(await center('control'))
    await surface.evaluate((el, { prop, value }) => { el.style[prop] = value }, saved)
    assert.ok(before.equals(await center('restored')), 'filter control did not restore the original scene')
    if (enhanced) assert.ok(painted, 'SVG selected but displacement had no visible effect')
    const renderer = enhanced ? 'live SVG' : painted ? 'visible CSS blur' : 'CSS fallback selected (blur paint not observed)'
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
    // Check the actual media states exposed by each engine. Unsupported
    // preferences can remain false even when emulation was requested.
    const checkPreferences = async () => {
      const states = await page.evaluate(() => [
        ['prefers-reduced-motion', 'reduce'],
        ['prefers-reduced-transparency', 'reduce'],
        ['forced-colors', 'active']
      ].map(([feature, value]) => [
        feature, matchMedia('(' + feature + ')').matches,
        matchMedia('(' + feature + ': ' + value + ')').matches
      ]))
      for (const [feature, shorthand, explicit] of states) assert.equal(shorthand, explicit, feature)
      return states.some(([, , active]) => active)
    }
    assert.equal(await checkPreferences(), false)
    const rim = surface.locator('span[aria-hidden="true"]')
    assert.equal(await rim.count(), 0)
    const box = await host.boundingBox()
    await page.mouse.move(box.x + 30, box.y + box.height - 1)
    await page.waitForFunction(y => document.querySelector('#surface').getBoundingClientRect().top < y - 4, box.y)
    assert.deepEqual(await host.boundingBox(), box)
    await rim.waitFor({ state: 'attached' })
    assert.equal(await rim.evaluate(el => getComputedStyle(el).pointerEvents), 'none')
    // The inert element alone doesn't prove the mask paints. Hold the pointer
    // still, let the spring settle, and compare both sides with only the rim hidden.
    await page.waitForFunction(y => document.querySelector('#surface').getBoundingClientRect().top === y - 5, box.y)
    const face = await surface.boundingBox()
    const edge = x => page.screenshot({ clip: {
      x, y: face.y + face.height / 2 - 8, width: 8, height: 16
    } })
    const left = () => edge(face.x)
    const right = () => edge(face.x + face.width - 8)
    const lit = await left(), far = await right()
    await rim.evaluate(el => el.style.visibility = 'hidden')
    assert.ok(!lit.equals(await left()), 'pointer-side rim did not paint')
    assert.ok(far.equals(await right()), 'glare reached the opposite edge')
    await rim.evaluate(el => el.style.removeProperty('visibility'))
    assert.ok(lit.equals(await left()), 'glare did not restore')
    await page.mouse.down()
    await page.waitForTimeout(180)
    await page.mouse.up()
    await button('Continue 1').waitFor()
    assert.equal(await rim.count(), 1)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.equal(await checkPreferences(), true)
    await rim.waitFor({ state: 'detached' })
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
    assert.equal(await rim.count(), 0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await host.hover({ position: { x: 20, y: 30 } })
    await rim.waitFor({ state: 'attached' })
    await page.emulateMedia({ forcedColors: 'active' })
    const forced = await checkPreferences()
    if (forced) await rim.waitFor({ state: 'detached' })
    await page.emulateMedia({ forcedColors: 'none' })
    assert.equal(await checkPreferences(), false)
    await host.hover({ position: { x: 25, y: 30 } })
    await rim.waitFor({ state: 'attached' })
    await page.mouse.move(0, 0)
    await rim.waitFor({ state: 'detached' })
    // Keyboard activation with motion allowed must not invent a light source.
    await host.focus()
    await page.keyboard.press('Space')
    await button('Continue 2').waitFor()
    assert.equal(await rim.count(), 0)
    assert.ok(await host.evaluate(el => el === document.activeElement))
    assert.deepEqual(errors, [])
    console.log(`${name} ${browser.version()}: SSR reuse, ${renderer}, visible directional glare, updates, clicks, keyboard, reduced motion, teardown, navigation passed`)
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
