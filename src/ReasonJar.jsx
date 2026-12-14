// "Why I love you": a glass jar of crumpled notes. Tap to open one, tap again to crumple it
// and set it beside the jar. The jar slowly empties; one note inside = one reason not yet read.
// The reasons come from content.js (reasons: title + text)
import React, { useRef, useState } from 'react'
import { useSaved } from './progress'

const css = `
.rj-note { min-height: 10.5rem; box-sizing: border-box; display: flex; flex-direction: column; justify-content: center; padding: .9rem 1rem .9rem 2.6rem; border-radius: .6rem; color: #6B2840; opacity: 0;
  background-color: #F8E4DC; background-image: linear-gradient(90deg, transparent 1.9rem, rgba(214,100,135,.4) 1.9rem, rgba(214,100,135,.4) calc(1.9rem + 1px), transparent calc(1.9rem + 1px)); box-shadow: 0 12px 24px -12px rgba(122,31,69,.45); }
.rj-jar { display: block; width: 100%; max-width: 18rem; margin: 0 auto; }
.rj-lid { transition: transform .5s cubic-bezier(.3,1.4,.5,1); transform-origin: 200px 60px; }
.rj-open .rj-lid { transform: translate(82px,-18px) rotate(28deg); }
.rj-fly { opacity: 0; }
@media (prefers-reduced-motion: reduce) { .rj-lid { transition: none } }
`

// where notes rest inside the jar (rows of 5, bottom first; they are taken from the top)
const inside = (i) => {
  const row = Math.floor(i / 5)
  return { x: 80 + (i % 5) * 35 + (row % 2) * 3, y: 290 - row * 29, r: (i * 97) % 360, s: 1.4 }
}
// where read notes pile up: left and right of the jar in turn
const outside = (k) => {
  const n = Math.floor(k / 2), side = k % 2
  return { x: (side ? [278, 314] : [22, -14])[n % 2], y: 298 - Math.floor(n / 2) * 27, r: (k * 71) % 360, s: 1.15 }
}
const place = ({ x, y, r, s }) => `translate(${x} ${y}) rotate(${r}) scale(${s})`
const move = ({ x, y, r, s }, opacity = 1) => ({ transform: `translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`, opacity })
const NECK = { x: 150, y: 45, r: 200, s: 1.3 }, AIR = { x: 150, y: -20, r: 360, s: 1.9 }
const BODY = 'M95 72H205V92C240 108 254 128 254 160V272C254 298 236 312 208 312H92C64 312 46 298 46 272V160C46 128 60 108 95 92Z'

