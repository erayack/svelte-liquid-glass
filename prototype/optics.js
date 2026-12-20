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
    const cosine = Math.sqrt(1 - sine * sine)
    const transmitted = sine / ior
    const normal = Math.sqrt(1 - transmitted * transmitted)
    // tan(incident - transmitted) from the two unit directions.
    const slope = (sine * normal - cosine * transmitted) / (cosine * normal + sine * transmitted)
    const heightAtRay = thickness - rim * (1 - cosine)
    return 127.5 * Math.min(1, heightAtRay * slope / limit)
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
        const swap = dx < dy
        const X = swap ? dy : dx, Y = swap ? dx : dy
        const W = swap ? height / h : width / w, H = swap ? width / w : height / h
        const left = X - W / 2
        const top = Y - H / 2
        const extent = Math.min(H, Math.sqrt(Math.max(0, r * r - Math.max(0, left) ** 2)) - top)
        for (let a = 0; a < 3; a++) {
          const sy = Math.max(0, top + (a + 0.5) * extent / 3)
          if (sy >= r) continue
          const size = Math.min(W, Math.sqrt(r * r - sy * sy) - left)
          if (size <= 0) continue
          for (const t of [0.5 - 1 / Math.sqrt(12), 0.5 + 1 / Math.sqrt(12)]) {
            const sx = Math.max(0, left + size * (1 - t * t))
            const length = Math.sqrt(sx * sx + sy * sy)
            if (!length) continue
            const weight = t * size * trace(Math.max(0, r - length)) / length
            u += (swap ? sy : sx) * weight
            v += (swap ? sx : sy) * weight
            hits += t * size
          }
        }
        if (hits) {
          pixels[i] = 127.5 - Math.sign(px) * u / hits
          pixels[i + 1] = 127.5 - Math.sign(py) * v / hits
          continue
        }
      }
      const mid = (lo + hi) / 2, step = (nx && ny ? Math.hypot(nx * width / w, ny * height / h) : hi - lo) / Math.sqrt(12)
      const a = 0.5 - 1 / Math.sqrt(12), b = 1 - a
      const shift = lo === 0
        ? a * trace(hi * a * a) + b * trace(hi * b * b)
        : (trace(mid - step) + trace(mid + step)) / 2
      pixels[i] = (nx && ny ? 127.5 : 128) - Math.sign(px) * nx * shift
      pixels[i + 1] = (nx && ny ? 127.5 : 128) - Math.sign(py) * ny * shift
    }
  }
  return { w, h, pixels, scale: 2 * limit }
}
