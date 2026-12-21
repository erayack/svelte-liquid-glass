import { mount, tick } from 'svelte'
import Scene from './Scene.svelte'

export const engines = { css: 'CSS blur', prototype: 'Svelte Liquid Glass' }

export async function mountScene(target, query, options = {}) {
  const id = query.get('engine')
  const attach = id === 'prototype'
    ? (await import('./library/src/glass.ts')).glass()
    : options.attach ?? (() => {})
  const move = id === 'prototype' && query.has('motion')
    ? (await import('./library/src/motion.ts')).motion()
    : null
  const scene = mount(Scene, {target, props: {...options, id, attach, move}})
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
  window.setCount = async n => {
    const start = performance.now()
    scene.setCount(n)
    await tick()
    await frame()
    await frame()
    return performance.now() - start
  }
  const count = Number(query.get('n'))
  window.mountMs = await window.setCount([1,10,50,100].includes(count) ? count : 1)
  const offset = window.parent === window ? 0 : Number(window.frameElement?.dataset.offset || 0)
  window.shift = value => { target.querySelector('.field').style.transform = 'translateX(-' + value + 'px)' }
  if (offset) window.shift(offset)
}
