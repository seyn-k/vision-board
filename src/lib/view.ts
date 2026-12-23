import { animate, motionValue } from 'motion/react'
import { bounds, clamp, type Box } from './geometry'

/** The camera. Motion values keep panning and zooming off React's render path. */
export const vx = motionValue(0)
export const vy = motionValue(0)
export const vk = motionValue(0.5)

const MIN = 0.12
const MAX = 3
const port = { w: 1, h: 1 }
let board = { w: 1600, h: 1120 }
let inset = { t: 70, b: 104, x: 24 }
/** While true, resizing the window keeps the whole board in frame. */
let fitted = true
let running: { stop: () => void }[] = []

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const halt = () => { running.forEach((r) => r.stop()); running = [] }

let settle: ReturnType<typeof setTimeout> | undefined
/** Moves the board as one GPU layer while the camera travels, then redraws it sharp once it stops. */
function travelling() {
  const world = document.querySelector<HTMLElement>('.world')
  if (!world) return
  world.dataset.moving = ''
  clearTimeout(settle)
  settle = setTimeout(() => delete world.dataset.moving, 220)
}
vx.on('change', travelling)
vy.on('change', travelling)
vk.on('change', travelling)

function go(x: number, y: number, k: number, smooth: boolean) {
  halt()
  // Some of the board always stays on screen, so it cannot be lost off to one side.
  const m = 90
  x = clamp(x, m - board.w * k, port.w - m)
  y = clamp(y, m - board.h * k, port.h - m)
  if (!smooth || reduced()) { vx.set(x); vy.set(y); vk.set(k); return }
  const t = { duration: 0.45, ease: [0.22, 0.8, 0.3, 1] as const }
  running = [animate(vx, x, t), animate(vy, y, t), animate(vk, k, t)]
}

export const view = {
  configure(b: { w: number; h: number }, presenting: boolean) {
    board = b
    const small = port.w < 700
    inset = presenting ? { t: 24, b: 24, x: small ? 8 : 28 } : { t: small ? 60 : 68, b: small ? 92 : 100, x: small ? 10 : 24 }
  },
  resize(w: number, h: number) {
    port.w = w
    port.h = h
    if (fitted) view.fit(false)
  },
  fit(smooth = true) {
    const k = clamp(Math.min((port.w - inset.x * 2) / board.w, (port.h - inset.t - inset.b) / board.h), MIN, MAX)
    go((port.w - board.w * k) / 2, inset.t + (port.h - inset.t - inset.b - board.h * k) / 2, k, smooth)
    fitted = true
  },
  zoomBy(factor: number, at?: { x: number; y: number }, smooth = false) {
    const k0 = vk.get()
    const k = clamp(k0 * factor, MIN, MAX)
    const p = at ?? { x: port.w / 2, y: port.h / 2 }
    fitted = false
    go(p.x - ((p.x - vx.get()) / k0) * k, p.y - ((p.y - vy.get()) / k0) * k, k, smooth)
  },
  pan(dx: number, dy: number) {
    fitted = false
    go(vx.get() + dx, vy.get() + dy, vk.get(), false)
  },
  toBoard: (cx: number, cy: number) => ({ x: (cx - vx.get()) / vk.get(), y: (cy - vy.get()) / vk.get() }),
  /** Centre of the visible part of the board, for placing new things. */
  middle() {
    const p = view.toBoard(port.w / 2, inset.t + (port.h - inset.t - inset.b) / 2)
    return { x: clamp(p.x, 120, board.w - 120), y: clamp(p.y, 120, board.h - 120) }
  },
  /** Slides the board so an element is not hidden behind the open side panel or bottom sheet. */
  reveal(b: Box) {
    const k = vk.get(), r = bounds(b)
    const sheet = port.w < 768
    const right = sheet ? port.w - 12 : port.w - 372
    const bottom = sheet ? port.h * 0.46 : port.h - inset.b
    const l = r.left * k + vx.get(), rr = r.right * k + vx.get(), t = r.top * k + vy.get(), bb = r.bottom * k + vy.get()
    let dx = rr > right ? right - rr : 0
    if (l + dx < 12) dx = 12 - l
    let dy = bb > bottom ? bottom - bb : 0
    if (t + dy < inset.t) dy = inset.t - t
    if (dx || dy) { go(vx.get() + dx, vy.get() + dy, k, true); fitted = false }
  },
}

/** Fingers currently on the canvas. A second finger turns any drag into a pinch. */
export const touch = { points: new Map<number, { x: number; y: number }>(), multi: false }
