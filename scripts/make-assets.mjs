// Generates the paper textures and the illustrated sample photographs in /public.
// Everything is drawn from code, so the app ships with no third-party imagery.
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

const TEX = 'public/textures'
const OUT = 'public/samples'
await mkdir(TEX, { recursive: true })
await mkdir(OUT, { recursive: true })

const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** Value noise that wraps at `period` cells, so tiles repeat without seams. */
function noise(seed, period) {
  const r = rng(seed)
  const g = Float32Array.from({ length: period * period }, r)
  const s = (t) => t * t * (3 - 2 * t)
  return (u, v) => {
    const x = u * period, y = v * period
    const x0 = Math.floor(x), y0 = Math.floor(y)
    const fx = s(x - x0), fy = s(y - y0)
    const at = (a, b) => g[((b % period + period) % period) * period + ((a % period + period) % period)]
    const top = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx
    const bot = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx
    return top * (1 - fy) + bot * fy
  }
}

/** shade(u,v,x,y) -> -1..1. Negative darkens the paper, positive lightens it. */
async function texture(name, size, shade) {
  const buf = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const s = Math.max(-1, Math.min(1, shade(x / size, y / size, x, y)))
    const i = (y * size + x) * 4
    if (s < 0) { buf[i] = 88; buf[i + 1] = 62; buf[i + 2] = 36 } else { buf[i] = buf[i + 1] = 255; buf[i + 2] = 250 }
    buf[i + 3] = Math.round(Math.abs(s) * 255)
  }
  await sharp(buf, { raw: { width: size, height: size, channels: 4 } }).webp({ quality: 72, alphaQuality: 70 }).toFile(`${TEX}/${name}.webp`)
}

const r = rng(11)
const nA = noise(1, 8), nB = noise(2, 32), nC = noise(3, 90), nD = noise(4, 4)
const jobs = []
jobs.push(texture('grain', 320, (u, v) => (nA(u, v) - 0.5) * 0.07 + (nC(u, v) - 0.5) * 0.09 + (r() - 0.5) * 0.12))
jobs.push(texture('linen', 320, (u, v, x, y) => {
  const w = ((x % 4) < 2 ? 1 : -1) * (0.5 + nB(u, v * 0.25)) + ((y % 4) < 2 ? 1 : -1) * (0.5 + nB(v, u * 0.25))
  return w * 0.05 + (r() - 0.5) * 0.09 + (nA(u, v) - 0.5) * 0.06
}))
const flecks = Array.from({ length: 170 }, () => ({ x: r(), y: r(), a: r() * 3.14, l: 0.006 + r() * 0.02, d: r() > 0.45 ? -1 : 0.7 }))
jobs.push(texture('fibre', 400, (u, v) => {
  let s = (nA(u, v) - 0.5) * 0.12 + (nB(u, v) - 0.5) * 0.08 + (r() - 0.5) * 0.12
  for (const f of flecks) {
    const dx = u - f.x, dy = v - f.y
    if (Math.abs(dx) > 0.03 || Math.abs(dy) > 0.03) continue
    const al = dx * Math.cos(f.a) + dy * Math.sin(f.a), ac = -dx * Math.sin(f.a) + dy * Math.cos(f.a)
    if (Math.abs(al) < f.l && Math.abs(ac) < 0.0016) s += 0.2 * f.d
  }
  return s
}))
const facets = Array.from({ length: 34 }, () => ({ x: r(), y: r(), nx: r() * 2 - 1, ny: r() * 2 - 1, t: (r() - 0.5) * 0.045 }))
jobs.push(texture('crumple', 512, (u, v) => {
  const wu = u + (nA(u, v) - 0.5) * 0.09 + (nB(u, v) - 0.5) * 0.02, wv = v + (nA(v, u) - 0.5) * 0.09 + (nB(v, u) - 0.5) * 0.02
  let d1 = 9, d2 = 9, f = facets[0]
  for (const c of facets) for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
    const d = Math.hypot(wu - c.x - ox, wv - c.y - oy)
    if (d < d1) { d2 = d1; d1 = d; f = c } else if (d < d2) d2 = d
  }
  const edge = d2 - d1
  const crease = edge < 0.012 ? (1 - edge / 0.012) * (f.nx > 0 ? 0.2 : -0.17) : 0
  return f.t + crease * 0.34 + (wu * f.nx + wv * f.ny) * 0.05 + (r() - 0.5) * 0.08
}))
jobs.push(texture('cork', 400, (u, v) => {
  const n = nC(u, v) * 0.6 + nB(u, v) * 0.4 + (r() - 0.5) * 0.12, m = nB(v, u)
  return (n > 0.62 ? -(n - 0.62) * 1.7 : 0) + (m > 0.7 ? (m - 0.7) * 0.7 : 0) + (nD(u, v) - 0.5) * 0.1 + (r() - 0.5) * 0.22
}))

