import { createClient } from '@supabase/supabase-js'
import type { BoardDoc } from '../types'
import type { Remote, RemoteBoard } from './sync'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_KEY as string | undefined

/** Links in account emails come back with their result after the #. Read before the client clears it. */
const back = new URLSearchParams(typeof location === 'undefined' ? '' : location.hash.slice(1))
export const fromEmail = { recovering: back.get('type') === 'recovery', failed: back.has('error') }

/** Null when the app is built without account settings; it then works for guests only. */
export const supabase = url && key ? createClient(url, key) : null

const PAGE = 1000
interface Row { id: string; doc: BoardDoc; rev: number; created_at: string; updated_at: string }
const fromRow = (r: Row): RemoteBoard => ({ id: r.id, doc: r.doc, rev: r.rev, createdAt: Date.parse(r.created_at), updatedAt: Date.parse(r.updated_at) })
const toRow = (b: RemoteBoard): Row => ({ id: b.id, doc: b.doc, rev: b.rev, created_at: new Date(b.createdAt).toISOString(), updated_at: new Date(b.updatedAt).toISOString() })

export function remoteFor(userId: string): Remote {
  const db = supabase!
  const boards = () => db.from('boards')
  return {
    async list() {
      const all: { id: string; rev: number }[] = []
      // Reads every page: a missing row is treated as deleted, so a cut-off list would lose boards.
      for (;;) {
        const { data, error } = await boards().select('id, rev').eq('user_id', userId).order('id').range(all.length, all.length + PAGE - 1)
        if (error) throw error
        if (!data.length) return all
        all.push(...data)
      }
    },
    async get(id) {
      const { data, error } = await boards().select('id, doc, rev, created_at, updated_at').eq('user_id', userId).eq('id', id).maybeSingle()
      if (error) throw error
      return data && fromRow(data as Row)
    },
    async insert(b) {
      const { error } = await boards().insert({ ...toRow(b), user_id: userId })
      if (error?.code === '23505') return false
      if (error) throw error
      return true
    },
    async update(b, base) {
      const { data, error } = await boards().update(toRow(b)).eq('user_id', userId).eq('id', b.id).eq('rev', base).select('id')
      if (error) throw error
      return data.length > 0
    },
    async remove(id) {
      const { error } = await boards().delete().eq('user_id', userId).eq('id', id)
      if (error) throw error
    },
    async uploadPhoto(id, blob) {
      const { error } = await db.storage.from('photos').upload(`${userId}/${id}`, blob, { contentType: blob.type, cacheControl: '31536000' })
      if (error && !/exists|duplicate/i.test(error.message)) throw error
    },
  }
}

export async function downloadPhoto(userId: string, id: string) {
  const { data, error } = await supabase!.storage.from('photos').download(`${userId}/${id}`)
  if (error) throw error
  return data
}

async function listPhotos(userId: string) {
  const all: { name: string; created_at?: string | null }[] = []
  for (;;) {
    const { data, error } = await supabase!.storage.from('photos').list(userId, { limit: PAGE, offset: all.length, sortBy: { column: 'name', order: 'asc' } })
    if (error) throw error
    if (!data.length) return all
    all.push(...data)
  }
}
async function removePhotos(userId: string, names: string[]) {
  for (let i = 0; i < names.length; i += 100) {
    const { error } = await supabase!.storage.from('photos').remove(names.slice(i, i + 100).map((n) => `${userId}/${n}`))
    if (error) throw error
  }
}

/** Frees online space from photos no board has used, once they are a month old. */
export async function sweepOnlinePhotos(userId: string, used: Set<string>) {
  const old = Date.now() - 30 * 86_400_000
  await removePhotos(userId, (await listPhotos(userId)).filter((p) => !used.has(p.name) && p.created_at && Date.parse(p.created_at) < old).map((p) => p.name))
}

/** Photos go first: once the account is gone, nobody is left who may delete them. */
export async function eraseAccount(userId: string) {
  await removePhotos(userId, (await listPhotos(userId)).map((p) => p.name))
  const { error } = await supabase!.rpc('delete_my_account')
  if (error) throw error
}
