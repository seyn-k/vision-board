import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { STARTERS } from '../data/boards'
import { LocalStore } from '../lib/db'
import type { BoardDoc, BoardRecord } from '../types'
import { same, syncOnce, type OpenBoard, type Remote, type RemoteBoard } from './sync'

/* ---------- Two devices, one account ---------- */
function fakeRemote() {
  const rows = new Map<string, RemoteBoard>()
  const photos = new Set<string>()
  const r = {
    rows, photos, down: false,
    list: async () => { if (r.down) throw new Error('fetch failed'); return [...rows.values()].map(({ id, rev }) => ({ id, rev })) },
    get: async (id: string) => structuredClone(rows.get(id) ?? null),
    insert: async (b: RemoteBoard) => { if (r.down) throw new Error('fetch failed'); return !rows.has(b.id) && !!rows.set(b.id, structuredClone(b)) },
    update: async (b: RemoteBoard, base: number) => { if (r.down) throw new Error('fetch failed'); return rows.get(b.id)?.rev === base && !!rows.set(b.id, structuredClone(b)) },
    remove: async (id: string) => { if (r.down) throw new Error('fetch failed'); rows.delete(id) },
    uploadPhoto: async (id: string) => { photos.add(id) },
  }
  return r satisfies Remote
}
let clock = 1000
const board = (id: string, name: string): BoardRecord => ({ id, doc: { ...STARTERS.blank.build(), name }, createdAt: 1, updatedAt: ++clock })
const closed: OpenBoard = { id: () => null, replace: () => true }
const names = async (s: LocalStore) => (await s.listBoards()).map((b) => b.doc.name).sort()

describe('sync', () => {
  let n = 0, a: LocalStore, b: LocalStore, r: ReturnType<typeof fakeRemote>
  beforeEach(() => { n++; a = new LocalStore(`a${n}`); b = new LocalStore(`b${n}`); r = fakeRemote() })
  const both = async () => { await syncOnce(a, r, closed); await syncOnce(b, r, closed) }

  it('carries new boards, edits and deletions across', async () => {
    await a.saveBoard(board('x', 'one')); await both()
    expect(await names(b)).toEqual(['one'])
    await b.saveBoard(board('x', 'two')); await syncOnce(b, r, closed); await syncOnce(a, r, closed)
    expect(await names(a)).toEqual(['two'])
    await a.deleteBoard('x'); await both()
    expect(await names(b)).toEqual([])
    expect(r.rows.size).toBe(0)
  })
  it('keeps both versions when two devices edit the same board', async () => {
    await a.saveBoard(board('x', 'start')); await both()
    await a.saveBoard(board('x', 'from a')); await b.saveBoard(board('x', 'from b')); await both(); await both()
    expect(await names(a)).toEqual(['from a (other device)', 'from b'])
    expect(await names(b)).toEqual(await names(a))
  })
  it('keeps offline edits and sends them later', async () => {
    r.down = true
    await a.saveBoard(board('x', 'offline'))
    await expect(syncOnce(a, r, closed)).rejects.toThrow()
    expect(await a.unsynced()).toBe(1)
    r.down = false
    await both()
    expect(await names(b)).toEqual(['offline'])
    expect(await a.unsynced()).toBe(0)
  })
  it('does not lose an edit made during an upload', async () => {
    await a.saveBoard(board('x', 'first'))
    const slow = { ...r, insert: async (row: RemoteBoard) => { const ok = await r.insert(row); if (row.doc.name === 'first') await a.saveBoard(board('x', 'second')); return ok } }
    await syncOnce(a, slow, closed); await both()
    expect(await names(b)).toEqual(['second'])
  })
  it('prefers an edit over a deletion from another device', async () => {
    await a.saveBoard(board('x', 'start')); await both()
    await b.saveBoard(board('x', 'edited')); await a.deleteBoard('x'); await both(); await both()
    expect(await names(a)).toEqual(['edited'])
  })
  it('leaves the open board alone while it has unsaved edits', async () => {
    await a.saveBoard(board('x', 'start')); await both()
    await b.saveBoard(board('x', 'newer')); await syncOnce(b, r, closed)
    await syncOnce(a, r, { id: () => 'x', replace: () => false })
    expect(await names(a)).toEqual(['start'])
    await syncOnce(a, r, { id: () => 'x', replace: () => true })
    expect(await names(a)).toEqual(['newer'])
  })
  it('uploads each photo once', async () => {
    const doc: BoardDoc = structuredClone(STARTERS.sample.build())
    const photo = doc.elements.find((e) => e.type === 'photo')!
    if (photo.type === 'photo') photo.src = { kind: 'stored', id: 'p1', w: 1, h: 1 }
    await a.putImage({ id: 'p1', original: new Blob(['x']), preview: new Blob(['x']), w: 1, h: 1, createdAt: 1 })
    await a.saveBoard({ ...board('x', 'p'), doc }); await syncOnce(a, r, closed)
    expect([...r.photos]).toEqual(['p1'])
    expect((await a.getImage('p1'))?.uploaded).toBe(true)
  })
  it('compares content whatever the key order', () => {
    expect(same({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1, d: undefined })).toBe(true)
    expect(same({ a: [1, 2] }, { a: [2, 1] })).toBe(false)
  })
})