/* ---------- Illustrated photographs ---------- */
const q = rng(77)
const R = (a, b) => a + q() * (b - a)
const lg = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`
const rg = (id, stops, cx = 0.5, cy = 0.5, rr = 0.5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${rr}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`
const blur = (id, s) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${s}"/></filter>`
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
/** A rolling ridge line closed at the bottom of the frame. */
const ridge = (w, h, y, amp, step, jag = 0.5) => {
  let d = `M-10 ${h + 10}L-10 ${y}`
  let py = y
  for (let x = 0; x <= w + step; x += step) {
    const ny = y + Math.sin(x / (step * 2.3) + y) * amp * (1 - jag) + R(-amp, amp) * jag
    d += `Q${x - step / 2} ${(py + ny) / 2 + R(-amp, amp) * 0.15} ${x} ${ny}`
    py = ny
  }
  return d + `L${w + 10} ${h + 10}Z`
}
const grass = (w, y0, y1, n, cols, len = 40) => many(n, () => {
  const x = R(-10, w + 10), y = R(y0, y1), l = R(len * 0.5, len), b = R(-14, 14)
  return `<path d="M${x} ${y}q${b * 0.3} ${-l * 0.6} ${b} ${-l}" stroke="${cols[Math.floor(q() * cols.length)]}" stroke-width="${R(1.2, 3)}" fill="none" stroke-linecap="round" opacity="${R(0.5, 1)}"/>`
})

/** A figure seen from behind, feet at (x,y). */
const person = (x, y, h, c, { dress = false, hair = 'short', lean = 0 } = {}) => {
  const k = h / 100
  const body = dress
    ? 'M-9 -80C-13 -78 -13 -66 -9 -56C-14 -44 -18 -30 -19 -22C-8 -17 8 -17 19 -22C18 -30 14 -44 9 -56C13 -66 13 -78 9 -80C4 -83 -4 -83 -9 -80Z'
    : 'M-10 -80C-14 -78 -14 -62 -12 -46L-11 -40L11 -40L12 -46C14 -62 14 -78 10 -80C4 -83 -4 -83 -10 -80Z'
  const legs = dress
    ? 'M-9 -24L-8 0L-3 0L-2 -24ZM2 -24L3 0L8 0L9 -24Z'
    : 'M-11 -44L-10 0L-3 0L-0.500 -36L3 0L10 0L11 -44Z'
  const hairs = { short: '<ellipse cx="0" cy="-92.500" rx="7.200" ry="7.600"/>', long: '<path d="M-8 -93C-8 -103 8 -103 8 -93C9 -84 10 -76 7 -70C3 -67 -3 -67 -7 -70C-10 -76 -9 -84 -8 -93Z"/>', bun: '<circle cx="0" cy="-92" r="7"/><circle cx="0" cy="-101" r="4"/>' }
  return `<g transform="translate(${x} ${y}) scale(${k}) rotate(${lean})"><path d="${legs}" fill="${c.legs}"/><path d="${body}" fill="${c.top}"/><circle cx="0" cy="-91" r="6.800" fill="${c.hair}"/><g fill="${c.hair}">${hairs[hair]}</g></g>`
}
const arm = (x1, y1, x2, y2, c, w) => `<path d="M${x1} ${y1}Q${(x1 + x2) / 2 + 3} ${Math.max(y1, y2) - 4} ${x2} ${y2}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`

const scenes = {}

scenes['family-sunset'] = () => {
  const w = 1000, h = 800
  const c = (top, hair = '#33221b') => ({ top, legs: '#3f2f2a', hair })
  return [w, h, `${lg('s', [[0, '#8fa3a8'], [0.35, '#e5b99a'], [0.62, '#f6d7a0'], [1, '#fbe9c0']])}${rg('sun', [[0, '#fffbe6'], [0.25, '#ffedb4', 0.9], [1, '#ffd98c', 0]])}${lg('f', [[0, '#c79a58'], [1, '#6d4f2c']])}${blur('b', 5)}`,
    `<rect width="${w}" height="${h}" fill="url(#s)"/><circle cx="610" cy="400" r="330" fill="url(#sun)"/><circle cx="610" cy="400" r="46" fill="#fffdf0"/>
    <path d="${ridge(w, h, 440, 26, 120)}" fill="#c69a82" opacity=".75"/><path d="${ridge(w, h, 482, 18, 90)}" fill="#a1785a" opacity=".85"/>
    <path d="${ridge(w, h, 540, 8, 200, 0.2)}" fill="url(#f)"/>${grass(w, 550, 690, 420, ['#e4bd76', '#b98a48', '#8c6534', '#f0d298'], 44)}
    ${person(392, 700, 300, c('#5d6b62'))}${person(604, 700, 276, c('#b2665c'), { dress: true, hair: 'long' })}${person(478, 704, 158, c('#d9a94e'), { hair: 'short' })}${person(536, 704, 136, c('#e7d3bd'), { dress: true, hair: 'bun' })}
    ${arm(425, 480, 456, 598, '#5d6b62', 17)}${arm(576, 492, 555, 610, '#b2665c', 13)}${arm(493, 592, 522, 618, '#d9a94e', 9)}
    ${grass(w, 690, 830, 760, ['#caa05b', '#7b5a2e', '#5c4322', '#e0b970'], 72)}<rect width="${w}" height="${h}" fill="url(#sun)" opacity=".28"/>`]
}

