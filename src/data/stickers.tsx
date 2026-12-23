import { useId, type ReactNode } from 'react'
import { edgePath } from '../lib/shapes'
import { seeded } from '../lib/random'
import { FONTS } from './papers'

export interface StickerProps { w: number; h: number; color: string; text: string; seed: string }
export interface StickerDef {
  kind: string
  label: string
  group: 'Trail & gym' | 'Flowers & leaves' | 'Hearts & stars' | 'Little creatures' | 'Vintage stamps' | 'Tape & clips' | 'Arrows & doodles' | 'Handwritten labels'
  tray: 'sticker' | 'decor'
  w: number
  h: number
  color: string
  text?: string
  tintable?: boolean
  Art: (p: StickerProps) => ReactNode
}

const Fit = ({ box, children }: { box: string; children: ReactNode }) => (
  <svg viewBox={box} width="100%" height="100%" overflow="visible" aria-hidden>{children}</svg>
)
/** Draws in board units, so tape and labels stretch without distorting. */
const Free = ({ w, h, children }: { w: number; h: number; children: ReactNode }) => (
  <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} overflow="visible" aria-hidden style={{ display: 'block' }}>{children}</svg>
)
const ring = (n: number, f: (i: number, a: number) => ReactNode) => Array.from({ length: n }, (_, i) => f(i, (i * 360) / n))
const PEN = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

function Daisy({ color }: StickerProps) {
  return (
    <Fit box="-60 -60 120 120">
      {ring(13, (i, a) => <g key={i} transform={`rotate(${a + (i % 3) * 3})`}><path d="M0 -8C-13 -24 -12 -50 -2 -56C3 -58 6 -54 8 -50C13 -38 10 -20 0 -8Z" fill={color} /><path d="M0 -14C-3 -28 -2 -40 0 -48M4 -18C5 -28 5 -36 4 -42" stroke="#5a3d28" strokeOpacity=".2" strokeWidth="1" {...PEN} /></g>)}
      <circle r="14" fill="#d99f3f" /><circle r="14" fill="none" stroke="#8f5f22" strokeOpacity=".5" strokeWidth="1.500" strokeDasharray="1.500 2.500" />
      {ring(9, (i, a) => <circle key={i} r="1.500" cx={Math.cos(a) * (3 + (i % 3) * 3)} cy={Math.sin(a) * (3 + (i % 3) * 3)} fill="#8f5f22" opacity=".7" />)}
    </Fit>
  )
}

function Rose({ color }: StickerProps) {
  return (
    <Fit box="-60 -60 120 120">
      <path d="M-30 26C-58 24 -62 46 -56 54C-40 56 -26 44 -22 32ZM34 22C56 14 64 34 60 46C44 50 32 40 26 30Z" fill="#8c9f78" /><path d="M-54 52C-44 44 -34 36 -24 30M58 44C48 38 40 32 30 26" stroke="#5c6e4b" strokeWidth="1.200" {...PEN} />
      {[50, 41, 32, 23, 14].map((r, k) => ring(6 - Math.min(k, 2), (i, a) => (
        <path key={`${k}${i}`} transform={`rotate(${a + k * 31}) scale(${r / 50})`} d="M0 0C-34 -8 -36 -46 -8 -50C16 -54 36 -34 26 -12C20 -2 8 2 0 0Z" fill={color} stroke="#5a2f28" strokeOpacity=".28" strokeWidth={60 / r} />
      )))}
      <circle r="52" fill="#fff" opacity=".07" /><path d="M-5 -2C-6 -8 4 -9 5 -2C6 5 -5 6 -7 0" stroke="#5a2f28" strokeOpacity=".5" strokeWidth="1.500" {...PEN} />
    </Fit>
  )
}

function Lavender({ color }: StickerProps) {
  const sprig = (x: number, rot: number, len: number) => (
    <g key={x} transform={`translate(${x} 200) rotate(${rot})`}>
      <path d={`M0 0Q4 ${-len / 2} 0 ${-len}`} stroke="#7d8f68" strokeWidth="2.200" {...PEN} />
      {Array.from({ length: 9 }, (_, i) => { const y = -len + i * 11, s = 0.65 + Math.min(i, 5) * 0.09; return <g key={i} transform={`translate(1 ${y}) scale(${s})`}><ellipse cx="-6" cy="0" rx="4.500" ry="8" transform="rotate(-32 -6 0)" fill={color} /><ellipse cx="6" cy="0" rx="4.500" ry="8" transform="rotate(32 6 0)" fill={color} /><ellipse cy="-3" rx="4" ry="8" fill={color} /><ellipse cy="-3" rx="2" ry="5" fill="#fff" opacity=".22" /></g> })}
    </g>
  )
  return (
    <Fit box="0 0 100 210">
      {sprig(46, -13, 160)}{sprig(54, 12, 165)}{sprig(50, 0, 190)}
      <path d="M44 172C34 160 26 162 24 172C28 180 38 178 46 174C36 188 34 196 32 204M54 172C64 160 74 162 76 172C72 180 62 178 54 174C62 186 66 194 68 202" stroke="#b98f74" strokeWidth="3" {...PEN} /><circle cx="50" cy="173" r="5" fill="#b98f74" />
    </Fit>
  )
}

