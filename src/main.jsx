import './hearts.js'
import React, { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import c from './content'
import GiftBox from './GiftBox'
import FlowerBouquet from './FlowerBouquet'
import Challenge from './Challenge'
import { createWritingSound } from './writingSound'
import { createTypewriterSound } from './typewriterSound'
import { unlockSfx } from './challengeSound'
import { useSaved } from './progress'
import './index.css'

const Tulip = ({ className = 'w-10', color = '#F06595' }) => (
  <svg viewBox="0 0 40 72" className={`drop-shadow-lg ${className}`} aria-hidden="true">
    <path d="M20 34V70" stroke="#5C9E6E" strokeWidth="3" fill="none" />
    <path d="M20 68C6 62 4 48 6 40c10 6 14 16 14 28zM20 68c14-6 16-18 14-26-10 6-14 14-14 26z" fill="#7FBF8E" />
    <path d="M6 6c5 2 9 5 9 5l5-9 5 9s4-3 9-5c3 18-2 30-14 30S3 24 6 6z" fill={color} />
    <path d="M6 6c5 2 9 5 9 5l5-9 5 9s4-3 9-5c3 18-2 30-14 30S3 24 6 6z" fill="url(#shine)" />
  </svg>
)

const Bouquet = ({ small }) => (
  <div className="flex items-end justify-center gap-1">
    <Tulip className={`${small ? 'w-5' : 'w-8'} -rotate-12`} color="#F783AC" />
    <Tulip className={small ? 'w-8' : 'w-12'} color="#D6336C" />
    <Tulip className={`${small ? 'w-5' : 'w-8'} rotate-12`} color="#F783AC" />
  </div>
)

const Title = ({ children, compact }) => (
  <div className={`${compact ? 'mb-2' : 'mb-6'} flex flex-col items-center gap-2 text-center`}>
    {!compact && <Tulip className="w-6" />}
    <h2 className="text-2xl font-semibold">{children}</h2>
  </div>
)

const CPS = 30 // CHANGE: letters written per second (bigger = faster, 20 = slow, 40 = fast)

// A pencil writes the lines with sound. Tapping the letter shows all of it
// Smooth on phones: all the words are laid out once (hidden), then each letter is just switched on.
// No React re-render and no text re-flow per letter.
function Writing({ lines, sound, className, onDone }) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [done, setDone] = useState(calm)
  const card = useRef(null), pencil = useRef(null)
  const written = useRef(0) // letters already switched on

  const key = lines.map((l) => l.text).join('\u0000')
  const body = React.useMemo(() => lines.map((line, i) => (
    <p key={i} className={`whitespace-pre-line ${line.style || ''}`}>
      {Array.from(line.text).map((ch, j) => <span key={j} className="ch">{ch}</span>)}
    </p>
  )), [key])

  React.useLayoutEffect(() => {
    const box = card.current
    const chars = box.querySelectorAll('.ch')
    const total = chars.length
    const show = (to) => { while (written.current < to) chars[written.current++].style.visibility = 'visible' }
    if (done) { show(total); return }

    let target = 0
    const movePencil = () => {
      const tip = pencil.current, i = written.current
      const el = chars[Math.max(0, i - 1)]
      if (!tip || !el) return
      const x = el.offsetLeft + (i ? el.offsetWidth : 0), y = el.offsetTop + el.offsetHeight * 0.76
      tip.style.transform = `translate3d(${x}px, ${y}px, 0)`
      const want = y - box.clientHeight + 48 // keep the pencil in view on small phones
      if (want > box.scrollTop && want > target) { target = want + 24; box.scrollTo({ top: target, behavior: 'smooth' }) }
    }
    movePencil()

    const begin = performance.now() + 900 - (written.current / CPS) * 1000 // pencil appears first
    let raf
    const frame = (now) => {
      const next = Math.min(total, Math.floor(((now - begin) / 1000) * CPS))
      if (next > written.current) {
        show(next)
        sound.current?.stroke(chars[next - 1].textContent)
        movePencil()
      }
      if (next < total) raf = requestAnimationFrame(frame)
      else setDone(true)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [done, key])

  React.useEffect(() => { if (done) { sound.current?.stop(); onDone?.() } }, [done])
  React.useEffect(() => () => sound.current?.stop(), []) // letter folded or closed before it finished: silence the pencil

  return (
    <section ref={card} onClick={() => setDone(true)} className={`lift letter relative ${className}`}>
      {body}
      {!done && (
        <span ref={pencil} className="pencil" aria-hidden="true">
          <svg viewBox="0 0 40 40">
            <path d="M2 38l4-12L30 2l8 8-24 24z" fill="#F783AC" stroke="#8F1745" strokeWidth="1.5" />
            <path d="M2 38l4-12 8 8z" fill="#FFE0C2" /><path d="M2 38l1.5-5 3.5 3.5z" fill="#4A0E2E" />
            <path d="M26 6l8 8 4-4-8-8z" fill="#FFD6E4" stroke="#8F1745" strokeWidth="1.5" />
          </svg>
        </span>)}
    </section>
  )
}

const TYPE_MS = 60 // CHANGE: milliseconds per letter in the intro (bigger = slower, 45 = fast, 80 = slow)

// The intro: types itself in the middle of the screen with typewriter sound. Tapping the text shows all of it
function Typewriter({ lines, button, sound, onNext }) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const chars = lines.map((l) => Array.from(l))
  const all = chars.flat()
  const total = all.length
  const starts = []
  chars.reduce((from, line) => { starts.push(from); return from + line.length }, 0)
  const [n, setN] = useState(calm ? total : 0)
  const done = n >= total

  // The sound is made on the box tap. After a refresh it is made here and wakes up on her first tap
  React.useEffect(() => {
    if (calm) return
    if (!sound.current) sound.current = createTypewriterSound()
    const wake = () => sound.current?.resume()
    window.addEventListener('click', wake, { once: true })
    return () => {
      window.removeEventListener('click', wake)
      const s = sound.current
      sound.current = null
      setTimeout(() => s?.close(), 2000) // let the little bell finish
    }
  }, [])

  // One letter at a time, with a small pause after commas, full stops and new lines
  React.useEffect(() => {
    if (done) return
    const lineStart = n > 0 && starts.includes(n)
    if (lineStart) sound.current?.newline()
    const prev = all[n - 1]
    const wait = n === 0 ? 1100
      : lineStart ? 900
      : /[.!?♥]/.test(prev) ? 420
      : /[,;:]/.test(prev) ? 240
      : TYPE_MS * (0.65 + Math.random() * 0.7)
    const t = setTimeout(() => { sound.current?.key(all[n]); setN(n + 1) }, wait)
    return () => clearTimeout(t)
  }, [n])

  React.useEffect(() => { if (done) sound.current?.ding() }, [done])

  return (
    <main onClick={() => setN(total)} className="pop screen one hello relative flex flex-col items-center justify-center text-center">
      <h1 className="sr-only">{lines.join(' ')}</h1>
      <div aria-hidden="true" className="w-full max-w-xs space-y-4">
        {lines.map((line, i) => {
          const from = starts[i]
          const len = chars[i].length
          const shown = Math.max(0, Math.min(len, n - from))
          const here = n >= from && (n < from + len || (done && i === lines.length - 1))
          return (
            <p key={i} className={i === 0 ? 'mb-6 text-4xl font-semibold text-[#C2255C]' : 'text-xl leading-relaxed'}>
              {chars[i].slice(0, shown).join('')}
              {here && <span className="type-caret" />}
              <span className="invisible">{chars[i].slice(shown).join('')}</span>
            </p>)
        })}
      </div>
      <div className="absolute inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] flex justify-center">
        <button onClick={onNext} className={`gloss min-h-[3rem] rounded-full px-8 text-white transition-opacity duration-700 ${done ? '' : 'invisible opacity-0'}`}>{button}</button>
      </div>
    </main>
  )
}

function WrittenLetter({ onNext, sound }) {
  const [done, setDone] = useState(false)
  const lines = [`Dear ${c.herName},`, ...c.letter, `${c.signOff}\n${c.yourName}`].map((text) => ({ text }))
  return (
    <>
      <Writing lines={lines} sound={sound} className="unfold" onDone={() => setDone(true)} />
      {/* CHANGE: button text after the letter */}
      <button onClick={onNext} className={`gloss min-h-[3rem] shrink-0 rounded-full px-8 text-white transition-opacity duration-700 ${done ? '' : 'invisible opacity-0'}`}>Continue</button>
    </>
  )
}

// Envelope she taps to open. Letter text is in content.js
// Each story starts as a sealed envelope: tap to open, then fold it back
function StoryLetter({ label, date, title, text, paragraphs = text ? [text] : [], song, onOpenSong, onCloseSong, onOpen }) {
  const [state, setState] = useState('closed') // closed -> opening -> open -> folding
  const box = useRef(null)
  const timer = useRef(null)
  const sound = useRef(null)
  React.useEffect(() => () => { clearTimeout(timer.current); sound.current?.close() }, [])
  React.useEffect(() => { if (state === 'open') box.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }) }, [state])
  const lines = [
    { text: date, style: 'text-right' },
    ...(title ? [{ text: title, style: 'text-center font-bold' }] : []),
    ...paragraphs.map((text) => ({ text })),
  ]
  const openIt = () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!sound.current && !calm) sound.current = createWritingSound() // made on her tap so the browser allows sound
    sound.current?.resume()
    if (song && state === 'closed') onOpenSong(song) // this letter's own song
    if (state === 'closed') onOpen?.(label) // counts as read, so the next button can show up
    go('closed', 'opening', 'open', 1300)
  }
  const foldIt = () => {
    sound.current?.stop()
    if (song) onCloseSong(song)
    go('open', 'folding', 'closed', 500)
  }
  const go = (from, during, to, ms) => {
    if (state !== from) return
    setState(during)
    timer.current = setTimeout(() => {
      setState(to)
      if (to === 'closed') box.current?.scrollIntoView({ block: 'center' })
    }, ms)
  }

  return (
    <div ref={box} className="scroll-mt-4">
      {state === 'closed' || state === 'opening' ? (
        <div className="text-center">
          <button onClick={openIt} aria-label={`Open the letter: ${label}`} className={`envelope story-env ${state}`}>
            <span className="back" /><span className="paper">♥</span><span className="front" /><span className="flap" /><span className="seal">♥</span>
          </button>
          <p className="mt-1 font-hand text-xl">Tap to open</p>
        </div>
      ) : (
        <div className={state === 'folding' ? 'fold' : 'unfold'}>
          <Writing lines={lines} sound={sound} className="story-letter" />
          <button onClick={foldIt} className="gloss mx-auto mt-4 block min-h-[2.75rem] rounded-full px-6 text-white">Fold it back</button>
        </div>
      )}
    </div>
  )
}