scenes['mountain-lake'] = () => {
  const w = 800, h = 1000
  const peaks = `<path d="M-20 560L120 380L190 440L340 210L450 370L520 320L660 480L820 400L820 600L-20 600Z" fill="#7b8b8d"/><path d="M340 210L276 312L318 300L338 340L372 296L412 318Z M120 380L86 424L122 416L148 404Z M520 320L488 344L520 352L556 362Z" fill="#f7f1e4"/><path d="M340 210L450 370L520 320L660 480L820 400L820 600L380 600L372 400Z" fill="#54666a" opacity=".45"/>`
  const pines = (y, n, s, col) => many(n, () => { const x = R(-20, 820), k = R(0.6, 1.3) * s; return `<path d="M${x} ${y - 90 * k}L${x + 20 * k} ${y - 40 * k}L${x + 12 * k} ${y - 40 * k}L${x + 28 * k} ${y}L${x - 28 * k} ${y}L${x - 12 * k} ${y - 40 * k}L${x - 20 * k} ${y - 40 * k}Z" fill="${col}"/>` })
  return [w, h, `${lg('s', [[0, '#9dbabd'], [0.6, '#e9ddc6'], [1, '#f6e6cb']])}${lg('l', [[0, '#a9bdb6'], [0.5, '#6d8f8f'], [1, '#33535a']])}${blur('b', 7)}${blur('m', 26)}`,
    `<rect width="${w}" height="${h}" fill="url(#s)"/>${peaks}<rect x="-40" y="500" width="880" height="80" fill="#f3e8d2" opacity=".65" filter="url(#m)"/>
    ${pines(604, 46, 0.8, '#5b7364')}${pines(620, 40, 1.05, '#3d574b')}<rect y="616" width="${w}" height="400" fill="url(#l)"/>
    <g transform="translate(0 1232) scale(1 -1)" opacity=".38" filter="url(#b)">${peaks}</g>
    ${many(70, () => `<rect x="${R(-40, 760)}" y="${R(630, 990)}" width="${R(40, 210)}" height="${R(1, 3)}" rx="2" fill="#f7eed9" opacity="${R(0.08, 0.4)}"/>`)}
    <g transform="translate(470 800)"><path d="M-96 0C-60 34 70 34 108 -4C60 6 -50 8 -96 0Z" fill="#9b4f3c"/><path d="M-96 0C-50 8 60 6 108 -4L100 -8C50 0 -50 0 -90 -4Z" fill="#d38b63"/><path d="M-12 0C-20 -34 -12 -54 4 -56C20 -54 24 -30 20 0Z" fill="#e3b04f"/><circle cx="4" cy="-68" r="13" fill="#3b2a22"/><path d="M-50 -44L52 26" stroke="#5b3d26" stroke-width="5"/></g>`]
}

