import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { glare } from '../library/dist/index.js'

async function fixture(t, markup) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  const { outputFiles } = await build({ entryPoints: ['library/dist/index.js'], bundle: true, globalName: 'lib', write: false })
  await page.setContent(markup)
  await page.addScriptTag({ content: outputFiles[0].text })
  return page
}

test('glare is server-safe and validates intensity', () => {
  assert.equal(typeof glare(), 'function')
  for (const intensity of [-1, NaN, Infinity, 1.1]) assert.throws(() => glare({ intensity }), RangeError)
})

test('glare follows local hover without taking focus, style ownership or clicks', async t => {
  const page = await fixture(t, `<style>button > span { pointer-events:auto !important }</style><body style="background:#123"><button style="width:180px;height:90px;transform:translateX(2px)!important"><b>Save</b></button><input>`)
  await page.evaluate(() => {
    const button = document.querySelector('button')
    lib.glass()(button)
    window.detach = lib.glare()(button)
    button.onclick = () => window.clicked = true
    lib.glare()(document.querySelector('input'))
  })
  const button = page.locator('button')
  const shot = () => button.screenshot()
  const rest = await shot()
  await button.evaluate(b => window.before = b.style.cssText)
  await button.dispatchEvent('pointermove', { pointerType: 'touch', clientX: 40, clientY: 45 })
  assert(rest.equals(await shot()))
  const box = await button.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  assert(rest.equals(await shot()), 'no arbitrary direction at the center')
  // A little pointer jitter around the center must not flash the opposite rim.
  for (const dx of [-2, 2]) {
    await page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2)
    await shot()
    const opacity = await button.locator('[aria-hidden=true]').evaluate(el => Number(el.style.opacity))
    assert.ok(opacity > 0 && opacity < 0.01)
  }
  await page.mouse.move(32, 50)
  const left = await shot()
  assert(!left.equals(rest))
  assert(await button.evaluate(b => {
    const { left, top } = b.getBoundingClientRect()
    return document.elementFromPoint(left + 16, top + 30) === b
  }))
  await page.mouse.move(350, 50)
  assert(rest.equals(await shot()))
  await page.mouse.click(166, 50)
  assert(!left.equals(await shot()))
  assert(await page.evaluate(() => window.clicked && document.activeElement.matches('button')))
  await button.dispatchEvent('pointercancel')
  assert(rest.equals(await shot()))
  await page.mouse.move(42, 50)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert(rest.equals(await shot()))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.mouse.move(60, 42)
  assert(await button.evaluate(b => b.style.cssText === window.before))
  await page.emulateMedia({ forcedColors: 'active' })
  await page.waitForFunction(() => document.querySelector('button').childElementCount === 1)
  await page.emulateMedia({ forcedColors: 'none' })
  await page.waitForFunction(() => document.querySelector('button').style.backdropFilter.includes('url'))
  await button.evaluate(b => window.before = b.style.cssText)
  await page.mouse.move(70, 45)
  await shot()
  await page.evaluate(() => window.detach())
  assert(rest.equals(await shot()))
  assert(await button.evaluate(b => b.style.cssText === window.before && b.innerHTML === '<b>Save</b>'))

  // Remount before changing transparency; glass regenerates its SVG filter ID.
  await button.evaluate(b => { window.detach = lib.glare()(b) })
  await page.mouse.move(30, 45)
  assert(!rest.equals(await shot()))
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }]
  })
  await page.waitForFunction(() => document.querySelector('button').childElementCount === 1)
  await cdp.send('Emulation.setEmulatedMedia', { features: [] })
  await page.waitForFunction(() => document.querySelector('button').style.backdropFilter.includes('url'))
  await page.mouse.move(40, 45)
  assert(!rest.equals(await shot()))
  await page.evaluate(() => window.detach())
  assert(rest.equals(await shot()))
  assert.equal(await page.locator('input > *').count(), 0)

  // CSS-only material, static positioning and live resize.
  await page.mouse.move(500, 350)
  await page.evaluate(() => {
    const panel = document.createElement('section')
    panel.style.cssText = 'width:160px;height:80px'
    document.body.append(panel)
    window.stopPanel = lib.glare()(panel)
  })
  const panel = page.locator('section')
  // Before glass supplies a containing block, the absolute span would
  // cover the page. It must stay transparent and be removed before paint.
  await panel.hover({ position: { x: 12, y: 20 } })
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  assert.equal(await panel.locator('span').count(), 0)
  await panel.evaluate(p => { lib.glass({ thickness: 0 })(p) })
  const idle = await panel.screenshot()
  await panel.hover({ position: { x: 20, y: 20 } })
  assert(!idle.equals(await panel.screenshot()))
  await panel.hover({ position: { x: 80, y: 40 } })
  await page.waitForFunction(() => document.querySelector('section > span')?.style.opacity === '0')
  await panel.evaluate(p => p.style.width = '220px')
  await page.waitForFunction(() => Number(document.querySelector('section > span')?.style.opacity) > 0.4)
  const resized = await panel.screenshot()
  await panel.evaluate(p => {
    const rect = p.getBoundingClientRect()
    p.dispatchEvent(new PointerEvent('pointermove', {
      pointerType: 'mouse', clientX: rect.right - 20, clientY: rect.bottom - 20
    }))
    window.stopPanel() // detach before the queued paint
  })
  assert(!resized.equals(await panel.screenshot()))
  assert.equal(await panel.locator('*').count(), 0)
})

