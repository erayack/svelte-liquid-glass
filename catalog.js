const components = import.meta.glob('./examples/*.svelte', { eager: true, import: 'default' })
const sources = import.meta.glob('./examples/*.svelte', { eager: true, query: '?raw', import: 'default' })

export const items = [
  ['Glare', 'Directional glare', 'Widgets', 'Hover near a rim, then click to compare with the reflection off. Touch and reduced motion suppress glare.'],
  ['Dispersion', 'Prismatic glass', 'Widgets', 'Tap Home to compare RGB dispersion with single-pass refraction in Chromium.'],
  ['Flight', 'Flight tracker', 'Widgets', 'Tap the ticket to show its gate and seat.'],
  ['Button', 'Like button', 'Controls', 'Move the surface without moving the hit area.'],
  ['Camera', 'Camera toolbar', 'Media', 'Zoom, change to monochrome or load your own photo.'],
  ['Weather', 'Weather widget', 'Widgets', 'Switch sample temperatures between Celsius and Fahrenheit.'],
  ['Segments', 'Segmented control', 'Controls', 'Slide one shared lens between native radio buttons.'],
  ['Wallet', 'Card wallet', 'Widgets', 'Cycle through three sample cards.'],
  ['Search', 'Expandable search', 'Navigation', 'Filter destinations with an expanding search field.'],
  ['Player', 'Music player', 'Media', 'Play original loops synthesized in the browser.'],
  ['Dock', 'Floating dock', 'Navigation', 'Choose an app and hover to lift an icon.'],
  ['Slider', 'Brightness slider', 'Controls', 'Drag a glass thumb or adjust the range with arrow keys.'],
  ['Sidebar', 'Collapsible sidebar', 'Navigation', 'Collapse the labels and switch folders.'],
  ['Toggle', 'Toggle switch', 'Controls', 'Switch between two settings with a sliding lens.'],
  ['Video', 'Video controls', 'Media', 'Play or scrub a silent clip. Pass a src or choose your own file.'],
  ['Notification', 'Notification', 'Feedback', 'Dismiss the toast and bring it back.'],
  ['Command', 'Command palette', 'Navigation', 'Search for an action and select it with the arrow keys and Enter.'],
  ['Center', 'Control center', 'Widgets', 'Toggle four independent demo settings.'],
  ['DatePicker', 'Date picker', 'Controls', 'Pick a departure date to see the weekday.'],
  ['Navigation', 'Floating navigation', 'Navigation', 'Scroll the landscape or jump to a destination.'],
  ['Menu', 'Dropdown menu', 'Controls', 'Choose a sort order using the platform menu.'],
  ['Sheet', 'Bottom sheet', 'Feedback', 'Select a delivery speed in a native modal.'],
  ['Tabs', 'Adaptive tab bar', 'Navigation', 'Switch tabs. At phone width only the selected label stays visible.'],
  ['Dialog', 'Rename dialog', 'Feedback', 'Rename a collection and confirm with Enter.'],
  ['Context', 'Context menu', 'Controls', 'Right-click or tap to pin and archive a file.'],
  ['Actions', 'Floating actions', 'Controls', 'Expand the button to choose an action.']
].map(([id, title, group, description]) => {
  const file = './examples/' + id + '.svelte'
  return { id, title, group, description, Example: components[file], source: sources[file] }
})
