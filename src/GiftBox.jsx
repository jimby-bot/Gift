// Realistic gift box drawn in SVG. CHANGE the stopColor values to recolor it
const Grad = ({ id, a, b, c }) => (
  <linearGradient id={id} x1="0" x2="1">
    <stop offset="0" stopColor={a} /><stop offset=".45" stopColor={b} /><stop offset="1" stopColor={c} />
  </linearGradient>
)
const loop = 'M120 74C92 22 38 24 46 56c6 24 48 24 74 18z'

export default function GiftBox({ lock = false }) {
  return (
    <svg viewBox="0 0 240 240" className="w-full overflow-visible" aria-hidden="true">
      <defs>
        <Grad id="box" a="#C2255C" b="#F06595" c="#A61E4D" />
        <Grad id="lid" a="#D6336C" b="#FF87AB" c="#B02458" />
        <Grad id="satin" a="#FFD6E4" b="#FFFFFF" c="#F3A9C2" />
        <radialGradient id="shade"><stop offset="0" stopColor="#7A1F45" stopOpacity=".35" /><stop offset="1" stopColor="#7A1F45" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="120" cy="218" rx="112" ry="16" fill="url(#shade)" />
      <rect x="38" y="104" width="164" height="112" rx="8" fill="url(#box)" />
      <rect x="38" y="104" width="164" height="16" fill="#7A1F45" opacity=".25" />
      <rect className="band" x="106" y="104" width="28" height="112" fill="url(#satin)" />
      {lock && (
        <g className="padlock">
          <path d="M106 146v-10a14 14 0 0128 0v10" fill="none" stroke="#854F0B" strokeWidth="5" />
          <rect x="100" y="144" width="40" height="34" rx="5" fill="#FAC775" stroke="#854F0B" strokeWidth="2" />
          <circle cx="120" cy="158" r="4.5" fill="#854F0B" /><rect x="118.5" y="160" width="3" height="10" fill="#854F0B" />
        </g>)}
      <g className="lid">
        <rect x="26" y="74" width="188" height="36" rx="7" fill="url(#lid)" />
        <rect x="30" y="76" width="180" height="3" rx="1.5" fill="#fff" opacity=".45" />
        <rect className="band" x="105" y="74" width="30" height="36" fill="url(#satin)" />
        <g fill="url(#satin)" stroke="#E899B5" strokeWidth="1.5">
          <path className="tails" d="M116 74L86 98l16 0 4 10 20-32zM124 74l30 24-16 0-4 10-20-32z" />
          <g className="loop-l"><path d={loop} /></g><g className="loop-r"><path d={loop} transform="matrix(-1 0 0 1 240 0)" /></g>
          <rect className="knot" x="107" y="63" width="26" height="22" rx="9" />
        </g>
      </g>
    </svg>
  )
}