test('glare follows the moving face without taking over the fixed hit target', async t => {
  const page = await fixture(t, `<button style="border:0;padding:0;margin:48px">
    <span data-motion-surface style="display:block;pointer-events:none;width:168px;height:60px">Run</span>
  </button>`)
  await page.evaluate(() => {
    const host = document.querySelector('button')
    const face = host.firstElementChild
    const off = [lib.glass()(face), lib.motion()(host), lib.glare()(host)]
    window.stopAll = () => off.forEach(detach => detach())
    window.clicks = 0
    host.onclick = event => { if (event.isTrusted) window.clicks++ }
  })
  const host = page.getByRole('button', { name: 'Run' })
  const box = await host.boundingBox()
  const rim = host.locator('[data-motion-surface] > [aria-hidden=true]')
  // Start in the center, then hold still. The rising face puts the pointer
  // below the center; pressing moves the face past the pointer again.
  await page.mouse.move(box.x + 84, box.y + 30)
  const waitForFace = dy => page.waitForFunction(y =>
    document.querySelector('[data-motion-surface]').getBoundingClientRect().top === y, box.y + dy)
  await waitForFace(-6)
  const lifted = await rim.evaluate(el => getComputedStyle(el).maskImage)
  assert.ok(await rim.evaluate(el => Number(el.style.opacity) > 0.2))
  await page.mouse.down()
  await waitForFace(2)
  assert.notEqual(await rim.evaluate(el => getComputedStyle(el).maskImage), lifted)
  await page.mouse.up()
  await waitForFace(-6)
  assert.equal(await rim.evaluate(el => getComputedStyle(el).maskImage), lifted)
  assert.equal(await page.evaluate(() => window.clicks), 1)
  await page.mouse.move(box.x + 16, box.y + 30)
  await page.waitForFunction(previous =>
    getComputedStyle(document.querySelector('[data-motion-surface] > span')).maskImage !== previous, lifted)
  assert.equal(await rim.count(), 1)
  assert.equal(await rim.evaluate(el => el.getBoundingClientRect().top), box.y - 6)
  const left = await rim.evaluate(el => getComputedStyle(el).maskImage)
  assert.match(left, /conic-gradient/)
  await page.mouse.move(box.x + box.width - 16, box.y + 30)
  await page.waitForFunction(before => {
    const light = document.querySelector('[data-motion-surface] > span')
    const mask = light && getComputedStyle(light).maskImage
    return mask && mask !== 'none' && mask !== before
  }, left)
  for (const offset of [1, 30, 59]) await page.mouse.click(box.x + 84, box.y + offset)
  assert.equal(await page.evaluate(() => window.clicks), 4)
  assert.deepEqual(await host.boundingBox(), box)
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  assert.equal(await rim.count(), 0)
  // A native drag can keep dispatching pointermove outside the fixed button.
  await host.evaluate(node => {
    node.onpointerdown = event => node.setPointerCapture(event.pointerId)
  })
  await page.mouse.move(box.x + 100, box.y + 36)
  await rim.waitFor({ state: 'attached' })
  await page.mouse.down()
  // Capturing a stationary pointer can suppress pointerleave during scroll.
  await page.evaluate(() => {
    document.body.style.height = '2000px'
    window.scrollTo(0, 48)
  })
  await page.waitForFunction(el => el.style.opacity === '0', await rim.elementHandle())
  await page.waitForFunction(y => document.querySelector('[data-motion-surface]').getBoundingClientRect().top === y, box.y - 48 + 2)
  assert.equal(await rim.evaluate(el => el.style.opacity), '0')
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForFunction(el => Number(el.style.opacity) > 0, await rim.elementHandle())
  // Capture still sends events from a clipped-out part of the button.
  await host.evaluate(b => b.style.clipPath = 'inset(0 32px 0 0)')
  await page.mouse.move(box.x + box.width - 12, box.y + 30)
  await rim.waitFor({ state: 'detached' })
  await page.mouse.move(box.x + box.width - 48, box.y + 30)
  await rim.waitFor({ state: 'attached' })
  await host.evaluate(b => b.style.clipPath = '')

  // A captured pointer still reaches the host on the exclusive bottom
  // and right edges, even though ordinary hit testing has already left.
  await page.mouse.move(box.x + box.width, box.y + 30)
  await rim.waitFor({ state: 'detached' })
  await page.mouse.move(box.x, box.y + 30)
  await rim.waitFor({ state: 'attached' })
  await page.mouse.move(box.x + 84, box.y + box.height)
  await rim.waitFor({ state: 'detached' })
  await page.mouse.move(box.x + 84, box.y)
  await rim.waitFor({ state: 'attached' })
  await page.mouse.move(box.x + box.width + 32, box.y + 10)
  await rim.waitFor({ state: 'detached' })
  // Captured moves keep arriving, but must not restart hover setup.
  await host.evaluate(node => {
    window.outsideMoves = 0
    window.faceScans = 0
    node.onpointermove = e => { if (node.hasPointerCapture(e.pointerId)) window.outsideMoves++ }
    const query = node.querySelector.bind(node)
    node.querySelector = selector => { window.faceScans++; return query(selector) }
  })
  await page.mouse.move(box.x + box.width + 96, box.y + 14, { steps: 4 })
  const [moves, scans] = await page.evaluate(() => [window.outsideMoves, window.faceScans])
  assert.ok(moves > 0)
  assert.equal(scans, 0)
  // Dragging out removed the rim. Scrolling the button back under the
  // captured pointer must remount it without waiting for another move.
  await page.mouse.move(box.x + 110, box.y - 12)
  await page.evaluate(() => window.scrollTo(0, 48))
  await rim.waitFor({ state: 'attached' })
  await page.waitForFunction(el => Number(el.style.opacity) > 0, await rim.elementHandle())
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.mouse.move(box.x + 110, box.y + 36)
  await rim.waitFor({ state: 'attached' })
  await page.mouse.up()
  await page.evaluate(() => window.stopAll())
  assert.equal(await rim.count(), 0)
  assert.equal(await page.locator('filter').count(), 0)
  assert.deepEqual(await host.boundingBox(), box)
})

