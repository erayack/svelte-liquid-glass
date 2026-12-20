import { createElement as h } from 'react'
import { createRoot } from 'react-dom/client'
import Glass from 'liquid-glass-react'

export default function render(node) {
  const root = createRoot(node)
  root.render(h(Glass.default ?? Glass, {
    cornerRadius: 24, padding: '0px', style: {position: 'absolute', top: '50%', left: '50%'}
  }, h('span', {className: 'label'}, 'Aa')))
  return {destroy: () => root.unmount()}
}
