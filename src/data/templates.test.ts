import { describe, expect, it } from 'vitest'
import type { BoardEl } from '../types'
import { dressDoc } from './dress'
import { SURFACES } from './papers'
import { stickerDef } from './stickers'
import { TEMPLATES, planYear, retitle } from './templates'

const overlap = (a: BoardEl, b: BoardEl) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))

describe('ready-made pages', () => {
  it('have names and keys of their own', () => {
    expect(new Set(TEMPLATES.map((t) => t.key)).size).toBe(TEMPLATES.length)
    expect(new Set(TEMPLATES.map((t) => t.label)).size).toBe(TEMPLATES.length)
  })
  it.each(TEMPLATES.map((t) => [t.label, t] as const))('%s is laid out cleanly', (_, t) => {
    const doc = t.build()
    expect(doc.name || t.name).toBeTruthy()
    expect(SURFACES[doc.surface]).toBeTruthy()
    expect(new Set(doc.elements.map((e) => e.id)).size).toBe(doc.elements.length)
    for (const e of doc.elements) {
      expect(e.x >= 0 && e.y >= 0 && e.x + e.w <= doc.size.w && e.y + e.h <= doc.size.h).toBe(true)
      if (e.type === 'sticker') expect(stickerDef(e.kind)).toBeTruthy()
    }
    if (t.group === 'basics') return
    const solid = doc.elements.filter((e) => e.type !== 'sticker')
    solid.forEach((a, i) => solid.slice(i + 1).forEach((b) => expect(overlap(a, b)).toBe(0)))
    expect(dressDoc(doc, 'bold').elements).toHaveLength(doc.elements.length)
  })
  it('plan the coming year from October', () => {
    expect(planYear(new Date('2026-12-23T12:00:00'))).toBe(2027)
    expect(planYear(new Date('2026-05-01T12:00:00'))).toBe(2026)
  })
  it('fit a long title of your own', () => {
    const d = retitle(TEMPLATES.find((t) => t.key === 'word')!.build(), 'Everything I want to do before I turn thirty')
    const title = d.elements.find((e) => e.type === 'title')!
    expect(title.type === 'title' && title.size).toBeLessThan(40)
  })
})