test('suppressed glare skips layout and only probes masks when motion is allowed', async t => {
  const page = await fixture(t, '<button style="position:relative;width:160px;height:80px">Go</button>')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.evaluate(() => {
    const button = document.querySelector('button')
    const calls = []
    CSS.supports = () => { calls.push('supports'); return false }
    for (const key of ['querySelector', 'getBoundingClientRect']) {
      const original = button[key]
      button[key] = function (...args) {
        calls.push(key)
        return original.apply(this, args)
      }
    }
    window.stopGlare = lib.glare()(button)
    window.burst = () => {
      for (let x = 20; x < 140; x++) {
        button.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: x, clientY: 35 }))
      }
      return calls.splice(0)
    }
  })
  assert.deepEqual(await page.evaluate(() => window.burst()), [])
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  // The same attachment should probe once, then cache the negative result.
  assert.deepEqual(await page.evaluate(() => window.burst()), ['supports'])
  assert.deepEqual(await page.evaluate(() => window.burst()), [])
  await page.evaluate(() => window.stopGlare())
})

test('glare releases replaced faces during and between hovers', async t => {
  const page = await fixture(t, `<button style="border:0;padding:0;margin:30px">
    <span data-motion-surface style="display:block;pointer-events:none;width:180px;height:64px">Go</span>
  </button>`)
  const host = page.locator('button')
  await host.evaluate(node => { window.release = lib.glare()(node) })
  for (const text of ['First', 'Second']) {
    await host.evaluate((node, text) => {
      window.clear?.()
      const face = node.firstElementChild.cloneNode(false)
      face.textContent = text
      node.replaceChildren(face)
      window.clear = lib.glass({ thickness: 0 })(face)
    }, text)
    await host.hover({ position: { x: 20, y: 24 } })
    const rim = host.locator('[data-motion-surface] > span')
    await rim.waitFor({ state: 'attached' })
    assert.equal(await host.innerText(), text)
    await page.mouse.move(0, 0)
    await rim.waitFor({ state: 'detached' })
  }
  // Replace an already lit face while the fixed host stays hovered.
  await host.hover({ position: { x: 24, y: 24 } })
  await page.waitForFunction(() => Number(document.querySelector('[data-motion-surface] > span')?.style.opacity) > 0)
  const previous = await host.evaluateHandle(node => {
    const old = node.firstElementChild
    window.clear()
    const face = old.cloneNode(false)
    face.textContent = 'Third'
    node.replaceChildren(face)
    window.clear = lib.glass({ thickness: 0 })(face)
    return old
  })
  await page.waitForFunction(old => !old.querySelector('[inert]'), previous)
  const box = await host.boundingBox()
  await page.mouse.move(box.x + 156, box.y + 24)
  await page.waitForFunction(() => Number(document.querySelector('[data-motion-surface] > span')?.style.opacity) > 0)
  assert.equal(await host.innerText(), 'Third')
  // Replacing just the label can also remove the decorative child.
  await host.evaluate(node => { node.firstElementChild.textContent = 'Updated' })
  await page.mouse.move(box.x + 20, box.y + 24)
  await page.waitForFunction(() => Number(document.querySelector('[data-motion-surface] > span')?.style.opacity) > 0)
  assert.equal(await host.innerText(), 'Updated')
  await page.evaluate(() => { window.release(); window.clear() })
  assert.equal(await host.locator('[inert]').count(), 0)
})

