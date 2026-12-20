import { mount, tick } from 'svelte'
import { fromAction } from 'svelte/attachments'
import './style.css'
import Lab from './Lab.svelte'
import Scene from './Scene.svelte'

const query = new URLSearchParams(location.search)
const id = query.get('engine')
const target = document.querySelector('#app')
const engines = {
  css: 'CSS blur',
  prototype: 'Svelte Liquid Glass',
  surdeddd: 'Surdeddd · SVG',
  shulya: 'Shulya · action',
  crqch: 'crqch · GlassCard',
  react: 'rdev · React'
}
async function run() {
  if (!Object.hasOwn(engines, id)) return mount(Lab, {target, props: {engines}})
  let action = () => {}
  let Card
  if (id === 'surdeddd') {
    const { liquidGlass } = await import('@surdeddd/liquidglass/svelte')
    action = node => liquidGlass(node, {preset: 'clear'})
  }
  if (id === 'shulya') action = (await import('@shulya/liquid-glass/svelte')).liquidGlass
  if (id === 'crqch') {
    await import('@crqch/liquid-glass-svelte/glass.css')
    Card = (await import('@crqch/liquid-glass-svelte')).GlassCard
  }
  if (id === 'react') action = (await import('./react.js')).default
  const attach = id === 'prototype'
    ? (await import('./library/src/glass.ts')).glass()
    : fromAction(action)
  const move = id === 'prototype' && query.has('motion')
    ? (await import('./library/src/motion.ts')).motion()
    : null
  const scene = mount(Scene, {target, props: {id, attach, Card, move}})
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
run().catch(error => { target.textContent = String(error); throw error })
