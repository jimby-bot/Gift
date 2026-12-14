// Soft pencil-on-paper sound made by the browser itself (no audio file needed)
const VOLUME = 0.16 // CHANGE: writing sound loudness (0 = silent, 0.3 = loud)

export function createWritingSound() {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  const ctx = new AC()

  // Looping paper-like noise
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const noise = ctx.createBufferSource()
  noise.buffer = buffer
  noise.loop = true

  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 3200
  band.Q.value = 0.9
  const high = ctx.createBiquadFilter()
  high.type = 'highpass'
  high.frequency.value = 1200
  const gain = ctx.createGain()
  gain.gain.value = 0

  noise.connect(band)
  band.connect(high)
  high.connect(gain)
  gain.connect(ctx.destination)
  noise.start()

  let silenced = false // after stop(), late strokes must not wake the sound up again (that was the buzzing)

  return {
    resume: () => { silenced = false; return ctx.resume().catch(() => {}) },
    // One small scratch per letter, so the sound follows the pencil
    stroke(char) {
      if (silenced) return
      const t = ctx.currentTime
      const soft = char === ' ' ? 0.25 : 1
      const peak = VOLUME * soft * (0.7 + Math.random() * 0.6)
      band.frequency.setValueAtTime(2600 + Math.random() * 1600, t)
      gain.gain.cancelScheduledValues(t)
      gain.gain.setTargetAtTime(peak, t, 0.008)
      gain.gain.setTargetAtTime(peak * 0.2, t + 0.016, 0.02)
    },
    stop() {
      silenced = true
      const t = ctx.currentTime
      gain.gain.cancelScheduledValues(t)
      gain.gain.setTargetAtTime(0, t, 0.05)
    },
    close: () => ctx.close().catch(() => {}),
  }
}
