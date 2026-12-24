import { ArrowLeft, Check, CircleAlert, CloudCheck, CloudOff, Eye, LoaderCircle, Play, Settings2, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { useAccount } from '../cloud/account'
import { addFiles } from '../lib/photoActions'
import { view } from '../lib/view'
import { closeBoard } from '../state/autosave'
import { useBoard } from '../state/boardStore'
import { useUi } from '../state/uiStore'
import { AccountButton } from './AccountDialogs'
import { AmbientLayer } from './AmbientLayer'
import { BoardSettings } from './BoardSettings'
import { ContextBar, duplicateSelected, removeSelected } from './ContextBar'
import { Dialog, IconButton } from './controls'
import { CropModal } from './CropModal'
import { ExportManager } from './ExportManager'
import { FloatingToolbar, manualSave } from './FloatingToolbar'
import { ImageLightbox } from './ImageLightbox'
import { SharePanel } from './SharePanel'
import { MusicButton } from './MusicButton'
import { Inspector } from './Inspector'
import { CardLibrary, StickerLibrary } from './StickerLibrary'
import { VisionBoardCanvas } from './VisionBoardCanvas'

export function present(on: boolean) {
  useUi.getState().set({ presenting: on, ...(on ? { selectedId: null, panel: null } : {}) })
  // Native fullscreen is a bonus; presentation mode works without it.
  if (on) void document.documentElement.requestFullscreen?.().catch(() => {})
  else if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
}

function SaveMark() {
  const local = useUi((s) => s.saveState)
  const user = useAccount((s) => s.user)
  const sync = useAccount((s) => s.sync)
  const online = { idle: 'saving', syncing: 'saving', synced: 'synced', offline: 'offline', error: 'behind' } as const
  const state = local === 'saved' && user ? online[sync] : local
  const [Icon, text] = { sample: [Eye, 'Sample, edit to keep it'], saved: [Check, 'Saved'], saving: [LoaderCircle, 'Saving'], error: [CircleAlert, 'Not saved'], synced: [CloudCheck, 'Saved to account'], offline: [CloudOff, 'Offline, saved here'], behind: [CloudOff, 'Saved here only'] }[state] as [typeof Check, string]
  return <span className="save-mark" data-state={state} role="status"><Icon size={14} className={state === 'saving' ? 'animate-spin' : ''} /> <span>{text}</span></span>
}

function TopBar({ onLeave }: { onLeave: () => void }) {
  const name = useBoard((s) => s.doc!.name)
  const panel = useUi((s) => s.panel)
  return (
    <motion.header className="topbar" initial={{ y: -80 }} animate={{ y: 0 }} exit={{ y: -80 }} transition={{ type: 'spring', stiffness: 240, damping: 28 }}>
      <div className="slip"><IconButton label="All boards" onClick={onLeave}><ArrowLeft /></IconButton>
        <input className="board-name" aria-label="Board name" value={name} size={Math.max(8, Math.min(26, name.length))} onChange={(e) => useBoard.getState().patchDoc({ name: e.target.value }, 'name')} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /><SaveMark /></div>
      <div className="slip shrink-0"><MusicButton className="icon-btn" /><AccountButton compact /><IconButton label="Board settings" active={panel === 'settings'} onClick={() => useUi.getState().set({ panel: panel === 'settings' ? null : 'settings', selectedId: null })}><Settings2 /></IconButton>
        <button type="button" className="btn btn-primary present-btn" aria-label="Present" title="Present" onClick={() => present(true)}><Play size={16} /> <span>Present</span></button></div>
    </motion.header>
  )
}

function useShortcuts() {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const ui = useUi.getState(), board = useBoard.getState()
      if (ui.lightboxId || ui.cropId || document.querySelector('dialog[open]')) return
      if (e.key === 'Escape') {
        if (ui.presenting) present(false)
        else if (ui.panel) ui.set({ panel: null })
        else ui.select(null)
        return
      }
      const mod = e.ctrlKey || e.metaKey
      const k = e.key.toLowerCase()
      if (mod && k === 's') { e.preventDefault(); void manualSave(); return }
      if (ui.presenting || (e.target as HTMLElement).closest?.('input, textarea, select')) return
      const id = ui.selectedId
      const el = board.doc?.elements.find((x) => x.id === id)
      const nudge = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]
      if (mod && k === 'z') (e.shiftKey ? board.redo : board.undo)()
      else if (mod && k === 'y') board.redo()
      else if (mod && k === 'd' && id) duplicateSelected(id)
      else if (mod) return
      else if ((k === 'delete' || k === 'backspace') && id) removeSelected(id)
      else if (k === ']' && id) board.layer(id, 'forward')
      else if (k === '[' && id) board.layer(id, 'backward')
      else if (k === '+' || k === '=') view.zoomBy(1.25, undefined, true)
      else if (k === '-') view.zoomBy(1 / 1.25, undefined, true)
      else if (k === '0') view.fit()
      else if (nudge && el) { const s = e.shiftKey ? 20 : 4; board.patch(el.id, { x: el.x + nudge[0] * s, y: el.y + nudge[1] * s }, `${el.id}:nudge`) }
      else return
      e.preventDefault()
    }
    const paste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])]
      if (files.length && !useUi.getState().presenting && !(e.target as HTMLElement).closest?.('input, textarea')) { e.preventDefault(); void addFiles(files) }
    }
    const full = () => {
      if (document.fullscreenElement || !useUi.getState().presenting) return
      // The browser swallows Escape when leaving fullscreen; an open photo closes first.
      if (useUi.getState().lightboxId) useUi.getState().set({ lightboxId: null })
      else present(false)
    }
    addEventListener('keydown', key)
    addEventListener('paste', paste)
    document.addEventListener('fullscreenchange', full)
    return () => { removeEventListener('keydown', key); removeEventListener('paste', paste); document.removeEventListener('fullscreenchange', full) }
  }, [])
}

