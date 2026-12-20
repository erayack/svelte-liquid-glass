// CHROME_PATH=... node --test tests/motion-click.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const source = await readFile(new URL('../library/dist/motion.js', import.meta.url))
for (const child of [false, true]) {
  test(`native button activation with ${child ? 'stable host' : 'direct motion'}`, async t => {
    const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
    t.after(() => browser.close())
    const page = await browser.newPage()
    await page.setContent(`<button style="position:absolute;left:100px;top:100px;width:120px;height:72px">${child ? '<span data-motion-surface style="display:block">Glass</span>' : 'Glass'}</button>`)
    await page.evaluate(async url => {
      const { motion } = await import(url)
      const host = document.querySelector('button')
      const surface = host.firstElementChild || host
      window.clicks = 0
      host.addEventListener('click', e => { if (e.isTrusted) window.clicks++ })
      window.positions = () => [host, surface].map(el => el.getBoundingClientRect().top)
      window.detach = motion()(host)
    }, `data:text/javascript;base64,${source.toString('base64')}`)
    const positions = () => page.evaluate(() => window.positions())
    const rest = await positions()
    let expected = 0
    for (const y of [171, 101, 136]) {
      await page.mouse.move(50, 50)
      await page.waitForTimeout(750)
      await page.mouse.move(150, y)
      await page.waitForTimeout(750)
      const hover = await positions()
      await page.mouse.down()
      await page.waitForTimeout(180)
      const press = await positions()
      await page.mouse.up()
      assert.equal(await page.evaluate(() => window.clicks), ++expected, `native click at y=${y}`)
      assert.notEqual(press[1], hover[1])
      if (child) {
        assert.equal(hover[0], rest[0])
        assert.equal(press[0], rest[0])
        assert.equal(hover[1], rest[1] - 6)
        assert.ok(press[1] > rest[1] + 1)
      } else if (y === 136) assert.equal(hover[1], rest[1] - 6)
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(before => window.positions()[1] === before, rest[1])
    await page.evaluate(() => window.detach())
    assert.deepEqual(await positions(), rest)
    if (child) {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      const error = await page.evaluate(async url => {
        const { motion } = await import(url)
        const host = document.querySelector('button')
        const [fixed, start] = window.positions()
        let callback, worst = 0
        window.requestAnimationFrame = fn => { callback = fn; return 1 }
        window.cancelAnimationFrame = () => { callback = null }
        const stop = motion()(host)
        const steps = [[0, 'enter', -6], [97, 'down', 8], [167, 'up', -8], [301, 'leave', 6]]
        let i = 0
        for (let t = 0; t < 1000; t += 1000 / 120) {
          while (i < steps.length && steps[i][0] <= t) {
            const [time, type] = steps[i++]
            const event = new PointerEvent('pointer' + type, { isPrimary: true, clientX: 150, clientY: 171 })
            Object.defineProperty(event, 'timeStamp', { value: time })
            host.dispatchEvent(event)
          }
          const tick = callback
          callback = null
          tick?.(t)
          let ref = 0
          for (const [time, , delta] of steps) {
            if (time > t) break
            const x = 0.032 * (t - time)
            ref += delta * (1 - (1 + x) * Math.exp(-x))
          }
          const [top, visual] = window.positions()
          worst = Math.max(worst, Math.abs(top - fixed), Math.abs(visual - start - ref))
        }
        if (callback) throw Error('RAF after rest')
        stop()
        return worst
      }, `data:text/javascript;base64,${source.toString('base64')}`)
      assert.ok(error < 0.00003, `surface error: ${error}`)
    }
  })
}