function Eucalyptus({ color }: StickerProps) {
  return (
    <Fit box="0 0 120 230">
      <path d="M58 226C66 160 46 100 62 14" stroke="#7a6a4f" strokeWidth="2.600" {...PEN} />
      {Array.from({ length: 13 }, (_, i) => { const s = i % 2 ? 1 : -1, y = 200 - i * 15, r = 21 - i * 0.9; return <g key={i} transform={`translate(${58 + Math.sin(i / 2.4) * 4} ${y}) rotate(${s * (48 - i)})`}><path d={`M0 0C${-r} ${-r * 0.5} ${-r} ${-r * 1.7} 0 ${-r * 1.9}C${r} ${-r * 1.7} ${r} ${-r * 0.5} 0 0Z`} fill={color} opacity={i % 3 ? 0.95 : 0.8} /><path d={`M0 0V${-r * 1.6}`} stroke="#fff" strokeOpacity=".4" strokeWidth="1" /></g> })}
      <path d="M62 14C54 6 58 -2 64 0C70 4 68 10 62 14Z" fill={color} />
    </Fit>
  )
}

function Poppies({ color }: StickerProps) {
  const bloom = (x: number, y: number, s: number, r: number) => <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}><path d="M-4 6C-36 8 -38 -30 -14 -32C-8 -40 10 -40 14 -32C38 -30 36 8 4 6Z" fill={color} /><path d="M-14 -32C-10 -20 -6 -8 -2 4M14 -32C12 -20 6 -8 2 4M-30 -8C-20 -4 -10 0 -2 4" stroke="#4a2018" strokeOpacity=".28" strokeWidth="1.300" {...PEN} /><circle cy="-4" r="7" fill="#3e3029" /><circle cy="-4" r="9.500" fill="none" stroke="#3e3029" strokeWidth="2" strokeDasharray="1.500 3" /></g>
  return (
    <Fit box="0 0 130 210">
      <path d="M64 206C66 160 40 120 40 62M66 206C70 150 92 130 92 88M65 190C60 150 68 110 66 40" stroke="#7d8f68" strokeWidth="2.400" {...PEN} />
      <path d="M62 180C40 176 28 156 22 142C42 146 58 158 64 176ZM68 170C84 164 100 152 108 134C90 138 74 150 67 164Z" fill="#93a582" />
      {bloom(38, 62, 0.95, -14)}{bloom(94, 88, 0.8, 16)}{bloom(66, 40, 1.05, 3)}
    </Fit>
  )
}

const HEART = 'M50 88C20 66 6 48 8 28C10 8 38 4 50 26C62 4 90 8 92 28C94 48 80 66 50 88Z'
const STAR = 'M50 6L62 36L95 39L70 60L78 93L50 75L22 93L30 60L5 39L38 36Z'

const PaperHeart = ({ color }: StickerProps) => <Fit box="0 0 100 96"><path d={HEART} fill={color} /><path d={HEART} transform="translate(8 7.500) scale(.84)" stroke="#fff8ea" strokeWidth="2.200" strokeDasharray="5 4" opacity=".85" {...PEN} /></Fit>
const DoodleHeart = ({ color }: StickerProps) => <Fit box="0 0 100 96"><path d="M52 86C24 68 6 50 9 28C12 6 40 6 49 28C60 4 92 8 91 30C90 52 70 70 46 90M49 28C50 34 52 36 53 38M20 34C20 26 26 22 31 21" stroke={color} strokeWidth="4.500" {...PEN} /></Fit>
const PaperStar = ({ color }: StickerProps) => <Fit box="0 0 100 100"><path d={STAR} fill={color} stroke={color} strokeWidth="6" strokeLinejoin="round" /><path d="M50 6L50 54L38 36ZM95 39L50 54L70 60ZM78 93L50 54L50 75ZM22 93L50 54L30 60ZM5 39L50 54L38 36Z" fill="#fff" opacity=".22" /></Fit>
const DoodleStar = ({ color }: StickerProps) => <Fit box="0 0 100 100"><path d="M27 92L51 8L74 90L8 38L94 36L25 94" stroke={color} strokeWidth="4" {...PEN} /></Fit>
const Sparkles = ({ color }: StickerProps) => (
  <Fit box="0 0 120 110">{[[44, 58, 1], [92, 26, 0.5], [94, 84, 0.36], [12, 18, 0.3]].map(([x, y, s]) => <path key={x} transform={`translate(${x} ${y}) scale(${s})`} d="M0 -44C4 -12 12 -4 40 0C12 4 4 12 0 44C-4 12 -12 4 -40 0C-12 -4 -4 -12 0 -44Z" fill={color} />)}</Fit>
)