scenes['beach'] = () => {
  const w = 1000, h = 800
  const shore = (o) => `M-20 ${330 + o}C130 ${280 + o} 230 ${420 + o} 390 ${372 + o}S640 ${300 + o} 760 ${372 + o}S930 ${392 + o} 1020 ${322 + o}`
  const umb = (x, y, s, a, b) => `<ellipse cx="${x + 22}" cy="${y + 26}" rx="${s}" ry="${s * 0.96}" fill="#7a5a34" opacity=".35" filter="url(#b)"/>${many(10, (i) => { const p = (k) => { const t = (k / 10) * 6.283; return `${x + Math.cos(t) * s} ${y + Math.sin(t) * s}` }; return `<path d="M${x} ${y}L${p(i)}A${s} ${s} 0 0 1 ${p(i + 1)}Z" fill="${i % 2 ? a : b}"/>` })}<circle cx="${x}" cy="${y}" r="5" fill="#fff"/>`
  const towel = (x, y, rot, col) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="4" y="6" width="58" height="112" fill="#7a5a34" opacity=".3" filter="url(#b)"/><rect width="56" height="110" rx="3" fill="${col}"/>${many(5, (i) => `<rect y="${10 + i * 20}" width="56" height="8" fill="#fff8ea" opacity=".75"/>`)}</g>`
  return [w, h, `${lg('sea', [[0, '#2f7f88'], [0.7, '#66b3ad'], [1, '#b5dccb']])}${lg('sand', [[0, '#e3c493'], [1, '#f2dcb4']])}${blur('b', 6)}${blur('c', 14)}`,
    `<rect width="${w}" height="${h}" fill="url(#sand)"/><path d="${shore(46)}L1020 -20L-20 -20Z" fill="#c9a673" opacity=".8" filter="url(#b)"/><path d="${shore(0)}L1020 -20L-20 -20Z" fill="url(#sea)"/>
    <path d="${shore(6)}" stroke="#fffaf0" stroke-width="22" fill="none" opacity=".95" stroke-linecap="round"/><path d="${shore(-34)}" stroke="#fffaf0" stroke-width="7" fill="none" opacity=".7" stroke-dasharray="90 24 40 16"/><path d="${shore(-92)}" stroke="#fffaf0" stroke-width="12" fill="none" opacity=".35" filter="url(#b)"/><path d="${shore(-170)}" stroke="#d8f0e6" stroke-width="9" fill="none" opacity=".3" filter="url(#b)"/>
    ${many(500, () => `<circle cx="${R(0, w)}" cy="${R(450, h)}" r="${R(0.6, 2)}" fill="${q() > 0.5 ? '#b58f59' : '#fff3d8'}" opacity=".6"/>`)}
    ${towel(250, 560, 18, '#c9796d')}${towel(660, 520, -12, '#7d9a86')}${towel(738, 528, -8, '#dba95a')}${umb(222, 560, 74, '#c9665a', '#fbf1de')}${umb(640, 600, 84, '#e3b45f', '#fbf1de')}${umb(866, 690, 70, '#7c9c8c', '#fbf1de')}${umb(440, 716, 64, '#d99a92', '#fbf1de')}`]
}

scenes['home'] = () => {
  const w = 1000, h = 800
  const win = (x, y, a = 62, b = 78) => `<rect x="${x - 6}" y="${y - 6}" width="${a + 12}" height="${b + 12}" fill="#f7efe0"/><rect x="${x}" y="${y}" width="${a}" height="${b}" fill="url(#g)"/><path d="M${x + a / 2} ${y}v${b}M${x} ${y + b / 2}h${a}" stroke="#f7efe0" stroke-width="5"/>`
  const bush = (x, y, s, cols) => many(Math.round(s * 1.7), () => { const t = R(0, 6.28), d = Math.sqrt(q()) * s; return `<circle cx="${x + Math.cos(t) * d}" cy="${y + Math.sin(t) * d * 0.7}" r="${R(5, 9) + s * 0.05}" fill="${cols[Math.floor(q() * cols.length)]}"/>` })
  return [w, h, `${lg('s', [[0, '#7f97a1'], [0.6, '#d9b9a4'], [1, '#f2d5b0']])}${lg('g', [[0, '#ffe6a0'], [1, '#f6bd62']])}${rg('gl', [[0, '#ffdc8c', 0.7], [1, '#ffdc8c', 0]])}${blur('b', 10)}`,
    `<rect width="${w}" height="${h}" fill="url(#s)"/><path d="${ridge(w, h, 440, 30, 140)}" fill="#8d9a86" opacity=".7"/>${bush(120, 420, 170, ['#6c7e5f', '#7f8f6b', '#58694f'])}${bush(890, 420, 150, ['#6c7e5f', '#83936e', '#58694f'])}
    <rect y="600" width="${w}" height="220" fill="#8a9a6a"/><path d="M455 600L545 600L690 820L330 820Z" fill="#dcc7a3"/>
    <rect x="680" y="190" width="54" height="120" fill="#a4695a"/><rect x="674" y="180" width="66" height="18" fill="#8c5548"/>
    <rect x="250" y="360" width="500" height="250" fill="#f0e3cb"/>${many(12, (i) => `<rect x="250" y="${372 + i * 20}" width="500" height="1.500" fill="#cdb996"/>`)}
    <path d="M206 372L330 206L670 206L794 372Z" fill="#7a5145"/>${many(8, (i) => `<path d="M${212 + i * 15} ${364 - i * 20}H${788 - i * 15}" stroke="#5f3c33" stroke-width="2" opacity=".6"/>`)}<path d="M418 366L500 262L582 366Z" fill="#f0e3cb"/><path d="M404 372L500 248L596 372" stroke="#f7efe0" stroke-width="12" fill="none"/>
    ${win(474, 302, 52, 50)}${win(292, 420)}${win(380, 420, 40, 78)}${win(646, 420)}${win(580, 420, 40, 78)}<rect x="462" y="438" width="78" height="172" fill="#f7efe0"/><rect x="470" y="446" width="62" height="164" fill="#5f7a6d"/><rect x="480" y="458" width="42" height="50" fill="url(#g)"/><circle cx="523" cy="534" r="4" fill="#e6c26e"/>
    <circle cx="323" cy="460" r="130" fill="url(#gl)"/><circle cx="677" cy="460" r="130" fill="url(#gl)"/><circle cx="500" cy="480" r="130" fill="url(#gl)"/>
    ${bush(290, 618, 66, ['#6b7f57', '#849668', '#d98f8c', '#f1d8cf'])}${bush(710, 618, 70, ['#6b7f57', '#849668', '#e9b7a8', '#f5e6d2'])}${bush(180, 640, 50, ['#71845b', '#8c9c6d', '#e0a94e'])}${bush(830, 640, 54, ['#71845b', '#8c9c6d', '#c77b78'])}
    ${grass(w, 640, 810, 380, ['#a3b07c', '#74865a', '#5f704a', '#c2c793'], 26)}`]
}

scenes['balloons'] = () => {
  const w = 800, h = 1000
  const bal = (x, y, s, a, b, c) => `<g transform="translate(${x} ${y}) scale(${s})"><clipPath id="k${x}"><path d="M0 -110C70 -110 104 -58 100 -8C96 44 44 82 26 112L-26 112C-44 82 -96 44 -100 -8C-104 -58 -70 -110 0 -110Z"/></clipPath><g clip-path="url(#k${x})"><rect x="-110" y="-120" width="220" height="240" fill="${a}"/><path d="M0 -114C-60 -60 -60 60 -16 116L16 116C60 60 60 -60 0 -114Z" fill="${b}"/><path d="M0 -114C-22 -60 -22 60 -5 116L5 116C22 60 22 -60 0 -114Z" fill="${a}"/><rect x="-110" y="-22" width="220" height="24" fill="${c}"/><rect x="-110" y="-120" width="220" height="240" fill="url(#sh)"/></g><path d="M-24 112L-15 142M24 112L15 142M0 112V142" stroke="#5b4130" stroke-width="2"/><rect x="-17" y="142" width="34" height="26" rx="4" fill="#8b5e3a"/></g>`
  return [w, h, `${lg('s', [[0, '#8db0b8'], [0.45, '#ecd3bd'], [0.8, '#f7e3bd'], [1, '#f3d3a0']])}${lg('sh', [[0, '#fff', 0.28], [0.5, '#fff', 0], [1, '#3a2014', 0.36]], 1, 0.2)}${blur('b', 18)}`,
    `<rect width="${w}" height="${h}" fill="url(#s)"/>${many(7, () => `<ellipse cx="${R(0, 800)}" cy="${R(90, 560)}" rx="${R(90, 210)}" ry="${R(12, 30)}" fill="#fff8ea" opacity=".5" filter="url(#b)"/>`)}
    <path d="${ridge(w, h, 720, 40, 130)}" fill="#b9a094"/><path d="${ridge(w, h, 780, 34, 110)}" fill="#a3866f"/><path d="${ridge(w, h, 850, 26, 150)}" fill="#7b7a56"/><path d="${ridge(w, h, 920, 16, 170)}" fill="#565c3f"/>
    ${bal(300, 330, 1.5, '#c56b5c', '#f3e2c3', '#e0a94e')}${bal(612, 520, 0.82, '#6f8f86', '#f3e2c3', '#d99a92')}${bal(640, 190, 0.5, '#dfab53', '#fbf1de', '#b2665c')}${bal(150, 660, 0.42, '#d99a92', '#fbf1de', '#7b8b6b')}${bal(470, 700, 0.3, '#8b6f9a', '#f3e2c3', '#e0a94e')}`]
}

scenes['coffee-journal'] = () => {
  const w = 1000, h = 1000
  const leaf = (x, y, rot, s) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M0 0C10 -120 0 -250 -6 -330" stroke="#6d7c58" stroke-width="5" fill="none"/>${many(9, (i) => `<ellipse cx="${i % 2 ? 34 : -34}" cy="${-30 - i * 34}" rx="34" ry="23" transform="rotate(${i % 2 ? -28 : 28} ${i % 2 ? 34 : -34} ${-30 - i * 34})" fill="${i % 3 ? '#93a582' : '#7d9070'}"/>`)}</g>`
  return [w, h, `${lg('t', [[0, '#d9c3a3'], [1, '#c0a27c']], 1, 1)}${rg('c', [[0, '#b07a4c'], [0.8, '#7d4e2c'], [1, '#5e371d']])}${blur('b', 16)}${lg('pg', [[0, '#fbf5e6'], [0.86, '#f3e8d1'], [1, '#cbb792']], 1, 0)}${lg('pg2', [[0, '#cbb792'], [0.14, '#f3e8d1'], [1, '#fbf5e6']], 1, 0)}`,
    `<rect width="${w}" height="${h}" fill="url(#t)"/>${many(16, (i) => `<path d="M-10 ${i * 64 + R(0, 20)}Q500 ${i * 64 + R(-26, 40)} 1010 ${i * 64 + R(0, 20)}" stroke="#a8865c" stroke-width="${R(1, 4)}" opacity=".35" fill="none"/>`)}
    <path d="M-40 640L330 1040L-40 1040Z" fill="#c58f86" opacity=".9"/><path d="M-40 700L280 1040" stroke="#f4dccf" stroke-width="5" stroke-dasharray="14 9"/>
    <g transform="translate(560 590) rotate(-12)"><rect x="-330" y="-240" width="670" height="500" fill="#4a2f1c" opacity=".5" filter="url(#b)"/><rect x="-338" y="-248" width="676" height="496" rx="10" fill="#8c5c46"/><rect x="-324" y="-236" width="324" height="472" fill="url(#pg)"/><rect y="-236" width="324" height="472" fill="url(#pg2)"/>
    ${many(12, (i) => `<path d="M-292 ${-180 + i * 32}q${R(20, 60)} -7 ${R(90, 130)} 0t${R(70, 130)} 0" stroke="#6b5140" stroke-width="3.500" fill="none" opacity=".75"/>`)}<rect x="60" y="-190" width="210" height="160" fill="#fff"/><rect x="70" y="-180" width="190" height="120" fill="#8fb0ae"/><path d="M70 -60L130 -130L170 -90L200 -120L260 -60Z" fill="#5f7a6d"/>${many(5, (i) => `<path d="M52 ${20 + i * 34}q${R(20, 60)} -7 ${R(80, 120)} 0t${R(40, 90)} 0" stroke="#6b5140" stroke-width="3.500" fill="none" opacity=".75"/>`)}</g>
    <g transform="translate(270 280)"><ellipse cx="24" cy="30" rx="190" ry="186" fill="#4a2f1c" opacity=".45" filter="url(#b)"/><circle r="182" fill="#f6eddb"/><circle r="150" fill="#eadcc2"/><path d="M96 -40C170 -70 196 -10 150 26C128 42 104 34 96 26" stroke="#f9f2e3" stroke-width="24" fill="none"/><circle r="118" fill="#fbf5e8"/><circle r="102" fill="url(#c)"/><path d="M0 62C-66 16 -60 -44 -24 -44C-6 -44 0 -26 0 -18C0 -26 6 -44 24 -44C60 -44 66 16 0 62Z" fill="#f2dfbf"/><path d="M0 40C-40 8 -38 -26 -18 -26C-6 -26 0 -12 0 -4C0 -12 6 -26 18 -26C38 -26 40 8 0 40Z" fill="#c1905f"/></g>
    <g transform="translate(16 20)" opacity=".35" filter="url(#b)">${leaf(850, 330, 30, 1)}</g>${leaf(850, 330, 30, 1)}${leaf(960, 420, -8, 0.8)}
    <g transform="translate(700 880) rotate(-28)"><rect x="6" y="12" width="280" height="15" rx="7" fill="#4a2f1c" opacity=".5" filter="url(#b)"/><rect width="280" height="17" rx="8" fill="#3f4b45"/><rect x="200" width="12" height="17" fill="#d9b45e"/><path d="M0 1L-26 8.500L0 16Z" fill="#d9b45e"/></g>`]
}