function LoveLetter({ onNext }) {
  const [state, setState] = useState('closed')
  const sound = useRef(null)
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const openIt = () => {
    if (state !== 'closed') return
    if (!sound.current && !calm) sound.current = createWritingSound() // made on her tap so the browser allows sound
    sound.current?.resume()
    setState('opening'); setTimeout(() => setState('open'), 1300)
  }
  React.useEffect(() => () => sound.current?.close(), [])

  if (state === 'open') return <WrittenLetter onNext={onNext} sound={sound} />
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

// Fades and rises into place when scrolled to, fades softly again when it leaves
function Reveal({ children }) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  React.useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 })
    watch.observe(ref.current)
    return () => watch.disconnect()
  }, [])
  return <div ref={ref}><div className={`reveal ${seen ? 'in' : ''}`}>{children}</div></div>
}

// A polaroid on a string: swings in and develops into colour when scrolled to.
// It only resets after leaving the screen completely, so it never turns pale while she is looking.
function Hanging({ children }) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  React.useEffect(() => {
    const watch = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio >= 0.3) setSeen(true)
      else if (!e.isIntersecting) setSeen(false)
    }, { threshold: [0, 0.3] })
    watch.observe(ref.current)
    return () => watch.disconnect()
  }, [])
  return <div ref={ref} className={`hang ${seen ? 'in' : ''}`}><div className="swing">{children}</div></div>
}

