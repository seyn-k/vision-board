import type { Theme } from '../state/theme'
import type { BoardDoc, BoardEl, CardEl, FontKey, StickerEl, SurfaceKey } from '../types'
import { SURFACES } from './papers'
import { stickerDef } from './stickers'

/** Turns pages and pieces designed for the Soft look into the Bold one. Only new things are dressed; saved boards keep their style. */

const PAPER: Record<string, string> = {
  '#fdf8ec': '#efe8d8', '#f5ead4': '#e2d6bd', '#ead9bb': '#cdb58c', '#d3b48c': '#b08d5f', '#f1d5cd': '#a9b7bd', '#dfb0a8': '#2f4252',
  '#dde3cf': '#b7bda3', '#b7c4a5': '#8b9676', '#d5dedc': '#b4c0c4', '#f3dca4': '#cf9f4a',
}
const INK: Record<string, string> = { '#46372b': '#23282c', '#a45450': '#7a3018', '#7a4f35': '#4a2f1b', '#596b4b': '#333d24', '#3f6066': '#1f3d52', '#c07f78': '#7a3018' }
const FONT: Partial<Record<FontKey, FontKey>> = { fell: 'block', aurore: 'caveat' }
const SURFACE: Partial<Record<SurfaceKey, SurfaceKey>> = { cream: 'slate', linen: 'slate', rose: 'leather', kraft: 'leather', sage: 'olive', journal: 'blueprint' }
const EDGE: Partial<Record<CardEl['edge'], CardEl['edge']>> = { scallop: 'plain', deckle: 'plain' }
const KIND: Record<string, string> = {
  rose: 'compass', bee: 'compass', daisy: 'bolt', sparkles: 'bolt', lavender: 'pine', eucalyptus: 'pine', poppies: 'anchor', butterfly: 'peaks', clover: 'dumbbell',
  heart: 'star', 'heart-doodle': 'star-doodle', 'tape-floral': 'tape-stripe', 'tape-gingham': 'tape',
}
const TINT: Record<string, string> = { '#d99a92': '#b4552d', '#b2615c': '#b4552d', '#a45450': '#b4552d', '#93a582': '#7d8a63', '#8fb0ae': '#5b7486', '#8fa58c': '#5b7486', '#ead3a4': '#c4a573', '#e3b45f': '#cf9f4a' }
const LINE_ART = new Set(['postmark', 'star-doodle', 'heart-doodle', 'arrow', 'arrow-curl', 'arrow-swoop', 'underline', 'circled', 'twirl', 'label-script'])
const WORDS: Record<string, string> = { 'WITH LOVE': 'EN ROUTE', 'you & me': 'no shortcuts', 'slow mornings': 'early starts', 'dream big': 'aim high' }

const of = <T extends string>(map: Partial<Record<string, T>>, v: T): T => map[v] ?? v

function dressSticker(e: StickerEl, theme: Theme, dark: boolean, swap: boolean): StickerEl {
  // Thin dark lines vanish on dark backing paper, whichever look is on.
  if (LINE_ART.has(e.kind) && dark && !swap) return { ...e, color: '#e2d6bd', text: theme === 'bold' ? of(WORDS, e.text) : e.text }
  if (theme === 'soft') return e
  const kind = swap ? of(KIND, e.kind) : e.kind
  if (kind === e.kind) return { ...e, color: dark && LINE_ART.has(kind) ? '#e2d6bd' : of(TINT, e.color), text: of(WORDS, e.text) }
  const d = stickerDef(kind)!
  const k = Math.sqrt((e.w * e.h) / (d.w * d.h)), w = d.w * k, h = d.h * k
  return { ...e, kind, w, h, x: e.x + (e.w - w) / 2, y: e.y + (e.h - h) / 2, rot: e.rot * 0.35, color: LINE_ART.has(kind) && dark ? '#e2d6bd' : of(TINT, d.color) }
}

interface How { dark: boolean; /** Replace flowers and hearts too, not only their colours. */ swap: boolean }

export function dressEl<T extends BoardEl>(el: T, theme: Theme, how: How): T
export function dressEl(e: BoardEl, theme: Theme, { dark, swap }: How): BoardEl {
  if (e.type === 'sticker') return dressSticker(e, theme, dark, swap)
  if (theme === 'soft') return e
  if (e.type === 'photo') return { ...e, rot: e.rot * 0.6, paper: of(PAPER, e.paper), src: e.src?.kind === 'asset' && e.src.url.includes('window-flowers') ? { ...e.src, url: '/samples/mountain-lake.jpg' } : e.src }
  if (e.type === 'title') return { ...e, rot: 0, font: of(FONT, e.font), subFont: of(FONT, e.subFont), color: of(INK, e.color), subColor: of(INK, e.subColor), paper: e.paper && of(PAPER, e.paper), texture: 'grain', edge: e.edge === 'stamp-bold' ? 'stamp' : e.edge }
  const paper = of(PAPER, e.paper), night = paper === '#2f4252'
  return {
    ...e, rot: e.rot * 0.6, paper, edge: of(EDGE, e.edge), mark: 'square', headingFont: of(FONT, e.headingFont), bodyFont: of(FONT, e.bodyFont),
    headingColor: night ? '#e6b45c' : of(INK, e.headingColor), bodyColor: night ? '#f3ecdc' : of(INK, e.bodyColor),
  }
}

export function dressDoc(doc: BoardDoc, theme: Theme): BoardDoc {
  if (theme === 'soft') return doc
  const surface = of(SURFACE, doc.surface)
  return { ...doc, surface, elements: doc.elements.map((e) => dressEl(e, theme, { dark: !!SURFACES[surface].dark, swap: true })) }
}
