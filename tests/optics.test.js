import test from 'node:test'
import assert from 'node:assert/strict'
import { buildMap } from '../library/dist/optics.js'

test('flat center, mirrored rim, undistorted tangent', () => {
  const {w, h, pixels} = buildMap(120,72,24,1.46,14)
  const at = (x,y) => pixels.slice(4*(y*w+x),4*(y*w+x)+2)
  assert.deepEqual([...at(60,36)], [128,128])
  assert.ok(at(0,36)[0] > 128 && at(w-1,36)[0] < 128)
  assert.equal(at(0,36)[1],128)
  assert.equal(at(60,0)[1] + at(60,h-1)[1],256)
  assert.ok(at(60,0)[1] > at(60,5)[1])
})

test('no refractive contrast at equal indices', () => {
  const {pixels} = buildMap(97,65,14,1,12)
  assert.ok(pixels.every((p,i) => i%4 >= 2 || p === 128))
})

test('allocation and amplitude stay bounded', () => {
  for (const [x,y] of [[1,1],[5000,3000],[1,20000]]) {
    const {w,h,scale} = buildMap(x,y,1e5,1.6,100)
    assert.ok(w >= 1 && h >= 1 && w <= 512 && h <= 512)
    assert.ok(scale <= Math.min(x,y)/2)
  }
})
