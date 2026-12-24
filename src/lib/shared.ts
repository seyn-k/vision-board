import type { Theme } from '../state/theme'
import type { BoardDoc, BoardEl } from '../types'

/** What a share link shows: a copy of the board, plus the look it was made in. */
export interface SharedCopy { v: 1; theme: Theme; board: BoardDoc }

const LINK = /^#view=([0-9a-f]{32})$/
export const shareCode = (hash: string) => hash.match(LINK)?.[1] ?? null
export const shareLink = (code: string, page: string) => `${page.replace(/[?#].*$/, '')}#view=${code}`

/** The same text whatever order the database returns the fields in. */
export const steady = (x: unknown): string => JSON.stringify(x, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([, y]) => y !== undefined).sort(([a], [b]) => (a < b ? -1 : 1))) : v))

const ID = /^[\w-]{1,80}$/, SAMPLE = /^\/samples\/[\w-]+\.\w+$/
/** Makes a copy from the internet safe to draw: photos may only come from its own folder or this site's samples. */
export function readShared(copy: unknown, photoUrl: (id: string) => string): { board: BoardDoc; theme: Theme } | null {
  const c = copy as SharedCopy | null
  const b = c?.board
  if (!b || !Array.isArray(b.elements) || !(b.size?.w > 0) || !(b.size?.h > 0)) return null
  const elements = b.elements.map((e): BoardEl => {
    if (e.type !== 'photo' || !e.src) return e
    const { w, h } = e.src
    if (e.src.kind === 'stored') return { ...e, src: ID.test(e.src.id) ? { kind: 'asset', url: photoUrl(e.src.id), w, h } : null }
    return SAMPLE.test(e.src.url) ? e : { ...e, src: null }
  })
  return { board: { ...b, elements }, theme: c.theme === 'bold' ? 'bold' : 'soft' }
}