function Butterfly({ color }: StickerProps) {
  const wing = <><path d="M2 -6C18 -46 58 -58 66 -40C72 -22 48 2 4 4Z" fill={color} /><path d="M3 4C30 2 52 18 46 38C40 54 14 44 2 12Z" fill={color} /><path d="M6 -6C24 -34 48 -44 58 -36C60 -22 38 -4 6 0Z" fill="#fff8ea" opacity=".38" /><path d="M6 8C24 8 40 20 36 34C30 42 14 32 6 12Z" fill="#fff8ea" opacity=".28" /><path d="M4 -4L58 -40M4 -2L62 -24M5 6L42 32M4 8L26 42" stroke="#46302a" strokeOpacity=".35" strokeWidth="1.200" {...PEN} /><circle cx="59" cy="-44" r="2.600" fill="#fff8ea" /><circle cx="64" cy="-34" r="2.200" fill="#fff8ea" /><circle cx="42" cy="42" r="2.400" fill="#fff8ea" /></>
  return <Fit box="-72 -60 144 112"><g>{wing}</g><g transform="scale(-1 1)">{wing}</g><path d="M0 -14C4 -8 4 18 0 30C-4 18 -4 -8 0 -14Z" fill="#46302a" /><circle cy="-16" r="3.600" fill="#46302a" /><path d="M-1 -19C-6 -34 -14 -40 -18 -38M1 -19C6 -34 14 -40 18 -38" stroke="#46302a" strokeWidth="1.500" {...PEN} /></Fit>
}

function Clover({ color }: StickerProps) {
  return (
    <Fit box="-60 -60 120 130">
      <path d="M0 0C8 24 4 46 20 64" stroke={color} strokeWidth="5" {...PEN} />
      {ring(4, (i, a) => <g key={i} transform={`rotate(${a + 45})`}><path d="M0 -2C-34 -18 -30 -54 -10 -54C-3 -54 0 -49 0 -45C0 -49 3 -54 10 -54C30 -54 34 -18 0 -2Z" fill={color} /><path d="M0 -4V-40M0 -18C-8 -26 -14 -30 -18 -40M0 -18C8 -26 14 -30 18 -40" stroke="#fff" strokeOpacity=".4" strokeWidth="1.800" {...PEN} /></g>)}
    </Fit>
  )
}

const Bee = ({ color }: StickerProps) => (
  <Fit box="0 0 130 100"><path d="M8 84C26 92 34 72 24 66C16 62 12 76 26 78C40 80 46 70 50 64" stroke="#46372b" strokeOpacity=".55" strokeWidth="2" strokeDasharray="1 6" {...PEN} /><g transform="translate(82 52) rotate(-16)"><ellipse cx="-4" cy="-24" rx="13" ry="22" transform="rotate(-18 -4 -24)" fill="#e8efe9" opacity=".9" stroke="#46372b" strokeOpacity=".4" /><ellipse cx="14" cy="-22" rx="11" ry="19" transform="rotate(20 14 -22)" fill="#e8efe9" opacity=".9" stroke="#46372b" strokeOpacity=".4" /><ellipse rx="30" ry="19" fill={color} /><path d="M-12 -17C-7 -6 -7 6 -12 17L-3 19C2 8 2 -8 -3 -19ZM8 -18C13 -7 13 7 8 18L16 16C21 6 21 -6 16 -16Z" fill="#46372b" /><circle cx="25" cy="-4" r="2.500" fill="#46372b" /><path d="M27 -11C30 -20 36 -23 40 -21M22 -14C24 -24 28 -28 32 -28" stroke="#46372b" strokeWidth="2" {...PEN} /></g></Fit>
)

