// Little sound effects for the challenge, made by the browser itself (no audio files needed)
const VOLUME = 0.5 // CHANGE: loudness of all challenge sounds (0 = silent, 1 = loud)

let ctx = null
let out = null
let noise = null

function ac() {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  if (!ctx) {
    ctx = new AC()
    out = ctx.createGain()
    out.gain.value = VOLUME
    out.connect(ctx.destination)
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.8), ctx.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

// A short note that can slide in pitch, like a knock or a ping
const tone = (t, { freq, to, type = 'sine', peak = 0.5, dur = 0.1 }) => {
  const osc = ctx.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + 0.004)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g)
  g.connect(out)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

// A short burst of filtered noise, like a click, a pop or a whoosh
const hiss = (t, { type = 'bandpass', freq = 2000, to, q = 1, peak = 0.4, dur = 0.05, rise = 0.003 }) => {
  const src = ctx.createBufferSource()
  src.buffer = noise
  const f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.setValueAtTime(freq, t)
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur)
  f.Q.value = q
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + rise)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(f)
  f.connect(g)
  g.connect(out)
  src.start(t, Math.random() * 0.5)
  src.stop(t + dur + 0.02)
}

// Runs a sound only when the browser allows audio, so nothing plays late
const play = (fn) => {
  const c = ac()
  if (c && c.state === 'running') fn(c.currentTime)
}

const knock = (t, s = 1) => {
  tone(t, { freq: 170 + Math.random() * 30, to: 75, peak: 0.9 * s, dur: 0.14 })
  tone(t, { freq: 360, to: 210, type: 'triangle', peak: 0.25 * s, dur: 0.06 })
  hiss(t, { freq: 800, q: 0.8, peak: 0.45 * s, dur: 0.05 })
}

const ping = (t, freq, peak, dur) => tone(t, { freq, peak, dur })

export const unlockSfx = () => { ac() } // call it from a tap so the browser allows sound

export const sfx = {
  // tapping the gift box: a wooden knock
  boxTap: () => play((t) => knock(t, 0.9)),
  // caught the box: a heavier knock and a little happy chime
  boxCaught: () => play((t) => {
    knock(t, 1.2)
    ;[784, 988, 1319].forEach((f, i) => ping(t + 0.12 + i * 0.07, f, 0.22, 0.5))
  }),
  // tapping a heart: it pops
  pop: () => play((t) => {
    hiss(t, { type: 'highpass', freq: 2500, peak: 0.55, dur: 0.045 })
    tone(t, { freq: 650 + Math.random() * 350, to: 150, peak: 0.8, dur: 0.09 })
  }),
  // the key falls (whoosh) and lands with a metal clatter when the animation ends
  keyDrop: () => play((t) => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const land = t + (calm ? 0.05 : 1.55)
    if (!calm) hiss(t, { freq: 2200, to: 500, q: 0.6, peak: 0.14, dur: 1.45, rise: 1.2 })
    tone(land, { freq: 130, to: 55, peak: 0.7, dur: 0.14 })
    ;[2400, 3350, 5100, 6900].forEach((f, i) => ping(land + i * 0.004, f, 0.32 - i * 0.04, 0.5 - i * 0.07))
    ;[[0.13, 0.16], [0.24, 0.07]].forEach(([after, p]) => {
      ;[2700, 4200, 6100].forEach((f) => ping(land + after, f, p, 0.16))
      tone(land + after, { freq: 120, to: 70, peak: p * 2, dur: 0.06 })
    })
  }),
  // picking the key up and the padlock popping off
  keyPick: () => play((t) => {
    ping(t, 1568, 0.3, 0.4)
    ping(t + 0.08, 2093, 0.3, 0.5)
    hiss(t + 0.2, { freq: 3000, q: 1.5, peak: 0.4, dur: 0.03 })
    tone(t + 0.2, { freq: 500, to: 160, peak: 0.5, dur: 0.07 })
  }),
  // turning a date wheel: a small mechanical tick (a little higher going up, lower going down)
  tick: (dir = 1) => play((t) => {
    hiss(t, { freq: 2600, q: 1.2, peak: 0.45, dur: 0.022 })
    tone(t, { freq: dir > 0 ? 1500 : 1100, to: 800, type: 'triangle', peak: 0.14, dur: 0.035 })
  }),
  // the lid slamming shut in the fake-out
  slam: () => play((t) => {
    tone(t, { freq: 110, to: 42, peak: 1, dur: 0.28 })
    hiss(t, { freq: 450, q: 0.7, peak: 0.6, dur: 0.14 })
  }),
}