scenes['window-flowers'] = () => {
  const w = 800, h = 1000
  const bloom = (x, y, s, c, d) => `<g transform="translate(${x} ${y}) rotate(${R(0, 60)}) scale(${s})">${many(9, (i) => `<ellipse cy="-30" rx="17" ry="33" transform="rotate(${i * 40})" fill="${c}"/>`)}${many(7, (i) => `<ellipse cy="-17" rx="11" ry="21" transform="rotate(${i * 51 + 20})" fill="${d}"/>`)}<circle r="10" fill="#e2b25a"/></g>`
  const stems = [[310, 330], [392, 250], [470, 318], [350, 430], [446, 430], [250, 430], [540, 410], [400, 360]]
  return [w, h, `${lg('w', [[0, '#eddcc4'], [1, '#d9c1a2']])}${lg('o', [[0, '#cfdedb'], [0.6, '#f4ecd6'], [1, '#c4cfaa']])}${lg('v', [[0, '#f9f3e6'], [0.6, '#e2d2b8'], [1, '#b89f7e']], 1, 0)}${lg('ray', [[0, '#fff6d8', 0.7], [1, '#fff6d8', 0]], 1, 1)}${blur('b', 14)}${blur('c', 30)}`,
    `<rect width="${w}" height="${h}" fill="url(#w)"/><rect x="150" y="40" width="560" height="700" fill="#fbf4e6"/><rect x="176" y="66" width="508" height="648" fill="url(#o)"/><g filter="url(#c)">${many(16, () => `<circle cx="${R(180, 680)}" cy="${R(440, 720)}" r="${R(30, 70)}" fill="${q() > 0.4 ? '#9db086' : '#c9d3a6'}"/>`)}</g><path d="M430 66V714M176 380H684" stroke="#fbf4e6" stroke-width="20"/>
    <path d="M0 0H190C170 260 210 520 120 780C80 800 40 790 0 800Z" fill="#fdf7ea" opacity=".9"/><path d="M60 0C70 260 40 520 50 790M120 0C130 260 110 520 90 790" stroke="#dccbad" stroke-width="6" fill="none" opacity=".7"/>
    <rect y="740" width="${w}" height="280" fill="#b98d63"/><rect y="740" width="${w}" height="14" fill="#dcb78c"/><ellipse cx="450" cy="900" rx="190" ry="30" fill="#5a3a20" opacity=".5" filter="url(#b)"/>
    ${stems.map(([x, y]) => `<path d="M400 640Q${(x + 400) / 2 + 10} ${(y + 640) / 2 + 40} ${x} ${y}" stroke="#74855a" stroke-width="7" fill="none"/>`).join('')}${many(26, () => { const x = R(230, 570), y = R(330, 580); return `<ellipse cx="${x}" cy="${y}" rx="11" ry="36" transform="rotate(${(x - 400) * 0.3 + R(-20, 20)} ${x} ${y})" fill="${q() > 0.5 ? '#869a6c' : '#a3b288'}"/>` })}
    ${stems.map(([x, y], i) => bloom(x, y, R(1.1, 1.55), ['#e3a8a0', '#f7e6d6', '#d98880', '#efc3a2'][i % 4], ['#d0857d', '#efcfb4', '#b9605a', '#e0a076'][i % 4])).join('')}
    <path d="M346 610H454C446 650 500 700 500 780C500 850 460 894 400 894C340 894 300 850 300 780C300 700 354 650 346 610Z" fill="url(#v)"/><path d="M346 610H454L452 626H348Z" fill="#fffaf0"/><path d="M310 760Q400 790 492 758" stroke="#8fa3a0" stroke-width="7" fill="none" opacity=".7"/><path d="M176 66L430 66L800 700L800 1000L560 1000Z" fill="url(#ray)" opacity=".5"/>`]
}

