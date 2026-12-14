import React, { useEffect, useRef, useState } from 'react'
import c from './content'
import GiftBox from './GiftBox'
import { useSaved } from './progress'
import { sfx, unlockSfx } from './challengeSound'

// All texts and the secret date are in content.js (challenge block)
const t = c.challenge
const pad = (n) => String(n).padStart(2, '0')

const Heart = ({ dim }) => (
  <svg viewBox="0 0 24 24" className="h-6 w-6 transition-opacity" style={{ opacity: dim ? 0.35 : 1 }} aria-hidden="true">
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="#F783AC" />
  </svg>
)
// Golden key with volume: a dark copy underneath gives thickness, gradients give the shine
const KEY_SHAPE = 'M34 14a26 26 0 1 1 0 52a26 26 0 1 1 0-52zM34 29a11 11 0 1 0 0 22a11 11 0 1 0 0-22zM56 33h58a7 7 0 0 1 0 14h-3v15q0 3-3 3h-8q-3 0-3-3v-8h-5v11q0 3-3 3h-8q-3 0-3-3V47H56z'
const Key = () => (
  <svg viewBox="0 0 128 88" className="w-full overflow-visible" aria-hidden="true">
    <defs>
      <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFF3B0" /><stop offset=".3" stopColor="#FFD24A" /><stop offset=".55" stopColor="#C98A0C" /><stop offset=".75" stopColor="#FFCB3D" /><stop offset="1" stopColor="#9A6200" />
      </linearGradient>
    </defs>
    {[7, 6, 5, 4, 3, 2, 1].map((d) => <path key={d} d={KEY_SHAPE} transform={`translate(0 ${d})`} fill="#7A4A00" fillRule="evenodd" />)}
    <path d={KEY_SHAPE} fill="url(#gold)" fillRule="evenodd" stroke="#FFE88A" strokeWidth="1" />
    <circle cx="34" cy="40" r="19" fill="none" stroke="#B57A08" strokeWidth="3" />
    <path d="M15 34a20 20 0 0 1 24-14M61 36.5h50" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="3" strokeLinecap="round" />
  </svg>
)

// Hearts she can tap. The key hides behind a random one each time
const SPOTS = [[5, 8], [22, 36], [38, 6], [55, 34], [72, 8], [86, 36], [7, 62], [24, 68], [41, 58], [57, 68], [73, 60], [87, 70]]
const RANGES = { month: [1, 12], day: [1, 31], year: [0, 99] }
const LABELS = { month: 'Month', day: 'Day', year: 'Year' }

