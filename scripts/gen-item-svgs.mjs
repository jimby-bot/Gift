// One-off generator for the flat SVG item illustrations in public/images/items/.
// Run: node scripts/gen-item-svgs.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'images', 'items')
mkdirSync(outDir, { recursive: true })

const wrap = (label, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" role="img" aria-label="${label}">
  <rect width="512" height="512" fill="#f8fafc"/>
${body}
</svg>
`

const ballpen = (ink) => `  <ellipse cx="256" cy="440" rx="120" ry="16" fill="#e2e8f0"/>
  <rect x="230" y="86" width="52" height="96" rx="14" fill="${ink}"/>
  <rect x="276" y="98" width="13" height="66" rx="6" fill="#94a3b8"/>
  <rect x="234" y="176" width="44" height="150" fill="#f3f4f6" stroke="#e5e7eb" stroke-width="3"/>
  <rect x="234" y="176" width="44" height="16" fill="${ink}"/>
  <rect x="234" y="320" width="44" height="48" fill="#d1d5db"/>
  <path d="M234 368h44l-15 52h-14z" fill="#9ca3af"/>
  <path d="M249 420h14l-5 20h-4z" fill="#4b5563"/>`

const marker = (cap, capDark) => `  <ellipse cx="256" cy="444" rx="118" ry="16" fill="#e2e8f0"/>
  <rect x="214" y="84" width="84" height="152" rx="20" fill="${cap}"/>
  <rect x="214" y="222" width="84" height="20" fill="${capDark}"/>
  <rect x="220" y="238" width="72" height="140" fill="#f1f5f9" stroke="#e2e8f0" stroke-width="4"/>
  <rect x="220" y="258" width="72" height="18" fill="${cap}"/>
  <path d="M220 378h72l-12 28h-48z" fill="#e2e8f0"/>
  <path d="M236 406h40l-8 26h-24z" fill="${capDark}"/>`

const chalkBox = (stickFills, boxFill, rimFill, labelFill) => {
  const xs = [166, 222, 278, 334]
  const ys = [150, 132, 156, 140]
  const hs = [180, 198, 174, 190]
  const sticks = xs
    .map((x, i) => `  <rect x="${x}" y="${ys[i]}" width="44" height="${hs[i]}" rx="10" fill="${stickFills[i]}" stroke="#cbd5e1" stroke-width="4"/>`)
    .join('\n')
  return `  <ellipse cx="256" cy="440" rx="150" ry="18" fill="#e2e8f0"/>
${sticks}
  <rect x="132" y="296" width="280" height="26" rx="10" fill="${rimFill}"/>
  <rect x="132" y="310" width="280" height="118" rx="12" fill="${boxFill}"/>
  <rect x="192" y="344" width="160" height="48" rx="8" fill="${labelFill}"/>`
}

const tapeRoll = (outer, edge, core, coreEdge, strip, shine) => `  <ellipse cx="256" cy="430" rx="140" ry="18" fill="#e2e8f0"/>
  <path d="M368 196l100-30 10 42-102 32z" fill="${strip}"/>
  <circle cx="256" cy="262" r="140" fill="${outer}" stroke="${edge}" stroke-width="10"/>
  <circle cx="256" cy="262" r="54" fill="${core}" stroke="${coreEdge}" stroke-width="10"/>
  <path d="M186 182q52-42 122-30" fill="none" stroke="${shine}" stroke-width="16" stroke-linecap="round"/>`

const ream = (band, bandLight, extra = '') => `  <ellipse cx="256" cy="428" rx="152" ry="20" fill="#e2e8f0"/>
${extra}  <rect x="146" y="132" width="220" height="272" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="6"/>
  <rect x="146" y="132" width="220" height="30" rx="12" fill="#f1f5f9"/>
  <rect x="146" y="212" width="220" height="56" fill="${band}"/>
  <rect x="176" y="228" width="160" height="10" rx="5" fill="${bandLight}"/>
  <rect x="176" y="248" width="110" height="10" rx="5" fill="${bandLight}"/>
  <rect x="170" y="320" width="172" height="8" rx="4" fill="#e2e8f0"/>
  <rect x="170" y="344" width="172" height="8" rx="4" fill="#e2e8f0"/>
  <rect x="170" y="368" width="172" height="8" rx="4" fill="#e2e8f0"/>`

const art = {
  'itm-001': ['Ream of A4 bond paper', ream('#1d4ed8', '#93c5fd')],
  'itm-002': [
    'Ream of letter-size bond paper',
    ream('#f59e0b', '#fde68a', '  <rect x="182" y="96" width="150" height="110" rx="8" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="4"/>\n'),
  ],
  'itm-003': ['Black ballpen', ballpen('#111827')],
  'itm-004': ['Blue ballpen', ballpen('#1d4ed8')],
  'itm-005': ['Red ballpen', ballpen('#dc2626')],
  'itm-006': [
    'No. 2 pencil',
    `  <ellipse cx="256" cy="450" rx="110" ry="14" fill="#e2e8f0"/>
  <rect x="232" y="86" width="48" height="46" rx="14" fill="#fca5a5"/>
  <rect x="232" y="126" width="48" height="30" fill="#cbd5e1"/>
  <rect x="232" y="132" width="48" height="5" fill="#94a3b8"/>
  <rect x="232" y="145" width="48" height="5" fill="#94a3b8"/>
  <rect x="232" y="156" width="48" height="200" fill="#fbbf24"/>
  <rect x="232" y="156" width="13" height="200" fill="#f59e0b"/>
  <rect x="267" y="156" width="13" height="200" fill="#f59e0b"/>
  <path d="M232 356h48l-16 54h-16z" fill="#e7c9a0"/>
  <path d="M248 410h16l-8 24z" fill="#374151"/>`,
  ],
  'itm-007': ['Black whiteboard marker', marker('#1f2937', '#111827')],
  'itm-008': ['Blue whiteboard marker', marker('#1d4ed8', '#1e40af')],
  'itm-009': [
    'Box of white chalk',
    chalkBox(['#ffffff', '#ffffff', '#ffffff', '#ffffff'], '#94a3b8', '#64748b', '#f8fafc'),
  ],
  'itm-010': [
    'Box of colored chalk',
    chalkBox(['#ef4444', '#f59e0b', '#22c55e', '#3b82f6'], '#f1f5f9', '#cbd5e1', '#ffffff'),
  ],
  'itm-011': [
    'Long folder',
    `  <ellipse cx="256" cy="428" rx="150" ry="18" fill="#e2e8f0"/>
  <rect x="300" y="120" width="86" height="48" rx="10" fill="#f59e0b"/>
  <rect x="150" y="110" width="212" height="300" rx="10" fill="#d97706"/>
  <rect x="132" y="162" width="248" height="248" rx="10" fill="#fbbf24"/>
  <rect x="132" y="162" width="248" height="14" rx="7" fill="#f59e0b"/>
  <circle cx="256" cy="292" r="20" fill="#b45309"/>
  <rect x="176" y="356" width="160" height="10" rx="5" fill="#f59e0b"/>`,
  ],
  'itm-012': [
    'Expanding folder',
    `  <ellipse cx="256" cy="424" rx="140" ry="18" fill="#e2e8f0"/>
  <g>
    <rect x="236" y="120" width="40" height="290" rx="10" fill="#fcd34d" transform="rotate(-26 256 410)"/>
    <rect x="236" y="120" width="40" height="290" rx="10" fill="#f59e0b" transform="rotate(-13 256 410)"/>
    <rect x="236" y="120" width="40" height="290" rx="10" fill="#fcd34d" transform="rotate(0 256 410)"/>
    <rect x="236" y="120" width="40" height="290" rx="10" fill="#fbbf24" transform="rotate(13 256 410)"/>
    <rect x="236" y="120" width="40" height="290" rx="10" fill="#f59e0b" transform="rotate(26 256 410)"/>
  </g>
  <path d="M150 300h212v110a10 10 0 0 1-10 10H160a10 10 0 0 1-10-10z" fill="#d97706"/>
  <rect x="150" y="336" width="212" height="14" fill="#92400e"/>`,
  ],
  'itm-013': [
    'Heavy-duty stapler',
    `  <ellipse cx="256" cy="416" rx="164" ry="16" fill="#e2e8f0"/>
  <rect x="112" y="340" width="288" height="52" rx="14" fill="#334155"/>
  <rect x="140" y="384" width="46" height="14" rx="7" fill="#1e293b"/>
  <rect x="326" y="384" width="46" height="14" rx="7" fill="#1e293b"/>
  <rect x="124" y="244" width="272" height="62" rx="28" fill="#2563eb"/>
  <rect x="196" y="258" width="150" height="18" rx="9" fill="#1e40af"/>
  <circle cx="146" cy="310" r="24" fill="#94a3b8"/>
  <circle cx="146" cy="310" r="9" fill="#64748b"/>
  <rect x="368" y="298" width="26" height="34" rx="5" fill="#cbd5e1"/>`,
  ],
  'itm-014': [
    'Box of staples wire',
    `  <ellipse cx="256" cy="422" rx="150" ry="18" fill="#e2e8f0"/>
  <g fill="#cbd5e1">
    <rect x="112" y="122" width="8" height="44"/><rect x="134" y="122" width="8" height="44"/>
    <rect x="156" y="122" width="8" height="44"/><rect x="178" y="122" width="8" height="44"/>
    <rect x="200" y="122" width="8" height="44"/><rect x="222" y="122" width="8" height="44"/>
  </g>
  <rect x="106" y="114" width="130" height="14" rx="4" fill="#94a3b8"/>
  <rect x="170" y="252" width="230" height="46" rx="10" fill="#64748b"/>
  <rect x="170" y="280" width="230" height="138" rx="10" fill="#475569"/>
  <rect x="204" y="312" width="162" height="62" rx="8" fill="#e2e8f0"/>
  <rect x="222" y="330" width="126" height="10" rx="5" fill="#94a3b8"/>
  <rect x="222" y="350" width="86" height="10" rx="5" fill="#94a3b8"/>`,
  ],
  'itm-015': [
    'Scissors',
    `  <ellipse cx="256" cy="446" rx="130" ry="14" fill="#e2e8f0"/>
  <path d="M262 280 356 92l26 14-96 182z" fill="#cbd5e1"/>
  <path d="M270 292 176 104l-26 14 96 180z" fill="#e2e8f0"/>
  <path d="M262 296l-42 44" stroke="#1e293b" stroke-width="24" stroke-linecap="round"/>
  <path d="M270 300l42 44" stroke="#1e293b" stroke-width="24" stroke-linecap="round"/>
  <circle cx="196" cy="382" r="46" fill="none" stroke="#1e293b" stroke-width="24"/>
  <circle cx="336" cy="382" r="46" fill="none" stroke="#1e293b" stroke-width="24"/>
  <circle cx="266" cy="290" r="15" fill="#64748b"/>`,
  ],
  'itm-016': ['Roll of transparent tape', tapeRoll('#e0f2fe', '#bae6fd', '#f8fafc', '#cbd5e1', '#bae6fd', '#f0f9ff')],
  'itm-017': ['Roll of masking tape', tapeRoll('#fef3c7', '#fde68a', '#d6a76a', '#b45309', '#fde68a', '#fffbeb')],
  'itm-018': [
    'Pad of sticky notes',
    `  <ellipse cx="256" cy="418" rx="150" ry="18" fill="#e2e8f0"/>
  <path d="M150 232 230 170h200l-80 62z" fill="#fef08a"/>
  <path d="M350 232 430 170v160l-80 62z" fill="#facc15"/>
  <rect x="150" y="232" width="200" height="160" fill="#fde047"/>
  <path d="M350 232l80-62 22 26-80 62z" fill="#fef9c3"/>
  <rect x="150" y="374" width="200" height="18" fill="#eab308"/>
  <rect x="150" y="286" width="200" height="6" fill="#facc15"/>
  <rect x="150" y="330" width="200" height="6" fill="#facc15"/>
  <rect x="186" y="248" width="128" height="10" rx="5" fill="#facc15"/>`,
  ],
  'itm-019': [
    'Long brown envelope',
    `  <ellipse cx="256" cy="398" rx="168" ry="16" fill="#e2e8f0"/>
  <rect x="88" y="176" width="336" height="192" rx="12" fill="#c98f4f"/>
  <path d="M88 188a12 12 0 0 1 12-12h312a12 12 0 0 1 12 12v6L256 306z" fill="#b4763a"/>
  <path d="M100 182l156 118 156-118" fill="none" stroke="#9a5f2c" stroke-width="6"/>
  <rect x="182" y="326" width="148" height="12" rx="6" fill="#b4763a"/>`,
  ],
  'itm-020': [
    'Eraser',
    `  <ellipse cx="256" cy="424" rx="148" ry="18" fill="#e2e8f0"/>
  <path d="M126 236 206 176h246l-80 60z" fill="#ffffff"/>
  <path d="M372 236l80-60v160l-80 60z" fill="#e2e8f0"/>
  <rect x="126" y="236" width="246" height="160" rx="4" fill="#f1f5f9"/>
  <path d="M186 236l80-60h126l-80 60z" fill="#3b82f6"/>
  <rect x="186" y="236" width="126" height="160" fill="#1d4ed8"/>
  <rect x="146" y="306" width="26" height="10" rx="5" fill="#e2e8f0"/>`,
  ],
}

for (const [name, [label, body]] of Object.entries(art)) {
  writeFileSync(join(outDir, `${name}.svg`), wrap(label, body))
}
console.log(`wrote ${Object.keys(art).length} svg files to ${outDir}`)
