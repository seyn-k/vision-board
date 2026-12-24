import { describe, expect, it } from 'vitest'
import type { BoardDoc } from '../types'
import { readShared, shareCode, shareLink, steady } from './shared'

const code = '0123456789abcdef0123456789abcdef'
const photo = (src: unknown) => ({ type: 'photo', id: 'p', src })
const copy = (...elements: unknown[]) => ({ v: 1, theme: 'bold', board: { name: 'B', size: { w: 10, h: 10 }, elements } as unknown as BoardDoc })
const at = (id: string) => `https://photos.test/${id}`
const srcOf = (src: unknown) => (readShared(copy(photo(src)), at)!.board.elements[0] as unknown as { src: unknown }).src

describe('share links', () => {
  it('reads back the link it makes', () => {
    const link = shareLink(code, 'https://a.test/vision-board/?v=3#old')
    expect(link).toBe(`https://a.test/vision-board/#view=${code}`)
    expect(shareCode(new URL(link).hash)).toBe(code)
  })
  it('ignores anything that is not a share link', () => {
    for (const h of ['', '#view=', '#view=short', `#view=${code}0`, '#type=recovery', `#view=${code}/../x`]) expect(shareCode(h)).toBeNull()
  })
  it('loads photos only from the shared folder or the samples', () => {
    expect(srcOf({ kind: 'stored', id: 'abc-1', w: 1, h: 2 })).toEqual({ kind: 'asset', url: 'https://photos.test/abc-1', w: 1, h: 2 })
    expect(srcOf({ kind: 'asset', url: '/samples/beach.jpg', w: 1, h: 2 })).toEqual({ kind: 'asset', url: '/samples/beach.jpg', w: 1, h: 2 })
    expect(srcOf({ kind: 'stored', id: '../other/pic', w: 1, h: 1 })).toBeNull()
    for (const url of ['https://tracker.test/x.png', '//tracker.test/x.png', '/samples/../x', 'javascript:1']) expect(srcOf({ kind: 'asset', url, w: 1, h: 1 })).toBeNull()
  })
  it('refuses something that is not a board', () => {
    for (const x of [null, {}, { board: {} }, { board: { elements: [] } }, 'x']) expect(readShared(x, at)).toBeNull()
  })
  it('compares boards whatever order their fields are in', () => {
    expect(steady({ a: 1, b: { c: [1, { e: 1, d: 2 }], x: undefined } })).toBe(steady({ b: { c: [1, { d: 2, e: 1 }] }, a: 1 }))
    expect(steady({ a: [1, 2] })).not.toBe(steady({ a: [2, 1] }))
  })
})