function PostageStamp({ w, h, color, text, seed }: StickerProps) {
  const m = Math.min(w, h) * 0.1
  return (
    <Free w={w} h={h}>
      <path d={edgePath('stamp', w, h, seed)} fill="#fbf4e3" /><rect x={m} y={m} width={w - m * 2} height={h - m * 2} fill={color} />
      <rect x={m + 4} y={m + 4} width={w - m * 2 - 8} height={h - m * 2 - 8} fill="none" stroke="#fbf4e3" strokeOpacity=".8" strokeWidth="1.200" />
      <svg x={w * 0.2} y={h * 0.16} width={w * 0.6} height={h * 0.52} viewBox="-60 -60 120 130" overflow="visible">
        <path d="M0 0C6 24 2 44 4 66M4 50C20 46 28 36 30 26C16 28 8 38 4 50Z" stroke="#fbf4e3" strokeWidth="4" fill="#fbf4e3" fillOpacity=".5" strokeLinecap="round" />
        {ring(8, (i, a) => <ellipse key={i} cy="-28" rx="11" ry="24" transform={`rotate(${a})`} fill="#fbf4e3" />)}<circle r="10" fill={color} />
      </svg>
      <text x={w / 2} y={h - m - 11} textAnchor="middle" fontFamily={FONTS.typewriter.css} fontSize={Math.min(w * 0.115, 26)} fill="#fbf4e3">{text}</text>
    </Free>
  )
}

function Postmark({ color, text }: StickerProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  return (
    <Fit box="0 0 210 110">
      <g stroke={color} strokeWidth="2.200" {...PEN} opacity=".82"><circle cx="55" cy="55" r="49" strokeDasharray="60 1.500 34 1" /><circle cx="55" cy="55" r="31" />{[30, 43, 56, 69, 82].map((y) => <path key={y} d={`M104 ${y}q13 -9 26 0t26 0t26 0t24 -2`} />)}</g>
      <path id={id} d="M16.500 55a38.500 38.500 0 0 1 77 0" fill="none" />
      <text fontFamily={FONTS.typewriter.css} fontSize="11.500" fill={color} letterSpacing="1.200"><textPath href={`#${id}`} startOffset="50%" textAnchor="middle">{text}</textPath></text>
      <path d="M55 74C42 64 38 56 39 49C40 41 51 40 55 48C59 40 70 41 71 49C72 56 68 64 55 74Z" fill={color} opacity=".8" />
      <path d="M32 87L35 89M55 98V94M78 87L75 89" stroke={color} strokeWidth="2" />
    </Fit>
  )
}

const Airmail = ({ w, h, color, text }: StickerProps) => (
  <Free w={w} h={h}><rect width={w} height={h} rx="3" fill="#fbf4e3" />
    {Array.from({ length: Math.ceil(w / 14) }, (_, i) => { const x = i * 14; return x + 9 <= w ? <g key={i} fill={i % 2 ? color : '#5b7c8d'}><path d={`M${x + 3} 0h7l-3 7h-7z`} /><path d={`M${x + 3} ${h - 7}h7l-3 7h-7z`} /></g> : null })}
    <text x={w / 2} y={h / 2} dominantBaseline="central" textAnchor="middle" fontFamily={FONTS.fell.css} fontStyle="italic" fontSize={Math.min(h * 0.42, w * 0.15)} fill={color} letterSpacing="1.500">{text}</text></Free>
)

