import { memo } from 'react'
import { SURFACES } from '../data/papers'
import { stickerDef } from '../data/stickers'
import type { BoardDoc, BoardEl, StickerEl, SurfaceKey } from '../types'
import { PhotoElement } from './PhotoElement'
import { TextCard } from './TextCard'
import { TitleElement } from './TitleElement'

export const StickerElement = memo(function StickerElement({ el }: { el: StickerEl }) {
  const def = stickerDef(el.kind)
  return def ? <div className="sticker-art"><def.Art w={el.w} h={el.h} color={el.color} text={el.text} seed={el.id} /></div> : null
})

export function ElementView({ el, live }: { el: BoardEl; live?: boolean }) {
  switch (el.type) {
    case 'photo': return <PhotoElement el={el} />
    case 'card': return <TextCard el={el} live={live} />
    case 'title': return <TitleElement el={el} live={live} />
    case 'sticker': return <StickerElement el={el} />
  }
}

export function BoardSurface({ surface }: { surface: SurfaceKey }) {
  const s = SURFACES[surface]
  return <div className="board-surface" data-canvas style={{ backgroundColor: s.color, backgroundImage: s.image, backgroundSize: s.size }}><div className="board-vignette" data-canvas /></div>
}

/** The board without any editing behaviour. Used for exports and miniatures, so both match the canvas. */
export function StaticBoard({ doc, scale = 1 }: { doc: BoardDoc; scale?: number }) {
  return (
    <div style={{ width: doc.size.w * scale, height: doc.size.h * scale, overflow: 'hidden', position: 'relative' }}>
      <div style={{ width: doc.size.w, height: doc.size.h, transform: scale === 1 ? undefined : `scale(${scale})`, transformOrigin: '0 0', position: 'relative', overflow: 'hidden' }}>
        <BoardSurface surface={doc.surface} />
        {doc.elements.map((el) => (
          <div key={el.id} className="el" style={{ width: el.w, height: el.h, transform: `translate(${el.x}px, ${el.y}px) rotate(${el.rot}deg)` }}><ElementView el={el} /></div>
        ))}
      </div>
    </div>
  )
}
