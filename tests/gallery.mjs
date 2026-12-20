import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

export async function checkGallery(page) {
  const tiles = page.locator('[data-example]')
  const tile = name => page.locator('[data-example="' + name + '"]')
  const button = name => page.getByRole('button', { name, exact: true })
  const click = name => button(name).click({ timeout: 4000 })

  await tile('Button').waitFor()
  assert.equal(await tiles.count(), 9)
  await click('Like')
  assert.equal(await button('Liked').getAttribute('aria-pressed'), 'true')
  await page.getByText('Month', { exact: true }).click()
  assert.ok(await page.getByRole('radio', {name: 'Month'}).isChecked())
  const toggle = page.getByRole('switch')
  await toggle.click()
  assert.equal(await toggle.getAttribute('aria-checked'), 'false')
  const slider = page.getByRole('slider', {name: 'Brightness'})
  await slider.press('End')
  assert.equal(await slider.inputValue(), '100')
  assert.equal(await tile('Slider').locator('output').textContent(), '100%')
  await click('Notes')
  assert.equal(await button('Notes').getAttribute('aria-pressed'), 'true')
  await click('Play loop')
  await click('Next loop')
  await tile('Player').getByText('Low tide').waitFor()
  await click('Stop loop')
  await click('Coast')
  await tile('Navigation').locator('button[aria-current]').filter({ hasText: 'Coast' }).waitFor({ timeout: 3000 })
  await click('Dismiss')
  await click('Show notification')
  await button('Dismiss').waitFor()
  await click('Summer trips')
  await page.getByRole('textbox', {name:'Rename collection'}).fill('My places')
  await click('Save')
  await button('My places').waitFor()
  // Avoid writing to the system clipboard in automated tests.
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    configurable: true, value: { writeText: async text => { window.copied = text } }
  }))
  for (const el of await tiles.all()) {
    const id = await el.getAttribute('data-example')
    const source = await readFile(new URL('../examples/' + id + '.svelte', import.meta.url), 'utf8')
    await el.getByRole('button', { name: /source$/ }).click()
    assert.equal(await page.getByLabel('Svelte source').inputValue(), source)
    await click('Copy code')
    assert.equal(await page.evaluate(() => window.copied), source)
    await page.keyboard.press('Escape')
  }
  await click('White backdrop')
  assert.ok(await page.locator('.canvas').evaluateAll(nodes => nodes.every(node =>
    getComputedStyle(node).backgroundImage === 'none' && getComputedStyle(node).backgroundColor === 'rgb(255, 255, 255)')))
  await click('White backdrop')
  await click('Controls')
  assert.equal(await tiles.count(), 4)
  await click('All')
  assert.equal(await tiles.count(), 9)
  await page.setViewportSize({ width: 375, height: 810 })
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  await page.setViewportSize({ width: 1280, height: 720 })
  console.log('Nine interactive examples, exact copyable source, filters, white backdrops and mobile width passed')
}