export default function ReasonJar({ reasons }) {
  const [saved, setRead] = useSaved('jar', 0) // notes already set aside (remembered after a refresh)
  const total = reasons.length
  const read = Math.min(saved, total)
  const [pulled, setPulled] = useState(false) // one note is out of the jar, not yet set aside
  const [open, setOpen] = useState(false) // note is being read
  const busy = useRef(false)
  const note = useRef(null), ball = useRef(null)
  const left = total - read - (pulled ? 1 : 0) // notes still inside
  const done = read === total

  const run = (el, frames, ms, easing) => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    return el.animate(frames, { duration: calm ? 1 : ms, easing }).finished
  }

  const tap = async () => {
    if (busy.current) return
    busy.current = true
    try {
      if (done) setRead(0) // all read: put every note back in the jar
      else if (!open) {
        setPulled(true)
        await run(ball.current, [move(inside(total - 1 - read)), move(NECK), move(AIR, 0)], 900, 'ease-in-out')
        note.current.style.opacity = 1
        await run(note.current, [{ opacity: 0, transform: 'translateY(50px) scale(.1) rotate(-30deg)' }, { opacity: 1, transform: 'none' }], 450, 'cubic-bezier(.3,1.4,.5,1)')
        setOpen(true)
      } else {
        await run(note.current, [{ opacity: 1, transform: 'none' }, { opacity: 1, transform: 'scale(.7,.8) rotate(8deg) skewX(10deg)' }, { opacity: 0, transform: 'translateY(50px) scale(.1) rotate(60deg)' }], 500, 'ease-in')
        note.current.style.opacity = 0
        const to = outside(read)
        await run(ball.current, [move(AIR), move({ x: (150 + to.x) / 2, y: 10, r: 180, s: 1.4 }), move(to)], 850, 'ease-in')
        setRead(read + 1)
        setPulled(false)
        setOpen(false)
      }
    } catch {} // she left the screen mid-animation
    busy.current = false
  }

  const r = open || pulled ? reasons[read] : null
  const hint = done ? 'You read them all ♥ Tap to put them back' : open ? 'Tap again to set it aside' : read ? `${total - read} more inside the jar` : 'Tap the jar, love ♥'
  return (
    <div className="text-center">
      <style>{css}</style>
      <div ref={note} className="rj-note" aria-live="polite">
        {r && <><p className="text-lg font-semibold text-[#C2255C]">{r.title}</p><p className="font-hand text-2xl leading-tight">{r.text}</p></>}
      </div>
      <button onClick={tap} aria-label={done ? 'Put the notes back' : open ? 'Set the note aside' : 'Pull a note from the jar'} className={`rj-jar ${pulled ? 'rj-open' : ''}`}>
        <svg viewBox="-45 -20 390 345" width="100%" overflow="visible">
          <defs>
            <linearGradient id="rj-glass">
              {[['0', '#8E99AE', .5], ['.12', '#fff', .65], ['.35', '#fff', .05], ['.75', '#E8ECF4', .12], ['.92', '#fff', .55], ['1', '#7F8AA0', .55]].map(([o, col, a]) => <stop key={o} offset={o} stopColor={col} stopOpacity={a} />)}
            </linearGradient>
            <linearGradient id="rj-silver">
              {[['0', '#6F7583'], ['.2', '#F7F8FA'], ['.4', '#A9AFBB'], ['.65', '#fff'], ['.85', '#B9BEC9'], ['1', '#666C79']].map(([o, col]) => <stop key={o} offset={o} stopColor={col} />)}
            </linearGradient>
            <g id="rj-ball">
              <path d="M-17-6L-9-15L2-12L11-17L17-6L14 3L18 11L6 17L-4 13L-13 16L-18 6Z" fill="#F8E4DC" stroke="#B9857F" />
              <path d="M-9-15L-3-2L-18 6ZM2-12L-3-2L14 3L5 5L6 17L5 5L-4 13Z" fill="#E6C4BC" stroke="#C99A93" strokeWidth=".7" />
              <path d="M11-17L4-5L17-6Z" fill="#FFF4EF" />
              <path d="M-11-6L-2-7M7 8L13 9M-10 8L-4 6" stroke="#D97C9A" strokeWidth=".8" />
            </g>
          </defs>
          <ellipse cx="150" cy="316" rx="115" ry="9" fill="#7A1F45" opacity=".15" />
          {Array.from({ length: left }, (_, i) => <use key={i} href="#rj-ball" transform={place(inside(i))} />)}
          {Array.from({ length: read }, (_, k) => <use key={k} href="#rj-ball" transform={place(outside(k))} />)}
                    <path d={BODY} fill="url(#rj-glass)" stroke="#9AA3B5" strokeWidth="2" />
          <path d="M66 150C62 190 62 240 68 278" stroke="#fff" strokeWidth="10" strokeLinecap="round" fill="none" opacity=".8" />
          <path d="M236 170V268" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".6" />
          <rect x="92" y="78" width="116" height="9" rx="4" fill="url(#rj-glass)" stroke="#9AA3B5" />
          <rect x="92" y="106" width="116" height="56" rx="8" fill="#FFF8FA" stroke="url(#rj-silver)" strokeWidth="4" />
          <g textAnchor="middle" fontSize="17" fontStyle="italic" fill="#7A1F45"><text x="150" y="130">Reasons I</text><text x="150" y="151">love you</text></g>
          {/* the moving note is drawn last so it passes in front */}
          <g ref={ball} className="rj-fly"><use href="#rj-ball" /></g>
          <g className="rj-lid">
            <rect x="86" y="38" width="128" height="38" rx="7" fill="url(#rj-silver)" stroke="#6F7583" />
            <ellipse cx="150" cy="39" rx="63" ry="9" fill="url(#rj-silver)" stroke="#8A909E" />
            <path d="M87 56H213M87 66H213" stroke="#6F7583" opacity=".5" />
          </g>
        </svg>
      </button>
      <p className="font-hand text-xl">{hint}</p>
    </div>
  )
}
