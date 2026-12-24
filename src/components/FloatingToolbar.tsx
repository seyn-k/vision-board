import { Download, Flower2, ImagePlus, Link2, Paperclip, Redo2, Save, Scan, StickyNote, Undo2, ZoomIn, ZoomOut } from 'lucide-react'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { syncNow, useAccount } from '../cloud/account'
import { supabase } from '../cloud/supabase'
import { pickPhotos } from '../lib/photoActions'
import { view } from '../lib/view'
import { saveNow } from '../state/autosave'
import { useBoard } from '../state/boardStore'
import { useUi, type Panel } from '../state/uiStore'

export async function manualSave() {
  if (!(await saveNow(true))) return
  const { toast } = useUi.getState()
  if (!useAccount.getState().user) toast('Saved in this browser')
  else if (await syncNow()) toast('Saved to your account')
  else toast('Saved on this device. It will upload to your account when the connection works again.')
}

function Tool({ label, short, onClick, disabled, active, children }: { label: string; short?: string; onClick: () => void; disabled?: boolean; active?: boolean; children: ReactNode }) {
  return (
    <motion.button type="button" className="tool" data-wide={short ? true : undefined} title={label} aria-label={label} aria-pressed={active} disabled={disabled} onClick={onClick} whileTap={{ scale: 0.9, rotate: -3 }}>
      {children}{short && <span>{short}</span>}
    </motion.button>
  )
}

export function FloatingToolbar() {
  const panel = useUi((s) => s.panel)
  const canUndo = useBoard((s) => s.past.length > 0)
  const canRedo = useBoard((s) => s.future.length > 0)
  const { undo, redo } = useBoard.getState()
  const open = (p: Panel) => () => useUi.getState().set({ panel: panel === p ? null : p, selectedId: null })
  return (
    <motion.div className="toolbar-wrap" initial={{ y: 120 }} animate={{ y: 0 }} exit={{ y: 120 }} transition={{ type: 'spring', stiffness: 220, damping: 26 }}>
      <div className="toolbar" role="toolbar" aria-label="Board tools">
        <Tool label="Add photo" short="photo" onClick={pickPhotos}><ImagePlus /></Tool>
        <Tool label="Add text card" short="card" active={panel === 'cards'} onClick={open('cards')}><StickyNote /></Tool>
        <Tool label="Add sticker" short="sticker" active={panel === 'stickers'} onClick={open('stickers')}><Flower2 /></Tool>
        <Tool label="Add decorative element" short="trimming" active={panel === 'decor'} onClick={open('decor')}><Paperclip /></Tool>
        <i />
        <Tool label="Undo" disabled={!canUndo} onClick={undo}><Undo2 /></Tool>
        <Tool label="Redo" disabled={!canRedo} onClick={redo}><Redo2 /></Tool>
        <i />
        <Tool label="Zoom out" onClick={() => view.zoomBy(1 / 1.25, undefined, true)}><ZoomOut /></Tool>
        <Tool label="Zoom in" onClick={() => view.zoomBy(1.25, undefined, true)}><ZoomIn /></Tool>
        <Tool label="Reset view" onClick={() => view.fit()}><Scan /></Tool>
        <i />
        <Tool label="Save" onClick={() => void manualSave()}><Save /></Tool>
        <Tool label="Export" short="export" active={panel === 'export'} onClick={open('export')}><Download /></Tool>
        {supabase && <Tool label="Share a link" short="share" active={panel === 'share'} onClick={open('share')}><Link2 /></Tool>}
      </div>
    </motion.div>
  )
}
