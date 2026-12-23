import { SURFACES } from '../data/papers'
import { AnimatePresence, motion, useTransform } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState, type DragEvent, type PointerEvent } from 'react'
import { addFiles } from '../lib/photoActions'
import { touch, view, vk, vx, vy } from '../lib/view'
import { useBoard } from '../state/boardStore'
import { useUi } from '../state/uiStore'
import { BoardElement } from './BoardElement'
import { BoardSurface } from './ElementView'
import { SelectionOverlay } from './SelectionOverlay'

export function VisionBoardCanvas() {
  const doc = useBoard((s) => s.doc)!
  const presenting = useUi((s) => s.presenting)
  const port = useRef<HTMLDivElement>(null)
  const pan = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const pinch = useRef<{ d: number; x: number; y: number } | null>(null)
  const [intro, setIntro] = useState(true)
  const [over, setOver] = useState(false)
  const ik = useTransform(vk, (k) => 1 / k)
  const { w, h } = doc.size

  useLayoutEffect(() => {
    const el = port.current!
    const size = () => { view.configure({ w, h }, useUi.getState().presenting); view.resize(el.clientWidth, el.clientHeight) }
    size()
    view.fit(false)
    const ro = new ResizeObserver(size)
    ro.observe(el)
    return () => ro.disconnect()
  }, [w, h])

  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    view.configure({ w, h }, presenting)
    view.fit()
  }, [presenting]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setTimeout(() => setIntro(false), 400)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const el = port.current!
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const at = { x: e.clientX, y: e.clientY }
      // Trackpads report small or sideways steps and pan; a pinch or a mouse wheel zooms.
      const notch = e.deltaMode !== 0 || (e.deltaX === 0 && Math.abs(e.deltaY) >= 80)
      if (e.ctrlKey || e.metaKey) view.zoomBy(Math.exp(-Math.max(-50, Math.min(50, e.deltaY)) * 0.01), at)
      else if (notch) view.zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12, at)
      else view.pan(-e.deltaX, -e.deltaY)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => { el.removeEventListener('wheel', wheel); touch.points.clear(); touch.multi = false }
  }, [])

  const spread = () => {
    const [a, b] = [...touch.points.values()]
    return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  }
  const downCapture = (e: PointerEvent) => {
    if (e.isPrimary) { touch.points.clear(); touch.multi = false; pinch.current = null }
    touch.points.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (touch.points.size === 2) { touch.multi = true; pan.current = null; pinch.current = spread() }
  }
  const down = (e: PointerEvent<HTMLDivElement>) => {
    const empty = e.target === e.currentTarget || (e.target as HTMLElement).hasAttribute('data-canvas')
    if (touch.multi || !(e.button === 1 || (e.button === 0 && empty))) return
    e.currentTarget.setPointerCapture(e.pointerId)
    pan.current = { x: e.clientX, y: e.clientY, moved: false }
  }
  const move = (e: PointerEvent) => {
    if (!touch.points.has(e.pointerId)) return
    touch.points.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pinch.current && touch.points.size === 2) {
      const now = spread(), was = pinch.current
      view.pan(now.x - was.x, now.y - was.y)
      view.zoomBy(now.d / was.d, now)
      pinch.current = now
      return
    }
    const p = pan.current
    if (!p) return
    const dx = e.clientX - p.x, dy = e.clientY - p.y
    if (!p.moved && Math.hypot(dx, dy) < 4) return
    pan.current = { x: e.clientX, y: e.clientY, moved: true }
    view.pan(dx, dy)
  }
  const up = (e: PointerEvent) => {
    touch.points.delete(e.pointerId)
    if (touch.points.size < 2) pinch.current = null
    if (pan.current && !pan.current.moved) useUi.getState().select(null)
    pan.current = null
  }
  const files = (e: DragEvent) => e.dataTransfer.types.includes('Files')

  return (
    <div ref={port} className="port" data-presenting={presenting || undefined}
      onPointerDownCapture={downCapture} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onDragOver={(e) => { if (files(e) && !presenting) { e.preventDefault(); setOver(true) } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false) }}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (!presenting && files(e)) void addFiles(e.dataTransfer.files, view.toBoard(e.clientX, e.clientY)) }}>
      <motion.div className="world" style={{ x: vx, y: vy, scale: vk, width: w, height: h, '--ik': ik } as never}>
        <motion.div className="board-sheet" data-over={over || undefined} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}><BoardSurface surface={doc.surface} /></motion.div>
        <AnimatePresence>
          {doc.elements.map((el, i) => <BoardElement key={el.id} el={el} index={i} intro={intro} />)}
        </AnimatePresence>
        {!doc.elements.length && !presenting && <div className="empty-board" data-dark={SURFACES[doc.surface].dark || undefined} data-canvas><p>A clean page.</p><p>Add a photo or a card from the tray below, or drop pictures straight onto the paper.</p></div>}
        {!presenting && <SelectionOverlay />}
      </motion.div>
    </div>
  )
}
