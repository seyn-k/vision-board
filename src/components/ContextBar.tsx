import { ArrowDownToLine, ArrowUpToLine, Copy, Crop, ImageUp, Maximize2, Pencil, Trash2 } from 'lucide-react'
import { AnimatePresence, motion, useTransform } from 'motion/react'
import { bounds, clamp } from '../lib/geometry'
import { pickReplacement } from '../lib/photoActions'
import { vk, vx, vy } from '../lib/view'
import { useBoard } from '../state/boardStore'
import { useUi } from '../state/uiStore'
import type { BoardEl } from '../types'
import { IconButton } from './controls'
import { canOpen } from './ImageLightbox'

export function duplicateSelected(id: string) {
  const copy = useBoard.getState().duplicate(id)
  if (copy) useUi.getState().select(copy)
}
export function removeSelected(id: string) {
  useUi.getState().select(null)
  useBoard.getState().remove(id)
}

function Bar({ el }: { el: BoardEl }) {
  const b = bounds(el)
  const width = el.type === 'photo' ? 330 : el.type === 'card' ? 252 : 214
  const left = useTransform(() => clamp(((b.left + b.right) / 2) * vk.get() + vx.get() - width / 2, 8, Math.max(8, innerWidth - width - 8)))
  const top = useTransform(() => {
    const above = b.top * vk.get() + vy.get() - 60
    const below = b.bottom * vk.get() + vy.get() + 48
    return above > 60 ? above : clamp(below, 62, innerHeight - 150)
  })
  const { layer } = useBoard.getState()
  const ui = useUi.getState()
  return (
    <motion.div className="context-bar" role="toolbar" aria-label="Selected item" style={{ left, top, width }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
      <IconButton label="Edit" onClick={() => ui.select(el.id, 'inspector')}><Pencil /></IconButton>
      {(el.type === 'photo' || el.type === 'card') && <IconButton label="View large" disabled={!canOpen(el)} onClick={() => ui.set({ lightboxId: el.id, panel: null })}><Maximize2 /></IconButton>}
      {el.type === 'photo' && <>
        <IconButton label="Crop" disabled={!el.src} onClick={() => ui.set({ cropId: el.id })}><Crop /></IconButton>
        <IconButton label={el.src ? 'Replace photo' : 'Choose photo'} onClick={() => pickReplacement(el.id)}><ImageUp /></IconButton>
      </>}
      <IconButton label="Duplicate" onClick={() => duplicateSelected(el.id)}><Copy /></IconButton>
      <IconButton label="Bring forward" onClick={() => layer(el.id, 'forward')}><ArrowUpToLine /></IconButton>
      <IconButton label="Send backward" onClick={() => layer(el.id, 'backward')}><ArrowDownToLine /></IconButton>
      <IconButton label="Delete" danger onClick={() => removeSelected(el.id)}><Trash2 /></IconButton>
    </motion.div>
  )
}

export function ContextBar() {
  const id = useUi((s) => s.selectedId)
  const hidden = useUi((s) => s.draggingId !== null || s.transforming || s.presenting || s.panel !== null)
  const el = useBoard((s) => s.doc?.elements.find((e) => e.id === id))
  return <AnimatePresence>{el && !hidden && <Bar key={el.id} el={el} />}</AnimatePresence>
}
