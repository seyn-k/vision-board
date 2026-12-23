import { imageIds, type LocalStore } from '../lib/db'
import { uid } from '../lib/random'
import type { BoardDoc, BoardRecord } from '../types'

export interface RemoteBoard { id: string; doc: BoardDoc; rev: number; createdAt: number; updatedAt: number }

/** What syncing needs from the server. Tests use an in-memory version. */
export interface Remote {
  list: () => Promise<{ id: string; rev: number }[]>
  get: (id: string) => Promise<RemoteBoard | null>
  /** False when the account already has a board with this id. */
  insert: (b: RemoteBoard) => Promise<boolean>
  /** Replaces the row only if it is still at `base`. False when another device got there first. */
  update: (b: RemoteBoard, base: number) => Promise<boolean>
  remove: (id: string) => Promise<void>
  uploadPhoto: (id: string, blob: Blob) => Promise<void>
}

/** The board on screen, which must never change under someone's hands. */
export interface OpenBoard {
  id: () => string | null
  /** Swaps in a newer version if there are no unsaved edits. Must act synchronously. */
  replace: (r: BoardRecord) => boolean
}

/** Compares content only; the database does not keep the order of keys. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false
  const x = a as Record<string, unknown>, y = b as Record<string, unknown>
  const keys = Object.keys(x).filter((k) => x[k] !== undefined)
  return keys.length === Object.keys(y).filter((k) => y[k] !== undefined).length && keys.every((k) => same(x[k], y[k]))
}

async function push(local: LocalStore, remote: Remote, b: BoardRecord) {
  for (const id of new Set(imageIds(b.doc))) {
    const img = await local.getImage(id)
    if (!img || img.uploaded) continue
    await remote.uploadPhoto(id, img.preview)
    await local.markUploaded(id)
  }
  const row = (rev: number): RemoteBoard => ({ id: b.id, doc: b.doc, rev, createdAt: b.createdAt, updatedAt: b.updatedAt })
  let base = b.rev
  for (let attempt = 0; attempt < 4; attempt++) {
    if (base === undefined ? await remote.insert(row(1)) : await remote.update(row(base + 1), base)) return local.pushed(b, (base ?? 0) + 1)
    const theirs = await remote.get(b.id)
    if (!theirs) { base = undefined; continue }
    if (same(theirs.doc, b.doc)) return local.pushed(b, theirs.rev)
    // Two devices changed the same board. Both versions are kept; this one stays in place.
    await local.saveBoard({ id: uid(), doc: { ...theirs.doc, name: `${theirs.doc.name || 'Untitled'} (other device)` }, createdAt: theirs.createdAt, updatedAt: theirs.updatedAt })
    base = theirs.rev
  }
  throw new Error('This board keeps changing on another device.')
}

/** One full pass: deletions out, edits out, then changes in. Safe to repeat or interrupt at any point. */
export async function syncOnce(local: LocalStore, remote: Remote, open: OpenBoard) {
  for (const id of await local.deletions()) {
    await remote.remove(id)
    await local.forgetDeletion(id)
  }
  // A second round picks up copies made while settling conflicts.
  for (let round = 0; round < 2; round++) for (const b of await local.listBoards()) if (b.dirty) await push(local, remote, b)

  const rows = await remote.list()
  const mine = new Map((await local.listBoards()).map((b) => [b.id, b]))
  for (const { id, rev } of rows) {
    const have = mine.get(id)
    if (have && (have.dirty || have.rev === rev)) continue
    const got = await remote.get(id)
    if (!got) continue
    // The open board is swapped on screen first, so an edit can never be saved over a version nobody saw.
    // The fresh read catches a save that finished while the newer version was downloading.
    if (open.id() === id && ((await local.getBoard(id))?.dirty || !open.replace(got))) continue
    await local.pullBoard(got)
  }
  const there = new Set(rows.map((r) => r.id))
  for (const b of mine.values()) if (!b.dirty && b.rev !== undefined && !there.has(b.id) && open.id() !== b.id) await local.dropIfClean(b.id)
}
