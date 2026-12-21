import { mount } from 'svelte'
import './style.css'
import Lab from './Lab.svelte'
import { engines, mountScene } from './scene.js'

const query = new URLSearchParams(location.search)
const target = document.querySelector('#app')
if (Object.hasOwn(engines, query.get('engine'))) {
  mountScene(target, query).catch(error => { target.textContent = String(error); throw error })
} else {
  mount(Lab, {target, props: {engines}})
}
