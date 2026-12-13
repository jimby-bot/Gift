// Shaded bouquet. CHANGE colors in PINKS, or move flowers in the lists: [x, y, tilt, color]
const PINKS = [['#FFC2D8','#F06595','#B02458'], ['#FFE0EB','#FF9DBB','#D6336C'], ['#FF8FB3','#D6336C','#8F1745']]
const TULIPS = [[100,92,-26,1],[170,62,-7,0],[232,66,9,2],[298,98,27,1],[136,128,-15,2],[204,112,2,1],[266,132,17,0],[82,154,-32,0],[320,164,33,2]]
const ROSES = [[168,174,0,0],[240,180,0,1],[204,212,0,2]]
const DAISIES = [[120,200],[288,208],[204,152]]
const petal = (i) => `url(#p${i})`
const BREATH = [[60,128],[118,62],[204,36],[270,56],[340,122],[352,190],[50,196],[142,44],[322,80],[88,86]]
const pop = (i) => ({ animationDelay: `${0.3 + i * 0.09}s` }) // flowers open one by one

export default function FlowerBouquet() {
  return (
    <svg viewBox="0 0 400 480" className="w-full overflow-visible drop-shadow-2xl" role="img" aria-label="Bouquet of pink flowers">
      <defs>
        {PINKS.map(([a, b, d], i) => (
          <radialGradient key={i} id={`p${i}`} cx=".35" cy=".25" r=".85">
            <stop offset="0" stopColor={a} /><stop offset=".55" stopColor={b} /><stop offset="1" stopColor={d} />
          </radialGradient>))}
        <linearGradient id="leaf" x2="1"><stop offset="0" stopColor="#9FD3A8" /><stop offset="1" stopColor="#3F7D55" /></linearGradient>
        <linearGradient id="wrap" x2="1"><stop offset="0" stopColor="#F3B6CB" /><stop offset=".4" stopColor="#FFF5F8" /><stop offset="1" stopColor="#E890AE" /></linearGradient>
      </defs>
      {[...TULIPS, ...ROSES].map(([x, y], i) => <path key={i} d={`M200 360Q${(x + 200) / 2} ${y + 110} ${x} ${y}`} stroke="#4F8F63" strokeWidth="5" fill="none" />)}
      {[[-55, 60], [-32, 75], [32, 75], [55, 60], [0, 90]].map(([r, h], i) =>
        <path key={i} d={`M200 320q-34-${h} 0-${h * 2.6}q34 ${h} 0 ${h * 2.6}z`} fill="url(#leaf)" transform={`rotate(${r} 200 320)`} />)}
      {BREATH.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d={`M0 0L${(200 - x) * 0.4} ${(300 - y) * 0.4}`} stroke="#6FA97F" strokeWidth="1.5" />
          {[[0,0],[-11,7],[10,9],[-3,-12],[12,-6],[-13,-7],[2,15]].map(([a, b], k) => <circle key={k} cx={a} cy={b} r="4.5" fill="#fff" stroke="#F3B6CB" />)}
        </g>))}
      {TULIPS.map(([x, y, r, c], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(1.08)`}><g className="flower" style={pop(i)}>
          <path d="M0-40C14-42 30-30 24-4 20 14 8 24 0 26-8 24-20 14-24-4-30-30-14-42 0-40z" fill={petal(c)} opacity=".85" />
          <path d="M-22-32C-4-30 9-14 9 6 9 24-2 33-9 31-27 24-31-6-22-32z" fill={petal(c)} stroke="#8F1745" strokeOpacity=".25" />
          <path d="M22-32C4-30-9-14-9 6-9 24 2 33 9 31 27 24 31-6 22-32z" fill={petal(c)} stroke="#8F1745" strokeOpacity=".25" />
          <path d="M0-34C16-18 19 4 12 20 6 33-6 33-12 20-19 4-16-18 0-34z" fill={petal(c)} />
          <path d="M-3-24Q-11-4-6 18M3-20Q8-6 6 10" stroke="#fff" strokeOpacity=".45" strokeWidth="1.5" fill="none" />
        </g></g>))}
      {DAISIES.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          {Array.from({ length: 10 }, (_, k) => <ellipse key={k} cy="-15" rx="6" ry="15" fill="#FFF0F5" stroke="#F3A9C2" transform={`rotate(${k * 36})`} />)}
          <circle r="8" fill="#F2B84B" />
        </g>))}
      {ROSES.map(([x, y, , c], i) => (
        <g key={i} transform={`translate(${x} ${y})`}><g className="flower" style={pop(9 + i)}>
          <circle r="36" fill={petal(c)} />
          {[[1, 6], [0.76, 5], [0.54, 4], [0.34, 3]].map(([z, n], ring) => Array.from({ length: n }, (_, k) => (
            <path key={`${ring}-${k}`} d="M-22-10C-24-38 24-38 22-10 12-20-12-20-22-10z" fill={petal(c)} stroke="#fff" strokeOpacity=".4"
              transform={`rotate(${(k * 360) / n + ring * 37}) scale(${z})`} />)))}
          <circle r="4" fill="#8F1745" />
        </g></g>))}
      <path d="M62 196Q130 262 200 250Q270 262 338 196L232 438H168z" fill="url(#wrap)" />
      <path d="M62 196L206 300 168 438zM338 196L194 300 232 438z" fill="url(#wrap)" stroke="#E890AE" />
      <g fill="url(#p2)">
        <path d="M200 372C160 340 130 362 150 384c14 12 34 2 50-12zM200 372c40-32 70-10 50 12-14 12-34 2-50-12z" />
        <path d="M194 376l-28 70 22-8 8 16 10-76zM206 376l28 70-22-8-8 16-10-76z" />
        <circle cx="200" cy="373" r="12" />
      </g>
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} className="fall" style={{ animationDelay: `${i * 0.5}s` }} d="M0 0C9-9 18 0 9 12 0 12-4 6 0 0z" fill={petal(i % 3)}
          transform={`translate(${20 + i * 39} 0)`} />))}
    </svg>
  )
}
