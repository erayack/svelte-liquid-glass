// A circular bevel joins the flat center tangentially. Evaluate the normal
// of the rounded rectangle and trace a perpendicular ray through that bevel.
export function buildMap(width: number, height: number, radius: number, ior: number, thickness: number) {
  const density = Math.min(1, 512 / Math.max(width, height))
  const w = Math.max(1, Math.round(width * density))
  const h = Math.max(1, Math.round(height * density))
  const pixels = new Uint8ClampedArray(4 * w * h)
  // Fill neutral RGBA in native byte order.
  new Uint32Array(pixels.buffer).fill(new Uint32Array(new Uint8Array([128, 128, 0, 255]).buffer)[0])
  const r = Math.min(radius, width / 2, height / 2)
  const rim = Math.min(thickness, 12, r || 12, width / 2, height / 2)
  // Over each incidence interval height falls and bend grows. Opposite
  // endpoints bound their product; also cap travel on small surfaces.
  const inverseIndex = 1 / ior
  let range = 0
  const slices = 128
  for (let j = 0; j < slices && ior > 1 && rim > 0; j++) {
    const cosine = j / slices
    const z = thickness - rim + rim * (j + 1) / slices
    range = Math.max(range, z * slope(Math.sqrt(1 - cosine * cosine), cosine))
  }
  const limit = Math.min(range, width / 4, height / 4)
  function slope(sine: number, cosine: number) {
    const transmitted = sine * inverseIndex
    const normal = Math.sqrt(1 - transmitted * transmitted)
    // tan(incident - transmitted) from the two unit directions.
    return sine * (normal - cosine * inverseIndex) / (cosine * normal + sine * transmitted)
  }
  function trace(depth: number) {
    if (!limit || depth >= rim) return 0
    const sine = 1 - depth / rim
    const cosine = Math.sqrt(1 - sine * sine)
    const heightAtRay = thickness - rim * (1 - cosine)
    return 127.5 * Math.min(1, heightAtRay * slope(sine, cosine) / limit)
  }
  if (!limit) return { w, h, pixels, scale: 0 }
  const tw = width / w, th = height / h
  const reach = Math.hypot(tw, th) / 2
  const a = 0.5 - 1 / Math.sqrt(12), b = 1 - a
  const nodes = [a, b]
  function paint(i: number, x: number, y: number, red: number, green: number, center: number) {
    const right = i + 4 * (w - 1 - 2 * x)
    const down = 4 * w * (h - 1 - 2 * y)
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
      // Partial coverage: clip three strips against the arc along the
      // dominant normal axis. Squared distance from the edge resolves
      // the vertical tangent; t * size is proportional to the Jacobian.
      if (depth < span && corner) {
        let u = 0, v = 0, hits = 0
        const swap = dx < dy
        const X = swap ? dy : dx, Y = swap ? dx : dy
        const W = swap ? th : tw, H = swap ? tw : th
        const left = X - W / 2
        const top = Y - H / 2
        const extent = Math.min(H, Math.sqrt(Math.max(0, r * r - Math.max(0, left) ** 2)) - top)
        for (let a = 0; a < 3; a++) {
          const sy = Math.max(0, top + (a + 0.5) * extent / 3)
          if (sy >= r) continue
          const size = Math.min(W, Math.sqrt(r * r - sy * sy) - left)
          if (size <= 0) continue
          for (const t of nodes) {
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
          paint(i, x, y, u / hits, v / hits, 127.5)
          continue
        }
      }
      // Else integrate along the normal with two Gauss nodes. Match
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
