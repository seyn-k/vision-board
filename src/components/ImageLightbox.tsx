import { ChevronLeft, ChevronRight, Pencil, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { TONES } from '../data/papers'
import { useImageUrl } from '../lib/images'
import { vk } from '../lib/view'
import { useBoard } from '../state/boardStore'
import { useUi } from '../state/uiStore'
import type { BoardEl, CardEl, PhotoEl } from '../types'
import { ElementView } from './ElementView'

const useWindow = () => {
  const [s, set] = useState({ w: innerWidth, h: innerHeight })
  useEffect(() => {
    const on = () => set({ w: innerWidth, h: innerHeight })
    addEventListener('resize', on)
    return () => removeEventListener('resize', on)
  }, [])
  return s
}

interface Cue { dir: number }
type Viewable = PhotoEl | CardEl
/** Photos always open large. Cards do so only while presenting; in the editor a click edits them. */
export const canOpen = (e: BoardEl, presenting: boolean): boolean => (e.type === 'card' && presenting) || (e.type === 'photo' && !!e.src)

function Picture({ el }: { el: PhotoEl }) {
  const img = useImageUrl(el.src, 'original')
  if (img.status === 'ready') return <img src={img.url} alt={el.caption || 'Photograph'} draggable={false} style={{ filter: TONES[el.tone].css }} />
  return <p className="print-note">{img.status === 'loading' ? 'Opening the photo' : img.status === 'failed' ? 'The photo has not loaded yet. Check your connection; we keep trying.' : 'This photo is no longer stored in the browser. Close this view and choose Replace photo.'}</p>
}

function Print({ el, cue, onStep }: { el: Viewable; cue: Cue; onStep: (d: number) => void }) {
  const win = useWindow()
  const photo = el.type === 'photo'
  const src = photo ? el.src! : el
  const pad = win.w < 700 ? (photo ? 24 : 36) : 150
  const k = Math.min((win.w - pad) / src.w, (win.h - (win.w < 700 ? 210 : 170)) / src.h, 2.5)
  const w = src.w * k, h = src.h * k
  /** Where the print sits on the board right now, relative to the centre of the screen. */
  const home = () => {
    const spot = document.querySelector<HTMLElement>(`.world [data-${photo ? 'photo' : 'id'}="${el.id}"]`)
    if (!spot) return { opacity: 0, scale: 0.8 }
    const r = spot.getBoundingClientRect()
    return { x: r.left + r.width / 2 - win.w / 2, y: r.top + r.height / 2 - win.h / 2 + 10, scale: Math.max((spot.offsetWidth * vk.get()) / w, (spot.offsetHeight * vk.get()) / h), rotate: el.rot, opacity: 1 }
  }
  const variants = {
    enter: (c: Cue) => (c.dir ? { x: c.dir * 160, opacity: 0, scale: 0.96, rotate: c.dir * 2, y: 0 } : home()),
    rest: { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 },
    leave: (c: Cue) => (c.dir ? { x: c.dir * -160, opacity: 0, scale: 0.96, rotate: c.dir * -2 } : { ...home(), opacity: [1, 1, 0], transition: { type: 'spring' as const, stiffness: 260, damping: 32, opacity: { duration: 0.42, times: [0, 0.8, 1] } } }),
  }
  return (
    <motion.figure className={photo ? 'print' : 'print print-paper'} custom={cue} variants={variants} initial="enter" animate="rest" exit="leave" transition={{ type: 'spring', stiffness: 210, damping: 27 }}
      style={{ width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2 - 10 }} drag="x" dragSnapToOrigin dragElastic={0.5} dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={(_, i) => { if (Math.abs(i.offset.x) > 80 || Math.abs(i.velocity.x) > 500) onStep(i.offset.x < 0 ? 1 : -1) }}>
      {photo ? <Picture el={el} /> : <div style={{ width: el.w, height: el.h, transform: `scale(${k})`, transformOrigin: '0 0' }}><ElementView el={el} /></div>}
    </motion.figure>
  )
}

export function ImageLightbox() {
  const id = useUi((s) => s.lightboxId)
  const presenting = useUi((s) => s.presenting)
  const elements = useBoard((s) => s.doc?.elements)
  const items = (elements ?? []).filter((e): e is Viewable => canOpen(e, presenting))
  const at = items.findIndex((p) => p.id === id)
  const el = items[at]
  const kind = el?.type ?? 'photo'
  const [cue, setCue] = useState<Cue>({ dir: 0 })
  const closer = useRef<HTMLButtonElement>(null)
  const close = () => { setCue({ dir: 0 }); useUi.getState().set({ lightboxId: null }) }
  const step = (d: number) => {
    if (items.length < 2) return
    setCue({ dir: d })
    useUi.getState().set({ lightboxId: items[(at + d + items.length) % items.length].id })
  }
  const act = useRef({ close, step })
  act.current = { close, step }
  const open = !!el

  useEffect(() => {
    if (!open) return
    const back = document.activeElement as HTMLElement | null
    closer.current?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') act.current.close()
      else if (e.key === 'ArrowRight') act.current.step(1)
      else if (e.key === 'ArrowLeft') act.current.step(-1)
      else return
      e.preventDefault()
      e.stopPropagation()
    }
    addEventListener('keydown', key, true)
    return () => { removeEventListener('keydown', key, true); setCue({ dir: 0 }); requestAnimationFrame(() => back?.focus({ preventScroll: true })) }
  }, [open])

  return (
    <div className="lightbox" data-open={open || undefined} role={open ? 'dialog' : undefined} aria-modal={open || undefined} aria-label={open ? `${kind[0].toUpperCase()}${kind.slice(1)} viewer` : undefined}>
      <AnimatePresence>{open && <motion.div key="veil" className="veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} onClick={close} />}</AnimatePresence>
      <AnimatePresence custom={cue}>{el && <Print key={el.id} el={el} cue={cue} onStep={step} />}</AnimatePresence>
      <AnimatePresence>
        {open && (
          <motion.div key="chrome" className="lightbox-chrome" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.15 } }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
            <button ref={closer} type="button" className="round-btn lb-close" aria-label="Close" title="Close" onClick={close}><X /></button>
            {!presenting && <button type="button" className="round-btn lb-edit" aria-label={`Edit ${kind}`} title={`Edit ${kind}`} onClick={() => { close(); useUi.getState().select(el.id, 'inspector') }}><Pencil /></button>}
            {items.length > 1 && <>
              <button type="button" className="round-btn lb-prev" aria-label="Previous" title="Previous" onClick={() => step(-1)}><ChevronLeft /></button>
              <button type="button" className="round-btn lb-next" aria-label="Next" title="Next" onClick={() => step(1)}><ChevronRight /></button>
            </>}
            <p className="lb-caption"><span>{el.type === 'photo' && el.caption}</span><small>{at + 1} of {items.length}</small></p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
