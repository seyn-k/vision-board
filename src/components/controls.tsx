import { X } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { FONTS } from '../data/papers'
import type { FontKey } from '../types'

export function IconButton({ label, children, onClick, disabled, danger, active }: { label: string; children: ReactNode; onClick: () => void; disabled?: boolean; danger?: boolean; active?: boolean }) {
  return <button type="button" className="icon-btn" title={label} aria-label={label} aria-pressed={active} data-danger={danger || undefined} disabled={disabled} onClick={onClick}>{children}</button>
}

export const Field = ({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) => (
  <div className="field"><div className="field-label">{label}{hint && <span>{hint}</span>}</div>{children}</div>
)

export function Slider({ label, value, min, max, step = 1, unit = '', onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <label className="field"><span className="field-label">{label}<span>{Math.round(value)}{unit}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} /></label>
  )
}

/** Commits only complete numbers, so a half-typed value never moves the element. */
export function NumberBox({ label, value, min, max, onChange }: { label: string; value: number; min?: number; max?: number; onChange: (v: number) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const shown = String(Math.round(value))
  useEffect(() => { if (ref.current && document.activeElement !== ref.current) ref.current.value = shown }, [shown])
  return (
    <label className="number-box"><span>{label}</span>
      <input ref={ref} type="number" defaultValue={shown} min={min} max={max} onBlur={(e) => { e.target.value = shown }}
        onChange={(e) => { const v = e.target.valueAsNumber; if (Number.isFinite(v) && v >= (min ?? -Infinity) && v <= (max ?? Infinity)) onChange(v) }} /></label>
  )
}

export function Swatches({ label, value, options, onChange, none }: { label: string; value: string | null; options: string[]; onChange: (c: string) => void; none?: { label: string; onPick: () => void } }) {
  const custom = value !== null && !options.includes(value)
  return (
    <Field label={label}>
      <div className="swatches">
        {none && <button type="button" className="swatch swatch-none" title={none.label} aria-label={none.label} aria-pressed={value === null} onClick={none.onPick} />}
        {options.map((c) => <button key={c} type="button" className="swatch" style={{ background: c }} title={c} aria-label={`${label} ${c}`} aria-pressed={value === c} onClick={() => onChange(c)} />)}
        <label className="swatch swatch-custom" title="Pick any colour" data-on={custom || undefined} style={custom ? { background: value } : undefined}><input type="color" aria-label={`${label}, custom`} value={value ?? '#ffffff'} onChange={(e) => onChange(e.target.value)} /></label>
      </div>
    </Field>
  )
}

export function Chips<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Record<T, string>; onChange: (v: T) => void }) {
  return (
    <Field label={label}><div className="chips" role="group" aria-label={label}>
      {(Object.keys(options) as T[]).map((k) => <button key={k} type="button" className="chip" aria-pressed={k === value} onClick={() => onChange(k)}>{options[k]}</button>)}
    </div></Field>
  )
}

export function FontPicker({ label, value, onChange }: { label: string; value: FontKey; onChange: (f: FontKey) => void }) {
  return (
    <Field label={label}><div className="fonts" role="group" aria-label={label}>
      {(Object.keys(FONTS) as FontKey[]).map((k) => <button key={k} type="button" className="chip font-chip" aria-pressed={k === value} style={{ fontFamily: FONTS[k].css }} onClick={() => onChange(k)}>{FONTS[k].label}</button>)}
    </div></Field>
  )
}

export function Dialog({ title, children, onClose, wide }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  const id = useId()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    d.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    return () => d.close()
  }, [])
  return (
    <dialog ref={ref} className="dialog" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div className="dialog-paper" data-wide={wide || undefined} initial={{ opacity: 0, y: 24, rotate: -1.2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }}>
        <header><h2 id={id}>{title}</h2><IconButton label="Close" onClick={onClose}><X /></IconButton></header>
        {children}
      </motion.div>
    </dialog>
  )
}
