import { mount } from 'svelte'
import { fromAction } from 'svelte/attachments'
import '../style.css'
import Compare from '../Compare.svelte'
import { engines as builtins, mountScene } from '../scene.js'

const engines = {
  ...builtins,
  surdeddd: 'Surdeddd · SVG',
  shulya: 'Shulya · action',
  crqch: 'crqch · GlassCard',
  react: 'rdev · React'
}

async function adapter(id) {
  if (id === 'surdeddd') {
    const { liquidGlass } = await import('@surdeddd/liquidglass/svelte')
    return { attach: fromAction(node => liquidGlass(node, {preset: 'clear'})) }
  }
  if (id === 'shulya') {
    const { liquidGlass } = await import('@shulya/liquid-glass/svelte')
    return { attach: fromAction(liquidGlass), overlayLabel: true }
  }
  if (id === 'crqch') {
    await import('@crqch/liquid-glass-svelte/glass.css')
    return { Card: (await import('@crqch/liquid-glass-svelte')).GlassCard }
  }
  if (id === 'react') {
    return { attach: fromAction((await import('./react.js')).default), customLabel: true }
  }
}

const target = document.querySelector('#app')
const query = new URLSearchParams(location.search)
const id = query.get('engine')
if (Object.hasOwn(engines, id)) {
  adapter(id).then(options => mountScene(target, query, options))
    .catch(error => { target.textContent = String(error); throw error })
} else {
  mount(Compare, {target: target.appendChild(document.createElement('main')), props: {engines}})
}
