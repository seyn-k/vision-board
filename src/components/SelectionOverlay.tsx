import { RotateCw } from 'lucide-react'
import { useMotionValueEvent } from 'motion/react'
import { useRef, useState, type PointerEvent } from 'react'
import { centre, normAngle, resizeBox, type Box, type Handle } from '../lib/geometry'
import { touch, view, vk } from '../lib/view'
import { useBoard } from '../state/boardStore'
import { useUi } from '../state/uiStore'

const HANDLES: Handle[] = [{ hx: -1, hy: -1 }, { hx: 1, hy: -1 }, { hx: 1, hy: 1 }, { hx: -1, hy: 1 }, { hx: 0, hy: -1 }, { hx: 1, hy: 0 }, { hx: 0, hy: 1 }, { hx: -1, hy: 0 }]

/** Picks the resize cursor that matches the handle after the element's own rotation. */
const cursor = (h: Handle, rot: number) => ['ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize'][Math.round((((Math.atan2(h.hy, h.hx) * 180) / Math.PI + rot + 720) % 180) / 45) % 4]

export function SelectionOverlay() {
  const id = useUi((s) => s.selectedId)
  const el = useBoard((s) => s.doc?.elements.find((e) => e.id === id))
  const dragging = useUi((s) => s.draggingId !== null)
  const [k, setK] = useState(vk.get())
  useMotionValueEvent(vk, 'change', setK)
  const act = useRef<{ box: Box; px: number; py: number; handle: Handle | null; from: number; moved: boolean } | null>(null)
  if (!el || dragging) return null

  const angle = (e: PointerEvent, b: Box) => {
    const p = view.toBoard(e.clientX, e.clientY), c = centre(b)
    return (Math.atan2(p.y - c.y, p.x - c.x) * 180) / Math.PI
  }
  const start = (handle: Handle | null) => (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    act.current = { box: { x: el.x, y: el.y, w: el.w, h: el.h, rot: el.rot }, px: e.clientX, py: e.clientY, handle, from: angle(e, el), moved: false }
  }
  const move = (e: PointerEvent) => {
    const a = act.current
    if (!a) return
    if (touch.multi) return end()
    const dx = (e.clientX - a.px) / vk.get(), dy = (e.clientY - a.py) / vk.get()
    if (!a.moved) {
      if (!dx && !dy) return
      a.moved = true
      useBoard.getState().checkpoint()
      useUi.getState().set({ transforming: true })
    }
    if (a.handle) {
      const ratio = el.type === 'photo' || el.type === 'sticker' ? !e.shiftKey : e.shiftKey
      useBoard.getState().patch(el.id, resizeBox(a.box, a.handle, dx, dy, ratio, el.type === 'sticker' ? 18 : 60), false)
    } else {
      let rot = normAngle(a.box.rot + angle(e, a.box) - a.from)
      if (e.shiftKey) rot = Math.round(rot / 15) * 15
      else if (Math.abs(rot) < 1.2) rot = 0
      useBoard.getState().patch(el.id, { rot }, false)
    }
  }
  const end = () => {
    act.current = null
    useUi.getState().set({ transforming: false })
  }
  const on = (h: Handle | null) => ({ onPointerDown: start(h), onPointerMove: move, onPointerUp: end, onPointerCancel: end })
  const small = Math.min(el.w, el.h) * k < 64
  return (
    <div className="selection" style={{ width: el.w, height: el.h, transform: `translate(${el.x}px, ${el.y}px) rotate(${el.rot}deg)` }}>
      {HANDLES.filter((h) => !small || (h.hx && h.hy)).map((h) => (
        <span key={`${h.hx}${h.hy}`} className="handle" data-handle={`${h.hx},${h.hy}`} data-side={!h.hx || !h.hy || undefined} style={{ left: `${(h.hx + 1) * 50}%`, top: `${(h.hy + 1) * 50}%`, cursor: cursor(h, el.rot) }} {...on(h)} />
      ))}
      <span className="rotate-handle" data-handle="rotate" title="Turn" {...on(null)}><RotateCw size={15} /></span>
    </div>
  )
}
