import { makePhoto } from '../data/boards'
import { useBoard } from '../state/boardStore'
import { useUi } from '../state/uiStore'
import type { PhotoEl, PhotoFrame } from '../types'
import { clamp } from './geometry'
import { ACCEPT, ingest } from './images'
import { between } from './random'
import { view } from './view'

const FRAMES: PhotoFrame[] = ['stamp', 'polaroid', 'torn', 'plain']
const say = (e: unknown) => useUi.getState().toast(e instanceof Error ? e.message : 'That photo could not be added.', 'error')

/** Space between the paper edge and the picture. Scales with width so small prints keep their proportions. */
export function photoInsets(p: Pick<PhotoEl, 'w' | 'frame' | 'caption'>) {
  const u = clamp(p.w / 260, 0.5, 1.8)
  const side = { stamp: 17, polaroid: 15, torn: 11, plain: 8 }[p.frame] * u
  const bottom = p.frame === 'polaroid' ? 54 * u : p.caption ? 40 * u : side
  return { side, bottom, u }
}

/** Height that shows a picture of this shape without trimming it. */
export function heightFor(p: Pick<PhotoEl, 'w' | 'frame' | 'caption'>, aspect: number) {
  const { side, bottom } = photoInsets(p)
  return Math.max(60, (p.w - side * 2) / aspect + side + bottom)
}

export async function addFiles(files: Iterable<File>, point?: { x: number; y: number }) {
  const { boardId } = useBoard.getState()
  const list = [...files]
  const got = await Promise.allSettled(list.map(ingest))
  got.forEach((r) => r.status === 'rejected' && say(r.reason))
  const { doc, boardId: now, add } = useBoard.getState()
  if (!doc || now !== boardId) return
  const mid = point ?? view.middle()
  const ok = got.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
  const start = doc.elements.filter((e) => e.type === 'photo').length
  const photos = ok.map((src, i) => {
    const frame = FRAMES[(start + i) % FRAMES.length]
    const aspect = src.w / src.h
    const w = clamp(260 * Math.sqrt(aspect), 170, 420)
    const h = clamp(heightFor({ w, frame, caption: '' }, aspect), 120, 520)
    // Fans several photos out around the middle, like prints dropped on a table.
    const a = (i / Math.max(1, ok.length)) * Math.PI * 2
    const spread = ok.length > 1 ? 90 + ok.length * 16 : 0
    const cx = clamp(mid.x + Math.cos(a) * spread * 1.5, 60, doc.size.w - 60)
    const cy = clamp(mid.y + Math.sin(a) * spread, 60, doc.size.h - 60)
    return makePhoto({ src, frame, w, h, x: cx - w / 2, y: cy - h / 2, rot: between(-5, 5) })
  })
  if (!photos.length) return
  add(photos)
  useUi.getState().select(photos[photos.length - 1].id, null)
  useUi.getState().toast(photos.length === 1 ? 'Photo added' : `${photos.length} photos added`)
}

export async function replacePhoto(id: string, file: File) {
  try {
    const src = await ingest(file)
    if (useBoard.getState().doc?.elements.some((e) => e.id === id)) useBoard.getState().patch(id, { src, crop: null })
  } catch (e) {
    say(e)
  }
}

function choose(multiple: boolean, done: (files: File[]) => void) {
  document.getElementById('photo-picker')?.remove()
  const input = Object.assign(document.createElement('input'), { type: 'file', accept: ACCEPT, multiple, id: 'photo-picker', hidden: true })
  input.setAttribute('aria-label', 'Choose photos')
  input.onchange = () => { done([...(input.files ?? [])]); input.remove() }
  document.body.append(input)
  input.click()
}
export const pickPhotos = () => choose(true, (f) => void addFiles(f))
export const pickReplacement = (id: string) => choose(false, (f) => f[0] && void replacePhoto(id, f[0]))