export default function Challenge({ onReady }) {
  const [step, setStep] = useSaved('challenge', 'run') // run -> key -> code -> fake
  const [title, setTitle] = useState(step === 'key' ? t.keyTitle : step === 'code' ? t.codeTitle : t.runTitle)
  const [hint, setHint] = useState(step === 'key' ? t.keyHint : step === 'code' ? t.codeHint : t.runHint)
  const [pos, setPos] = useState({ left: 50, top: 50 })
  const [tired, setTired] = useState(false)
  const [seen, setSeen] = useState({})
  const [found, setFound] = useState(false)
  const [keySpot] = useState(() => Math.floor(Math.random() * SPOTS.length))
  const [dropped, setDropped] = useState(false)
  const [dial, setDial] = useState({ month: 1, day: 1, year: 20 })
  const [error, setError] = useState('')
  const [misses, setMisses] = useState(0)
  const [shake, setShake] = useState(0)
  const [lid, setLid] = useState('')
  const count = useRef(0)
  const taps = useRef(0)
  const busy = useRef(false)
  const timers = useRef([])

  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)) }
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const say = (a, b) => { if (a !== undefined) setTitle(a); if (b !== undefined) setHint(b) }

  // The sounds wake up on her first tap (needed after a refresh, and on phones)
  useEffect(() => {
    window.addEventListener('click', unlockSfx, { once: true })
    window.addEventListener('touchend', unlockSfx, { once: true })
    return () => { window.removeEventListener('click', unlockSfx); window.removeEventListener('touchend', unlockSfx) }
  }, [])

  // Refreshed during the fake-out: go straight to the real box
  useEffect(() => { if (step === 'fake') onReady() }, [])

  // 1) The box runs away a few times, then gets tired
  const dodge = () => {
    count.current += 1
    setPos({ left: Math.random() * 100, top: Math.random() * 100 })
    if (count.current >= t.dodges) { setTired(true); say(t.tiredTitle, t.tiredHint) }
    else say(t.dodgeLines[(count.current - 1) % t.dodgeLines.length], t.dodgeHint)
  }
  const caught = () => {
    busy.current = true
    setTired(false)
    setPos({ left: 50, top: 50 })
    say(t.caughtTitle, t.caughtHint)
    later(() => { setStep('key'); say(t.keyTitle, t.keyHint); busy.current = false }, 1400)
  }
  const attempt = () => {
    if (step !== 'run' || busy.current) return
    if (count.current < t.dodges) { sfx.boxTap(); dodge() }
    else { sfx.boxCaught(); caught() }
  }

  // 2) Tap hearts until the key drops, then tap the key to unlock
  const tapSpot = (i) => {
    if (step !== 'key' || found || dropped) return
    taps.current += 1
    sfx.pop()
    if (i === keySpot) {
      sfx.keyDrop()
      setDropped(true)
      say(t.dropTitle, t.dropHint)
    } else {
      setSeen((s) => ({ ...s, [i]: true }))
      say(undefined, t.heartLines[taps.current % t.heartLines.length])
    }
  }

  const pickKey = () => {
    if (found) return
    sfx.keyPick()
    setFound(true)
    say(t.foundTitle, t.foundHint)
    later(() => { setStep('code'); say(t.codeTitle, t.codeHint) }, 1200)
  }

  // 3) Enter the special date
  const bump = (k, dir) => {
    sfx.tick(dir)
    setError('')
    setDial((d) => {
      const [lo, hi] = RANGES[k]
      let v = d[k] + dir
      if (v > hi) v = lo
      if (v < lo) v = hi
      return { ...d, [k]: v }
    })
  }
  const tryCode = () => {
    if (busy.current) return
    const d = t.date
    if (dial.month === d.month && dial.day === d.day && dial.year === d.year) return startFake()
    setError(t.wrongLines[misses % t.wrongLines.length])
    setMisses(misses + 1)
    setShake((v) => v + 1)
  }

  // 4) Fake-out: the box cracks open, says nothing is inside, slams shut, then the real box comes
  const startFake = () => {
    busy.current = true
    setStep('fake')
    say(t.fakeOpening, '')
    later(() => setLid('crack'), 500)
    later(() => say(t.fakeEmpty, t.fakeEmptyHint), 1500)
    later(() => { setLid('slam'); sfx.slam(); setShake((v) => v + 1) }, 2600)
    later(() => { setLid(''); say(t.fakeBack, t.fakeBackHint) }, 3300)
    later(onReady, 5600)
  }

  const boxClass = `${lid} ${found || step === 'code' || step === 'fake' ? 'unlocked' : ''}`
  const bigBox = (
    <div key={shake} className={`${boxClass} ${shake ? 'shaking' : ''} shrink-0 ${step === 'fake' ? 'w-[min(20rem,100%,46dvh)]' : step === 'key' ? 'w-[min(17rem,100%,36dvh)]' : 'w-[min(15rem,100%,29dvh)]'}`}>
      <GiftBox lock />
    </div>
  )
  const words = (
    <div className="space-y-1">
      <h2 className="text-2xl font-semibold leading-snug">{title}</h2>
      <p className="min-h-[1.75rem] font-hand text-xl">{hint}</p>
    </div>
  )

  return (
    <main className="screen one challenge flex flex-col items-center justify-center gap-4 text-center">
      {step === 'run' && (
        <>
          {words}
          <div className="relative min-h-0 w-full flex-1 overflow-hidden rounded-2xl border border-dashed border-[#D4537E]/50" style={{ touchAction: 'manipulation' }}>
            <button
              aria-label="Catch the gift box"
              className={`runner absolute w-[var(--box)] ${tired ? 'tired' : ''}`}
              style={{ '--box': 'min(9rem,38vw,22dvh)', left: `calc((100% - var(--box)) * ${pos.left / 100})`, top: `calc((100% - var(--box)) * ${pos.top / 100})` }}
              onPointerDown={(e) => { e.preventDefault(); attempt() }}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse' && count.current < t.dodges && !busy.current) dodge() }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); attempt() } }}
            >
              <GiftBox lock />
            </button>
          </div>
        </>
      )}

      {step === 'key' && (
        <>
          {bigBox}
          {words}
          <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-xl border border-dashed border-[#D4537E]/50">
            {SPOTS.map(([x, y], i) => (
              <button key={i} aria-label="Heart" onClick={() => tapSpot(i)}
                className="absolute p-1" style={{ left: `${x}%`, top: `${y}%` }}>
                <Heart dim={seen[i] || (dropped && i === keySpot)} />
              </button>
            ))}
          </div>
          {dropped && !found && (
            <button aria-label="Pick up the key" onClick={pickKey} className="drop-key fixed z-10 w-32 p-1">
              <Key />
            </button>
          )}
        </>
      )}

      {step === 'code' && (
        <>
          {bigBox}
          {words}
          <div className="flex gap-3">
            {['month', 'day', 'year'].map((k) => (
              <div key={k} className="flex flex-col items-center gap-1">
                <button aria-label={`${LABELS[k]} up`} onClick={() => bump(k, 1)} className="lift h-8 w-14 rounded-lg bg-white text-sm">▲</button>
                <div className="lift grid h-12 w-14 place-items-center rounded-lg bg-white text-2xl font-semibold">{pad(dial[k])}</div>
                <button aria-label={`${LABELS[k]} down`} onClick={() => bump(k, -1)} className="lift h-8 w-14 rounded-lg bg-white text-sm">▼</button>
                <small className="text-xs">{LABELS[k]}</small>
              </div>
            ))}
          </div>
          <p className="min-h-[1.25rem] text-sm text-[#A32D2D]" role="alert">{error}</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button onClick={tryCode} className="gloss min-h-[3rem] rounded-full px-7 text-white">{t.unlockButton}</button>
          </div>
        </>
      )}

      {step === 'fake' && (
        <>
          {bigBox}
          {words}
        </>
      )}
    </main>
  )
}
