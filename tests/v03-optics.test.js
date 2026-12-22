import test from 'node:test'
import assert from 'node:assert/strict'
import { buildMap } from '../library/dist/optics.js'

function profile(width, height, radius, thickness) {
  const { w, h, pixels, scale } = buildMap(width, height, radius, 1.46, thickness)
  return Array.from({ length: Math.ceil(h / 2) }, (_, y) => {
    const green = row => pixels[4 * (row * w + Math.floor(w / 2)) + 1]
    assert.equal(green(y) + green(h - y - 1), 256)
    return (green(y) - 128) * scale / 255
  })
}

test('the smoothing mask tracks displaced pixels and leaves the core clear', () => {
  for (const [width, height] of [[45, 45], [244, 50], [320, 180], [1224, 228]]) {
    const { w, h, pixels } = buildMap(width, height, 24, 1.46, 28)
    const mask = (x, y) => pixels[4 * (y * w + x) + 2]
    const mid = Math.floor(w / 2)
    assert.equal(mask(mid, 0), 255)
    assert.equal(mask(mid, Math.floor(h / 2)), 0)
    for (let y = 0; y < h / 2; y++) {
      assert.equal(mask(mid, y), mask(mid, h - 1 - y))
      if (y) assert.ok(mask(mid, y) <= mask(mid, y - 1))
    }
  }
  const { pixels } = buildMap(320, 180, 24, 1 + Number.EPSILON, 28)
  assert.ok(pixels.every((byte, i) => i % 4 !== 2 || byte === 0))
})

test('adjacent rows still sample distinct positions on thick and compact lenses', () => {
  for (const [w, h, t] of [[320, 180, 28], [320, 180, 80], [160, 40, 28], [54, 54, 36]]) {
    const offsets = profile(w, h, 24, t)
    for (let i = 1; i < offsets.length; i++) {
      const spacing = 1 + offsets[i] - offsets[i - 1]
      assert.ok(spacing > 0.25 && spacing <= 1.001, `${w}x${h} row ${i}: ${spacing}`)
    }
  }
})

test('a clear panel bends lines across a broad shoulder without moving the center', () => {
  const offsets = profile(320, 180, 24, 24)
  assert.ok(offsets[12] > 1)
  assert.equal(offsets.at(-1), 0)
})

test('compact lenses roll off without plateaus reaching the center', () => {
  for (const [width, height, radius] of [[45, 45, 22.5], [160, 40, 20], [128, 12, 6], [1024, 128, 24]]) {
    const offsets = profile(width, height, radius, 36)
    assert.ok(offsets[0] > 0 && offsets[0] <= height / 5)
    assert.equal(offsets.at(-1), 0)
    for (let i = 1; i < offsets.length; i++) {
      const step = offsets[i - 1] - offsets[i]
      assert.ok(step >= 0 && step <= 1.5 * Math.max(1, width / 512))
    }
  }
})

test('tight corners do not pull samples past the center of curvature', () => {
  for (const radius of [3, 8, 12]) {
    const { scale } = buildMap(240, 140, radius, 1.46, 28)
    assert.ok(scale / 2 <= radius)
  }
})

test('a high-index bevel keeps bending across the shoulder rather than clipping flat', () => {
  const { pixels, w } = buildMap(360, 180, 52, 1.85, 36)
  const top = y => pixels[4 * (y * w + w / 2) + 1]
  assert.ok(top(0) > top(3) && top(3) > top(9))
})

test('zero thickness and unit index leave every sample neutral', () => {
  for (const [ior, thickness] of [[1.85, 0], [1, 28]]) {
    const { scale, pixels } = buildMap(117, 53, 26, ior, thickness)
    assert.equal(scale, 0)
    assert.ok(pixels.every((byte, i) => byte === [128, 128, 0, 255][i % 4]))
  }
})

test('the clear profile survives downsampling with a neutral middle and bounded coverage', () => {
  for (const width of [320, 960, 1920]) {
    const offsets = profile(width, 240, 24, 28)
    const pitch = width / Math.min(width, 512)
    const coverage = offsets.filter(value => value > 2).length * pitch
    assert.ok(coverage >= 10 && coverage <= 20)
    assert.ok(offsets[0] >= 8 && offsets[0] <= 15)
    assert.ok(offsets.slice(Math.ceil(24 / pitch)).every(value => value === 0))
  }
})
