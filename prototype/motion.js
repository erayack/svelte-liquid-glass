/** @returns {import('svelte/attachments').Attachment<HTMLElement>} */
export function motion(options = {}) {
  const { lift = 6, press = 2 } = options
  return node => {
    const win = node.ownerDocument.defaultView
    const media = win.matchMedia('(prefers-reduced-motion: reduce)')
    const style = node.style
    const saved = style.translate
    const priority = style.getPropertyPriority('translate')
    let y = 0, velocity = 0, target = 0, last, frame = null

    function advance(now) {
      const dt = Math.min(now - last, 32) / 1000
      last = now
      // Exact critically damped spring over a constant-target interval.
      const offset = y - target
      const drift = (velocity + 32 * offset) * dt
      const decay = Math.exp(-32 * dt)
      y = target + (offset + drift) * decay
      velocity = (velocity - 32 * drift) * decay
    }

    function tick(now) {
      advance(Math.max(last, now))
      if (Math.abs(target - y) < 0.01 && Math.abs(velocity) < 0.2) {
        y = target
        velocity = 0
        frame = null
      } else frame = win.requestAnimationFrame(tick)
      if (y) style.translate = `0px ${y}px`
      else style.setProperty('translate', saved, priority)
    }

    function change(event) {
      if (media.matches) return
      if (frame !== null) advance(Math.max(last, win.performance.now()))
      target = targets[event.type]
      if (frame === null && target !== y) {
        last = win.performance.now()
        frame = win.requestAnimationFrame(tick)
      }
    }

    function reset() {
      if (frame !== null) win.cancelAnimationFrame(frame)
      frame = null
      y = velocity = target = 0
      style.setProperty('translate', saved, priority)
    }

    const targets = { pointerenter: -lift, pointerdown: press, pointerup: -lift, pointerleave: 0, pointercancel: 0 }
    for (const type in targets) node.addEventListener(type, change)
    media.addEventListener('change', reset)
    return () => {
      reset()
      media.removeEventListener('change', reset)
      for (const type in targets) node.removeEventListener(type, change)
    }
  }
}
