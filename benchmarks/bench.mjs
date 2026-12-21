import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'

const server = await preview({preview:{host:'127.0.0.1', port:0}})
const base = server.resolvedUrls.local[0]
const rows = []
let browser
await mkdir('results', {recursive:true})
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
  const viewport = {width:1440, height:900}
  const page = await browser.newPage({viewport})
  await page.goto(base)
  await page.waitForSelector('article a')
  const available = await page.locator('article a').evaluateAll(links => links.map(link => new URL(link.href).searchParams.get('engine')))
  if (available.length !== 6) throw Error('Expected six renderer options')
  await page.waitForFunction(() => {
    const panels = [...document.querySelectorAll('iframe')]
    return panels.length === 6 && panels.every(p => p.contentWindow.shift && p.contentDocument.querySelector('.label'))
  })
  await page.locator('#shift').press('ArrowRight')
  await page.waitForFunction(() => [...document.querySelectorAll('iframe')].every(p =>
    p.contentDocument.querySelector('.field').style.transform === 'translateX(-1px)'))
  await page.close()
  const engines = process.env.ENGINE ? available.filter(id => id === process.env.ENGINE) : available
  if (!engines.length) throw Error('No engines rendered')
  for (const n of (process.env.COUNTS || '1,10,50,100').split(',').map(Number)) {
    for (const engine of engines) {
      const p = await browser.newPage({viewport, deviceScaleFactor:1})
      const row = {engine,n,errors:[]}
      rows.push(row)
      p.on('pageerror', e => row.errors.push(e.message))
      try {
        await p.goto(`${base}?engine=${engine}&n=${n}`)
        await p.waitForFunction(() => window.mountMs !== undefined, null, {timeout:10000})
        await p.waitForTimeout(500)
        if (await p.locator('.label').count() !== n) throw Error('Incorrect label count')
        if (n === 1) {
          const clip = {x:560,y:350,width:320,height:200}
          const capture = suffix => p.screenshot({path:`results/${engine}${suffix}.png`,clip})
          const interior = () => p.screenshot({clip:{x:680,y:430,width:80,height:40}})
          await capture('')
          const before = await interior()
          await p.waitForTimeout(150)
          row.stableInterior = before.equals(await interior())
          await p.locator('.field').evaluate(el => el.style.transform = 'translateX(-16px)')
          await p.waitForTimeout(400)
          await capture('-shift')
          row.changedInterior = !before.equals(await interior())
          await p.locator('.field').evaluate(el => el.style.transform = '')
        }
        Object.assign(row, await p.evaluate(async () => {
          const lines = document.querySelector('.field')
          const times = []
          const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
          let last = await frame()
          for (let i=1;i<=65;i++) {
            lines.style.transform = `translateX(-${i%32}px)`
            const now = await frame()
            if (i>5) times.push(now-last)
            last=now
          }
          times.sort((a,b) => a-b)
          const bounds = document.querySelector('.label').getBoundingClientRect()
          const snapshot = {mountMs:window.mountMs,medianMs:times[29],p95Ms:times[56],over25:times.filter(t=>t>25).length,canvases:document.querySelectorAll('canvas').length,filters:document.querySelectorAll('filter').length,label:[bounds.width,bounds.height]}
          await window.setCount(0)
          snapshot.remaining = document.querySelectorAll('canvas,filter,.label').length
          return snapshot
        }))
      } catch (e) { row.errors.push(e.message) }
      finally { await p.close() }
      console.log(engine,n,row.medianMs?.toFixed(1),row.p95Ms?.toFixed(1),row.errors.slice(0,1))
      if (row.errors.length) process.exitCode = 1
      const report = process.env.ENGINE || 'run'
      await writeFile(`results/${report}.json`,JSON.stringify({browser:browser.version(),viewport,rows},null,2))
    }
  }
} finally {
  await browser?.close()
  await server.close()
}