scenes['road-trip'] = () => {
  const w = 1000, h = 800
  return [w, h, `${lg('s', [[0, '#8fb3b5'], [0.7, '#f0dcc0'], [1, '#f8e4bf']])}${lg('d', [[0, '#d7a878'], [1, '#a8703f']])}${lg('rd', [[0, '#8d8078'], [1, '#544a45']])}${blur('b', 9)}`,
    `<rect width="${w}" height="${h}" fill="url(#s)"/><g fill="#fff8ea" opacity=".75" filter="url(#b)"><ellipse cx="240" cy="130" rx="130" ry="26"/><ellipse cx="320" cy="108" rx="80" ry="30"/><ellipse cx="780" cy="190" rx="150" ry="22"/></g>
    <path d="M-10 430L90 300L210 300L250 380L360 390L400 260L560 260L590 350L720 372L770 290L900 290L1010 420V480H-10Z" fill="#c07a5c"/><path d="M90 300L210 300L250 380L200 430L120 430Z M400 260L560 260L590 350L560 440L440 440Z M770 290L900 290L950 350L900 440L800 440Z" fill="#a35f47" opacity=".6"/><path d="M80 330H226M396 300H574M758 326H934" stroke="#dba07d" stroke-width="7" opacity=".6"/>
    <rect y="440" width="${w}" height="370" fill="url(#d)"/><path d="M486 440H514L880 810H120Z" fill="url(#rd)"/><path d="M500 446L503 446L506 480L498 480ZM497 500L507 500L512 560L494 560ZM492 590L514 590L524 700L484 700ZM480 730L526 730L536 810L470 810Z" fill="#f3d58b"/>
    ${many(60, () => { const x = q() > 0.5 ? R(-10, 330) : R(690, 1010), y = R(480, 790), s = (y - 430) / 260; return `<g transform="translate(${x} ${y}) scale(${s})">${many(6, (i) => `<path d="M0 0Q${(i - 2.5) * 6} -14 ${(i - 2.5) * 12} -24" stroke="${i % 2 ? '#8b8a5a' : '#6f7148'}" stroke-width="4" fill="none"/>`)}</g>` })}
    <g transform="translate(610 640) scale(1.15)"><ellipse cx="0" cy="66" rx="112" ry="14" fill="#33261f" opacity=".55" filter="url(#b)"/><rect x="-58" y="-130" width="116" height="24" rx="5" fill="#b2665c"/><rect x="-46" y="-140" width="60" height="14" rx="4" fill="#d9a94e"/><path d="M-84 50V-60C-84 -98 -66 -108 0 -108S84 -98 84 -60V50C84 60 78 62 70 62H-70C-78 62 -84 60 -84 50Z" fill="#f7eeda"/><path d="M-84 -6H84V50C84 60 78 62 70 62H-70C-78 62 -84 60 -84 50Z" fill="#6f9490"/><path d="M-68 -86H68L74 -26H-74Z" fill="#40565a"/><path d="M-60 -80L-20 -80L-50 -30H-66Z" fill="#a9c4c1" opacity=".55"/><rect x="-30" y="18" width="60" height="22" rx="3" fill="#f7eeda"/><circle cx="-66" cy="10" r="11" fill="#d1584a"/><circle cx="66" cy="10" r="11" fill="#d1584a"/><rect x="-88" y="42" width="176" height="11" rx="5" fill="#dcd3c0"/><rect x="-74" y="56" width="26" height="20" rx="4" fill="#2c2420"/><rect x="48" y="56" width="26" height="20" rx="4" fill="#2c2420"/></g>`]
}

