import { Camera, ImageOff } from 'lucide-react'
import { memo, useMemo } from 'react'
import { FONTS, TONES } from '../data/papers'
import { useImageUrl } from '../lib/images'
import { photoInsets } from '../lib/photoActions'
import { edgePath } from '../lib/shapes'
import type { PhotoEl } from '../types'
import { StampFrame } from './StampFrame'

const EDGE = { stamp: 'stamp', polaroid: 'plain', torn: 'torn', plain: 'plain' } as const

export const PhotoElement = memo(function PhotoElement({ el }: { el: PhotoEl }) {
  const img = useImageUrl(el.src)
  const { side, bottom, u } = photoInsets(el)
  const w = Math.max(4, el.w - side * 2)
  const h = Math.max(4, el.h - side - bottom)
  const torn = useMemo(() => (el.frame === 'torn' ? `path("${edgePath('torn', w, h, el.id + 'inner')}")` : undefined), [el.frame, el.id, w, h])

  let picture = null
  if (el.src && img.status === 'ready') {
    // Scales the cropped region to cover the opening, centred.
    const c = el.crop ?? { x: 0, y: 0, width: 100, height: 100 }
    const cw = (el.src.w * c.width) / 100, ch = (el.src.h * c.height) / 100
    const k = Math.max(w / cw, h / ch)
    picture = (
      <img src={img.url} alt={el.caption || 'Photograph'} draggable={false} style={{
        position: 'absolute', maxWidth: 'none', width: el.src.w * k, height: el.src.h * k,
        left: (w - cw * k) / 2 - (el.src.w * k * c.x) / 100, top: (h - ch * k) / 2 - (el.src.h * k * c.y) / 100, filter: TONES[el.tone].css,
      }} />
    )
  }
  return (
    <StampFrame w={el.w} h={el.h} edge={EDGE[el.frame]} seed={el.id} paper={el.paper} texture={el.frame === 'torn' ? 'fibre' : 'grain'}>
      <div data-photo={el.id} data-loading={img.status === 'loading' || undefined} data-failed={img.status === 'failed' || undefined} className="photo-window" style={{ left: side, top: side, width: w, height: h, clipPath: torn }}>
        {picture}
        {!el.src && <div className="photo-empty" style={{ fontSize: 25 * u }}><Camera size={36 * u} strokeWidth={1.3} /><span>add a photo</span></div>}
        {el.src && (img.status === 'missing' || img.status === 'failed') && <div className="photo-empty" style={{ fontSize: 22 * u }}><ImageOff size={32 * u} strokeWidth={1.3} /><span>{img.status === 'failed' ? 'waiting for a connection' : 'photo not found'}</span></div>}
        <div className="photo-gloss" />
      </div>
      {el.caption && (
        <div className="photo-caption" style={{ left: side, right: side, height: bottom, fontFamily: FONTS.caveat.css, fontSize: Math.min((el.frame === 'polaroid' ? 27 : 22) * u, (w * 2.35) / el.caption.length), color: el.paper === '#5f4a3b' ? '#fbf5e7' : '#46372b' }}>{el.caption}</div>
      )}
    </StampFrame>
  )
})
