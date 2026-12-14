// Small hearts that follow her touch. Only transform and opacity are animated, so it stays smooth.
const COLORS = ['#D6336C', '#F06595', '#F783AC', '#FCC2D7']
const MAX = 24 // never more than this on screen
let live = 0, last = { x: 0, y: 0, t: 0 }

function heart(x, y) {
  if (live >= MAX) return
  live++
  const size = 10 + Math.random() * 8
  const el = document.createElement('div')
  el.setAttribute('aria-hidden', 'true')
  el.style.cssText = `position:fixed;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;pointer-events:none;z-index:9999`
  el.innerHTML = `<svg viewBox="0 0 24 24" width="100%" height="100%"><path fill="${COLORS[Math.floor(Math.random() * COLORS.length)]}" d="M12 21s-9-5.6-9-12a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.4-9 12-9 12z"/></svg>`
  document.body.appendChild(el)
  const drift = (Math.random() - 0.5) * 36, tilt = (Math.random() - 0.5) * 50
  el.animate([
    { transform: 'translate(0,0) scale(.4)', opacity: 0 },
    { transform: `translate(${drift * 0.3}px,-12px) scale(1) rotate(${tilt * 0.5}deg)`, opacity: 0.95, offset: 0.25 },
    { transform: `translate(${drift}px,-48px) scale(.7) rotate(${tilt}deg)`, opacity: 0 },
  ], { duration: 1000, easing: 'ease-out' }).onfinish = () => { el.remove(); live-- }
}

function touch(x, y, tap) {
  const now = performance.now()
  if (!tap && (now - last.t < 70 || Math.hypot(x - last.x, y - last.y) < 18)) return
  last = { x, y, t: now }
  heart(x, y)
  if (tap) { heart(x - 14, y + 6); heart(x + 14, y + 4) }
}

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const on = (type, fn) => window.addEventListener(type, fn, { passive: true, capture: true })
  // touch events keep coming while the page scrolls
  on('touchstart', (e) => touch(e.touches[0].clientX, e.touches[0].clientY, true))
  on('touchmove', (e) => touch(e.touches[0].clientX, e.touches[0].clientY))
  // mouse, for testing on a laptop
  on('pointerdown', (e) => e.pointerType === 'mouse' && touch(e.clientX, e.clientY, true))
  on('pointermove', (e) => e.pointerType === 'mouse' && e.buttons && touch(e.clientX, e.clientY))
}