scenes['paris-dusk'] = () => {
  const w = 800, h = 1000
  const lattice = many(13, (i) => { const y = 430 + i * 28, a = 16 + i * 4.5; return `<path d="M${400 - a} ${y}L${400 + a + 4} ${y + 28}M${400 + a} ${y}L${400 - a - 4} ${y + 28}" stroke="#4f3b3c" stroke-width="3"/>` })
  const roofs = many(13, (i) => { const x = i * 66 - 20, t = R(800, 850); return `<path d="M${x} 1010V${t}L${x + 9} ${t - 34}H${x + 58}L${x + 67} ${t}V1010Z" fill="${i % 2 ? '#8b6a63' : '#75575a'}"/>${many(6, (j) => `<rect x="${x + 10 + (j % 3) * 18}" y="${t + 20 + Math.floor(j / 3) * 46}" width="10" height="22" fill="${q() > 0.45 ? '#ffd68a' : '#573f44'}"/>`)}` })
  return [w, h, `${lg('s', [[0, '#8a8fa8'], [0.4, '#d8a6a4'], [0.75, '#f4cfa8'], [1, '#f9e2bb']])}${rg('g', [[0, '#fff1c4', 0.9], [1, '#ffe0a0', 0]])}${blur('b', 14)}`,
    `<rect width="${w}" height="${h}" fill="url(#s)"/><circle cx="560" cy="700" r="320" fill="url(#g)"/><g filter="url(#b)" fill="#f9dcc8" opacity=".6">${many(9, () => `<ellipse cx="${R(0, 800)}" cy="${R(120, 620)}" rx="${R(70, 190)}" ry="${R(8, 20)}"/>`)}</g>
    <path d="M398 170H402L406 250L414 262V290C418 420 446 600 480 700C506 780 540 850 580 900H500C480 830 440 800 400 800S320 830 300 900H220C260 850 294 780 320 700C354 600 382 420 386 290V262L394 250Z" fill="#5f484a"/><path d="M400 440C410 520 424 600 440 664H360C376 600 390 520 400 440Z" fill="#e7b9a5" opacity=".8"/>${lattice}<rect x="340" y="664" width="120" height="16" fill="#4f3b3c"/><rect x="374" y="424" width="52" height="11" fill="#4f3b3c"/><path d="M322 740H478" stroke="#4f3b3c" stroke-width="7"/>
    ${roofs}${many(6, () => { const x = R(60, 740), y = R(140, 420); return `<path d="M${x} ${y}q8 -9 15 0q8 -9 15 0" stroke="#5a4548" stroke-width="3" fill="none"/>` })}`]
}

async function photo(name, build) {
  const [w, h, defs, body] = build()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`
  const { data, info } = await sharp(Buffer.from(svg)).flatten({ background: '#fff' }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const g = rng(w + h + name.length)
  // Old-film finish: lifted blacks, warm cast, vignette and grain.
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const i = (y * info.width + x) * 3
    const d = Math.hypot(x / info.width - 0.5, y / info.height - 0.5)
    const vig = 1 - Math.max(0, d - 0.36) * 0.62
    const n = (g() + g() - 1) * 17
    data[i] = Math.min(255, Math.max(0, (data[i] * 0.9 + 22) * vig + n + 3))
    data[i + 1] = Math.min(255, Math.max(0, (data[i + 1] * 0.89 + 18) * vig + n))
    data[i + 2] = Math.min(255, Math.max(0, (data[i + 2] * 0.85 + 19) * vig + n - 3))
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).jpeg({ quality: 82, mozjpeg: true }).toFile(`${OUT}/${name}.jpg`)
}
for (const [name, build] of Object.entries(scenes)) jobs.push(photo(name, build))
await Promise.all(jobs)
console.log('assets written')
