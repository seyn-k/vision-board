import { SIZES, SURFACES } from '../data/papers'
import { bounds, clamp } from '../lib/geometry'
import { useTheme } from '../state/theme'
import { useBoard } from '../state/boardStore'
import type { BoardEl, SurfaceKey } from '../types'
import { Field } from './controls'
import { PanelShell } from './PanelShell'

/** Spreads the layout over the new page shape and keeps each item on the paper. */
export const refit = (els: BoardEl[], from: { w: number; h: number }, to: { w: number; h: number }) => els.map((e) => {
  const b = bounds(e)
  const hw = Math.min((b.right - b.left) / 2, to.w / 2), hh = Math.min((b.bottom - b.top) / 2, to.h / 2)
  const cx = clamp(((e.x + e.w / 2) * to.w) / from.w, hw, to.w - hw), cy = clamp(((e.y + e.h / 2) * to.h) / from.h, hh, to.h - hh)
  return { ...e, x: cx - e.w / 2, y: cy - e.h / 2 }
})

export function BoardSettings() {
  const doc = useBoard((s) => s.doc)!
  const theme = useTheme((s) => s.theme)
  const { patchDoc } = useBoard.getState()
  return (
    <PanelShell title="Board settings">
      <Field label="Board name"><input type="text" className="text-input" aria-label="Board name" value={doc.name} onChange={(e) => patchDoc({ name: e.target.value }, 'name')} /></Field>
      <Field label="Backing paper"><div className="surface-grid">
        {(Object.keys(SURFACES) as SurfaceKey[]).map((k) => <button key={k} type="button" className="surface" aria-pressed={doc.surface === k} onClick={() => patchDoc({ surface: k })}><i style={{ backgroundColor: SURFACES[k].color, backgroundImage: SURFACES[k].image, backgroundSize: SURFACES[k].size }} /><span>{SURFACES[k].label}</span></button>)}
      </div></Field>
      <Field label="Page shape"><div className="surface-grid">
        {SIZES.map((s) => <button key={s.label} type="button" className="surface" aria-pressed={doc.size.w === s.w && doc.size.h === s.h}
          onClick={() => (doc.size.w !== s.w || doc.size.h !== s.h) && patchDoc({ size: { w: s.w, h: s.h }, elements: refit(doc.elements, doc.size, s) })}><b style={{ width: s.w / 42, height: s.h / 42 }} /><span>{s.label}</span></button>)}
      </div></Field>
      <label className="switch"><input type="checkbox" checked={doc.ambient} onChange={(e) => patchDoc({ ambient: e.target.checked })} /> {theme === 'bold' ? 'Window light' : 'Drifting petals and window light'}</label>
    </PanelShell>
  )
}
