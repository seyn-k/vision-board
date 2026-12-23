import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { BoardDoc, BoardRecord } from '../types'

export interface StoredImage {
  id: string
  original: Blob
  preview: Blob
  w: number
  h: number
  createdAt: number
  /** True once the account holds a copy. */
  uploaded?: boolean
}

interface Schema extends DBSchema {
  boards: { key: string; value: BoardRecord }
  images: { key: string; value: StoredImage }
  /** Boards deleted here that the account has not been told about yet. */
  deletions: { key: string; value: { id: string } }
}

export const imageIds = (doc: BoardDoc) => doc.elements.flatMap((e) => (e.type === 'photo' && e.src?.kind === 'stored' ? [e.src.id] : []))

/** One browser database. Guests and each account get their own, so people sharing a computer never mix boards. */
export class LocalStore {
  private conn?: Promise<IDBPDatabase<Schema>>
  constructor(readonly owner: string | null) {}

  private get name() { return this.owner ? `vision-board-${this.owner}` : 'vision-board' }

  private db() {
    return (this.conn ??= openDB<Schema>(this.name, 2, {
      upgrade(d) {
        for (const s of ['boards', 'images', 'deletions'] as const) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' })
      },
      blocking: (_, __, e) => { (e.target as IDBDatabase).close(); this.conn = undefined },
      terminated: () => { this.conn = undefined },
    }).catch((e) => { this.conn = undefined; throw e }))
  }

  /** Stores an edit made on this device, keeping what is known about the online copy. */
  async saveBoard(r: BoardRecord) {
    const tx = (await this.db()).transaction('boards', 'readwrite')
    const old = await tx.store.get(r.id)
    await tx.store.put({ id: r.id, doc: r.doc, createdAt: r.createdAt, updatedAt: r.updatedAt, rev: old?.rev, dirty: true })
    await tx.done
  }
  async getBoard(id: string) { return (await this.db()).get('boards', id) }
  async listBoards() { return (await (await this.db()).getAll('boards')).sort((a, b) => b.updatedAt - a.updatedAt) }
  async deleteBoard(id: string) {
    const tx = (await this.db()).transaction(['boards', 'deletions'], 'readwrite')
    await tx.objectStore('boards').delete(id)
    if (this.owner) await tx.objectStore('deletions').put({ id })
    await tx.done
  }

  /** Stores the online version, unless this device has edits or a deletion waiting. */
  async pullBoard(r: BoardRecord) {
    const tx = (await this.db()).transaction(['boards', 'deletions'], 'readwrite')
    const boards = tx.objectStore('boards')
    const ok = !(await boards.get(r.id))?.dirty && !(await tx.objectStore('deletions').get(r.id))
    if (ok) await boards.put({ ...r, dirty: false })
    await tx.done
    return ok
  }
  /** Notes a finished upload. Edits made during the upload keep the board marked as waiting. */
  async pushed(sent: BoardRecord, rev: number) {
    const tx = (await this.db()).transaction('boards', 'readwrite')
    const now = await tx.store.get(sent.id)
    if (now) await tx.store.put({ ...now, rev, dirty: now.updatedAt !== sent.updatedAt })
    await tx.done
  }
  /** Removes a board that was deleted on another device, unless it was edited here since. */
  async dropIfClean(id: string) {
    const tx = (await this.db()).transaction('boards', 'readwrite')
    if (!(await tx.store.get(id))?.dirty) await tx.store.delete(id)
    await tx.done
  }
  async deletions() { return (await (await this.db()).getAll('deletions')).map((d) => d.id) }
  async forgetDeletion(id: string) { await (await this.db()).delete('deletions', id) }
  async unsynced() { return (await this.listBoards()).filter((b) => b.dirty).length + (await this.deletions()).length }

  async putImage(i: StoredImage) { await (await this.db()).put('images', i) }
  async getImage(id: string) { return (await this.db()).get('images', id) }
  async markUploaded(id: string) {
    const tx = (await this.db()).transaction('images', 'readwrite')
    const i = await tx.store.get(id)
    if (i) await tx.store.put({ ...i, uploaded: true })
    await tx.done
  }
  /** Drops photos no board uses. The day of grace keeps undo working in other open tabs. */
  async sweepImages() {
    const tx = (await this.db()).transaction(['boards', 'images'], 'readwrite')
    const used = new Set((await tx.objectStore('boards').getAll()).flatMap((b) => imageIds(b.doc)))
    for (let cur = await tx.objectStore('images').openCursor(); cur; cur = await cur.continue()) {
      if (!used.has(cur.value.id) && Date.now() - cur.value.createdAt > 86_400_000) await cur.delete()
    }
    await tx.done
  }
  /** Empties this database, for signing out on a shared computer or deleting an account. */
  async wipe() {
    const tx = (await this.db()).transaction(['boards', 'images', 'deletions'], 'readwrite')
    await Promise.all([tx.objectStore('boards').clear(), tx.objectStore('images').clear(), tx.objectStore('deletions').clear(), tx.done])
  }
}

export const guestStore = new LocalStore(null)
let active = guestStore
/** The database for whoever is using the app right now. */
export const local = () => active
export function switchStore(owner: string | null) {
  if (active.owner !== owner) active = owner ? new LocalStore(owner) : guestStore
  return active
}
