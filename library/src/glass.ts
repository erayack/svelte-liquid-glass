import type { Attachment } from 'svelte/attachments'
import { buildMap } from './optics.js'

export type Material = 'clear' | 'frosted' | 'tinted'
export interface GlassOptions {
  /** Defaults to clear. Individual options override the preset. */
  material?: Material
  /** Corner radius in CSS pixels. Default: 24. */
  radius?: number
  /** Refractive index, at least 1. Default: 1.46. */
  ior?: number
  /** Optical thickness in CSS pixels. Default: 28 for clear, 14 otherwise. */
  thickness?: number
  /** Non-negative blur in CSS pixels. Clear defaults to 0.6 (5 on CSS fallback). Use 0 for a sharp, unsmoothed lens. */
  blur?: number
  /** Non-negative color multiplier. Default: 1.3. */
  saturation?: number
  /** Fractional red/blue displacement offset, 0–1. Default: 0 (single-pass refraction). */
  dispersion?: number
  /** CSS background color, including alpha. */
  tint?: string
}

const materials = {
  clear: { blur: 0.6, tint: 'rgb(255 255 255 / 10%)' },
  frosted: { blur: 12, tint: 'rgb(244 249 255 / 31%)' },
  tinted: { blur: 6, tint: 'rgb(19 28 53 / 52%)' }
}

interface Filter {
  id: string
  refs: number
  release(): void
}

// Sharing is scoped to a document or shadow root. Only live maps are retained.
const roots = new WeakMap<Node, Map<string, Filter>>()
let nextId = 0