test('removing glass never leaves glare on a same-sized ancestor', async t => {
  const page = await fixture(t, `<button style="position:relative;margin:40px;padding:0;border:none">
    <span data-motion-surface style="display:block;width:200px;height:80px;pointer-events:none">Run</span>
  </button>`)
  const button = page.locator('button')
  await button.evaluate(host => {
    window.clear = lib.glass({ thickness: 0 })(host.firstElementChild)
    window.stopGlare = lib.glare()(host)
  })
  await button.hover({ position: { x: 20, y: 40 } })
  const rim = button.locator('[inert]')
  await page.waitForFunction(el => Number(el.style.opacity) > 0, await rim.elementHandle())
  const box = await button.boundingBox()
  assert.deepEqual(await rim.boundingBox(), box)
  await page.evaluate(() => window.clear())
  await rim.waitFor({ state: 'detached' })
  assert.deepEqual(await button.boundingBox(), box)
  await page.evaluate(() => window.stopGlare())
})

test('scrolling the hovered control updates the rim without another pointer move', async t => {
  const page = await fixture(t, `<div style="height:240px;overflow:auto">
    <button style="width:160px;height:120px;border:0;margin:48px 0 240px">Go</button>
  </div>`)
  const button = page.locator('button')
  await button.evaluate(b => { lib.glass({ thickness: 0 })(b); lib.glare()(b) })
  await button.hover({ position: { x: 80, y: 60 } })
  await page.waitForFunction(() => {
    const light = document.querySelector('button > span')
    return light?.style.opacity === '0' && getComputedStyle(light).maskImage !== 'none'
  })
  await page.locator('body > div').evaluate(el => el.scrollTop = 40)
  await page.waitForFunction(() => Number(document.querySelector('button > span')?.style.opacity) > 0.7)
  await page.mouse.move(320, 140)
  await page.locator('body > div').evaluate(el => el.scrollTop = 0)
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)))
  assert.equal(await button.locator('span').count(), 0)
})

