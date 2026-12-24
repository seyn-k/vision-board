import type { Session } from '@supabase/supabase-js'
import { create } from 'zustand'
import { guestStore, imageIds, local, switchStore } from '../lib/db'
import { clearPhotos } from '../lib/images'
import { applyRescue, closeBoard, replaceOpen, saveNow } from '../state/autosave'
import { useBoard } from '../state/boardStore'
import { isTheme, setTheme, type Theme } from '../state/theme'
import { useUi } from '../state/uiStore'
import { eraseAccount, fromEmail, remoteFor, supabase, sweepOnlinePhotos } from './supabase'
import { syncOnce } from './sync'

export interface User { id: string; email: string }
export type SyncState = 'idle' | 'syncing' | 'synced' | 'offline' | 'error'
export type AccountDialog = 'signin' | 'signup' | 'forgot' | 'newpass' | 'account' | null

interface AccountState {
  user: User | null
  sync: SyncState
  dialog: AccountDialog
  /** Goes up whenever stored boards may have changed behind the shelf's back. */
  version: number
}
export const useAccount = create<AccountState>(() => ({ user: null, sync: 'idle', dialog: null, version: 0 }))
const set = useAccount.setState
const bump = () => set((s) => ({ version: s.version + 1 }))

const LAST = 'vision-board:user'
const copiedKey = (id: string) => `vision-board:copied:${id}`

/* ---------- Syncing ---------- */
let timer: ReturnType<typeof setTimeout> | undefined
let running: Promise<boolean> | null = null
let again = false
let failures = 0
let paused = false

/** Asks for a sync soon. Calls during a burst of edits join together. */
export function requestSync(delay = 1200) {
  if (!useAccount.getState().user || paused) return
  if (useAccount.getState().sync === 'synced') set({ sync: 'syncing' })
  clearTimeout(timer)
  timer = setTimeout(() => void syncNow(), delay)
}

/** Resolves to true once everything on this device has reached the account. */
export function syncNow(): Promise<boolean> {
  clearTimeout(timer)
  const user = useAccount.getState().user
  if (!user || paused) return Promise.resolve(false)
  if (running) { again = true; return running }
  const store = local()
  running = (async () => {
    try {
      do {
        again = false
        set({ sync: 'syncing' })
        const pass = () => syncOnce(store, remoteFor(user.id), { id: () => (local() === store ? useBoard.getState().boardId : null), replace: (r) => local() === store && replaceOpen(r) })
        // Two tabs share one browser database, so they take turns.
        await (navigator.locks ? navigator.locks.request(`vision-board-sync-${user.id}`, pass) : pass())
      } while (again && local() === store)
      failures = 0
      if (local() === store) set({ sync: 'synced' })
      return true
    } catch (e) {
      console.warn('Sync did not finish', e)
      if (local() === store) {
        set({ sync: navigator.onLine === false || /fetch|network/i.test(String((e as Error)?.message)) ? 'offline' : 'error' })
        failures++
        timer = setTimeout(() => void syncNow(), Math.min(300_000, 10_000 * 2 ** Math.min(failures, 5)))
      }
      return false
    } finally {
      running = null
      if (local() === store) bump()
    }
  })()
  return running
}

/* ---------- Who is signed in ---------- */
let changing: Promise<void> = Promise.resolve()

/** Saves and closes the open board, then moves to that person's own storage. */
function become(user: User | null) {
  changing = changing.then(async () => {
    if ((useAccount.getState().user?.id ?? null) === (user?.id ?? null)) return
    if (useBoard.getState().boardId) await closeBoard(true)
    clearTimeout(timer)
    clearPhotos()
    switchStore(user?.id ?? null)
    if (user) localStorage.setItem(LAST, JSON.stringify(user))
    else localStorage.removeItem(LAST)
    await applyRescue()
    set({ user, sync: user ? 'syncing' : 'idle' })
    bump()
    if (user) requestSync(0)
  }).catch((e) => console.error('Could not switch account', e))
  return changing
}
/** Someone arriving brings the look saved with their account. */
function wear(s: Session | null) {
  const look: unknown = s?.user.user_metadata?.theme
  if (isTheme(look) && s!.user.id !== useAccount.getState().user?.id) setTheme(look)
}

