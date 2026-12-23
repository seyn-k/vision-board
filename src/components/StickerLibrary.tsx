import { X } from 'lucide-react'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { makeSticker, makeTitle } from '../data/boards'
import { CARD_TEMPLATES, makeCard } from '../data/cardTemplates'
import { dressEl } from '../data/dress'
import { SURFACES } from '../data/papers'
import { STICKERS, type StickerDef } from '../data/stickers'
import { between } from '../lib/random'
import { view } from '../lib/view'
import { useBoard } from '../state/boardStore'
import { useTheme } from '../state/theme'
import { useUi } from '../state/uiStore'
import type { BoardEl } from '../types'
import { IconButton } from './controls'
import { ElementView } from './ElementView'

/** New pieces follow the chosen look, and stay visible on this board's backing paper. */
function dressed<T extends BoardEl>(el: T) {
  return dressEl(el, useTheme.getState().theme, { dark: !!SURFACES[useBoard.getState().doc!.surface].dark, swap: false })
}

/** Drops a new item near the middle of what is on screen, at a slight handmade angle. */
function place(el: BoardEl, open: boolean) {
  const m = view.middle()
  const spot = { ...dressed(el), x: m.x - el.w / 2 + between(-50, 50), y: m.y - el.h / 2 + between(-36, 36), rot: between(-5, 5) }
  useBoard.getState().add([spot])
  useUi.getState().select(spot.id, open ? 'inspector' : null)
}

const Tray = ({ title, children }: { title: string; children: ReactNode }) => (
  <motion.section className="tray" aria-label={title} initial={{ opacity: 0, y: 40, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 30, x: '-50%', transition: { duration: 0.15 } }} transition={{ type: 'spring', stiffness: 300, damping: 28 }}>
    <header className="panel-head"><h2>{title}</h2><IconButton label="Close tray" onClick={() => useUi.getState().set({ panel: null })}><X /></IconButton></header>
    <div className="tray-body">{children}</div>
  </motion.section>
)

const Mini = ({ el, max }: { el: BoardEl; max: number }) => {
  const k = Math.min(max / el.w, max / el.h, 1)
  return <span className="mini" style={{ width: el.w * k, height: el.h * k }}><span className="el" style={{ width: el.w, height: el.h, transform: `scale(${k})`, transformOrigin: '0 0' }}><ElementView el={el} /></span></span>
}

const cardPreviews = CARD_TEMPLATES.map((t) => ({ key: t.key, label: t.heading, el: makeCard(t.key) }))
const titlePreview = makeTitle({ w: 520, h: 250, size: 74, paper: '#fdf8ec' })
const stickerPreviews = STICKERS.map((def) => ({ def, el: makeSticker(def.kind) }))

export function CardLibrary() {
  useTheme()
  return (
    <Tray title="Choose a card">
      <div className="card-grid">
        {cardPreviews.map((c) => <button key={c.key} type="button" className="tray-item" onClick={() => place(makeCard(c.key), true)}><Mini el={dressed(c.el)} max={132} /><span>{c.label.toLowerCase()}</span></button>)}
        <button type="button" className="tray-item" onClick={() => place(makeTitle({ w: 620, h: 250, paper: '#fdf8ec' }), true)}><Mini el={dressed(titlePreview)} max={132} /><span>big title</span></button>
      </div>
    </Tray>
  )
}

export function StickerLibrary({ tray }: { tray: StickerDef['tray'] }) {
  const mine = stickerPreviews.filter((s) => s.def.tray === tray)
  const theme = useTheme((s) => s.theme)
  const groups = [...new Set(mine.map((s) => s.def.group))]
  if (theme === 'soft' && groups[0] === 'Trail & gym') groups.push(groups.shift()!)
  return (
    <Tray title={tray === 'sticker' ? 'Stickers' : 'Tape, clips and doodles'}>
      {groups.map((g) => (
        <div key={g} className="sticker-group"><h3>{g}</h3><div className="sticker-grid">
          {mine.filter((s) => s.def.group === g).map(({ def, el }) => <button key={def.kind} type="button" className="tray-item" title={def.label} aria-label={`Add ${def.label}`} onClick={() => place(makeSticker(def.kind), false)}><Mini el={dressEl(el, theme, { dark: false, swap: false })} max={68} /></button>)}
        </div></div>
      ))}
    </Tray>
  )
}
