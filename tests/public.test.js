import { test } from 'node:test'
import assert from 'node:assert/strict'
import { glass, motion, createMaterial } from '../library/dist/index.js'

test('the public factories work on a server with no DOM', () => {
  for (const material of ['clear', 'tinted', 'frosted']) {
    assert.equal(typeof glass({ material }), 'function')
  }
  assert.equal(typeof motion(), 'function')
  const panel = createMaterial({ radius: 18, material: 'tinted' })
  assert.equal(typeof panel({ blur: 3 }), 'function')
})

test('reject invalid options before mounting', () => {
  for (const config of [{ ior: 0.99 }, { radius: -1 }, { thickness: Infinity },
    { blur: NaN }, { material: 'other' }, { saturation: -1 },
    { dispersion: -0.01 }, { dispersion: 1.01 }, { dispersion: NaN }]) {
    assert.throws(() => glass(config), RangeError)
  }
  assert.throws(() => motion({ lift: -1 }), RangeError)
})
