import { beforeEach, describe, expect, it } from 'vitest'
import { STARTERS } from '../data/boards'
import { useBoard } from '../state/boardStore'
import type { EdgeStyle } from '../types'
import { bounds, normAngle, resizeBox, rotate } from './geometry'
import { edgePath } from './shapes'

const corner = (b: { x: number; y: number; w: number; h: number; rot: number }, sx: number, sy: number) => {
  const r = rotate((sx * b.w) / 2, (sy * b.h) / 2, b.rot)
  return [b.x + b.w / 2 + r.x, b.y + b.h / 2 + r.y]
}

describe('geometry', () => {
  it('pins the opposite corner while resizing a rotated box', () => {
    const b = { x: 100, y: 80, w: 200, h: 120, rot: 33 }
    for (const keep of [true, false]) for (const [hx, hy] of [[1, 1], [-1, -1], [1, -1], [-1, 1]] as const) {
      const n = resizeBox(b, { hx, hy }, 37, -22, keep)
      const [ax, ay] = corner(b, -hx, -hy), [bx, by] = corner(n, -hx, -hy)
      expect(bx).toBeCloseTo(ax, 6)
      expect(by).toBeCloseTo(ay, 6)
      if (keep) expect(n.w / n.h).toBeCloseTo(b.w / b.h, 6)
    }
  })
  it('never shrinks below the minimum', () => {
    const n = resizeBox({ x: 0, y: 0, w: 100, h: 50, rot: 0 }, { hx: 1, hy: 1 }, -500, -500, true, 20)
    expect(Math.min(n.w, n.h)).toBeCloseTo(20, 6)
  })
  it('computes rotated bounds and folds angles', () => {
    const r = bounds({ x: 0, y: 0, w: 100, h: 50, rot: 90 })
    expect(r.right - r.left).toBeCloseTo(50, 6)
    expect(normAngle(190)).toBe(-170)
    expect(normAngle(-190)).toBe(170)
  })
})

describe('edges', () => {
  it('draws a stable, finite outline for every style', () => {
    for (const e of ['stamp', 'stamp-bold', 'scallop', 'torn', 'deckle', 'ticket', 'plain'] as EdgeStyle[]) for (const [w, h] of [[260, 300], [18, 18], [900, 40]]) {
      const d = edgePath(e, w, h, 'seed')
      expect(d).not.toMatch(/NaN|Infinity/)
      expect(d).toBe(edgePath(e, w, h, 'seed'))
    }
  })
})

describe('board store', () => {
  const s = () => useBoard.getState()
  beforeEach(() => s().open('b', STARTERS.sample.build(), 0))
  it('undoes and redoes a gesture as one step', () => {
    const id = s().doc!.elements[0].id, x = s().doc!.elements[0].x
    s().checkpoint()
    for (let i = 1; i <= 5; i++) s().patch(id, { x: x + i }, false)
    s().undo()
    expect(s().doc!.elements[0].x).toBe(x)
    s().redo()
    expect(s().doc!.elements[0].x).toBe(x + 5)
  })
  it('merges typing in one field but not across fields', () => {
    const id = s().doc!.elements[0].id
    s().patch(id, { caption: 'a' }, 'cap'); s().patch(id, { caption: 'ab' }, 'cap'); s().patch(id, { rot: 9 }, 'rot')
    expect(s().past).toHaveLength(2)
  })
  it('reorders, duplicates and removes', () => {
    const ids = () => s().doc!.elements.map((e) => e.id)
    const [a, b] = ids()
    s().layer(a, 'forward')
    expect(ids().slice(0, 2)).toEqual([b, a])
    s().layer(a, 'front')
    expect(ids().at(-1)).toBe(a)
    const copy = s().duplicate(b)!
    expect(ids()[1]).toBe(copy)
    s().remove(copy)
    expect(ids()).not.toContain(copy)
    s().undo()
    expect(ids()).toContain(copy)
  })
})