const Compass = ({ color }: StickerProps) => (
  <Fit box="-60 -60 120 120">
    <circle r="56" fill={color} /><circle r="56" fill="none" stroke="#23282c" strokeOpacity=".35" strokeWidth="2" /><circle r="45" fill="#f3ecdc" /><circle r="45" fill="none" stroke="#23282c" strokeOpacity=".3" strokeWidth="1.500" />
    {ring(24, (i, a) => <path key={i} d={`M0 -42V${i % 6 ? -38 : -33}`} transform={`rotate(${a})`} stroke="#23282c" strokeWidth={i % 6 ? 1.2 : 3} {...PEN} />)}
    <g transform="rotate(32)"><path d="M0 -34L8 0H-8Z" fill="#a8451c" /><path d="M0 34L8 0H-8Z" fill="#33424d" /><path d="M0 -34L8 0H0ZM0 34L-8 0H0Z" fill="#fff" opacity=".2" /></g><circle r="4" fill={color} stroke="#23282c" strokeWidth="1.500" />
    <path d="M-46 -22A52 52 0 0 1 -14 -49" stroke="#fff" strokeOpacity=".55" strokeWidth="3" {...PEN} />
  </Fit>
)
const Peaks = ({ color }: StickerProps) => (
  <Fit box="0 0 150 100">
    <path d="M58 96L104 22L148 96Z" fill={color} /><path d="M104 22L148 96H112Z" fill="#14202a" opacity=".22" /><path d="M104 22L120 49L110 45L104 54L96 44L88 48Z" fill="#f6f1e5" />
    <path d="M2 96L54 8L106 96Z" fill={color} /><path d="M54 8L106 96H64Z" fill="#14202a" opacity=".3" /><path d="M54 8L74 42L62 37L54 49L44 37L34 42Z" fill="#f6f1e5" />
  </Fit>
)
const Pine = ({ color }: StickerProps) => (
  <Fit box="0 0 100 170">
    <path d="M44 134H56V168H44Z" fill="#6b4a33" />
    {[[96, 48, 88], [62, 40, 76], [30, 31, 64], [2, 21, 48]].map(([y, half, tall]) => <g key={y}><path d={`M50 ${y}L${50 + half} ${y + tall * 0.62}L50 ${y + tall * 0.52}L${50 - half} ${y + tall * 0.62}Z`} fill={color} /><path d={`M50 ${y}L${50 + half} ${y + tall * 0.62}L50 ${y + tall * 0.52}Z`} fill="#14201a" opacity=".24" /></g>)}
  </Fit>
)
const Anchor = ({ color }: StickerProps) => (
  <Fit box="0 0 100 120">
    {['#14202a', color].map((c, i) => <g key={c} transform={i ? undefined : 'translate(1.500 2.500)'} opacity={i ? 1 : 0.3}><circle cx="50" cy="16" r="10" stroke={c} strokeWidth="7" fill="none" /><path d="M50 27V108M30 42H70M10 72C12 98 32 108 50 110C68 108 88 98 90 72" stroke={c} strokeWidth="9" {...PEN} /><path d="M2 80L10 60L24 76ZM98 80L90 60L76 76Z" fill={c} /></g>)}
  </Fit>
)
const Dumbbell = ({ color }: StickerProps) => (
  <Fit box="0 0 160 80">
    <rect x="40" y="34" width="80" height="12" rx="3" fill="#c9cdce" /><path d="M52 35L58 45M62 35L68 45M72 35L78 45M82 35L88 45M92 35L98 45" stroke="#23282c" strokeOpacity=".4" strokeWidth="1.500" />
    {[[26, 6, 16, 68], [10, 16, 14, 48], [2, 32, 8, 16], [118, 6, 16, 68], [136, 16, 14, 48], [150, 32, 8, 16]].map(([x, y, w, h]) => <g key={x}><rect x={x} y={y} width={w} height={h} rx="4" fill={color} /><rect x={x + 2} y={y + 3} width="3" height={h - 6} rx="1.500" fill="#fff" opacity=".28" /></g>)}
  </Fit>
)
const Bolt = ({ color }: StickerProps) => <Fit box="0 0 80 110"><path d="M48 2L8 62H34L26 108L72 42H44Z" fill={color} stroke="#23282c" strokeOpacity=".35" strokeWidth="2" strokeLinejoin="round" /><path d="M45 12L18 57" stroke="#fff" strokeOpacity=".5" strokeWidth="3" {...PEN} /></Fit>

function tapePath(w: number, h: number) {
  const n = Math.max(3, Math.round(h / 6)), s = h / n
  let d = 'M4 0'
  d += `H${w - 4}`
  for (let i = 0; i < n; i++) d += `L${w} ${(i + 0.5) * s}L${w - 4} ${(i + 1) * s}`
  d += 'H4'
  for (let i = n - 1; i >= 0; i--) d += `L0 ${(i + 0.5) * s}L4 ${i * s}`
  return d + 'Z'
}
const Tape = ({ w, h, color, children }: Pick<StickerProps, 'w' | 'h' | 'color'> & { children?: ReactNode }) => {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  return <Free w={w} h={h}><clipPath id={id}><path d={tapePath(w, h)} /></clipPath><g clipPath={`url(#${id})`} opacity=".86"><rect width={w} height={h} fill={color} />{children}<rect width={w} height={h * 0.16} fill="#fff" opacity=".22" /><rect y={h * 0.88} width={w} height={h * 0.12} fill="#5a3d28" opacity=".08" /></g></Free>
}
const span = (len: number, step: number) => Array.from({ length: Math.ceil(len / step) + 1 }, (_, i) => i * step)
const TapeStripe = (p: StickerProps) => <Tape {...p}>{span(p.w + p.h, 15).map((x) => <path key={x} d={`M${x} 0h6L${x + 6 - p.h * 0.6} ${p.h}h-6Z`} fill="#fff8ea" opacity=".6" />)}</Tape>
const TapeGingham = (p: StickerProps) => <Tape {...p}><rect width={p.w} height={p.h} fill="#fff8ea" opacity=".62" />{span(p.w, 14).map((x) => <rect key={x} x={x} width="7" height={p.h} fill={p.color} opacity=".55" />)}{span(p.h, 14).map((y) => <rect key={y} y={y} width={p.w} height="7" fill={p.color} opacity=".55" />)}</Tape>
const TapeFloral = (p: StickerProps) => <Tape {...p}>{span(p.w, 24).map((x, i) => <g key={x} transform={`translate(${x + 10} ${p.h * (i % 2 ? 0.34 : 0.66)}) scale(.9)`}>{ring(5, (k, a) => <circle key={k} cx="0" cy="-4" r="3" transform={`rotate(${a})`} fill="#fff8ea" />)}<circle r="2" fill="#d99f3f" /></g>)}</Tape>
const TapePlain = (p: StickerProps) => <Tape {...p}><rect width={p.w} height={p.h} fill="#fff" opacity=".18" /></Tape>

