import { create } from 'zustand'

export type Panel = 'inspector' | 'cards' | 'stickers' | 'decor' | 'settings' | 'export' | 'share' | null
export interface Toast { id: number; text: string; tone: 'ok' | 'error' }

interface UiState {
  selectedId: string | null
  draggingId: string | null
  /** True while a resize or rotate handle is held. */
  transforming: boolean
  panel: Panel
  lightboxId: string | null
  cropId: string | null
  presenting: boolean
  /** `sample` means the open board is only being looked at and is not stored. */
  saveState: 'saved' | 'saving' | 'error' | 'sample'
  toasts: Toast[]
  set: (p: Partial<Omit<UiState, 'set' | 'select' | 'toast' | 'dismiss' | 'reset'>>) => void
  select: (id: string | null, panel?: Panel) => void
  toast: (text: string, tone?: Toast['tone']) => void
  dismiss: (id: number) => void
  reset: () => void
}

let toastId = 0

export const useUi = create<UiState>((set, get) => ({
  selectedId: null, draggingId: null, transforming: false, panel: null, lightboxId: null, cropId: null, presenting: false, saveState: 'saved', toasts: [],
  set: (p) => set(p),
  // Moving the selection to another element carries an open inspector along with it.
  select: (id, panel) => set((s) => ({ selectedId: id, panel: panel !== undefined ? panel : s.panel === 'inspector' && id ? 'inspector' : null })),
  toast: (text, tone = 'ok') => {
    const id = ++toastId
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone }] }))
    setTimeout(() => get().dismiss(id), tone === 'error' ? 7000 : 2600)
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  reset: () => set({ selectedId: null, draggingId: null, transforming: false, panel: null, lightboxId: null, cropId: null, presenting: false, saveState: 'saved' }),
}))