/** Changes the look here at once, and in the account so other devices follow. */
export async function chooseLook(theme: Theme) {
  setTheme(theme)
  if (!useAccount.getState().user) return
  const { error } = await supabase!.auth.updateUser({ data: { theme } }).catch((error: unknown) => ({ error }))
  if (error) useUi.getState().toast('The look changed here, but could not be saved to your account. Try again when you are online.', 'error')
}
const userOf = (s: Session | null): User | null => (s ? { id: s.user.id, email: s.user.email ?? '' } : null)

/** Finds the signed-in person before anything is shown. Offline, it trusts the last known one. */
let started: Promise<void> | undefined
export const startAccount = () => (started ??= start())
async function start() {
  if (!supabase) return
  const last = (() => { try { return JSON.parse(localStorage.getItem(LAST) ?? 'null') as User | null } catch { return null } })()
  const slow = new Promise<'slow'>((r) => setTimeout(() => r('slow'), 3000))
  const got = await Promise.race([supabase.auth.getSession(), slow]).catch(() => 'slow' as const)
  if (got === 'slow' || (got.error && !got.data.session)) {
    if (last) await become(last)
  } else { wear(got.data.session); await become(userOf(got.data.session)) }

  supabase.auth.onAuthStateChange((event, session) => {
    // Runs later on purpose: the client is locked while this callback is active.
    setTimeout(() => {
      if (event === 'PASSWORD_RECOVERY') set({ dialog: 'newpass' })
      if (event === 'SIGNED_OUT') void become(null)
      else if (session && event !== 'INITIAL_SESSION') { wear(session); void become(userOf(session)) }
    })
  })
  if (fromEmail.recovering && useAccount.getState().user) set({ dialog: 'newpass' })
  if (fromEmail.failed) useUi.getState().toast('That email link has expired or was already used. Ask for a new one.', 'error')
  addEventListener('online', () => requestSync(0))
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && requestSync(300))
}

/** Tidies online storage at startup, when no undo history can still need an old photo. */
export async function tidyOnline() {
  const user = useAccount.getState().user
  if (!user || !(await syncNow()) || (await local().unsynced())) return
  // Loaded late: sharing itself needs this file.
  await import('./share').then((s) => s.sweepShared()).catch((e) => console.warn('Shared photo clean-up skipped', e))
  await sweepOnlinePhotos(user.id, new Set((await local().listBoards()).flatMap((b) => imageIds(b.doc))))
}

export async function signOut() {
  const store = local()
  await saveNow()
  const done = (await syncNow()) && !(await store.unsynced())
  const { error } = await supabase!.auth.signOut({ scope: 'local' })
  // Offline, the server cannot be told, but this browser usually forgets the sign-in anyway.
  if (error && (await supabase!.auth.getSession()).data.session) throw error
  await become(null)
  set({ dialog: null })
  if (done) await store.wipe()
  useUi.getState().toast(done ? 'Signed out' : 'Signed out. Some changes have not reached your account; they stay in this browser until you sign in here again.', done ? 'ok' : 'error')
}

export async function deleteAccount() {
  const user = useAccount.getState().user
  if (!user) return
  const store = local()
  paused = true
  try {
    clearTimeout(timer)
    await running
    await (await import('./share')).clearAllShared()
    await eraseAccount(user.id)
    await supabase!.auth.signOut({ scope: 'local' })
    await become(null)
    await store.wipe()
    localStorage.removeItem(copiedKey(user.id))
    set({ dialog: null })
    useUi.getState().toast('Your account and everything in it is deleted')
  } finally {
    paused = false
  }
}

/* ---------- Bringing guest boards along ---------- */
const copied = (id: string): string[] => { try { return JSON.parse(localStorage.getItem(copiedKey(id)) ?? '[]') } catch { return [] } }

export async function guestBoardsToCopy() {
  const user = useAccount.getState().user
  if (!user) return []
  const done = new Set(copied(user.id))
  return (await guestStore.listBoards()).filter((b) => !done.has(b.id))
}

/** Copies boards made before signing in. The originals stay where they were. */
export async function copyGuestBoards() {
  const user = useAccount.getState().user, store = local()
  if (!user || store.owner !== user.id) return 0
  const boards = await guestBoardsToCopy()
  for (const b of boards) {
    for (const id of imageIds(b.doc)) {
      const img = await guestStore.getImage(id)
      if (img && !(await store.getImage(id))) await store.putImage({ ...img, uploaded: false })
    }
    if (!(await store.getBoard(b.id))) await store.saveBoard(b)
    localStorage.setItem(copiedKey(user.id), JSON.stringify([...copied(user.id), b.id]))
  }
  bump()
  requestSync(0)
  return boards.length
}