test('a shadow scroller moves a slotted button under a stationary pointer', async t => {
  const page = await fixture(t, '<div><article><button style="width:180px;height:100px;border:0">Run</button></article></div>')
  await page.evaluate(() => {
    const root = document.querySelector('div').attachShadow({ mode: 'open' })
    root.innerHTML = '<section style="height:180px;overflow:auto"><main style="padding:40px 0 200px"><slot></slot></main></section>'
    const button = document.querySelector('button')
    const off = [lib.glass({ thickness: 0 })(button), lib.glare()(button)]
    window.release = () => off.forEach(fn => fn())
  })
  await page.locator('button').hover()
  await page.waitForFunction(() => {
    const rim = document.querySelector('button > span')
    return rim?.style.opacity === '0' && getComputedStyle(rim).maskImage !== 'none'
  })
  const pane = page.locator('section')
  await pane.evaluate(el => el.scrollTop = 32)
  await page.waitForFunction(() => Number(document.querySelector('button > span')?.style.opacity) > 0.7)
  await page.evaluate(() => window.release())
  await pane.evaluate(el => el.scrollTop = 0)
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)))
  assert.equal(await page.locator('[inert]').count(), 0)
})

test('a self-scrolling panel never paints a displaced rim or extends the scroll range', async t => {
  const page = await fixture(t, `<section style="width:260px;height:120px;overflow:auto">
    <article style="width:490px;height:360px">Content</article>
  </section>`)
  const panel = page.locator('section')
  // Scroll after the rim is appended but before its first size callback.
  // A later scroll event can repair a bad first write, so inspect that write.
  const first = await panel.evaluate(async el => {
    lib.glass({ thickness: 0 })(el)
    lib.glare()(el)
    const writes = []
    const observer = new MutationObserver(() => {
      const rim = el.querySelector('span')
      if (rim?.style.getPropertyValue('--sgl-angle')) writes.push([el.scrollTop, rim.style.opacity])
    })
    observer.observe(el, { subtree: true, attributeFilter: ['style'] })
    el.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: 44, clientY: 68 }))
    await new Promise(resolve => requestAnimationFrame(() => {
      el.scrollTop = 40
      requestAnimationFrame(resolve)
    }))
    observer.disconnect()
    el.scrollTop = 0
    return writes[0]
  })
  assert.deepEqual(first, [40, '0'])
  await panel.hover({ position: { x: 36, y: 60 } })
  const visible = () => page.waitForFunction(() => Number(document.querySelector('section > span')?.style.opacity) > 0.7)
  await visible()
  await panel.evaluate(el => el.scrollTo(35, 50))
  await page.waitForFunction(() => document.querySelector('section > span')?.style.opacity === '0')
  await page.locator('article').evaluate(el => el.style.cssText = 'width:80px;height:60px')
  await visible()
  assert.deepEqual(await panel.evaluate(el => [
    el.scrollLeft, el.scrollTop, el.scrollWidth, el.scrollHeight
  ]), [0, 0, 260, 120])
})

test('glare coalesces pointer bursts and cancels even frame handle zero', async t => {
  const page = await fixture(t, '<button style="position:relative;width:120px;height:60px">Go</button>')
  const result = await page.evaluate(async () => {
    const button = document.querySelector('button')
    const stop = lib.glare()(button)
    const pending = new Map()
    let next = 0
    const raf = window.requestAnimationFrame, cancel = window.cancelAnimationFrame
    window.requestAnimationFrame = callback => { pending.set(next, callback); return next++ }
    window.cancelAnimationFrame = id => pending.delete(id)
    try {
      const move = x => button.dispatchEvent(new PointerEvent('pointermove', {
        pointerType: 'mouse', clientX: x, clientY: 38
      }))
      for (let x = 12; x < 108; x++) move(x)
      const queued = pending.size
      button.dispatchEvent(new PointerEvent('pointercancel'))
      const cancelled = pending.size
      const flush = () => {
        for (const callback of pending.values()) callback(0)
        pending.clear()
      }
      move(68)
      move(112)
      flush()
      // Use native frames for real pre-paint ResizeObserver delivery. Initial
      // opacity alone cannot distinguish a centered rim from an unpainted one.
      await new Promise(resolve => raf(() => raf(resolve)))
      const rim = button.lastElementChild
      const lit = rim.style.opacity
      // An active burst should measure once, even when many intermediate
      // coordinates arrive and the host moves before the next paint.
      let reads = 0
      const bounds = rim.getBoundingClientRect.bind(rim)
      rim.getBoundingClientRect = () => { reads++; return bounds() }
      for (let x = 12; x < 88; x++) move(x)
      move(88)
      button.style.translate = '20px'
      flush()
      const measured = reads
      const opacity = rim.style.opacity
      button.style.translate = ''

      // Another move can arrive between mounting the rim and its first
      // size notification. That notification must not forget a queued paint.
      button.dispatchEvent(new PointerEvent('pointerleave'))
      move(24)
      flush()
      move(100)
      const waiting = pending.size
      await new Promise(resolve => raf(() => raf(resolve)))
      button.dispatchEvent(new PointerEvent('pointerleave'))
      const leftover = pending.size
      flush()
      return { queued, cancelled, lit, measured, opacity, waiting, leftover, children: button.childElementCount }
    } finally {
      stop()
      window.requestAnimationFrame = raf
      window.cancelAnimationFrame = cancel
    }
  })
  assert.deepEqual(result, {
    queued: 1, cancelled: 0, lit: '0.76', measured: 1, opacity: '0', waiting: 1, leftover: 0, children: 0
  })
})

