import { imageIds, local } from '../lib/db'
import { shareLink, steady, type SharedCopy } from '../lib/shared'
import { saveNow } from '../state/autosave'
import { useBoard } from '../state/boardStore'
import { useTheme } from '../state/theme'
import { syncNow } from './account'
import { downloadPhoto, supabase } from './supabase'

export interface Share { code: string; copy: SharedCopy | null; at: number }
const db = () => supabase!.from('shares')
const files = () => supabase!.storage.from('shared')
const PAGE = 100

export const linkOf = (s: Share) => shareLink(s.code, location.href)
const copyNow = (): SharedCopy => ({ v: 1, theme: useTheme.getState().theme, board: useBoard.getState().doc! })
/** True when the open board looks different from what the link shows. */
export const isBehind = (s: Share, now = copyNow()) => steady(s.copy) !== steady(now)

/** Turns the database's complaints into something a person can act on. */
function plain(e: unknown): Error {
  const x = e as { code?: string; message?: string }
  if (x.code === '42P01' || x.code === 'PGRST205' || /bucket not found/i.test(x.message ?? '')) return new Error('Sharing is not switched on for this site yet.')
  if (x.code === '23503') return new Error('This board has not reached your account yet. Wait for "Saved to account", then try again.')
  if (/fetch|network/i.test(x.message ?? '')) return new Error('There is no connection right now. Try again in a moment.')
  return e instanceof Error && !x.code ? e : new Error('That did not work. Please try again.')
}
const ok = <T,>(r: { data: T; error: unknown }): T => { if (r.error) throw r.error; return r.data }

async function filesIn(folder: string) {
  const all: string[] = []
  for (;;) {
    const got = ok(await files().list(folder, { limit: PAGE, offset: all.length, sortBy: { column: 'name', order: 'asc' } }))!
    all.push(...got.map((f) => f.name))
    if (got.length < PAGE) return all
  }
}
async function removeFiles(paths: string[]) {
  for (let i = 0; i < paths.length; i += PAGE) ok(await files().remove(paths.slice(i, i + PAGE)))
}
const clearFolder = async (code: string) => removeFiles((await filesIn(code)).map((n) => `${code}/${n}`))

/** Redraws the photo, which also drops hidden details such as where it was taken. */
async function publicPhoto(owner: string, id: string) {
  const blob = (await local().getImage(id))?.preview ?? (await downloadPhoto(owner, id))
  const bmp = await createImageBitmap(blob), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k)
  c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  const out = await new Promise<Blob | null>((r) => c.toBlob(r, blob.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp', 0.86))
  if (!out) throw new Error('A photo could not be prepared for the link.')
  return out
}

export async function findShare(boardId: string): Promise<Share | null> {
  try {
    const row = ok(await db().select('token, doc, updated_at').eq('board_id', boardId).maybeSingle())
    return row && { code: row.token as string, copy: row.doc as SharedCopy | null, at: Date.parse(row.updated_at as string) }
  } catch (e) { throw plain(e) }
}

/** Creates the link, or brings an existing one up to date. The copy goes live only once all its photos are there. */
export async function publish(owner: string): Promise<Share> {
  try {
    const boardId = useBoard.getState().boardId!, copy = copyNow()
    if (!(await saveNow(true))) throw new Error('The board could not be saved, so it was not shared.')
    const had = await findShare(boardId)
    if (!had && !(await syncNow())) throw new Error('This board has not reached your account yet. Check your connection, then try again.')
    const code = had?.code ?? (ok(await db().insert({ board_id: boardId }).select('token').single())!.token as string)
    const wanted = new Set(imageIds(copy.board)), there = new Set(await filesIn(code))
    for (const id of wanted) {
      if (there.has(id)) continue
      const blob = await publicPhoto(owner, id)
      const { error } = await files().upload(`${code}/${id}`, blob, { contentType: blob.type, cacheControl: '300' })
      if (error && !/exists|duplicate/i.test(error.message)) throw error
    }
    const at = Date.now()
    ok(await db().update({ doc: copy, updated_at: new Date(at).toISOString() }).eq('board_id', boardId).select('board_id').single())
    // Photos taken off the board should not stay reachable.
    await removeFiles([...there].filter((n) => !wanted.has(n)).map((n) => `${code}/${n}`)).catch((e) => console.warn('Old shared photos will be cleared later', e))
    return { code, copy, at }
  } catch (e) { console.warn('Sharing failed', e); throw plain(e) }
}

/** Ends the link first, so it stops working even if clearing the photos is interrupted. */
export async function unshare(s: Share) {
  try { ok(await db().delete().eq('token', s.code).select('token')) } catch (e) { throw plain(e) }
  await clearFolder(s.code).catch((e) => console.warn('Shared photos will be cleared later', e))
}

/** Removes every shared photo, before the account that may delete them is gone. */
export async function clearAllShared() {
  const folders = await filesIn('').catch((e) => { if (/bucket not found/i.test(String(e?.message))) return []; throw e })
  for (const f of folders) await clearFolder(f)
}

/** Clears photos left behind by links that no longer exist, such as those of deleted boards. */
export async function sweepShared() {
  const folders = await filesIn('')
  if (!folders.length) return
  const live = new Set(ok(await db().select('token'))!.map((r) => r.token as string))
  for (const f of folders) if (!live.has(f)) await clearFolder(f)
}
