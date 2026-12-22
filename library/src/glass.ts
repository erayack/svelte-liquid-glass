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

export interface GlareOptions {
  /** Rim opacity from 0 (off) to 1. Default: 0.76. */
  intensity?: number
}

/**
 * Add alongside glass() on a button or container that accepts a decorative span.
 * Glass provides the containing block and stacking context. During hover the
 * last child is an inert rim; avoid structural selectors targeting that child.
 * With motion(), attach glare to the fixed host and glass to the direct
 * data-motion-surface child. The rim travels with that child.
 * Touch, reduced motion, reduced transparency and forced colors leave it off.
 */
export function glare({ intensity = 0.76 }: GlareOptions = {}): Attachment<HTMLElement> {
  if (!Number.isFinite(intensity) || intensity < 0 || intensity > 1) throw new RangeError('Invalid glare intensity')
  return node => {
    const view = node.ownerDocument.defaultView
    if (!intensity || !view?.ResizeObserver) return
    const win = view
    let surface = node
    let disabled: MediaQueryList | undefined
    let supported: boolean | undefined
    let rim: HTMLSpanElement | undefined
    let frame: number | undefined
    // A pending or mounted rim owns an input origin, even before sizing.
    let origin: DOMRect | undefined
    let size: DOMRectReadOnly | undefined
    // Set on the first pointer event, before any geometry callbacks run.
    let pointerX: number, pointerY: number
    let outside: boolean, scroll: number
    let observer: ResizeObserver | undefined
    let motionObserver: MutationObserver | undefined
    let translate: string
    let active: AbortController | undefined

    function hide() {
      active?.abort()
      active = undefined
      unmount()
    }
    function unmount() {
      surface = node
      if (!origin) return
      origin = undefined
      if (frame !== undefined) win.cancelAnimationFrame(frame)
      frame = undefined
      observer?.disconnect()
      motionObserver?.disconnect()
      rim?.remove()
      size = undefined
    }
    function draw() {
      frame = undefined
      if (!rim) {
        rim = node.ownerDocument.createElement('span')
        rim.inert = true
        rim.ariaHidden = 'true'
        // Keep the same angular integral as a linear rise from 80% at
        // ±25° to a point source. For the 8° cap, 21 × .8 + 29 × α = 45,
        // giving α ≈ 248/255 (f8). Sample the outer cosine-squared
        // falloff halfway from the shoulder to grazing incidence:
        // cos²(57.5°) ≈ 74/255 (4a).
        rim.style.cssText = 'all:initial;position:absolute!important;inset:0!important;' +
          'pointer-events:none!important;border-radius:inherit;z-index:-1!important;' +
          'box-shadow:inset 0 0 3px 2px white;' +
          'mask-image:conic-gradient(from var(--sgl-angle),' +
          '#0000 90deg,#0000004a,#000c 155deg,#000000f8 176deg 184deg,' +
          '#000c 205deg,#0000004a,#0000 270deg)'
      }
      if (!rim.parentNode) {
        // A recycled rim may still carry the last hover's intensity.
        rim.style.opacity = '0'
        surface.append(rim)
        observer ??= new win.ResizeObserver(([entry]) => {
          // Validate the containing block after layout. This also catches
          // a label replacement that detached the rim without pointerleave.
          if (!origin || rim?.offsetParent !== surface) return hide()
          const resized = !!size
          size = entry.contentRect
          if (resized) return reproject()
          readScroll()
          paint(origin)
        })
        observer.observe(rim)
        // A spring can keep moving the face after pointermove has stopped.
        // Watch only the active face, never the rim's own style writes.
        translate = surface.style.translate
        motionObserver ??= new win.MutationObserver(() => {
          // An equally sized ancestor can take over without a resize.
          if (rim?.offsetParent !== surface) return hide()
          if (translate === surface.style.translate) return
          translate = surface.style.translate
          if (frame === undefined) paint()
        })
        motionObserver.observe(surface, { attributeFilter: ['style'] })
      }
      paint()
    }
    // A resize notification may run with another input frame pending.
    // Only the frame callback can consume that handle.
    function paint(first?: DOMRect) {
      if (!size || !rim) return
      const rect = rim.getBoundingClientRect()
      if (!rect.width || !rect.height) return hide()
      if (first) {
        // Project the padding box back to the input-time origin. Layout
        // can move the surface before the first size notification.
        const face = surface.getBoundingClientRect()
        rect.x += first.x - face.x
        rect.y += first.y - face.y
      }
      const x = (pointerX - rect.x) / rect.width - 0.5
      const y = (pointerY - rect.y) / rect.height - 0.5
      // The CSS gradient starts at 12 o'clock and peaks half a turn later.
      const angle = Math.atan2(-x * size.width, y * size.height)
      // Ease both ends of the fade so a center crossing can reverse the
      // direction without flashing a bright segment on the opposite edge.
      const distance = outside || scroll ? 0 : Math.min(1, 4 * Math.hypot(x, y))
      rim.style.opacity = String(intensity * distance * distance * (3 - 2 * distance))
      rim.style.setProperty('--sgl-angle', angle + 'rad')
    }
    // Follow slots to include shadow scroll containers. Capture only on
    // the document and shadow roots, not on every intermediate element.
    function watchScroll(current: Node | null, signal: AbortSignal) {
      const path = new Set<EventTarget | null>()
      function onScroll(event: Event) {
        if (path.has(event.target)) reproject()
      }
      while (current && !path.has(current)) {
        path.add(current)
        if (current instanceof win.Element) {
          current = current.assignedSlot ?? current.parentNode
        } else {
          current.addEventListener('scroll', onScroll, { capture: true, signal })
          current = current instanceof win.ShadowRoot ? current.host : null
        }
      }
    }
    // An absolute rim scrolls with the content. Check at first sizing
    // and on layout changes; translating back would extend the scroll range.
    function readScroll() {
      scroll = surface.scrollLeft || surface.scrollTop
    }
    // Retain input-time geometry until the rim exists. Subsequent pointer
    // bursts only need the latest coordinates and one measurement per frame.
    function reproject(event?: PointerEvent) {
      if (event?.pointerType === 'touch') return hide()
      // In boolean context, no-preference and none are false.
      disabled ??= win.matchMedia('(prefers-reduced-motion), (prefers-reduced-transparency), (forced-colors)')
      if (!origin) {
        if (disabled.matches) return
        supported ??= win.CSS?.supports('mask-image:conic-gradient(#000,#0000)')
        if (!supported) return
      }
      if (event) {
        pointerX = event.clientX
        pointerY = event.clientY
      }
      outside = false
      const needsFrame = !!event || !size
      // Capture requires a pressed button, but a shadow host can hide
      // which descendant owns it. Hit-test all drags in our own root.
      if (!event || event.buttons) {
        const root = node.getRootNode() as Document | ShadowRoot
        const hit = root.elementFromPoint?.(pointerX, pointerY) ?? null
        // A slotted target receives our pointer events but isn't a DOM
        // descendant. If it is still the native hit, it hasn't left.
        outside = hit !== event?.target && !node.contains(hit)
        // A stationary drag can scroll back inside without pointerenter.
        // Drop the rim but keep the scroll path until native leave.
        if (outside && needsFrame) return unmount()
      }
      if (!origin) {
        // The face can change while a captured pointer is outside.
        hide()
        surface = node.querySelector<HTMLElement>(':scope > [data-motion-surface]') ?? node
        if (!surface.matches('button,a,div,span,section,article,aside,main,header,footer,nav,figure,li,label,form')) return
        active = new win.AbortController()
        const { signal } = active
        win.addEventListener('blur', hide, { signal })
        disabled.addEventListener('change', hide, { signal })
        watchScroll(surface, signal)
      }
      if (!size) origin = surface.getBoundingClientRect()
      else if (!event) readScroll()
      if (frame !== undefined) return
      if (needsFrame) frame = win.requestAnimationFrame(draw)
      else paint()
    }

    node.addEventListener('pointerenter', reproject)
    node.addEventListener('pointermove', reproject)
    node.addEventListener('pointerleave', hide)
    node.addEventListener('pointercancel', hide)
    return () => {
      hide()
      node.removeEventListener('pointerenter', reproject)
      node.removeEventListener('pointermove', reproject)
      node.removeEventListener('pointerleave', hide)
      node.removeEventListener('pointercancel', hide)
    }
  }
}