const Clip = ({ color }: StickerProps) => {
  const d = 'M18 34V92C18 112 46 112 46 92V26C46 4 10 4 10 26V96C10 126 54 126 54 96V40'
  return <Fit box="0 0 64 126"><path d={d} transform="translate(2 3)" stroke="#3b2a1c" strokeOpacity=".28" strokeWidth="4.500" {...PEN} /><path d={d} stroke={color} strokeWidth="4.500" {...PEN} /><path d={d} transform="translate(-.8 -.6)" stroke="#fff" strokeOpacity=".5" strokeWidth="1.300" {...PEN} /></Fit>
}
const Pin = ({ color }: StickerProps) => <Fit box="0 0 60 74"><path d="M31 36L46 70" stroke="#3b2a1c" strokeOpacity=".3" strokeWidth="4" {...PEN} /><path d="M29 34L32 68" stroke="#a9a196" strokeWidth="3" {...PEN} /><circle cx="28" cy="24" r="21" fill={color} /><circle cx="28" cy="24" r="21" fill="#3b1a10" opacity=".14" /><circle cx="26" cy="21" r="17" fill={color} /><ellipse cx="20" cy="14" rx="6" ry="4.500" transform="rotate(-32 20 14)" fill="#fff" opacity=".65" /></Fit>
const Button = ({ color }: StickerProps) => <Fit box="0 0 80 80"><circle cx="40" cy="40" r="37" fill={color} /><circle cx="40" cy="40" r="29" fill="none" stroke="#3b2a1c" strokeOpacity=".25" strokeWidth="3" /><path d="M8 34A33 33 0 0 1 44 7" stroke="#fff" strokeOpacity=".5" strokeWidth="3" {...PEN} />{[[31, 31], [49, 31], [31, 49], [49, 49]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4.500" fill="#3b2a1c" opacity=".55" />)}<path d="M31 31L49 49M49 31L31 49" stroke="#fbf4e3" strokeWidth="3.200" {...PEN} /></Fit>

const ArrowCurl = ({ color }: StickerProps) => <Fit box="0 0 150 90"><path d="M6 66C30 20 66 12 76 36C84 58 52 66 54 44C58 14 106 14 138 54M138 54C136 44 134 36 134 28M138 54C128 54 120 54 110 58" stroke={color} strokeWidth="4" {...PEN} /></Fit>
const ArrowSwoop = ({ color }: StickerProps) => <Fit box="0 0 140 100"><path d="M8 14C22 66 66 90 126 76M126 76C118 70 110 64 106 56M126 76C118 82 112 88 108 96" stroke={color} strokeWidth="4.500" {...PEN} /></Fit>
const ArrowStraight = ({ color }: StickerProps) => <Fit box="0 0 150 60"><path d="M6 34C50 26 96 34 142 28M6 38C48 32 90 38 128 32M142 28C132 24 124 18 118 10M142 28C134 34 126 42 120 52" stroke={color} strokeWidth="3.600" {...PEN} /></Fit>
const Underline = ({ w, h, color }: StickerProps) => <Free w={w} h={h}><path d={`M3 ${h * 0.4}C${w * 0.3} ${h * 0.1} ${w * 0.7} ${h * 0.12} ${w - 4} ${h * 0.3}C${w * 0.7} ${h * 0.34} ${w * 0.4} ${h * 0.46} ${w * 0.16} ${h * 0.78}C${w * 0.4} ${h * 0.62} ${w * 0.6} ${h * 0.62} ${w * 0.84} ${h * 0.76}`} stroke={color} strokeWidth="4" {...PEN} /></Free>
const Circled = ({ w, h, color }: StickerProps) => <Free w={w} h={h}><path d={`M${w * 0.62} ${h * 0.07}C${w * 0.2} ${-h * 0.03} ${w * 0.02} ${h * 0.3} ${w * 0.03} ${h * 0.55}C${w * 0.05} ${h * 0.95} ${w * 0.42} ${h} ${w * 0.62} ${h * 0.95}C${w * 0.95} ${h * 0.86} ${w} ${h * 0.6} ${w * 0.96} ${h * 0.4}C${w * 0.9} ${h * 0.08} ${w * 0.5} ${h * 0.02} ${w * 0.28} ${h * 0.12}`} stroke={color} strokeWidth="3.500" {...PEN} /></Free>
const Twirl = ({ color }: StickerProps) => <Fit box="0 0 200 50"><path d="M4 26C40 6 66 44 96 26C112 14 90 6 88 20C86 36 118 40 134 26C156 8 176 22 196 24M20 40C24 34 30 34 34 40M166 8C170 14 176 14 180 8" stroke={color} strokeWidth="3" {...PEN} /></Fit>

const fitText = (text: string, w: number, h: number, ratio: number, factor: number) => Math.min(h * ratio, (w * factor) / Math.max(3, text.length))
const LabelTorn = ({ w, h, color, text, seed }: StickerProps) => <Free w={w} h={h}><path d={edgePath('torn', w, h, seed)} fill={color} /><text x={w / 2} y={h / 2 + 2} dominantBaseline="central" textAnchor="middle" fontFamily={FONTS.typewriter.css} fontSize={fitText(text, w, h, 0.42, 1.45)} fill="#46372b">{text}</text></Free>
const LabelScript = ({ w, h, color, text }: StickerProps) => <Free w={w} h={h}><text x={w / 2} y={h / 2} dominantBaseline="central" textAnchor="middle" fontFamily={FONTS.aurore.css} fontSize={fitText(text, w, h, 0.72, 2)} fill={color}>{text}</text></Free>
const LabelRibbon = ({ w, h, color, text }: StickerProps) => { const t = h * 0.34; return <Free w={w} h={h}><path d={`M0 ${h * 0.14}H${w}L${w - t} ${h / 2}L${w} ${h * 0.86}H0L${t} ${h / 2}Z`} fill={color} /><path d={`M${t * 0.6} ${h * 0.24}H${w - t * 0.6}M${t * 0.6} ${h * 0.76}H${w - t * 0.6}`} stroke="#fff8ea" strokeOpacity=".7" strokeDasharray="5 4" strokeWidth="1.500" /><text x={w / 2} y={h / 2} dominantBaseline="central" textAnchor="middle" fontFamily={FONTS.caveat.css} fontWeight="600" fontSize={fitText(text, w - t * 2, h, 0.46, 2.1)} fill="#fff8ea">{text}</text></Free> }
const LabelTag = ({ w, h, color, text }: StickerProps) => { const c = h * 0.28; return <Free w={w} h={h}><path d={`M${c} 0H${w}V${h}H${c}L0 ${h - c}V${c}Z`} fill={color} /><circle cx={c * 0.95} cy={h / 2} r={h * 0.09} fill="#7a5a3c" /><circle cx={c * 0.95} cy={h / 2} r={h * 0.13} fill="none" stroke="#c9a978" strokeWidth="3" /><path d={`M${c * 0.95} ${h / 2}C${-h * 0.2} ${h * 0.2} ${-h * 0.4} ${h * 0.7} ${-h * 0.5} ${h * 0.3}`} stroke="#a98b62" strokeWidth="2.200" {...PEN} /><text x={(w + c) / 2} y={h / 2} dominantBaseline="central" textAnchor="middle" fontFamily={FONTS.caveat.css} fontWeight="600" fontSize={fitText(text, w - c * 1.6, h, 0.46, 2)} fill="#46372b">{text}</text></Free> }

type Row = [kind: string, label: string, w: number, h: number, color: string, Art: StickerDef['Art'], text?: string]
const group = (name: StickerDef['group'], tray: StickerDef['tray'], rows: Row[]): StickerDef[] => rows.map(([kind, label, w, h, color, Art, text]) => ({ kind, label, w, h, color, Art, text, group: name, tray }))

export const STICKERS: StickerDef[] = [
  ...group('Trail & gym', 'sticker', [
    ['compass', 'Compass', 110, 110, '#cf9f4a', Compass], ['peaks', 'Mountains', 138, 92, '#6f8a9b', Peaks], ['pine', 'Pine tree', 92, 156, '#7f9165', Pine],
    ['anchor', 'Anchor', 88, 106, '#cf9f4a', Anchor], ['dumbbell', 'Dumbbell', 128, 64, '#8f999e', Dumbbell], ['bolt', 'Lightning bolt', 66, 91, '#d0793a', Bolt],
  ]),
  ...group('Flowers & leaves', 'sticker', [
    ['daisy', 'Daisy', 100, 100, '#fdf6e6', Daisy], ['rose', 'Rose', 120, 120, '#d99a92', Rose], ['lavender', 'Lavender', 90, 190, '#a98bb0', Lavender],
    ['eucalyptus', 'Eucalyptus', 105, 200, '#93a582', Eucalyptus], ['poppies', 'Poppies', 120, 194, '#c9665a', Poppies],
  ]),
  ...group('Hearts & stars', 'sticker', [
    ['heart', 'Paper heart', 84, 80, '#b2615c', PaperHeart], ['heart-doodle', 'Doodle heart', 74, 71, '#a45450', DoodleHeart], ['star', 'Gold star', 80, 80, '#e3b45f', PaperStar],
    ['star-doodle', 'Doodle star', 70, 70, '#7a4f35', DoodleStar], ['sparkles', 'Sparkles', 90, 82, '#e3b45f', Sparkles],
  ]),
  ...group('Little creatures', 'sticker', [
    ['butterfly', 'Butterfly', 120, 94, '#d99a92', Butterfly], ['clover', 'Four-leaf clover', 90, 98, '#7d9070', Clover], ['bee', 'Bumblebee', 104, 80, '#e3b45f', Bee],
  ]),
  ...group('Vintage stamps', 'sticker', [
    ['postage', 'Postage stamp', 104, 128, '#8fa58c', PostageStamp, '5 CENTS'], ['postmark', 'Postmark', 200, 105, '#5f4a4a', Postmark, 'WITH LOVE'], ['airmail', 'Air mail', 170, 62, '#b2615c', Airmail, 'Par Avion'],
  ]),
  ...group('Tape & clips', 'decor', [
    ['tape', 'Plain tape', 130, 34, '#ead3a4', TapePlain], ['tape-stripe', 'Striped tape', 130, 34, '#d99a92', TapeStripe], ['tape-gingham', 'Gingham tape', 130, 34, '#93a582', TapeGingham], ['tape-floral', 'Floral tape', 130, 36, '#8fb0ae', TapeFloral],
    ['clip', 'Paper clip', 40, 80, '#a98f6a', Clip], ['pin', 'Push pin', 44, 54, '#b2615c', Pin], ['button', 'Button', 50, 50, '#c98f6b', Button],
  ]),
  ...group('Arrows & doodles', 'decor', [
    ['arrow-curl', 'Curly arrow', 120, 72, '#7a4f35', ArrowCurl], ['arrow-swoop', 'Swoop arrow', 110, 78, '#7a4f35', ArrowSwoop], ['arrow', 'Long arrow', 120, 48, '#7a4f35', ArrowStraight],
    ['underline', 'Underline', 180, 28, '#b2615c', Underline], ['circled', 'Hand circle', 170, 90, '#b2615c', Circled], ['twirl', 'Flourish', 180, 45, '#8a6243', Twirl],
  ]),
  ...group('Handwritten labels', 'decor', [
    ['label-torn', 'Torn label', 170, 52, '#f5ead4', LabelTorn, 'one day soon'], ['label-script', 'Script note', 200, 62, '#a45450', LabelScript, 'dream big'], ['label-ribbon', 'Ribbon', 190, 56, '#b2615c', LabelRibbon, 'you & me'], ['label-tag', 'Gift tag', 170, 62, '#ead9bb', LabelTag, 'home'],
  ]),
]

const byKind = new Map(STICKERS.map((s) => [s.kind, s]))
export const stickerDef = (kind: string) => byKind.get(kind)

/** Petals for the drifting background; fixed seed so they do not jump between renders. */
export const PETALS = (() => { const r = seeded(5); return Array.from({ length: 9 }, () => ({ left: r() * 100, delay: -r() * 40, dur: 30 + r() * 22, size: 10 + r() * 12, hue: Math.floor(r() * 3), sway: 30 + r() * 60 })) })()
