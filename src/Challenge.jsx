import React, { useEffect, useRef, useState } from 'react'
import c from './content'
import GiftBox from './GiftBox'

// All texts and the secret date are in content.js (challenge block)
const t = c.challenge
const pad = (n) => String(n).padStart(2, '0')

const Heart = ({ dim }) => (
  <svg viewBox="0 0 24 24" className="h-6 w-6 transition-opacity" style={{ opacity: dim ? 0.35 : 1 }} aria-hidden="true">
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="#F783AC" />
  </svg>
)
const Key = ({ found }) => (
  <svg viewBox="0 0 24 24" className="h-6 w-6 transition-opacity" style={{ opacity: found ? 1 : 0.45 }} aria-hidden="true">
    <circle cx="7" cy="12" r="4" fill="none" stroke="#BA7517" strokeWidth="2" />
    <path d="M11 12h10M18 12v4M21 12v3" stroke="#BA7517" strokeWidth="2" fill="none" strokeLinecap="round" />
  </svg>
)

// Hearts she can tap. The key hides in the last spot (bottom right)
const SPOTS = [[8, 10], [62, 48], [20, 72], [48, 14], [78, 68], [34, 44], [70, 12], [88, 38], [12, 44], [56, 76], [86, 78], [40, 84]]
const KEY_SPOT = 10
const RANGES = { month: [1, 12], day: [1, 31], year: [0, 99] }
const LABELS = { month: 'Month', day: 'Day', year: 'Year' }

const Dots = ({ n }) => (
  <div className="flex gap-2" aria-hidden="true">
    {[0, 1, 2, 3].map((i) => (
      <span key={i} className={`h-2.5 w-2.5 rounded-full ${i < n ? 'bg-[#993556]' : i === n ? 'bg-[#D4537E]' : 'bg-[#7A1F45]/20'}`} />
    ))}
  </div>
)

export default function Challenge({ onReady }) {
  const [step, setStep] = useState('run') // run -> key -> code -> fake
  const [title, setTitle] = useState(t.runTitle)
  const [hint, setHint] = useState(t.runHint)
  const [pos, setPos] = useState({ left: 38, top: 38 })
  const [tired, setTired] = useState(false)
  const [seen, setSeen] = useState({})
  const [found, setFound] = useState(false)
  const [showHint, setShowHint] = useState(false)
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

  // 1) The box runs away a few times, then gets tired
  const dodge = () => {
    count.current += 1
    setPos({ left: Math.random() * 70, top: Math.random() * 62 })
    if (count.current >= t.dodges) { setTired(true); say(t.tiredTitle, t.tiredHint) }
    else say(t.dodgeLines[(count.current - 1) % t.dodgeLines.length], t.dodgeHint)
  }
  const caught = () => {
    busy.current = true
    setTired(false)
    setPos({ left: 38, top: 38 })
    say(t.caughtTitle, t.caughtHint)
    later(() => { setStep('key'); say(t.keyTitle, t.keyHint); busy.current = false }, 1400)
  }
  const attempt = () => {
    if (step !== 'run' || busy.current) return
    if (count.current < t.dodges) dodge()
    else caught()
  }

  // 2) Find the tiny key among the hearts
  const tapSpot = (i) => {
    if (step !== 'key' || found) return
    taps.current += 1
    if (i === KEY_SPOT) {
      setFound(true)
      setShowHint(false)
      say(t.foundTitle, t.foundHint)
      later(() => { setStep('code'); say(t.codeTitle, t.codeHint) }, 1200)
    } else {
      setSeen((s) => ({ ...s, [i]: true }))
      say(undefined, t.heartLines[taps.current % t.heartLines.length])
    }
  }

  // 3) Enter the special date
  const bump = (k, dir) => {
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
    later(() => { setLid('slam'); setShake((v) => v + 1) }, 2600)
    later(() => { setLid(''); say(t.fakeBack, t.fakeBackHint) }, 3300)
    later(onReady, 5600)
  }

  const dotsDone = { run: 0, key: 1, code: 2, fake: 3 }[step]
  const boxClass = `${lid} ${found || step === 'code' || step === 'fake' ? 'unlocked' : ''}`
  const bigBox = (
    <div key={shake} className={`${boxClass} ${shake ? 'shaking' : ''} w-[min(12rem,26dvh)] ${step === 'fake' ? '!w-[min(15rem,34dvh)]' : ''}`}>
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
    <main className="screen one flex flex-col items-center justify-center gap-4 text-center">
      <Dots n={dotsDone} />

      {step === 'run' && (
        <>
          {words}
          <div className="relative min-h-0 w-full flex-1 overflow-hidden rounded-2xl border border-dashed border-[#D4537E]/50" style={{ touchAction: 'manipulation', maxHeight: '48dvh' }}>
            <button
              aria-label="Catch the gift box"
              className={`runner absolute w-20 ${tired ? 'tired' : ''}`}
              style={{ left: `${pos.left}%`, top: `${pos.top}%` }}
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
          <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl border border-dashed border-[#D4537E]/50">
            {SPOTS.map(([x, y], i) => (
              <button key={i} aria-label={i === KEY_SPOT ? 'Tiny key' : 'Heart'} onClick={() => tapSpot(i)}
                className="absolute p-1" style={{ left: `${x}%`, top: `${y}%` }}>
                {i === KEY_SPOT ? <Key found={found} /> : <Heart dim={seen[i]} />}
              </button>
            ))}
          </div>
          {taps.current >= 5 && !found && (
            <button onClick={() => { setShowHint(true); say(undefined, t.keyExtraHint) }} className="gloss min-h-[2.75rem] rounded-full px-6 text-white">{t.hintButton}</button>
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
          {showHint && <p className="font-hand text-xl">{t.dateHint}</p>}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button onClick={tryCode} className="gloss min-h-[3rem] rounded-full px-7 text-white">{t.unlockButton}</button>
            {misses >= 2 && !showHint && <button onClick={() => setShowHint(true)} className="lift min-h-[3rem] rounded-full bg-white px-6">{t.hintButton}</button>}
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
