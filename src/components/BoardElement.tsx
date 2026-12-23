import { Pencil } from 'lucide-react'
import { motion, useSpring } from 'motion/react'
import { memo, useRef, useState, type PointerEvent } from 'react'
import { stickerDef } from '../data/stickers'
import { clamp } from '../lib/geometry'
import { pickReplacement } from '../lib/photoActions'
import { hash } from '../lib/random'
import { touch, vk } from '../lib/view'
import { useBoard } from '../state/boardStore'
import { useUi } from '../state/uiStore'
import type { BoardEl } from '../types'
import { ElementView } from './ElementView'
import { canOpen } from './ImageLightbox'

/** A plain click or Enter: photos and cards open large, the title opens its editor. With the editor already open, cards load into it instead. */
export function activate(el: BoardEl) {
  const ui = useUi.getState()
  if (el.type !== 'photo' && ui.panel === 'inspector') ui.select(el.id)
  else if (canOpen(el)) ui.set({ lightboxId: el.id, panel: null })
  else if (ui.presenting) return
  else if (el.type === 'photo') pickReplacement(el.id)
  else ui.select(el.id, el.type === 'title' ? 'inspector' : undefined)
}

const nameOf = (el: BoardEl) =>
  el.type === 'photo' ? (el.src ? `Photo${el.caption ? `: ${el.caption}` : ''}` : 'Empty photo frame')
  : el.type === 'card' ? `Card: ${el.heading || 'untitled'}` : el.type === 'title' ? `Title: ${el.text}` : stickerDef(el.kind)?.label ?? 'Sticker'

interface Props { el: BoardEl; index: number; intro: boolean }

export const BoardElement = memo(function BoardElement({ el, index, intro }: Props) {
  const dragging = useUi((s) => s.draggingId === el.id)
  const presenting = useUi((s) => s.presenting)
  const [entrance] = useState(intro)
  const tilt = useSpring(0, { stiffness: 240, damping: 15 })
  const drag = useRef<{ px: number; py: number; x: number; y: number; moved: boolean; held: boolean; lastX: number; hold?: ReturnType<typeof setTimeout> } | null>(null)
  const still = presenting && !canOpen(el)

  const finish = () => {
    clearTimeout(drag.current?.hold)
    drag.current = null
    tilt.set(0)
    if (useUi.getState().draggingId === el.id) useUi.getState().set({ draggingId: null })
  }
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || presenting) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { px: e.clientX, py: e.clientY, x: el.x, y: el.y, moved: false, held: false, lastX: e.clientX }
    if (e.pointerType === 'touch') drag.current.hold = setTimeout(() => {
      // Holding selects without opening, which is the touch version of a right click.
      if (!drag.current || drag.current.moved || touch.multi) return
      drag.current.held = true
      useUi.getState().select(el.id)
    }, 420)
  }
  const move = (e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    if (touch.multi) return finish()
    const dx = e.clientX - d.px, dy = e.clientY - d.py
    if (!d.moved) {
      if (Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 9 : 4)) return
      d.moved = true
      clearTimeout(d.hold)
      useBoard.getState().checkpoint()
      useUi.getState().select(el.id)
      useUi.getState().set({ draggingId: el.id })
    }
    const { doc, patch } = useBoard.getState()
    if (!doc) return
    const k = vk.get()
    tilt.set(clamp((e.clientX - d.lastX) * 0.45, -7, 7))
    d.lastX = e.clientX
    patch(el.id, { x: clamp(d.x + dx / k, -el.w / 2, doc.size.w - el.w / 2), y: clamp(d.y + dy / k, -el.h / 2, doc.size.h - el.h / 2) }, false)
  }
  const up = () => {
    const d = drag.current
    if (!d) return
    const clicked = !d.moved && !d.held && !touch.multi
    finish()
    if (clicked) {
      useUi.getState().select(el.id)
      activate(el)
    }
  }
  const lean = (hash(el.id) % 17) - 8

  return (
    <div className="el" data-id={el.id} data-type={el.type} data-dragging={dragging || undefined} data-still={still || undefined}
      role={still ? undefined : 'button'} tabIndex={still ? -1 : 0} aria-label={nameOf(el)}
      style={{ width: el.w, height: el.h, transform: `translate(${el.x}px, ${el.y}px) rotate(${el.rot}deg)`, touchAction: 'none' }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={finish}
      onClick={() => presenting && activate(el)}
      onContextMenu={(e) => { if (presenting) return; e.preventDefault(); if (!drag.current) useUi.getState().select(el.id) }}
      onFocus={(e) => { if (!presenting && e.target === e.currentTarget && e.currentTarget.matches(':focus-visible')) useUi.getState().select(el.id) }}
      onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); activate(el) } }}>
      <motion.div className="el-motion"
        initial={entrance ? { opacity: 0, y: 70, scale: 0.92, rotate: lean } : { opacity: 0, scale: 0.55, rotate: lean }}
        animate={{ opacity: 1, y: 0, scale: dragging ? 1.045 : 1, rotate: 0, transition: entrance && !dragging ? { type: 'spring', stiffness: 120, damping: 16, delay: 0.12 + Math.min(index, 40) * 0.035, scale: { type: 'spring', stiffness: 380, damping: 20 } } : { type: 'spring', stiffness: 380, damping: 20 } }}
        exit={{ opacity: 0, scale: 0.7, rotate: lean, transition: { duration: 0.2 } }}>
        <motion.div className="el-motion" style={{ rotate: tilt }}>
          <div className="el-lift">
            <ElementView el={el} live={!presenting} />
          </div>
        </motion.div>
      </motion.div>
      {canOpen(el) && !presenting && (
        <button type="button" className="photo-edit" tabIndex={-1} title={`Edit this ${el.type}`} aria-label={`Edit this ${el.type}`} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); useUi.getState().select(el.id, 'inspector') }}><Pencil size={15} /></button>
      )}
    </div>
  )
})
