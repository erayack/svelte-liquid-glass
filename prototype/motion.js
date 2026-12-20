/**
 * Hover lift and press depth in CSS pixels. Owns translate while displaced.
 * @param {{lift?: number, press?: number}} options
 * @returns {import('svelte/attachments').Attachment<HTMLElement>}
 */
export function motion(options = {}) {
  const { lift = 6, press = 2 } = options
  if (![lift, press].every(n => Number.isFinite(n) && n >= 0 && n <= 1e4)) {
    throw new RangeError('Motion distances must be between 0 and 10000 px')
  }
  return node => {
    const style = node.style
    if ((!lift && !press) || !('translate' in style)) return
    const win = node.ownerDocument.defaultView
    const media = win.matchMedia('(prefers-reduced-motion: reduce)')
    let y = 0, velocity = 0, target = 0, last, frame = null
    let restore, x, top, z

    function render() {
      if (!y) {
        restore?.()
        restore = null
        return
      }
      if (!restore) {
        const saved = style.translate
        const priority = style.getPropertyPriority('translate')
        restore = () => style.setProperty('translate', saved, priority)
        // Computed components can contain spaces inside calc().
        ;[x, top = '0px', z = ''] = win.getComputedStyle(node).translate.split(/ (?![^(]*\))/)
      }
      style.setProperty('translate', x === 'none' ? `0px ${y}px` :
        `${x} calc(${top} + ${y}px) ${z}`, 'important')
    }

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
      render()
    }

    function change(event) {
      if (event.isPrimary === false) return
      if ((event.type === 'pointerdown' || event.type === 'pointerup') && event.button !== 0) return
      const touch = event.pointerType === 'touch' && event.type !== 'pointerdown'
      const next = touch ? 0 : targets[event.type] ?? 0
      if (next === target) return
      const now = event.timeStamp
      if (frame !== null) advance(now)
      if (!target) win.addEventListener('blur', change)
      if (!next) win.removeEventListener('blur', change)
      target = next
      if (target === y && velocity === 0) {
        stop()
      } else if (frame === null) {
        last = now
        frame = win.requestAnimationFrame(tick)
      }
    }

    function stop() {
      if (frame !== null) win.cancelAnimationFrame(frame)
      frame = null
      render()
    }

    const targets = { pointerenter: -lift, pointerdown: press, pointerup: -lift, pointerleave: 0, pointercancel: 0 }
    function disable() {
      y = velocity = target = 0
      stop()
      win.removeEventListener('blur', change)
      for (const type in targets) node.removeEventListener(type, change)
    }
    function sync() {
      if (media.matches) return disable()
      for (const type in targets) node.addEventListener(type, change)
    }
    sync()
    media.addEventListener('change', sync)
    return () => {
      media.removeEventListener('change', sync)
      disable()
    }
  }
}