export function VisionBoard() {
  const boardId = useBoard((s) => s.boardId)
  const ambient = useBoard((s) => s.doc!.ambient)
  const panel = useUi((s) => s.panel)
  const presenting = useUi((s) => s.presenting)
  const modal = useUi((s) => !!s.lightboxId)
  const selected = useBoard((s) => { const id = useUi.getState().selectedId; return s.doc!.elements.some((e) => e.id === id) })
  const [stuck, setStuck] = useState(false)
  useShortcuts()

  // Undo can take away the selected element; drop the stale selection with it.
  const selectedId = useUi((s) => s.selectedId)
  useEffect(() => { if (selectedId && !useBoard.getState().doc?.elements.some((e) => e.id === selectedId)) useUi.getState().select(null) }, [selected, selectedId])

  // Clearing the selection also clears keyboard focus from the board, so no ring is left behind.
  useEffect(() => { if (!selectedId && document.activeElement?.classList.contains('el')) (document.activeElement as HTMLElement).blur() }, [selectedId, presenting])

  const leave = async () => { if (!(await closeBoard())) setStuck(true) }
  return (
    <div className="studio" data-presenting={presenting || undefined}>
      <div inert={modal} className="contents">
        <AmbientLayer on={ambient} />
        <VisionBoardCanvas key={boardId} />
        <ContextBar />
        <AnimatePresence>{!presenting && <TopBar key="top" onLeave={() => void leave()} />}</AnimatePresence>
        <AnimatePresence>
          {panel === 'cards' && <CardLibrary key="cards" />}
          {panel === 'stickers' && <StickerLibrary key="stickers" tray="sticker" />}
          {panel === 'decor' && <StickerLibrary key="decor" tray="decor" />}
        </AnimatePresence>
        <AnimatePresence>{!presenting && <FloatingToolbar key="tools" />}</AnimatePresence>
        <AnimatePresence>
          {panel === 'inspector' && selectedId && <Inspector key="inspector" />}
          {panel === 'settings' && <BoardSettings key="settings" />}
          {panel === 'export' && <ExportManager key="export" />}
          {panel === 'share' && <SharePanel key="share" />}
        </AnimatePresence>
        {presenting && <MusicButton className="round-btn present-music" />}
        {presenting && <button type="button" className="round-btn leave-present" aria-label="Leave presentation" title="Leave presentation (Esc)" onClick={() => present(false)}><X /></button>}
      </div>
      <ImageLightbox />
      <CropModal />
      {stuck && <Dialog title="Your last changes are not saved" onClose={() => setStuck(false)}>
        <p className="note">This browser refused to store the board. Stay here and export a copy, or leave and lose the changes made since the last save.</p>
        <div className="btn-row"><button type="button" className="btn btn-danger" onClick={() => void closeBoard(true)}>Leave without saving</button><button type="button" className="btn btn-primary" onClick={() => { setStuck(false); useUi.getState().set({ panel: 'export' }) }}>Export a copy</button></div>
      </Dialog>}
    </div>
  )
}
