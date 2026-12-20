import { buildMap } from './optics.js'

// Scope both references and lifetimes to the document or shadow root.
const roots = new WeakMap()
let nextId = 0

function acquire(node, width, height, radius, ior, thickness) {
  const root = node.getRootNode()
  const doc = node.ownerDocument
  const pool = roots.get(root) ?? new Map()
  roots.set(root, pool)
  const key = [width, height, radius, ior, thickness].join(':')
  let entry = pool.get(key)
  if (!entry) {
    const canvas = doc.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const { w, h, pixels, scale } = buildMap(width, height, radius, ior, thickness)
    canvas.width = w
    canvas.height = h
    const image = ctx.createImageData(w, h)
    image.data.set(pixels)
    ctx.putImageData(image, 0, 0)
    function svg(tag, attributes) {
      const el = doc.createElementNS('http://www.w3.org/2000/svg', tag)
      for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value)
      return el
    }
    const id = 'sgl-map-' + ++nextId
    const container = svg('svg', {width:0, height:0, 'aria-hidden':'true'})
    container.style.position = 'absolute'
    const bounds = { x:0, y:0, width, height }
    const filter = svg('filter', {id, ...bounds, filterUnits:'userSpaceOnUse', 'color-interpolation-filters':'sRGB'})
    filter.append(
      svg('feImage', {...bounds, href:canvas.toDataURL(), preserveAspectRatio:'none', result:'map'}),
      svg('feDisplacementMap', {in:'SourceGraphic', in2:'map', xChannelSelector:'R', yChannelSelector:'G', scale})
    )
    container.append(filter)
    ;(root.body ?? root).append(container)
    entry = { id, container, refs: 0 }
    pool.set(key, entry)
  }
  entry.refs++
  return {
    id: entry.id,
    release() {
      if (--entry.refs === 0) {
        entry.container.remove()
        pool.delete(key)
      }
    }
  }
}

/** @returns {import('svelte/attachments').Attachment<HTMLElement>} */
export function glass({ radius = 24, ior = 1.46, thickness = 14, blur = 1.2 } = {}) {
  if (![radius, ior, thickness, blur].every(Number.isFinite) ||
      ior < 1 || Math.min(radius, thickness, blur) < 0) throw new RangeError('Invalid optical parameters')
  return node => {
    const win = node.ownerDocument.defaultView
    const style = node.style
    const saved = new Map()
    function set(name, value) {
      if (!saved.has(name)) saved.set(name, [style.getPropertyValue(name), style.getPropertyPriority(name)])
      style.setProperty(name, value)
    }
    set('border-radius', radius + 'px')
    set('box-shadow', 'inset 0 1px 1px #ffffffad,inset 0 -1px 2px #ffffff69,0 5px 16px #12203526')
    set('background-color', 'rgba(255,255,255,.10)')
    const property = win.CSS.supports('backdrop-filter','blur(1px)') ? 'backdrop-filter' : '-webkit-backdrop-filter'
    const fallback = 'blur(5px) saturate(1.3)'
    set(property, fallback)
    // A syntax check alone also succeeds on engines that don't paint URL backdrops.
    const enhanced = /Chrome\//.test(win.navigator.userAgent) && win.CSS.supports(property,'url(#test)')
    let current, observer
    if (enhanced) {
      const refresh = () => {
        const w = node.offsetWidth, h = node.offsetHeight
        const next = w && h ? acquire(node, w, h, radius, ior, thickness) : null
        set(property, next ? `url("#${next.id}") blur(${blur}px) saturate(1.3)` : fallback)
        current?.release()
        current = next
      }
      observer = new win.ResizeObserver(refresh)
      observer.observe(node, {box:'border-box'})
    }
    return () => {
      observer?.disconnect()
      current?.release()
      for (const [name, [value, priority]] of saved) style.setProperty(name, value, priority)
    }
  }
}
