/** @returns {import('svelte/attachments').Attachment<HTMLElement>} */
export function motion(options = {}) {
  const { lift = 6, press = 2 } = options
  if (![lift, press].every(n => Number.isFinite(n) && n >= 0 && n <= 1e4)) {
    throw new RangeError('Motion distances must be between 0 and 10000 px')
  }
  return node => {
    const win = node.ownerDocument.defaultView
    const media = win.matchMedia('(prefers-reduced-motion: reduce)')
    const style = node.style
    const saved = style.translate
    const priority = style.getPropertyPriority('translate')
    // Computed components can contain spaces inside calc().
    const base = win.getComputedStyle(node).translate
    const [x, top = '0px', z = ''] = base.split(/ (?![^(]*\))/)
    let y = 0, velocity = 0, target = 0, last, frame = null

    function advance(now) {
      if (now <= last) return
      // Time in spring units (32 rad/s); velocity in px per unit.
      const dt = (now - last) * 0.032
      last = now
      // Exact critically damped spring over a constant-target interval.
      const offset = y - target
      const drift = (velocity + offset) * dt
      const decay = Math.exp(-dt)
      y = target + (offset + drift) * decay
      velocity = (velocity - drift) * decay
    }

    function tick(now) {
      advance(now)
      if (Math.abs(target - y) + Math.abs(velocity) < 0.00001) {
        y = target
        velocity = 0
        frame = null
      } else frame = win.requestAnimationFrame(tick)
      if (!y) style.setProperty('translate', saved, priority)
      else style.setProperty('translate', base === 'none' ? `0px ${y}px` :
        `${x} calc(${top} + ${y}px) ${z}`, 'important')
    }

    function change(event) {
      if (media.matches) return
      const now = event.timeStamp
      if (frame !== null) advance(now)
      target = targets[event.type]
      if (frame === null && target !== y) {
        last = now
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