test('glare centers on the padding box even with asymmetric borders', async t => {
  const page = await fixture(t, '<button style="width:200px;height:100px;padding:0;border:solid;border-width:4px 4px 16px 20px">Go</button>')
  const host = page.locator('button')
  await host.evaluate(b => { lib.glass({ thickness: 0 })(b); lib.glare()(b) })
  const box = await host.boundingBox()
  // The 176 by 80 rim is centered at (108, 44) inside the host.
  await page.mouse.move(box.x + 152, box.y + 44)
  await page.waitForFunction(() => Number(document.querySelector('button > span')?.style.opacity) > 0.7)
  const rim = host.locator('span')
  const heading = await rim.evaluate(el => parseFloat(el.style.getPropertyValue('--sgl-angle')))
  assert.ok(Math.abs(heading + Math.PI / 2) < 0.001)
  await page.mouse.move(box.x + 108, box.y + 44)
  await page.waitForFunction(() => document.querySelector('button > span')?.style.opacity === '0')
  assert.deepEqual(await host.boundingBox(), box)
})

test('first paint uses the input origin even if a scaled button moves before layout', async t => {
  const page = await fixture(t, '<button style="width:200px;height:100px;padding:0;border:solid;border-width:20px 0 0 40px;scale:0.8">Go</button>')
  const host = page.locator('button')
  await host.evaluate(button => {
    lib.glass({ thickness: 0 })(button)
    lib.glare()(button)
    const box = button.getBoundingClientRect()
    // Projected host and unscaled rim are both 160 by 80, but their
    // centers differ. Aim right of the rim center at (96, 48).
    button.dispatchEvent(new PointerEvent('pointermove', {
      pointerType: 'mouse', clientX: box.left + 144, clientY: box.top + 48
    }))
    button.style.marginTop = '100px'
  })
  await page.waitForFunction(() => Number(document.querySelector('button > span')?.style.opacity) > 0.7)
  const heading = await host.locator('span').evaluate(el => parseFloat(el.style.getPropertyValue('--sgl-angle')))
  assert.ok(Math.abs(heading + Math.PI / 2) < 0.001)
})

test('nonuniform scaling preserves the local glare heading', async t => {
  const page = await fixture(t, '<button style="margin:70px;width:160px;height:120px;padding:0;border:0">Go</button>')
  const button = page.locator('button')
  await button.evaluate(b => { lib.glass()(b); lib.glare()(b) })
  const headings = []
  for (const scale of ['1', '1.25 0.5', '0.5 1.25']) {
    await page.mouse.move(0, 0)
    await button.evaluate((b, value) => b.style.scale = value, scale)
    const box = await button.boundingBox()
    await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.75)
    await page.waitForFunction(() => Number(document.querySelector('button > span')?.style.opacity) > 0)
    headings.push(await button.locator('span').evaluate(el => getComputedStyle(el).maskImage))
  }
  assert.match(headings[0], /conic-gradient/)
  assert.equal(headings[1], headings[0])
  assert.equal(headings[2], headings[0])
})

