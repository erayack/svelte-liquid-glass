// A stylized bevel joins the flat center tangentially. Trace a perpendicular
// ray using the rounded rectangle's inward normal and eased incidence.
export function buildMap(width: number, height: number, radius: number, ior: number, thickness: number) {
  const density = Math.min(1, 512 / Math.max(width, height))
  const w = Math.max(1, Math.round(width * density))
  const h = Math.max(1, Math.round(height * density))
  const pixels = new Uint8ClampedArray(4 * w * h)
  // Fill neutral RGBA in native byte order.
  new Uint32Array(pixels.buffer).fill(new Uint32Array(new Uint8Array([128, 128, 0, 255]).buffer)[0])
  const short = Math.min(width, height)
  const r = Math.min(radius, short / 2)
  // Preserve a flat inner third. Beyond 14px, split additional thickness
  // between widening the shoulder and increasing optical depth.
  thickness = Math.min(thickness, short / 2)
  const rim = Math.min(thickness, 7 + thickness / 2, 24, r || 24, short / 3)
  if (ior <= 1 || !rim) return { w, h, pixels, scale: 0 }
  // At cosine c, height is thickness * (1 + 2c) / 3. The slope
  // denominator grows by at least (1 + 2c) relative to grazing
  // incidence since n² >= 2 sqrt(n² - 1). The outer ray bounds travel.
  const inverseIndex = 1 / ior
  const grazing = Math.sqrt(1 - inverseIndex ** 2)
  const range = thickness / 3 * grazing / inverseIndex
  // Leave room for adjacent samples even when the control is small.
  const limit = Math.min(range, rim * 0.46)
  function trace(depth: number) {
    if (depth >= rim) return 0
    const u = depth / rim
    const sine = 1 - u * u * (3 - 2 * u)
    const cosine = Math.sqrt(1 - sine * sine)
    const normal = Math.sqrt(1 - (sine * inverseIndex) ** 2)
    // Rationalized tan(incident - transmitted) / tan(grazing bend).
    const slope = sine * grazing * inverseIndex / (cosine + normal * inverseIndex)
    return Math.min(127, 127.5 * (1 + 2 * cosine) * slope)
  }
  const tw = width / w, th = height / h
  const reach = Math.hypot(tw, th) / 2
  const a = 0.5 - 1 / Math.sqrt(12), b = 1 - a
  function paint(i: number, x: number, y: number, red: number, green: number, center: number) {
    const right = i + 4 * (w - 1 - 2 * x)
    const down = 4 * w * (h - 1 - 2 * y)
    // A smooth mask for rim reconstruction, fading to zero at the center.
    // Crossfade the first two displaced samples into the unmodified core.
    const mask = limit * Math.sqrt(red * red + green * green)
    pixels[i + 2] = pixels[right + 2] = pixels[i + down + 2] = pixels[right + down + 2] = mask
    pixels[i] = pixels[i + down] = center + red
    pixels[right] = pixels[right + down] = center - red
    pixels[i + 1] = pixels[right + 1] = center + green
    pixels[i + down + 1] = pixels[right + down + 1] = center - green
  }
  const horizontal: number[] = []
  for (let y = 0; y < h / 2; y++) {
    const topDepth = (y + 0.5) * th
    const dy = r - topDepth
    let verticalShift: number | undefined
    for (let x = 0; x < w / 2; x++) {
      const leftDepth = (x + 0.5) * tw
      const dx = r - leftDepth
      const i = 4 * (y * w + x)
      // A side-wall normal persists down its column to the midline.
      if (horizontal[x] !== undefined || verticalShift !== undefined) {
        paint(i, x, y, horizontal[x] ?? 0, verticalShift ?? 0, 128)
        continue
      }
      // The remaining half-row only gets farther from the rim.
      const corner = dx > 0 && dy > 0
      const distance = corner ? Math.sqrt(dx * dx + dy * dy) : 0
      // Avoid cancellation at the first straight texel, whose lower bound is zero.
      const depth = corner ? r - distance : Math.min(leftDepth, topDepth)
      if (depth >= rim + reach) break
      if (depth < -reach) continue
      const nx = corner ? dx / distance : dx === dy ? 0.5 : Number(dx > dy)
      const ny = corner ? dy / distance : dx === dy ? 0.5 : Number(dy > dx)
      const span = 0.5 * (nx * tw + ny * th)
      const lo = Math.max(0, depth - span), hi = depth + span
      if (hi <= 0 || lo >= rim) continue
      // Clip the normal interval at the visible arc, not the full texel.
      // Extend the first valid sample through any partially covered pixel.
      // Integrate along the normal with two Gauss nodes. Match
      // projected box variance on diagonals and clip straight faces
      // to the fillet. Only diagonal rays use the exact SVG midpoint:
      // preserve neutral byte 128 and mirrored axial offsets.
      const end = nx && ny ? hi : Math.min(hi, rim)
      const mid = (lo + end) / 2
      const step = (nx && ny ? Math.sqrt((nx * tw) ** 2 + (ny * th) ** 2) : end - lo) / Math.sqrt(12)
      const shift = (end - lo) / (hi - lo) * (lo === 0
        ? a * trace(end * a * a) + b * trace(end * b * b)
        : (trace(mid - step) + trace(mid + step)) / 2)
      const red = 2 * x + 1 === w ? 0 : nx * shift
      const green = 2 * y + 1 === h ? 0 : ny * shift
      if (!ny) horizontal[x] = red
      if (!nx) verticalShift = green
      paint(i, x, y, red, green, nx && ny ? 127.5 : 128)
    }
  }
  return { w, h, pixels, scale: 2 * limit }
}
