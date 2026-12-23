import { describe, expect, it } from 'vitest'
import { BARS, BEAT, LENGTH, compose } from './tune'

describe('background tune', () => {
  const notes = compose()
  it('keeps every note inside the loop', () => {
    for (const n of notes) {
      expect(n.at).toBeGreaterThanOrEqual(0)
      expect(n.at).toBeLessThan(LENGTH)
      expect(n.at + n.length).toBeLessThan(LENGTH + 3)
      expect(n.level).toBeGreaterThan(0)
      expect(n.level).toBeLessThanOrEqual(1.02)
    }
  })
  it('has chords and drums in every bar', () => {
    for (let b = 0; b < BARS; b++) {
      const bar = notes.filter((n) => Math.floor(n.at / (BEAT * 4)) === b).map((n) => n.voice)
      expect(bar).toEqual(expect.arrayContaining(['keys', 'bass', 'kick', 'snare', 'hat']))
    }
  })
  it('stays in one key', () => {
    const scale = new Set([0, 2, 4, 5, 7, 9, 11])
    expect(notes.filter((n) => n.midi && !scale.has(n.midi % 12))).toEqual([])
  })
  it('is the same every time', () => expect(compose()).toEqual(notes))
})
