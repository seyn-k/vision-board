import { create } from 'zustand'
import type { BoardDoc, BoardEl, ElPatch } from '../types'
import { uid } from '../lib/random'

const LIMIT = 120

interface BoardState {
  boardId: string | null
  createdAt: number
  doc: BoardDoc | null
  past: BoardDoc[]
  future: BoardDoc[]
  open: (id: string, doc: BoardDoc, createdAt: number) => void
  close: () => void
  /** Records the current state so the next silent changes undo as one step. */
  checkpoint: () => void
  /** `key` merges a run of edits to the same field (typing, dragging a slider) into one undo step. */
  patch: (id: string, patch: ElPatch, key?: string | false) => void
  patchDoc: (patch: Partial<BoardDoc>, key?: string | false) => void
  add: (els: BoardEl[]) => void
  remove: (id: string) => void
  duplicate: (id: string) => string | null
  layer: (id: string, to: 'forward' | 'backward' | 'front' | 'back') => void
  undo: () => void
  redo: () => void
}

let lastKey = ''
let lastAt = 0

export const useBoard = create<BoardState>((set, get) => {
  const record = (key?: string | false) => {
    const { doc, past } = get()
    if (!doc) return
    const now = Date.now()
    const merge = !!key && key === lastKey && now - lastAt < 1200
    lastKey = key || ''
    lastAt = now
    if (!merge) set({ past: [...past.slice(-LIMIT), doc], future: [] })
  }
  const setEls = (fn: (els: BoardEl[]) => BoardEl[]) => {
    const { doc } = get()
    if (doc) set({ doc: { ...doc, elements: fn(doc.elements) } })
  }
  return {
    boardId: null, createdAt: 0, doc: null, past: [], future: [],
    open: (boardId, doc, createdAt) => { lastKey = ''; set({ boardId, doc, createdAt, past: [], future: [] }) },
    close: () => set({ boardId: null, doc: null, past: [], future: [] }),
    checkpoint: () => record(),
    patch: (id, patch, key) => {
      if (key !== false) record(key)
      setEls((els) => els.map((e) => (e.id === id ? ({ ...e, ...patch } as BoardEl) : e)))
    },
    patchDoc: (patch, key) => {
      if (key !== false) record(key)
      const { doc } = get()
      if (doc) set({ doc: { ...doc, ...patch } })
    },
    add: (els) => { record(); setEls((cur) => [...cur, ...els]) },
    remove: (id) => { record(); setEls((els) => els.filter((e) => e.id !== id)) },
    duplicate: (id) => {
      const src = get().doc?.elements.find((e) => e.id === id)
      if (!src) return null
      const copy = { ...structuredClone(src), id: uid(), x: src.x + 28, y: src.y + 28, rot: src.rot + 2 } as BoardEl
      record()
      setEls((els) => els.flatMap((e) => (e.id === id ? [e, copy] : [e])))
      return copy.id
    },
    layer: (id, to) => {
      const els = get().doc?.elements ?? []
      const i = els.findIndex((e) => e.id === id)
      const j = { forward: Math.min(els.length - 1, i + 1), backward: Math.max(0, i - 1), front: els.length - 1, back: 0 }[to]
      if (i < 0 || i === j) return
      record()
      setEls((cur) => {
        const next = cur.slice()
        next.splice(j, 0, ...next.splice(i, 1))
        return next
      })
    },
    undo: () => {
      const { past, future, doc } = get()
      if (!past.length || !doc) return
      lastKey = ''
      set({ doc: past[past.length - 1], past: past.slice(0, -1), future: [doc, ...future] })
    },
    redo: () => {
      const { past, future, doc } = get()
      if (!future.length || !doc) return
      lastKey = ''
      set({ doc: future[0], past: [...past, doc], future: future.slice(1) })
    },
  }
})
