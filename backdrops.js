export const scenes = {
  white: 'white',
  gradient: 'linear-gradient(125deg, #ffeac0, #ffb0c0 40%, #a8b7ff 40.4%, #e1f5ff)',
  nature: 'url(/scenes/hills.webp) center / cover',
  city: 'url(/scenes/city.webp) center / cover',
  dark: 'radial-gradient(ellipse at 75% 90%, #56578a, #181b2b 60%)'
}

export function backdrop(value) {
  return scenes[value] || ''
}
