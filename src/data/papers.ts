import type { EdgeStyle, FontKey, PaperPattern, PaperTexture, PhotoFrame, PhotoTone, SurfaceKey } from '../types'

export const FONTS: Record<FontKey, { label: string; css: string; lead: number }> = {
  fell: { label: 'Old press', css: '"IM Fell English", Georgia, serif', lead: 1.12 },
  garamond: { label: 'Garamond', css: '"Cormorant Garamond", Georgia, serif', lead: 1.18 },
  caveat: { label: 'Handwritten', css: 'Caveat, "Segoe Print", cursive', lead: 1.14 },
  reenie: { label: 'Scribble', css: '"Reenie Beanie", "Segoe Print", cursive', lead: 1 },
  aurore: { label: 'Love letter', css: '"La Belle Aurore", "Segoe Script", cursive', lead: 1.3 },
  typewriter: { label: 'Typewriter', css: '"Special Elite", "Courier New", monospace', lead: 1.3 },
  block: { label: 'Block', css: 'Oswald, "Arial Narrow", sans-serif', lead: 1.24 },
}

export const PAPERS = ['#fdf8ec', '#f5ead4', '#ead9bb', '#d3b48c', '#f1d5cd', '#dfb0a8', '#dde3cf', '#b7c4a5', '#d5dedc', '#f3dca4', '#cf9f4a', '#a9b7bd', '#2f4252', '#5f4a3b']
export const INKS = ['#46372b', '#7a4f35', '#a45450', '#c07f78', '#596b4b', '#3f6066', '#b07d2b', '#7a3018', '#1f3d52', '#23282c', '#fbf5e7']
export const TINTS = ['#d99a92', '#b2615c', '#e3b45f', '#f4e7cf', '#93a582', '#5f7a6d', '#8fb0ae', '#a98bb0', '#8a6243', '#b4552d', '#5b7486', '#46372b', '#e2d6bd']

export const EDGES: Record<EdgeStyle, string> = {
  stamp: 'Fine stamp', 'stamp-bold': 'Bold stamp', scallop: 'Scalloped', torn: 'Torn', deckle: 'Deckled', ticket: 'Ticket', plain: 'Clean cut',
}
export const TEXTURES: Record<PaperTexture, string> = { smooth: 'Smooth', grain: 'Grain', linen: 'Linen', fibre: 'Handmade', crumple: 'Crumpled' }
export const PATTERNS: Record<PaperPattern, string> = { none: 'None', lines: 'Lined', grid: 'Grid', dots: 'Dotted', frame: 'Framed' }
export const FRAMES: Record<PhotoFrame, string> = { stamp: 'Stamp', polaroid: 'Polaroid', torn: 'Torn paper', plain: 'Simple border' }
export const TONES: Record<PhotoTone, { label: string; css: string }> = {
  none: { label: 'Original', css: 'none' },
  warm: { label: 'Warm', css: 'sepia(.28) saturate(1.15) contrast(.97)' },
  faded: { label: 'Faded', css: 'saturate(.68) contrast(.84) brightness(1.1) sepia(.12)' },
  sepia: { label: 'Sepia', css: 'sepia(.82) contrast(.94)' },
  mono: { label: 'Mono', css: 'grayscale(1) contrast(.95) brightness(1.05)' },
}

const tex = (t: string) => `url(${import.meta.env.BASE_URL}textures/${t}.webp)`
export const textureCss = (t: PaperTexture) => (t === 'smooth' ? undefined : { backgroundImage: tex(t), backgroundSize: t === 'crumple' ? '520px' : t === 'fibre' ? '360px' : '240px' })

export const SURFACES: Record<SurfaceKey, { label: string; color: string; image: string; size: string; dark?: boolean }> = {
  cream: { label: 'Cream paper', color: '#efe3cc', image: `${tex('crumple')}, ${tex('grain')}`, size: '900px, 280px' },
  linen: { label: 'Ivory linen', color: '#f3ebdb', image: tex('linen'), size: '260px' },
  kraft: { label: 'Kraft', color: '#cda97d', image: `${tex('fibre')}, ${tex('grain')}`, size: '420px, 260px' },
  cork: { label: 'Cork', color: '#cfa577', image: tex('cork'), size: '400px' },
  rose: { label: 'Dusty pink', color: '#e6c6bd', image: `${tex('crumple')}, ${tex('grain')}`, size: '900px, 280px' },
  sage: { label: 'Sage', color: '#bfc9ae', image: `${tex('fibre')}, ${tex('grain')}`, size: '420px, 280px' },
  journal: { label: 'Journal grid', color: '#f4ecda', image: `linear-gradient(rgba(122,98,72,.13) 1px, transparent 1px), linear-gradient(90deg, rgba(122,98,72,.13) 1px, transparent 1px), ${tex('grain')}`, size: '28px 28px, 28px 28px, 280px' },
  slate: { label: 'Slate', color: '#46525a', image: tex('linen'), size: '260px', dark: true },
  leather: { label: 'Leather', color: '#6b4a33', image: `${tex('crumple')}, ${tex('grain')}`, size: '900px, 280px', dark: true },
  olive: { label: 'Olive canvas', color: '#565d43', image: `${tex('linen')}, ${tex('grain')}`, size: '260px, 280px', dark: true },
  blueprint: { label: 'Blueprint', color: '#2c475c', image: `linear-gradient(rgba(226,236,240,.13) 1px, transparent 1px), linear-gradient(90deg, rgba(226,236,240,.13) 1px, transparent 1px), ${tex('grain')}`, size: '28px 28px, 28px 28px, 280px', dark: true },
}

export const SIZES = [
  { label: 'Landscape', w: 1600, h: 1120 },
  { label: 'Wide', w: 1920, h: 1080 },
  { label: 'Square', w: 1400, h: 1400 },
  { label: 'Portrait', w: 1120, h: 1600 },
]