function Photo({ src, caption }) {
  const [missing, setMissing] = useState(false)
  return (
    <figure className="rounded-xl bg-white p-3 lift">
      {missing
        ? <div className="aspect-square grid place-items-center rounded-lg bg-pink-100 text-xs text-[#7A1F45] break-all p-2 text-center">Add {src}</div>
        : <div className="relative">
            <img src={src} alt={caption} loading="lazy" decoding="async" onError={() => setMissing(true)} className="aspect-square w-full rounded-lg object-cover" />
            <span className="develop" aria-hidden="true" />
          </div>}
      <figcaption className="font-hand text-2xl leading-tight text-center text-[#7A1F45] mt-2">{caption}</figcaption>
    </figure>
  )
}

function Reason({ text, title, n }) {
  const [open, setOpen] = useState(false)
  return (
    <button onClick={() => setOpen(!open)} aria-expanded={open}
      className={`flex min-h-[7rem] items-center justify-center rounded-2xl p-3 text-center lift transition last:odd:col-span-2 ${open ? 'bg-white text-[#7A1F45] font-hand text-xl leading-tight' : 'gloss text-white text-lg'}`}>
      {open ? text : title || `Reason ${n}`}
    </button>
  )
}

function App() {
  const [open, setOpen] = useSaved('page', false)
  const [opening, setOpening] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [noSong, setNoSong] = useState(false)
  const [bloom, setBloom] = useSaved('bloom', false)
  const [welcome, setWelcome] = useSaved('welcome', false) // the typewriter intro comes first, before the challenge
  const [began, setBegan] = useState(false)
  const [unlocked, setUnlocked] = useSaved('unlocked', !c.challenge?.on) // challenge first, then the box
  const [step, setStep] = useSaved('step', 'flowers') // flowers -> letter -> rest
  const [part, setPart] = useSaved('part', 0) // 0 story, 1 reasons, 2 memories
  const [read, setRead] = useSaved('read', []) // story letters she has opened
  const allRead = c.timeline.every((t) => read.includes(t.label))
  const audio = useRef(null)
  const typeSound = useRef(null)

  const play = () => audio.current.play().catch(() => setPlaying(false))
  // One music player: a letter swaps in its own song, folding it brings song1 back
  const mainTime = useRef(0)
  const loadSong = (src) => {
    const a = audio.current
    const now = a.getAttribute('src')
    if (now === src) return
    if (now === c.song) mainTime.current = a.currentTime // remember where song1 stopped
    a.src = src
    if (src === c.song) a.currentTime = mainTime.current
  }
  const openSong = (src) => { loadSong(src); play() }
  const closeSong = (src) => {
    const a = audio.current
    if (a.getAttribute('src') !== src) return // another letter's song is playing
    const wasPlaying = !a.paused
    loadSong(c.song)
    if (wasPlaying) play()
  }
  // A letter song that is missing falls back to song1, and a missing song1 falls back to song0
  const songError = () => {
    const now = audio.current.getAttribute('src')
    if (now === c.introSong) setNoSong(true)
    else if (now === c.song) openSong(c.introSong)
    else openSong(c.song)
  }

  // After a refresh, browsers block autoplay, so the music comes back on her first tap
  React.useEffect(() => {
    if (!bloom) return
    const own = [c.song, c.reasonsSong, c.memoriesSong][part]
    if (open && own) loadSong(own) // refreshed on a screen: cue that screen's song
    else if (!open && step === 'letter') loadSong(c.song) // refreshed on the first letter: cue song1
    const resume = (e) => { if (!e.target.closest('[data-music]')) play() }
    window.addEventListener('click', resume, { once: true })
    return () => window.removeEventListener('click', resume)
  }, [])

  // One tap: music starts, the lid lifts, then the page opens
  const openBox = () => {
    if (opening) return
    setOpening(true)
    play()
    setTimeout(() => setBloom(true), 2600) // untie, lift the lid, then the bouquet
  }

  const intro = (
    <main className={`${opening ? 'leaving ' : ''}screen one flex flex-col items-center justify-center gap-4 text-center`}>
      <Bouquet />
      <h1 className="max-w-xs text-3xl font-semibold leading-snug">{c.introTitle}</h1>
      <button onClick={openBox} aria-label="Open the gift box" className={`w-[min(21rem,100%,41dvh)] transition active:scale-95 ${opening ? 'opening' : 'float'}`}>
        <GiftBox />
      </button>
      <p className="font-hand text-2xl">{c.introHint}</p>
    </main>
  )

  // Three screens, each with its own music
  const songs = [c.song, c.reasonsSong || c.song, c.memoriesSong || c.song]
  const goTo = (i) => { setPart(i); openSong(songs[i]); window.scrollTo(0, 0) }
  const next = (i, label, hidden) => <button onClick={() => goTo(i)} className={`gloss-alt mx-auto block min-h-[3rem] rounded-full px-8 text-white transition-opacity duration-700 ${hidden ? 'invisible opacity-0' : ''}`}>{label}</button>

  const page = (
    <main key={part} className={`pop screen flex flex-col ${part === 0 ? 'gap-3 !pt-4 !pb-[4.5rem]' : 'gap-8 !pb-28'}`}>
      <header className="flex flex-col items-center gap-4 text-center">
        <Bouquet small={part === 0} />
      </header>
      {part === 0 && <>
      <section><Title compact>Our story</Title>
        <div className="space-y-4">
          {c.timeline.map((t) => (
            <div key={t.date}>
              <h3 className="mb-1 text-center text-lg font-semibold leading-tight text-[#C2255C]">{t.label}</h3>
              <StoryLetter {...t} onOpenSong={openSong} onCloseSong={closeSong} onOpen={(l) => setRead((r) => (r.includes(l) ? r : [...r, l]))} />
            </div>
          ))}
        </div>
      </section>
        {next(1, 'Why I love you', !allRead)}
      </>}
      {part === 1 && <>
      <section><Title>Why I love you</Title>
        <div className="grid grid-cols-2 gap-3">{c.reasons.map((r, i) => <Reason key={r.text} text={r.text} title={r.title} n={i + 1} />)}</div>
      </section>
        {next(2, 'Our memories')}
      </>}
      {part === 2 && <>
      <section><Title>Our memories</Title>
        <div className="-mx-5 overflow-x-clip px-5 space-y-6">{c.photos.map((p) => <Hanging key={p.src}><Photo {...p} /></Hanging>)}</div>
      </section>
      {c.lastSurprise && <Reveal><div className="flex flex-col items-center gap-4 text-center"><Bouquet /><p className="text-xl">{c.lastSurprise}</p></div></Reveal>}
      </>}
    </main>
  )

  // Back to the previous page (not into the locked challenge)
  const previous = !unlocked || !bloom ? null
    : open ? () => { if (part > 0) goTo(part - 1); else { setOpen(false); window.scrollTo(0, 0) } }
    : step === 'letter' ? () => { setStep('flowers'); openSong(c.introSong) }
    : null

  // First tap: song0 starts and the typewriter begins (sound is made on her tap so the browser allows it)
  const begin = () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!typeSound.current && !calm) typeSound.current = createTypewriterSound()
    typeSound.current?.resume()
    unlockSfx() // the challenge sounds are allowed from this first tap
    play() // song0, it keeps playing until the bouquet
    setBegan(true)
  }
  const tap = (
    <main className="screen one hello flex flex-col items-center justify-center gap-6 text-center">
      <button onClick={begin} aria-label="Begin" className="gloss float grid h-28 w-28 place-items-center rounded-full text-5xl text-white">♥</button>
      <p className="font-hand text-2xl">{c.hello.tapHint}</p>
    </main>
  )
  const hello = <Typewriter {...c.hello} sound={typeSound} onNext={() => setWelcome(true)} />

  // Small restart button: wipes the saved progress and starts from the very beginning. Needs two taps so it is never pressed by accident
  const [sure, setSure] = useState(false)
  const restart = () => {
    if (!sure) { setSure(true); setTimeout(() => setSure(false), 3000); return }
    try { Object.keys(localStorage).filter((k) => k.startsWith('gift:')).forEach((k) => localStorage.removeItem(k)) } catch {}
    window.location.reload()
  }

  const flowers = (
    <main className="screen one flex flex-col items-center justify-center gap-4 text-center">
      <div className="bloom w-[min(100%,52dvh)]"><FlowerBouquet /></div>
      {/* CHANGE: bouquet message and button text */}
      <h2 className="text-3xl font-semibold">These are for you</h2>
      <button onClick={() => { setStep('letter'); openSong(c.song) }} className="gloss min-h-[3rem] rounded-full px-8 text-white">See your surprise</button>
      <button onClick={restart} className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 h-9 -translate-x-1/2 rounded-full border border-[#7A1F45]/25 bg-white/50 px-4 text-sm text-[#7A1F45]/70">
        {sure ? 'Tap again to restart' : 'Restart'}
      </button>
    </main>
  )

  const letterScreen = (
    <main className="screen one flex flex-col items-center justify-center gap-4 text-center">
      <LoveLetter onNext={() => { setOpen(true); window.scrollTo(0, 0) }} />
    </main>
  )

  return (
    <>
      <audio ref={audio} src={c.introSong} loop preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={songError} />
      <svg width="0" height="0" className="absolute"><radialGradient id="shine" cx=".3" cy=".25" r=".9">
        <stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#5c0028" stopOpacity=".35" />
      </radialGradient></svg>
      {!welcome ? (began ? hello : tap) : !unlocked ? <Challenge onReady={() => setUnlocked(true)} /> : open ? page : !bloom ? intro : step === 'letter' ? letterScreen : flowers}
      {previous && (
        <button onClick={previous} className="lift fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-10 h-12 rounded-full bg-white px-5">
          Back
        </button>
      )}
      {bloom && !noSong && (
        <button data-music onClick={() => (playing ? audio.current.pause() : play())} aria-label={playing ? 'Pause music' : 'Play music'}
          className="gloss fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 h-12 w-12 rounded-full text-white">
          {playing ? '❚❚' : '▶'}
        </button>
      )}
    </>
  )
}


createRoot(document.getElementById('root')).render(<App />)
