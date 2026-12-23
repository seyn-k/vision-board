import type { EdgeStyle } from '../types'
import { hash, seeded } from './random'

const n = (v: number) => v.toFixed(1)

type Corner = [number, number]

/** Walks the four sides clockwise, letting `side` draw each one. */
function walk(w: number, h: number, inset: number, side: (ax: number, ay: number, dx: number, dy: number, len: number) => string) {
  const c: Corner[] = [[inset, inset], [w - inset, inset], [w - inset, h - inset], [inset, h - inset]]
  let d = `M${n(c[0][0])} ${n(c[0][1])}`
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = c[i]
    const [bx, by] = c[(i + 1) % 4]
    const len = Math.hypot(bx - ax, by - ay)
    d += side(ax, ay, (bx - ax) / len, (by - ay) / len, len)
  }
  return d + 'Z'
}

/** Half-round holes bitten out of the edge, evenly pitched, with slight wear. */
function perforated(w: number, h: number, pitch: number, radius: number, seed: string) {
  const rnd = seeded(hash(seed))
  return walk(w, h, 0, (ax, ay, dx, dy, len) => {
    const count = Math.max(3, Math.round(len / pitch))
    const step = len / count
    let d = ''
    for (let i = 0; i < count; i++) {
      const r = radius * (step / pitch) * (0.92 + rnd() * 0.16)
      const mid = (i + 0.5) * step
      d += `L${n(ax + dx * (mid - r))} ${n(ay + dy * (mid - r))}A${n(r)} ${n(r)} 0 0 0 ${n(ax + dx * (mid + r))} ${n(ay + dy * (mid + r))}`
    }
    return d + `L${n(ax + dx * len)} ${n(ay + dy * len)}`
  })
}

function scalloped(w: number, h: number, pitch: number) {
  const depth = pitch * 0.34
  return walk(w, h, depth, (ax, ay, dx, dy, len) => {
    const count = Math.max(3, Math.round(len / pitch))
    const step = len / count
    let d = ''
    for (let i = 1; i <= count; i++) d += `A${n(step * 0.53)} ${n(step * 0.53)} 0 0 1 ${n(ax + dx * step * i)} ${n(ay + dy * step * i)}`
    return d
  })
}

function rough(w: number, h: number, step: number, depth: number, seed: string) {
  const rnd = seeded(hash(seed))
  return walk(w, h, depth, (ax, ay, dx, dy, len) => {
    const count = Math.max(4, Math.round(len / step))
    let d = ''
    let drift = 0
    for (let i = 1; i <= count; i++) {
      drift = drift * 0.72 + (rnd() - 0.5) * depth * 1.5
      const off = i === count ? 0 : Math.max(-depth, Math.min(depth, drift + (rnd() - 0.5) * depth * 0.6))
      const t = i === count ? len : (i + (rnd() - 0.5) * 0.5) * (len / count)
      d += `L${n(ax + dx * t + dy * off)} ${n(ay + dy * t - dx * off)}`
    }
    return d
  })
}

function ticket(w: number, h: number) {
  const r = Math.min(22, w / 6, h / 6)
  return `M${n(r)} 0H${n(w - r)}A${n(r)} ${n(r)} 0 0 0 ${n(w)} ${n(r)}V${n(h - r)}A${n(r)} ${n(r)} 0 0 0 ${n(w - r)} ${n(h)}H${n(r)}A${n(r)} ${n(r)} 0 0 0 0 ${n(h - r)}V${n(r)}A${n(r)} ${n(r)} 0 0 0 ${n(r)} 0Z`
}

export function edgePath(edge: EdgeStyle, w: number, h: number, seed: string): string {
  switch (edge) {
    case 'stamp': return perforated(w, h, 13, 4.1, seed)
    case 'stamp-bold': return perforated(w, h, 22, 7.2, seed)
    case 'scallop': return scalloped(w, h, 22)
    case 'torn': return rough(w, h, 7, 6, seed)
    case 'deckle': return rough(w, h, 4, 2, seed)
    case 'ticket': return ticket(w, h)
    case 'plain': return `M0 0H${n(w)}V${n(h)}H0Z`
  }
}
