// Soft typewriter sound made by the browser itself (no audio file needed)
const VOLUME = 0.22 // CHANGE: typewriter loudness (0 = silent, 0.4 = loud)

export function createTypewriterSound() {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  const ctx = new AC()

  // One short burst of noise, reused for every key
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

  const out = ctx.createGain()
  out.gain.value = VOLUME
  out.connect(ctx.destination)

  // A short filtered burst of noise: the "tick" of a key or the slide of the carriage
  const burst = (t, { freq, q, peak, length, sweepTo }) => {
    const src = ctx.createBufferSource()
    src.buffer = buffer
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.setValueAtTime(freq, t)
    if (sweepTo) band.frequency.exponentialRampToValueAtTime(sweepTo, t + length)
    band.Q.value = q
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, t + length)
    src.connect(band)
    band.connect(g)
    g.connect(out)
    src.start(t, Math.random() * 0.3)
    src.stop(t + length + 0.02)
  }

  // A soft low "thud" under the tick, so it feels like a real key
  const thud = (t, from, peak) => {
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(from, t)
    osc.frequency.exponentialRampToValueAtTime(from * 0.45, t + 0.06)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07)
    osc.connect(g)
    g.connect(out)
    osc.start(t)
    osc.stop(t + 0.09)
  }

  return {
    resume: () => ctx.resume().catch(() => {}),
    // One key press per letter, a little different each time
    key(char) {
      const t = ctx.currentTime
      if (char === ' ') { // the space bar: deeper and softer
        thud(t, 150 + Math.random() * 20, 0.5)
        burst(t, { freq: 900, q: 0.8, peak: 0.18, length: 0.04 })
        return
      }
      burst(t, { freq: 2200 + Math.random() * 1800, q: 1.4, peak: 0.55 + Math.random() * 0.25, length: 0.03 })
      thud(t, 190 + Math.random() * 60, 0.35)
    },
    // The carriage slides back when a new line starts
    newline() {
      const t = ctx.currentTime
      burst(t, { freq: 1200, q: 0.7, peak: 0.22, length: 0.28, sweepTo: 3800 })
      thud(t + 0.3, 120, 0.5)
    },
    // The little bell at the end of the line
    ding() {
      const t = ctx.currentTime
      ;[2093, 4186, 5274].forEach((f, i) => {
        const osc = ctx.createOscillator()
        osc.type = 'sine'
        osc.frequency.value = f
        const g = ctx.createGain()
        const peak = [0.32, 0.12, 0.06][i]
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(peak, t + 0.006)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6 - i * 0.4)
        osc.connect(g)
        g.connect(out)
        osc.start(t)
        osc.stop(t + 1.7)
      })
    },
    close: () => ctx.close().catch(() => {}),
  }
}
