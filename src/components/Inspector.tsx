import { ArrowDownToLine, ArrowUpToLine, ChevronsDown, ChevronsUp, Copy, Crop, ImageUp, Trash2 } from 'lucide-react'
import { useEffect } from 'react'
import { FRAMES, PAPERS, TINTS, TONES } from '../data/papers'
import { stickerDef } from '../data/stickers'
import { heightFor, pickReplacement } from '../lib/photoActions'
import { view } from '../lib/view'
import { useBoard } from '../state/boardStore'
import { useUi } from '../state/uiStore'
import type { BoardEl, PhotoEl, PhotoTone, StickerEl } from '../types'
import { CardEditor, TitleEditor } from './CardEditor'
import { Chips, Field, IconButton, NumberBox, Slider, Swatches } from './controls'
import { duplicateSelected, removeSelected } from './ContextBar'
import { PanelShell } from './PanelShell'

const toneLabels = Object.fromEntries(Object.entries(TONES).map(([k, v]) => [k, v.label])) as Record<PhotoTone, string>

function PhotoEditor({ el }: { el: PhotoEl }) {
  const set = (p: Partial<PhotoEl>, key?: string) => useBoard.getState().patch(el.id, p, key ? `${el.id}:${key}` : undefined)
  const shape = () => {
    if (!el.src) return
    const c = el.crop ?? { width: 100, height: 100 }
    set({ h: heightFor(el, (el.src.w * c.width) / (el.src.h * c.height)) })
  }
  return (
    <>
      <div className="btn-row">
        <button type="button" className="btn" onClick={() => pickReplacement(el.id)}><ImageUp size={17} /> {el.src ? 'Replace' : 'Choose photo'}</button>
        <button type="button" className="btn" disabled={!el.src} onClick={() => useUi.getState().set({ cropId: el.id })}><Crop size={17} /> Crop</button>
      </div>
      <Chips label="Frame" value={el.frame} options={FRAMES} onChange={(frame) => set({ frame })} />
      <Field label="Caption"><input type="text" className="text-input" aria-label="Caption" value={el.caption} placeholder="Where, when, who" onChange={(e) => set({ caption: e.target.value }, 'caption')} /></Field>
      <Chips label="Film tone" value={el.tone} options={toneLabels} onChange={(tone) => set({ tone })} />
      <Swatches label="Frame colour" value={el.paper} options={PAPERS} onChange={(paper) => set({ paper }, 'paper')} />
      {el.src && <button type="button" className="btn btn-quiet" onClick={shape}>Fit frame to photo</button>}
    </>
  )
}

function StickerEditor({ el }: { el: StickerEl }) {
  const set = (p: Partial<StickerEl>, key: string) => useBoard.getState().patch(el.id, p, `${el.id}:${key}`)
  return (
    <>
      {stickerDef(el.kind)?.text !== undefined && <Field label="Words"><input type="text" className="text-input" aria-label="Words" value={el.text} onChange={(e) => set({ text: e.target.value }, 'text')} /></Field>}
      <Swatches label="Colour" value={el.color} options={TINTS} onChange={(color) => set({ color }, 'color')} />
    </>
  )
}

function Placement({ el }: { el: BoardEl }) {
  const { patch, layer } = useBoard.getState()
  const set = (p: Partial<Record<'x' | 'y' | 'w' | 'h' | 'rot', number>>) => patch(el.id, p, `${el.id}:place${Object.keys(p)[0]}`)
  return (
    <>
      <hr />
      <Slider label="Tilt" value={el.rot} min={-180} max={180} unit="°" onChange={(rot) => set({ rot })} />
      <Field label="Position and size"><div className="number-grid">
        <NumberBox label="Left" value={el.x} min={-2000} max={3000} onChange={(x) => set({ x })} /><NumberBox label="Top" value={el.y} min={-2000} max={3000} onChange={(y) => set({ y })} />
        <NumberBox label="Width" value={el.w} min={18} max={2400} onChange={(w) => set({ w })} /><NumberBox label="Height" value={el.h} min={18} max={2400} onChange={(h) => set({ h })} />
      </div></Field>
      <Field label="Layer"><div className="btn-row tight">
        <IconButton label="Bring to front" onClick={() => layer(el.id, 'front')}><ChevronsUp /></IconButton><IconButton label="Bring forward" onClick={() => layer(el.id, 'forward')}><ArrowUpToLine /></IconButton>
        <IconButton label="Send backward" onClick={() => layer(el.id, 'backward')}><ArrowDownToLine /></IconButton><IconButton label="Send to back" onClick={() => layer(el.id, 'back')}><ChevronsDown /></IconButton>
      </div></Field>
      <div className="btn-row">
        <button type="button" className="btn" onClick={() => duplicateSelected(el.id)}><Copy size={17} /> Duplicate</button>
        <button type="button" className="btn btn-danger" onClick={() => removeSelected(el.id)}><Trash2 size={17} /> Delete</button>
      </div>
    </>
  )
}

const TITLES = { photo: 'Edit photo', card: 'Edit card', title: 'Edit title', sticker: 'Edit decoration' }

export function Inspector() {
  const id = useUi((s) => s.selectedId)
  const el = useBoard((s) => s.doc?.elements.find((e) => e.id === id))
  useEffect(() => { if (el) view.reveal(el) }, [el?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!el) return null
  return (
    <PanelShell title={TITLES[el.type]}>
      <div key={el.id} className="contents">
        {el.type === 'photo' && <PhotoEditor el={el} />}
        {el.type === 'card' && <CardEditor el={el} />}
        {el.type === 'title' && <TitleEditor el={el} />}
        {el.type === 'sticker' && <StickerEditor el={el} />}
        <Placement el={el} />
      </div>
    </PanelShell>
  )
}
