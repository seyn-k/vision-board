import { requestSync } from '../cloud/account'
import { local } from '../lib/db'
import type { BoardDoc, BoardRecord } from '../types'
import { useBoard } from './boardStore'
import { useUi } from './uiStore'

const RESCUE = 'vision-board:rescue'
const OPEN = 'vision-board:open'
type Rescue = BoardRecord & { owner?: string | null }

let timer: ReturnType<typeof setTimeout> | undefined
let queue: Promise<unknown> = Promise.resolve()
let savedDoc: BoardDoc | null = null
/** The sample while someone is only looking around. It becomes a real board with their first edit. */
let sampleId: string | null = null
const untouchedSample = () => sampleId !== null && useBoard.getState().boardId === sampleId && !useBoard.getState().past.length

const snapshot = (): BoardRecord | null => {
  const { boardId, doc, createdAt } = useBoard.getState()
  return boardId && doc ? { id: boardId, doc, createdAt, updatedAt: Date.now() } : null
}

/** Writes the open board now. Resolves to false when the browser refused the write. `keep` also stores an unedited sample. */
export function saveNow(keep = false): Promise<boolean> {
  clearTimeout(timer)
  const rec = untouchedSample() && !keep ? null : snapshot()
  if (rec && rec.id === sampleId) {
    sampleId = null
    sessionStorage.setItem(OPEN, rec.id)
  }
  if (!rec || rec.doc === savedDoc) {
    // Undoing back to the stored version leaves nothing to write.
    return queue.then(() => {
      if (useUi.getState().saveState === 'saving') useUi.getState().set({ saveState: 'saved' })
      return useUi.getState().saveState !== 'error'
    })
  }
  const store = local()
  const run = queue.then(async () => {
    try {
      await store.saveBoard(rec)
      savedDoc = rec.doc
      if (useBoard.getState().doc === rec.doc) {
        useUi.getState().set({ saveState: 'saved' })
        localStorage.removeItem(RESCUE)
      }
      requestSync()
      return true
    } catch (e) {
      console.error('Saving failed', e)
      if (useUi.getState().saveState !== 'error') useUi.getState().toast('Your changes could not be saved in this browser. Export a copy to keep them.', 'error')
      useUi.getState().set({ saveState: 'error' })
      return false
    }
  })
  queue = run
  return run
}

/** Creates the record first, so a new board exists before anyone edits it. */
export async function openNew(id: string, doc: BoardDoc) {
  const createdAt = Date.now()
  savedDoc = null
  useUi.getState().reset()
  useBoard.getState().open(id, doc, createdAt)
  sessionStorage.setItem(OPEN, id)
  await saveNow()
}

/** Shows the sample without adding it to anyone's boards. */
export function openSample(id: string, doc: BoardDoc) {
  sampleId = id
  savedDoc = null
  useUi.getState().reset()
  useUi.getState().set({ saveState: 'sample' })
  useBoard.getState().open(id, doc, Date.now())
}

/** A closing tab can lose its last database write. This applies the synchronous copy it left behind. */
export async function applyRescue() {
  try {
    const rescue = JSON.parse(localStorage.getItem(RESCUE) ?? 'null') as Rescue | null
    // Someone else's copy waits until they sign in again.
    if (rescue && (rescue.owner ?? null) !== local().owner) return
    if (rescue && rescue.updatedAt > ((await local().getBoard(rescue.id))?.updatedAt ?? 0)) await local().saveBoard(rescue)
    localStorage.removeItem(RESCUE)
  } catch (e) {
    console.error('Could not apply the rescue copy', e)
  }
}

export async function openSaved(id: string) {
  const rec = await local().getBoard(id)
  if (!rec) return false
  show(rec)
  return true
}

function show(rec: BoardRecord) {
  savedDoc = rec.doc
  useUi.getState().reset()
  useBoard.getState().open(rec.id, rec.doc, rec.createdAt)
  sessionStorage.setItem(OPEN, rec.id)
}

/** Shows a newer online version of the open board, but never over edits still being made or saved. */
export function replaceOpen(rec: BoardRecord) {
  const ui = useUi.getState()
  if (useBoard.getState().doc !== savedDoc || ui.draggingId || ui.transforming || ui.cropId || ui.panel || ui.presenting) return false
  show(rec)
  ui.toast('Updated with changes from your other device')
  return true
}

export async function closeBoard(force = false) {
  if (!(await saveNow()) && !force) return false
  sessionStorage.removeItem(OPEN)
  useUi.getState().reset()
  useBoard.getState().close()
  return true
}

export const lastOpenId = () => sessionStorage.getItem(OPEN)

export function startAutosave() {
  const unsub = useBoard.subscribe((s, p) => {
    if (s.doc === p.doc || s.boardId !== p.boardId || !s.doc || s.doc === savedDoc || untouchedSample()) return
    if (useUi.getState().saveState !== 'error') useUi.getState().set({ saveState: 'saving' })
    clearTimeout(timer)
    timer = setTimeout(saveNow, 600)
  })
  const flush = () => {
    const rec = snapshot()
    if (!rec || rec.doc === savedDoc || untouchedSample()) return
    try { localStorage.setItem(RESCUE, JSON.stringify({ ...rec, owner: local().owner })) } catch { /* The database write below still runs. */ }
    void saveNow()
  }
  const onHide = () => document.visibilityState === 'hidden' && flush()
  addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', onHide)
  return () => {
    unsub()
    clearTimeout(timer)
    removeEventListener('pagehide', flush)
    document.removeEventListener('visibilitychange', onHide)
  }
}
