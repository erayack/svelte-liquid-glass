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
  const limit = Math.min(thickness, width / 4, height / 4)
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
      const nx = corner ? Math.max(0, dx) / corner : Number(dx >= dy)
      const ny = corner ? Math.max(0, dy) / corner : Number(dy > dx)
      const sine = 1 - Math.max(depth, (depth + 0.5 * (nx * width / w + ny * height / h)) / 2) / rim
      const bend = Math.asin(sine) - Math.asin(sine / ior)
      const heightAtRay = thickness - rim * (1 - Math.sqrt(1 - sine * sine))
      const shift = 127 * Math.min(1, heightAtRay * Math.tan(bend) / limit)
      pixels[i] -= Math.sign(px) * nx * shift
      pixels[i + 1] -= Math.sign(py) * ny * shift
    }
  }
  return { w, h, pixels, scale: 2 * limit }
}
