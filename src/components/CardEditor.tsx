import { Plus, X } from 'lucide-react'
import { useRef } from 'react'
import { EDGES, INKS, PAPERS, PATTERNS, TEXTURES } from '../data/papers'
import { uid } from '../lib/random'
import { useBoard } from '../state/boardStore'
import type { CardEl, TitleEl } from '../types'
import { Chips, Field, FontPicker, IconButton, Slider, Swatches } from './controls'

export function CardEditor({ el }: { el: CardEl }) {
  const list = useRef<HTMLUListElement>(null)
  const set = (p: Partial<CardEl>, key?: string) => useBoard.getState().patch(el.id, p, key ? `${el.id}:${key}` : undefined)
  const focusRow = (i: number) => requestAnimationFrame(() => list.current?.querySelectorAll<HTMLInputElement>('input[type=text]')[i]?.focus())
  const insert = (i: number) => { const items = el.items.slice(); items.splice(i, 0, { id: uid(), text: '', done: false }); set({ items }); focusRow(i) }
  const drop = (i: number) => { set({ items: el.items.filter((_, j) => j !== i) }); focusRow(Math.max(0, i - 1)) }
  return (
    <>
      <Field label="Heading"><input type="text" className="text-input" aria-label="Heading" value={el.heading} onChange={(e) => set({ heading: e.target.value }, 'heading')} /></Field>
      <Field label="Words"><textarea className="text-input" aria-label="Words" rows={3} value={el.body} placeholder="A few words, a promise, a memory" onChange={(e) => set({ body: e.target.value }, 'body')} /></Field>
      <Chips label="List" value={el.list} options={{ none: 'No list', bullet: 'Bullets', check: 'Checklist' }} onChange={(v) => set({ list: v, items: v !== 'none' && !el.items.length ? [{ id: uid(), text: 'First thing', done: false }] : el.items })} />
      {el.list !== 'none' && <div>
        <ul className="item-list" ref={list}>
          {el.items.map((it, i) => (
            <li key={it.id}>
              {el.list === 'check' && <input type="checkbox" aria-label={`Done: ${it.text}`} checked={it.done} onChange={(e) => set({ items: el.items.map((x) => (x.id === it.id ? { ...x, done: e.target.checked } : x)) })} />}
              <input type="text" className="text-input" aria-label={`Item ${i + 1}`} value={it.text} onChange={(e) => set({ items: el.items.map((x) => (x.id === it.id ? { ...x, text: e.target.value } : x)) }, it.id)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); insert(i + 1) } else if (e.key === 'Backspace' && !it.text) { e.preventDefault(); drop(i) } }} />
              <IconButton label={`Remove item ${i + 1}`} onClick={() => drop(i)}><X /></IconButton>
            </li>
          ))}
        </ul>
        <button type="button" className="btn btn-quiet" onClick={() => insert(el.items.length)}><Plus size={16} /> Add item</button>
      </div>}
      <hr />
      <Swatches label="Paper colour" value={el.paper} options={PAPERS} onChange={(paper) => set({ paper }, 'paper')} />
      <Chips label="Edge" value={el.edge} options={EDGES} onChange={(edge) => set({ edge })} />
      <Chips label="Paper texture" value={el.texture} options={TEXTURES} onChange={(texture) => set({ texture })} />
      <Chips label="Printed pattern" value={el.pattern} options={PATTERNS} onChange={(pattern) => set({ pattern })} />
      <hr />
      <FontPicker label="Heading font" value={el.headingFont} onChange={(headingFont) => set({ headingFont })} />
      <Slider label="Heading size" value={el.headingSize} min={14} max={80} onChange={(headingSize) => set({ headingSize }, 'hs')} />
      <Swatches label="Heading colour" value={el.headingColor} options={INKS} onChange={(headingColor) => set({ headingColor }, 'hc')} />
      <FontPicker label="Text font" value={el.bodyFont} onChange={(bodyFont) => set({ bodyFont })} />
      <Slider label="Text size" value={el.bodySize} min={12} max={60} onChange={(bodySize) => set({ bodySize }, 'bs')} />
      <Swatches label="Text colour" value={el.bodyColor} options={INKS} onChange={(bodyColor) => set({ bodyColor }, 'bc')} />
      <Chips label="Alignment" value={el.align} options={{ left: 'Left', center: 'Centred' }} onChange={(align) => set({ align })} />
    </>
  )
}

export function TitleEditor({ el }: { el: TitleEl }) {
  const set = (p: Partial<TitleEl>, key?: string) => useBoard.getState().patch(el.id, p, key ? `${el.id}:${key}` : undefined)
  return (
    <>
      <Field label="Title"><input type="text" className="text-input" aria-label="Title" value={el.text} onChange={(e) => set({ text: e.target.value }, 'text')} /></Field>
      <Field label="Subtitle"><input type="text" className="text-input" aria-label="Subtitle" value={el.subtitle} onChange={(e) => set({ subtitle: e.target.value }, 'sub')} /></Field>
      <FontPicker label="Title font" value={el.font} onChange={(font) => set({ font })} />
      <Slider label="Title size" value={el.size} min={28} max={180} onChange={(size) => set({ size }, 'size')} />
      <Swatches label="Title colour" value={el.color} options={INKS} onChange={(color) => set({ color }, 'color')} />
      <hr />
      <FontPicker label="Subtitle font" value={el.subFont} onChange={(subFont) => set({ subFont })} />
      <Slider label="Subtitle size" value={el.subSize} min={14} max={72} onChange={(subSize) => set({ subSize }, 'ss')} />
      <Swatches label="Subtitle colour" value={el.subColor} options={INKS} onChange={(subColor) => set({ subColor }, 'sc')} />
      <hr />
      <Swatches label="Paper colour" value={el.paper} options={PAPERS} none={{ label: 'No paper', onPick: () => set({ paper: null }) }} onChange={(paper) => set({ paper }, 'paper')} />
      {el.paper && <>
        <Chips label="Edge" value={el.edge} options={EDGES} onChange={(edge) => set({ edge })} />
        <Chips label="Paper texture" value={el.texture} options={TEXTURES} onChange={(texture) => set({ texture })} />
      </>}
    </>
  )
}
