import type { Attachment } from 'svelte/attachments'
import { createMaterial, glass, motion } from 'svelte-liquid-glass'
const options = { material: 'tinted' } as const
export const controls: Attachment<HTMLElement>[] = [
  glass({ ...options, dispersion: 0.15 }), motion({ press: 3 }), createMaterial(options)({ radius: 18 })
]
// @ts-expect-error Unknown presets must not silently widen to string.
glass({ material: 'mist' })
// @ts-expect-error Motion distances are CSS pixels, not strings.
motion({ lift: '6px' })