function acquire(node: HTMLElement, width: number, height: number, radius: number, ior: number, thickness: number, dispersion: number, smooth: boolean) {
  const doc = node.ownerDocument
  const root = node.getRootNode() as Document | ShadowRoot
  const pool = roots.get(root) ?? new Map<string, Filter>()
  roots.set(root, pool)
  const key = [width, height, radius, ior, thickness, dispersion, smooth].join(':')
  let entry = pool.get(key)
  if (!entry) {
    const canvas = doc.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const { w, h, pixels, scale } = buildMap(width, height, radius, ior, thickness)
    canvas.width = w
    canvas.height = h
    ctx.putImageData(new ImageData(pixels, w, h), 0, 0)
    function svg(tag: keyof SVGElementTagNameMap, attributes: Record<string, string | number>) {
      const el = doc.createElementNS('http://www.w3.org/2000/svg', tag)
      for (const name of Object.keys(attributes)) el.setAttribute(name, String(attributes[name]))
      return el
    }
    let id: string
    do { id = 'sgl-map-' + ++nextId } while (root.getElementById(id))
    const container = svg('svg', { width: 0, height: 0, 'aria-hidden': 'true' })
    container.style.position = 'absolute'
    const bounds = { x: 0, y: 0, width, height }
    const filter = svg('filter', { id, ...bounds, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })
    filter.append(svg('feImage', { ...bounds, href: canvas.toDataURL(), preserveAspectRatio: 'none', result: 'map' }))
    const displace = (factor: number) => svg('feDisplacementMap', {
      in: 'SourceGraphic', in2: 'map', xChannelSelector: 'R', yChannelSelector: 'G', scale: scale * factor
    })
    if (!dispersion) {
      filter.append(displace(1))
    } else {
      // Sample the same lens at three strengths, preserving the green channel's geometry.
      const channels = ['red', 'green', 'blue']
      channels.forEach((result, i) => {
        const r = Number(i === 0), g = Number(i === 1), b = Number(i === 2)
        filter.append(displace(1 + (i - 1) * dispersion), svg('feColorMatrix', {
          result, values: `${r} 0 0 0 0  0 ${g} 0 0 0  0 0 ${b} 0 0  0 0 0 1 0`
        }))
      })
      // Lighten takes the maximum per channel, recombining the disjoint samples.
      filter.append(
        svg('feBlend', { mode: 'lighten', in: 'red', in2: 'green', result: 'rg' }),
        svg('feBlend', { mode: 'lighten', in: 'rg', in2: 'blue' })
      )
    }
    // Keep the center unfiltered. Only the displaced rim needs smoothing.
    if (smooth) {
      filter.append(
        svg('feGaussianBlur', { stdDeviation: 0.85, result: 'soft' }),
        svg('feColorMatrix', { in: 'map', result: 'core', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 -1 0 1' }),
        svg('feComposite', { in: 'SourceGraphic', in2: 'core', operator: 'in' }),
        svg('feComposite', { in2: 'soft' })
      )
    }
    container.append(filter)
    const host = 'body' in root ? root.body : root
    host.append(container)
    entry = {
      id, refs: 0,
      release() {
        if (!--this.refs) {
          container.remove()
          pool.delete(key)
        }
      }
    }
    pool.set(key, entry)
  }
  entry.refs++
  return entry
}

/** Create a reusable attachment factory without mounting anything on the server. */
export function createMaterial(defaults: GlassOptions) {
  const preset = { ...defaults }
  return (overrides?: GlassOptions) => glass({ ...preset, ...overrides })
}

/** Apply a material to an existing HTML element. Never wraps or copies its children. */
export function glass(options: GlassOptions = {}): Attachment<HTMLElement> {
  const { material = 'clear', radius = 24, ior = 1.46, thickness = material === 'clear' ? 28 : 14, saturation = 1.3, dispersion = 0 } = options
  if (!Object.hasOwn(materials, material)) throw new RangeError('Unknown glass material')
  const { blur = materials[material].blur, tint = materials[material].tint } = options
  if (![radius, ior, thickness, blur, saturation, dispersion].every(Number.isFinite) ||
      ior < 1 || dispersion < 0 || dispersion > 1 || Math.min(radius, thickness, blur, saturation) < 0) throw new RangeError('Invalid optical parameters')
  // Subpixel CSS blur can snap to zero at low resolution. Smooth the rim
  // in that range, but respect an explicit zero and the RGB split.
  const smooth = !dispersion && blur > 0 && blur < 0.8
  const fallbackBlur = options.blur ?? Math.max(5, blur)
  return node => {
    const win = node.ownerDocument.defaultView
    if (!win) return
    const style = node.style
    const saved = new Map<string, [string, string]>()
    function set(name: string, value: string) {
      if (!saved.has(name)) saved.set(name, [style.getPropertyValue(name), style.getPropertyPriority(name)])
      style.setProperty(name, value)
    }
    // Restore independently authored corner radii, including !important, on detach.
    for (const corner of ['top-left', 'top-right', 'bottom-left', 'bottom-right']) {
      set(`border-${corner}-radius`, radius + 'px')
    }
    const property = 'backdropFilter' in style ? 'backdrop-filter' : '-webkit-backdrop-filter'
    const fallback = `blur(${fallbackBlur}px) saturate(${saturation})`
    // URL syntax alone succeeds on engines which don't paint SVG backdrops.
    const enhanced = /Chrome\//.test(win.navigator.userAgent) && win.CSS.supports(property, 'url(#test)') &&
      win.ResizeObserver && thickness > 0 && ior > 1
    const opaque = win.matchMedia('(prefers-reduced-transparency: reduce), (forced-colors: active)')
    let current: Filter | undefined
    let observer: ResizeObserver | undefined
    function refresh() {
      const w = node.offsetWidth, h = node.offsetHeight
      const next = w && h && node.isConnected ? acquire(node, w, h, radius, ior, thickness, dispersion, smooth) : undefined
      set(property, next ? `url("#${next.id}") blur(${blur}px) saturate(${saturation})` : fallback)
      current?.release()
      current = next
    }
    function reset() {
      observer?.disconnect()
      current?.release()
      current = undefined
    }
    function sync() {
      reset()
      const solid = opaque.matches
      set('background-color', solid ? 'Canvas' : tint)
      set('box-shadow', solid ? 'none' : 'inset 0 1px 1px #ffffffb8,inset 0 -1px 2px #ffffff52,inset 0 0 0 1px #ffffff24,0 6px 18px #12203526')
      set(property, solid ? 'none' : fallback)
      if (solid) set('color', 'CanvasText')
      else if (saved.has('color')) style.setProperty('color', ...saved.get('color')!)
      if (!solid && enhanced) {
        observer = new ResizeObserver(refresh)
        observer.observe(node, { box: 'border-box' })
      }
    }
    sync()
    opaque.addEventListener('change', sync)
    return () => {
      opaque.removeEventListener('change', sync)
      reset()
      for (const [name, [value, priority]] of saved) style.setProperty(name, value, priority)
    }
  }
}
