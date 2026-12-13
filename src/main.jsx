import React, { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import c from './content'
import GiftBox from './GiftBox'
import FlowerBouquet from './FlowerBouquet'
import './index.css'

const Tulip = ({ className = 'w-10', color = '#F06595' }) => (
  <svg viewBox="0 0 40 72" className={`drop-shadow-lg ${className}`} aria-hidden="true">
    <path d="M20 34V70" stroke="#5C9E6E" strokeWidth="3" fill="none" />
    <path d="M20 68C6 62 4 48 6 40c10 6 14 16 14 28zM20 68c14-6 16-18 14-26-10 6-14 14-14 26z" fill="#7FBF8E" />
    <path d="M6 6c5 2 9 5 9 5l5-9 5 9s4-3 9-5c3 18-2 30-14 30S3 24 6 6z" fill={color} />
    <path d="M6 6c5 2 9 5 9 5l5-9 5 9s4-3 9-5c3 18-2 30-14 30S3 24 6 6z" fill="url(#shine)" />
  </svg>
)

const Bouquet = () => (
  <div className="flex items-end justify-center gap-1">
    <Tulip className="w-8 -rotate-12" color="#F783AC" />
    <Tulip className="w-12" color="#D6336C" />
    <Tulip className="w-8 rotate-12" color="#F783AC" />
  </div>
)

const Title = ({ children }) => (
  <div className="mb-6 flex flex-col items-center gap-2 text-center">
    <Tulip className="w-6" />
    <h2 className="text-2xl font-semibold">{children}</h2>
  </div>
)

// Envelope she taps to open. Letter text is in content.js
function LoveLetter({ onNext }) {
  const [state, setState] = useState('closed')
  const openIt = () => { if (state !== 'closed') return; setState('opening'); setTimeout(() => setState('open'), 1300) }

  if (state === 'open') return (
    <>
    <section className="unfold lift letter">
      <p>Dear {c.herName},</p>
      {c.letter.map((l) => <p key={l}>{l}</p>)}
      <p>{c.signOff}<br />{c.yourName}</p>
    </section>
    {/* CHANGE: button text after the letter */}
    <button onClick={onNext} className="gloss min-h-[3rem] shrink-0 rounded-full px-8 text-white">Continue</button>
    </>
  )
  return (
    <section className="text-center">
      <button onClick={openIt} aria-label="Open the love letter" className={`envelope ${state}`}>
        <span className="back" /><span className="paper">♥</span><span className="front" /><span className="flap" /><span className="seal">♥</span>
      </button>
      {/* CHANGE: hint under the envelope */}
      <p className="mt-4 font-hand text-2xl">Tap to open my letter</p>
    </section>
  )
}

function Photo({ src, caption }) {
  const [missing, setMissing] = useState(false)
  return (
    <figure className="rounded-xl bg-white p-2 lift last:odd:col-span-2 last:odd:w-1/2 last:odd:justify-self-center">
      {missing
        ? <div className="aspect-square grid place-items-center rounded-lg bg-pink-100 text-xs text-[#7A1F45] break-all p-2 text-center">Add {src}</div>
        : <img src={src} alt={caption} onError={() => setMissing(true)} className="aspect-square w-full rounded-lg object-cover" />}
      <figcaption className="font-hand text-lg leading-tight text-center text-[#7A1F45] mt-2">{caption}</figcaption>
    </figure>
  )
}

function Reason({ text, n }) {
  const [open, setOpen] = useState(false)
  return (
    <button onClick={() => setOpen(!open)} aria-expanded={open}
      className={`flex min-h-[7rem] items-center justify-center rounded-2xl p-3 text-center lift transition last:odd:col-span-2 ${open ? 'bg-white text-[#7A1F45] font-hand text-xl leading-tight' : 'gloss text-white text-lg'}`}>
      {open ? text : `Reason ${n} ♥`}
    </button>
  )
}

function App() {
  const [open, setOpen] = useState(false)
  const [opening, setOpening] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [noSong, setNoSong] = useState(false)
  const [bloom, setBloom] = useState(false)
  const [step, setStep] = useState('flowers') // flowers -> letter -> rest
  const audio = useRef(null)

  const play = () => audio.current.play().catch(() => setPlaying(false))
  // One tap: music starts, the lid lifts, then the page opens
  const openBox = () => {
    if (opening) return
    setOpening(true)
    play()
    setTimeout(() => setBloom(true), 2600) // untie, lift the lid, then the bouquet
  }

  const intro = (
    <main className={`${opening ? 'leaving ' : ''}screen one flex flex-col items-center justify-center gap-8 text-center`}>
      <Bouquet />
      <h1 className="max-w-xs text-3xl font-semibold leading-snug">{c.introTitle}</h1>
      <button onClick={openBox} aria-label="Open the gift box" className={`w-[min(17rem,40dvh)] transition active:scale-95 ${opening ? 'opening' : 'float'}`}>
        <GiftBox />
      </button>
      <p className="font-hand text-2xl">{c.introHint}</p>
    </main>
  )

  const page = (
    <main className="pop screen space-y-12 !pb-28">
      <header className="flex flex-col items-center gap-4 text-center">
        <Bouquet />
        <h1 className="text-3xl font-semibold leading-snug">For you, {c.herName} ♥</h1>
      </header>
      <section><Title>Our story</Title>
        <ol className="space-y-3 text-center">
          {c.timeline.map((t) => <li key={t.date} className="rounded-2xl bg-white p-4 lift"><b className="text-[#C2255C]">{t.date}</b><p className="mt-1">{t.text}</p></li>)}
        </ol>
      </section>
      <section><Title>Why I love you</Title>
        <div className="grid grid-cols-2 gap-3">{c.reasons.map((r, i) => <Reason key={r} text={r} n={i + 1} />)}</div>
      </section>
      <section><Title>Our memories</Title>
        <div className="grid grid-cols-2 gap-3">{c.photos.map((p) => <Photo key={p.src} {...p} />)}</div>
      </section>
      {c.lastSurprise && <div className="flex flex-col items-center gap-4 text-center"><Bouquet /><p className="text-xl">{c.lastSurprise}</p></div>}
    </main>
  )

  const flowers = (
    <main className="screen one flex flex-col items-center justify-center gap-4 text-center">
      <div className="bloom w-[min(100%,52dvh)]"><FlowerBouquet /></div>
      {/* CHANGE: bouquet message and button text */}
      <h2 className="text-3xl font-semibold">These are for you</h2>
      <button onClick={() => { setStep('letter') }} className="gloss min-h-[3rem] rounded-full px-8 text-white">See your surprise</button>
    </main>
  )

  const letterScreen = (
    <main className="screen one flex flex-col items-center justify-center gap-4 text-center">
      <h1 className="shrink-0 text-2xl font-semibold">For you, {c.herName} ♥</h1>
      <LoveLetter onNext={() => { setOpen(true); window.scrollTo(0, 0) }} />
    </main>
  )

  return (
    <>
      <audio ref={audio} src={c.song} loop preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setNoSong(true)} />
      <svg width="0" height="0" className="absolute"><radialGradient id="shine" cx=".3" cy=".25" r=".9">
        <stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#5c0028" stopOpacity=".35" />
      </radialGradient></svg>
      {open ? page : !bloom ? intro : step === 'letter' ? letterScreen : flowers}
      {bloom && !noSong && (
        <button onClick={() => (playing ? audio.current.pause() : play())} aria-label={playing ? 'Pause music' : 'Play music'}
          className="gloss fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 h-12 w-12 rounded-full text-white">
          {playing ? '❚❚' : '▶'}
        </button>
      )}
    </>
  )
}


createRoot(document.getElementById('root')).render(<App />)
