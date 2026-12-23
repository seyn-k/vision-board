import { describe, expect, it } from 'vitest'
import { STARTERS } from './boards'
import { CARD_TEMPLATES, makeCard } from './cardTemplates'
import { dressDoc, dressEl } from './dress'
import { SURFACES } from './papers'
import { buildSmart, suggest } from './smart'
import { STICKERS, stickerDef } from './stickers'

const light = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0)
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
const how = { dark: true, swap: true }

describe('the Bold look', () => {
  it('leaves the Soft look alone', () => {
    const d = STARTERS.sample.build()
    expect(dressDoc(d, 'soft')).toBe(d)
  })
  it('takes flowers and hearts off every starting page', () => {
    const titles = ['My 2027 resolution', 'Our wedding', 'baby', 'gym', 'faith', 'My 2026', 'trip', 'art', 'love']
    const docs = [...Object.values(STARTERS).map((s) => s.build()), ...titles.map((t) => { const s = suggest(t); return buildSmart(s, s.picks) })]
    for (const doc of docs) {
      const d = dressDoc(doc, 'bold')
      expect(SURFACES[d.surface].dark).toBe(true)
      expect(d.elements).toHaveLength(doc.elements.length)
      for (const e of d.elements) {
        if (e.type !== 'sticker') continue
        expect(stickerDef(e.kind)).toBeTruthy()
        expect(e.kind).not.toMatch(/rose|daisy|lavender|eucalyptus|poppies|butterfly|heart|floral|bee|clover/)
      }
    }
  })
  it('keeps every card readable', () => {
    for (const t of CARD_TEMPLATES) {
      const c = dressEl(makeCard(t.key), 'bold', how)
      expect(contrast(c.paper, c.bodyColor), t.key).toBeGreaterThan(4.5)
      expect(contrast(c.paper, c.headingColor), t.key).toBeGreaterThan(3.5)
    }
  })
  it('only recolours a sticker the person picked themselves', () => {
    for (const s of STICKERS) expect(dressEl({ id: 'a', type: 'sticker', kind: s.kind, x: 0, y: 0, w: s.w, h: s.h, rot: 0, color: s.color, text: s.text ?? '' }, 'bold', { dark: true, swap: false }).kind).toBe(s.kind)
  })
})
