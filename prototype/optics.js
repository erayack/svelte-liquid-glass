// A circular bevel joins the flat center tangentially. Evaluate the normal
// of the rounded rectangle and trace a perpendicular ray through that bevel.
export function buildMap(width, height, radius, ior, thickness) {
  const density = Math.min(1, 512 / Math.max(width, height))
  const w = Math.max(1, Math.round(width * density))
  const h = Math.max(1, Math.round(height * density))
  const pixels = new Uint8ClampedArray(4 * w * h)
  const r = Math.min(radius, width / 2, height / 2)
  const rim = Math.min(thickness, 12, r || 12, width / 2, height / 2)
  // Limit the offset so very small surfaces can't sample past the center.
  let range = 0
  for (let j = 0; j < 32; j++) {
    const angle = (j + 1) * Math.PI / 64
    const z = thickness - rim + rim * Math.cos(j * Math.PI / 64)
    range = Math.max(range, z * Math.tan(angle - Math.asin(Math.sin(angle) / ior)))
  }
  const limit = Math.min(range, width / 4, height / 4)
  function trace(depth) {
    if (!limit || ior === 1 || depth >= rim) return 0
    const sine = 1 - depth / rim
    const bend = Math.asin(sine) - Math.asin(sine / ior)
    const heightAtRay = thickness - rim * (1 - Math.sqrt(1 - sine * sine))
    return 127.5 * Math.min(1, heightAtRay * Math.tan(bend) / limit)
  }
  for (let y = 0; y < h; y++) {
    const py = (y + 0.5) * height / h - height / 2
    const dy = Math.abs(py) - height / 2 + r
    for (let x = 0; x < w; x++) {
      const px = (x + 0.5) * width / w - width / 2
      const dx = Math.abs(px) - width / 2 + r
      const corner = Math.hypot(Math.max(dx, 0), Math.max(dy, 0))
      const depth = r - corner - Math.min(Math.max(dx, dy), 0)
      const i = 4 * (y * w + x)
      pixels[i] = pixels[i + 1] = 128
      pixels[i + 3] = 255
      if (depth >= rim || depth < -0.5 * Math.hypot(width / w, height / h)) continue
      const nx = corner ? Math.max(0, dx) / corner : dx === dy ? 0.5 : Number(dx > dy)
      const ny = corner ? Math.max(0, dy) / corner : dx === dy ? 0.5 : Number(dy > dx)
      const span = 0.5 * (nx * width / w + ny * height / h)
      const lo = Math.max(0, depth - span), hi = depth + span
      if (hi <= 0) continue
      if (depth < span && dx > 0 && dy > 0) {
        let u = 0, v = 0, hits = 0
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
          const sx = Math.max(0, dx + a * width / (3 * w))
          const sy = Math.max(0, dy + b * height / (3 * h))
          const length = Math.sqrt(sx * sx + sy * sy)
          if (length > r || !length) continue
          const weight = trace(r - length) / length
          u += sx * weight
          v += sy * weight
          hits++
        }
        if (hits) {
          pixels[i] -= Math.sign(px) * u / hits
          pixels[i + 1] -= Math.sign(py) * v / hits
          continue
        }
      }
      const mid = (lo + hi) / 2, step = (hi - lo) / Math.sqrt(12)
      const shift = (trace(mid - step) + trace(mid + step)) / 2
      pixels[i] -= Math.sign(px) * nx * shift
      pixels[i + 1] -= Math.sign(py) * ny * shift
    }
  }
  return { w, h, pixels, scale: 2 * limit }
}
