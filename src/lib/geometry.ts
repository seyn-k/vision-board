export interface Box { x: number; y: number; w: number; h: number; rot: number }
export interface Handle { hx: -1 | 0 | 1; hy: -1 | 0 | 1 }

const rad = (d: number) => (d * Math.PI) / 180
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export function rotate(x: number, y: number, deg: number) {
  const c = Math.cos(rad(deg)), s = Math.sin(rad(deg))
  return { x: x * c - y * s, y: x * s + y * c }
}

export const centre = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })

/** Resizes a rotated box from one handle, keeping the opposite side pinned in place. */
export function resizeBox(b: Box, { hx, hy }: Handle, dx: number, dy: number, keepRatio: boolean, min = 28): Box {
  const l = rotate(dx, dy, -b.rot)
  let w = b.w, h = b.h
  if (keepRatio && hx && hy) {
    const k = 1 + (hx * l.x * b.w + hy * l.y * b.h) / (b.w * b.w + b.h * b.h)
    const s = Math.max(k, min / Math.min(b.w, b.h))
    w = b.w * s
    h = b.h * s
  } else {
    if (hx) w = Math.max(min, b.w + hx * l.x)
    if (hy) h = Math.max(min, b.h + hy * l.y)
  }
  const shift = rotate(((w - b.w) * hx) / 2, ((h - b.h) * hy) / 2, b.rot)
  const c = centre(b)
  return { x: c.x + shift.x - w / 2, y: c.y + shift.y - h / 2, w, h, rot: b.rot }
}

/** Axis-aligned bounds of a rotated box. */
export function bounds(b: Box) {
  const c = centre(b)
  const cs = Math.abs(Math.cos(rad(b.rot))), sn = Math.abs(Math.sin(rad(b.rot)))
  const hw = (b.w * cs + b.h * sn) / 2, hh = (b.w * sn + b.h * cs) / 2
  return { left: c.x - hw, right: c.x + hw, top: c.y - hh, bottom: c.y + hh }
}

/** Folds any angle into -180..180. */
export const normAngle = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180
