import { memo } from 'react'
import { FONTS } from '../data/papers'
import type { TitleEl } from '../types'
import { StampFrame } from './StampFrame'
import { useGrow } from './TextCard'

export const TitleElement = memo(function TitleElement({ el, live = false }: { el: TitleEl; live?: boolean }) {
  const ref = useGrow(el.id, el.h, live, el)
  const words = (
    <div ref={ref} className="title-words" style={{ width: el.w, minHeight: el.h, padding: el.paper ? '40px 46px' : '10px 14px' }}>
      <h2 style={{ fontFamily: FONTS[el.font].css, fontSize: el.size, lineHeight: 1.02, color: el.color }}>{el.text}</h2>
      {el.subtitle && <>
        <svg width={Math.min(260, el.w * 0.5)} height="16" viewBox="0 0 260 16" fill="none" stroke={el.subColor} strokeWidth="1.800" strokeLinecap="round" aria-hidden style={{ margin: `${el.size * 0.1}px auto ${el.size * 0.06}px` }}><path d="M4 9C40 5 76 6 112 8M148 8C184 6 220 5 256 9" />{el.font === 'block' ? <path d="M130 2L137 8L130 14L123 8Z" fill={el.subColor} /> : <path d="M130 14C122 9 121 5 124 3C127 1 129 4 130 6C131 4 133 1 136 3C139 5 138 9 130 14Z" fill={el.subColor} />}</svg>
        <p style={{ fontFamily: FONTS[el.subFont].css, fontSize: el.subSize, lineHeight: FONTS[el.subFont].lead, color: el.subColor }}>{el.subtitle}</p>
      </>}
    </div>
  )
  if (!el.paper) return words
  return <StampFrame w={el.w} h={el.h} edge={el.edge} seed={el.id} paper={el.paper} texture={el.texture}><div className="card-frame" style={{ inset: 22 }} />{words}</StampFrame>
})
