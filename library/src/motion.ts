import type { Attachment } from 'svelte/attachments'

export interface MotionOptions {
  /** Lift on hover in CSS pixels. Default: 6. */
  lift?: number
  /** Depth on press in CSS pixels. Default: 2. */
  press?: number
}

/**
 * Hover lift and press depth in CSS pixels. Owns translate while displaced.
 * For controls, keep the hit box fixed and mark a non-interactive block child:
 * <button {@attach motion()}>
 *   <span data-motion-surface style="display:block;pointer-events:none" {@attach glass()}>Go</span>
 * </button>
 * Without a surface the host moves, limiting travel near its vertical edges.
 * Use the fixed host for transformed, clipped or non-rectangular hit regions.
 */
export function motion(options: MotionOptions = {}): Attachment<HTMLElement> {
  const { lift = 6, press = 2 } = options
  if (![lift, press].every(n => Number.isFinite(n) && n >= 0 && n <= 1e4)) {
    throw new RangeError('Motion distances must be between 0 and 10000 px')
  }
  return node => {
    if ((!lift && !press) || !('translate' in node.style)) return
    const surface = node.querySelector<HTMLElement>(':scope > [data-motion-surface]') ?? node
    const style = surface.style
    const view = node.ownerDocument.defaultView
    if (!view) return
    const win = view
    const media = win.matchMedia('(prefers-reduced-motion: reduce)')
    let y = 0, velocity = 0, target = 0, last = 0, frame: number | null = null
    let restore: (() => void) | undefined, x: string, top: string, z: string, displayed = 0

    function render() {
      displayed = y
      if (!y) {
        restore?.()
        restore = undefined
        return
      }
      if (!restore) {
        const saved = style.translate
        const priority = style.getPropertyPriority('translate')
        restore = () => style.setProperty('translate', saved, priority)
        // Computed components can contain spaces inside calc().
        ;[x, top = '0px', z = ''] = win.getComputedStyle(surface).translate.split(/ (?![^(]*\))/)
      }
      style.setProperty('translate', x === 'none' ? `0px ${y}px` :
        `${x} calc(${top} + ${y}px) ${z}`, 'important')
    }

    function advance(now: number) {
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

    function tick(now: number) {
      advance(now)
      if (Math.abs(target - y) + Math.abs(velocity) < 0.00001) {
        y = target
        velocity = 0
        frame = null
      } else frame = win.requestAnimationFrame(tick)
      render()
    }

    function destination(event: PointerEvent) {
      if (event.pointerType === 'touch' && event.type !== 'pointerdown') return 0
      const desired = targets[event.type as keyof typeof targets] ?? 0
      if (!desired || surface !== node) return desired

      // Keep a stationary pointer inside the moving rectangle. Measure the
      // last painted position, not the spring state between input events.
      const { top, bottom, left, right } = node.getBoundingClientRect()
      const { clientX, clientY } = event
      if (clientX < left || clientX >= right || clientY < top || clientY >= bottom) return desired
      // Reserve half the clearance from the resting edges. If the pointer
      // entered an already displaced part, use the current edge as well.
      const min = displayed + clientY - bottom
      const max = displayed + clientY - top
      if (desired <= min) return min > 0 ? (min + displayed) / 2 : min / 2
      if (desired >= max) return max < 0 ? (max + displayed) / 2 : max / 2
      return desired
    }

    function change(event: PointerEvent) {
      if (event.isPrimary === false) return
      if ((event.type === 'pointerdown' || event.type === 'pointerup') && event.button !== 0) return
      const next = destination(event)
      if (next === target) return
      const now = event.timeStamp
      if (frame !== null) advance(now)
      if (!target) win.addEventListener('blur', reset)
      if (!next) win.removeEventListener('blur', reset)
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

    function reset() {
      y = velocity = target = 0
      stop()
      win.removeEventListener('blur', reset)
    }
    const targets = { pointerenter: -lift, pointerdown: press, pointerup: -lift, pointerleave: 0, pointercancel: 0 }
    const types = Object.keys(targets) as (keyof typeof targets)[]
    function disable() {
      reset()
      for (const type of types) node.removeEventListener(type, change)
    }
    function sync() {
      if (media.matches) return disable()
      for (const type of types) node.addEventListener(type, change)
    }
    sync()
    media.addEventListener('change', sync)
    return () => {
      media.removeEventListener('change', sync)
      disable()
    }
  }
}