test('a parent attachment uses its iframe control’s document, coordinates and blur lifecycle', async t => {
  const page = await fixture(t, '<iframe style="margin:70px;width:300px;height:160px;border:0"></iframe>')
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.evaluate(() => {
    const doc = document.querySelector('iframe').contentDocument
    const host = doc.createElement('button')
    host.style.cssText = 'width:160px;height:64px;border:0;margin:24px'
    host.textContent = 'Save'
    doc.body.append(host)
    window.clicks = 0
    host.onclick = event => { if (event.isTrusted) window.clicks++ }
    const off = [lib.glass()(host), lib.glare()(host)]
    window.release = () => off.forEach(detach => detach())
  })
  const child = page.frameLocator('iframe')
  const host = child.getByRole('button', { name: 'Save' })
  const rim = host.locator('span')
  await child.locator('filter').waitFor({ state: 'attached' })
  assert.equal(await page.locator('filter').count(), 0)
  await host.hover({ position: { x: 18, y: 32 } })
  await rim.waitFor({ state: 'attached' })
  assert.equal(await rim.evaluate(el => el.ownerDocument === document && +el.style.opacity > 0), true)
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  assert.equal(await rim.count(), 1)
  await host.evaluate(el => el.ownerDocument.defaultView.dispatchEvent(new Event('blur')))
  assert.equal(await rim.count(), 0)
  await host.click({ position: { x: 132, y: 32 } })
  assert.equal(await page.evaluate(() => window.clicks), 1)
  await page.evaluate(() => window.release())
  assert.equal(await child.locator('filter, button > span').count(), 0)
  assert.deepEqual(errors, [])
})

test('a captured drag inside a closed component can leave and re-enter the outer panel', async t => {
  const page = await fixture(t, '<section style="position:relative;width:200px;height:100px"><div></div></section>')
  const panel = page.locator('section')
  await panel.evaluate(el => {
    const root = el.firstChild.attachShadow({ mode: 'closed' })
    const button = root.appendChild(document.createElement('button'))
    button.style.cssText = 'width:120px;height:60px'
    button.onpointerdown = e => button.setPointerCapture(e.pointerId)
    button.onpointermove = e => { window.captured = button.hasPointerCapture(e.pointerId) }
    window.release = lib.glare()(el)
  })
  const { x, y } = await panel.boundingBox()
  const rim = panel.locator('span[inert]')
  await page.mouse.move(x + 24, y + 30)
  await rim.waitFor({ state: 'attached' })
  await page.mouse.down()
  await page.mouse.move(x + 220, y + 30)
  assert.equal(await page.evaluate(() => window.captured), true)
  await rim.waitFor({ state: 'detached' })
  await page.mouse.move(x + 164, y + 30)
  await rim.waitFor({ state: 'attached' })
  await page.mouse.up()
  await page.evaluate(() => window.release())
})

test('glare and live maps stay scoped to each shadow root', async t => {
  const page = await fixture(t, '<body style="background:#135"><div></div><div></div></body>')
  await page.evaluate(() => {
    window.detach = [...document.querySelectorAll('div')].map(container => {
      const root = container.attachShadow({ mode: 'open' })
      const pane = root.appendChild(document.createElement('section'))
      pane.style.cssText = 'height:100px;overflow:auto'
      const inner = pane.appendChild(document.createElement('article')).attachShadow({ mode: 'open' })
      const button = inner.appendChild(document.createElement('button'))
      button.style.cssText = 'width:180px;height:64px;margin:12px 12px 100px'
      button.textContent = 'Save'
      const clear = lib.glass()(button)
      const release = lib.glare()(button)
      return () => { release(); clear() }
    })
  })
  const [first, second] = await page.locator('div').all()
  for (const host of [first, second]) {
    await host.locator('filter').waitFor({ state: 'attached' })
    assert.equal(await host.locator('filter').count(), 1)
  }
  assert.equal(await page.evaluate(() => document.querySelectorAll('filter').length), 0)
  await first.locator('button').hover()
  const light = first.locator('button > span')
  assert.equal(await light.evaluate(el => el.style.opacity), '0')
  await first.locator('section').evaluate(el => el.scrollTop = 18)
  await page.waitForFunction(el => Number(el.style.opacity) > 0.7, await light.elementHandle())
  assert.equal(await second.locator('button > span').count(), 0)
  await page.evaluate(() => window.detach[0]())
  assert.equal(await first.locator('filter, button > span').count(), 0)
  assert.equal(await second.locator('filter').count(), 1)
  await second.locator('button').hover({ position: { x: 22, y: 25 } })
  await second.locator('button > span').waitFor({ state: 'attached' })
  await page.evaluate(() => window.detach[1]())
  assert.equal(await page.locator('filter, button > span').count(), 0)
})
