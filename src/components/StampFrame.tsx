import { memo, useMemo, type ReactNode } from 'react'
import { textureCss } from '../data/papers'
import { edgePath } from '../lib/shapes'
import type { EdgeStyle, PaperTexture } from '../types'

interface Props { w: number; h: number; edge: EdgeStyle; seed: string; paper: string; texture: PaperTexture; children?: ReactNode }

/** A cut piece of paper: soft shadow, perforated or torn outline, surface texture and aged edges. */
export const StampFrame = memo(function StampFrame({ w, h, edge, seed, paper, texture, children }: Props) {
  const d = useMemo(() => edgePath(edge, w, h, seed), [edge, w, h, seed])
  const box = { viewBox: `0 0 ${w} ${h}`, width: w, height: h, 'aria-hidden': true } as const
  return (
    <>
      <svg {...box} className="paper-shadow"><path d={d} fill="#3a2513" /></svg>
      <svg {...box} className="paper-sheet"><path d={d} fill={paper} stroke="#6b4a2c" strokeOpacity=".16" strokeWidth=".8" /></svg>
      <div className="paper-age" style={{ clipPath: `path("${d}")` }} />
      <div className="paper-texture" style={{ clipPath: `path("${d}")`, ...textureCss(texture) }} />
      {children}
    </>
  )
})
