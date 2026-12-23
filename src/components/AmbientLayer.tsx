import { motion, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { useEffect } from 'react'
import { PETALS } from '../data/stickers'

/** Window light on the wall and a few drifting petals. Both follow the pointer very slightly. */
export function AmbientLayer({ on }: { on: boolean }) {
  const still = useReducedMotion()
  const mx = useSpring(0, { stiffness: 40, damping: 20 })
  const my = useSpring(0, { stiffness: 40, damping: 20 })
  const px = useTransform(mx, (v) => v * -1.8)
  const py = useTransform(my, (v) => v * -1.8)
  useEffect(() => {
    if (!on || still) return
    const move = (e: PointerEvent) => { mx.set((e.clientX / innerWidth - 0.5) * 18); my.set((e.clientY / innerHeight - 0.5) * 18) }
    addEventListener('pointermove', move, { passive: true })
    return () => removeEventListener('pointermove', move)
  }, [on, still, mx, my])
  return (
    <>
      <div className="wall">{on && <motion.div className="window-light" style={{ x: mx, y: my }} />}</div>
      {on && !still && <motion.div className="petals" aria-hidden style={{ x: px, y: py }}>
        {PETALS.map((p, i) => <span key={i} style={{ left: `${p.left}%`, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s`, '--sway': `${p.sway}px` } as never}><svg width={p.size} height={p.size * 1.3} viewBox="0 0 20 26"><path d="M10 0C20 8 20 20 10 26C0 20 0 8 10 0Z" fill={['#d99a92', '#ecc9bf', '#a9b894'][p.hue]} /></svg></span>)}
      </motion.div>}
    </>
  )
}
