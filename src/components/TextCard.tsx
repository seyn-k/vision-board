import { memo, useLayoutEffect, useRef } from 'react'
import { FONTS } from '../data/papers'
import { fonts, fontsReady } from '../lib/fonts'
import { useBoard } from '../state/boardStore'
import type { CardEl, ListItem } from '../types'
import { StampFrame } from './StampFrame'

/** Grows the paper when its words no longer fit, so text is never cut off. */
export function useGrow(id: string, h: number, live: boolean, deps: unknown) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!live) return
    const check = () => {
      const need = ref.current?.offsetHeight ?? 0
      if (need > h + 1) useBoard.getState().patch(id, { h: need }, false)
    }
    if (fonts.loaded) { check(); return }
    let on = true
    void fontsReady.then(() => on && check())
    return () => { on = false }
  }, [id, h, live, deps])
  return ref
}

const Mark = ({ item, kind, size, color, square }: { item: ListItem; kind: 'bullet' | 'check'; size: number; color: string; square?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {kind === 'bullet' && square ? <path d="M7 8.500L16 8L16.500 17L7.500 17.500Z" fill={color} /> : kind === 'bullet' ? <path d="M12 19C6 15 4 11.500 5 8.500C6 5.500 10.500 5.500 12 9C13.500 5.500 18 5.500 19 8.500C20 11.500 18 15 12 19Z" fill={color} fillOpacity=".25" /> : <>
      <path d="M4.500 5C10 4.200 15 4.400 19.600 4.600C20 9.500 19.800 14.500 19.400 19.600C14 20 9.500 19.800 4.600 19.400C4.200 14.500 4.200 10 4.500 5Z" />
      {item.done && <path d="M7.500 12.500L11.500 17L22 3" stroke="#b2615c" strokeWidth="3" />}
    </>}
  </svg>
)

const PAD = { stamp: 28, 'stamp-bold': 34, scallop: 32, torn: 28, deckle: 26, ticket: 30, plain: 26 }

export const TextCard = memo(function TextCard({ el, live = false }: { el: CardEl; live?: boolean }) {
  const ref = useGrow(el.id, el.h, live, el)
  const pad = PAD[el.edge]
  const pitch = Math.round(el.bodySize * FONTS[el.bodyFont].lead * 1.06)
  const toggle = (id: string) => useBoard.getState().patch(el.id, { items: el.items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)) })
  const rule = 'rgba(110,82,55,.2)'
  const lines = el.pattern === 'lines' ? { backgroundImage: `linear-gradient(transparent ${pitch - 1.5}px, ${rule} ${pitch - 1.5}px)`, backgroundSize: `100% ${pitch}px` } : undefined
  return (
    <StampFrame w={el.w} h={el.h} edge={el.edge} seed={el.id} paper={el.paper} texture={el.texture}>
      {(el.pattern === 'grid' || el.pattern === 'dots' || el.pattern === 'frame') && <div className={`card-${el.pattern}`} style={{ inset: el.pattern === 'frame' ? pad * 0.5 : pad * 0.42 }} />}
      <div ref={ref} className="card-words" style={{ width: el.w, minHeight: el.h, padding: `${pad}px ${pad}px ${pad * 0.86}px`, textAlign: el.align }}>
        {el.heading && <h3 style={{ fontFamily: FONTS[el.headingFont].css, fontSize: el.headingSize, lineHeight: FONTS[el.headingFont].lead, color: el.headingColor, marginBottom: el.headingSize * 0.32 }}>{el.heading}</h3>}
        <div className="card-body" style={{ fontFamily: FONTS[el.bodyFont].css, fontSize: el.bodySize, lineHeight: `${pitch}px`, color: el.bodyColor, justifyContent: el.align === 'center' && !lines ? 'center' : undefined, ...lines }}>
          {el.body && <p>{el.body}</p>}
          {el.list !== 'none' && el.items.map((it) => (
            <div key={it.id} className="card-item" style={{ gap: el.bodySize * 0.36, textAlign: 'left' }}>
              {el.list === 'check' && live ? (
                <button type="button" className="card-check" style={{ height: pitch }} aria-label={`${it.done ? 'Untick' : 'Tick'} ${it.text || 'item'}`} aria-pressed={it.done}
                  onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); toggle(it.id) }}><Mark item={it} kind="check" size={el.bodySize * 0.8} color={el.bodyColor} /></button>
              ) : <span className="card-check" style={{ height: pitch }}><Mark item={it} square={el.mark === 'square'} kind={el.list === 'check' ? 'check' : 'bullet'} size={el.bodySize * 0.8} color={el.list === 'check' ? el.bodyColor : el.headingColor} /></span>}
              <span style={{ opacity: el.list === 'check' && it.done ? 0.62 : 1 }}>{it.text}</span>
            </div>
          ))}
        </div>
      </div>
    </StampFrame>
  )
})
