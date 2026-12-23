import { Download, LoaderCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { exportBoard, PhotosPending, type ExportFormat } from '../lib/exportBoard'
import { useBoard } from '../state/boardStore'
import { useUi } from '../state/uiStore'
import type { BoardDoc } from '../types'
import { Chips } from './controls'
import { StaticBoard } from './ElementView'
import { PanelShell } from './PanelShell'

export function ExportManager() {
  const doc = useBoard((s) => s.doc)!
  const [format, setFormat] = useState<ExportFormat>('png')
  const [scale, setScale] = useState<'2' | '3' | '4'>('3')
  const [job, setJob] = useState<{ doc: BoardDoc; allowMissing: boolean } | null>(null)
  const [pending, setPending] = useState(0)
  const node = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!job) return
    let live = true
    const { toast } = useUi.getState()
    exportBoard(node.current!, job.doc, format, +scale, job.allowMissing)
      .then((r) => toast(`${r.name} downloaded (${(r.bytes / 1048576).toFixed(1)} MB)`), (e) => { if (e instanceof PhotosPending) { if (live) setPending(e.count); return } console.error('Export failed', e); toast(e instanceof Error && e.message ? e.message : 'The export did not finish. Try a smaller size.', 'error') })
      .finally(() => live && setJob(null))
    return () => { live = false }
  }, [job]) // eslint-disable-line react-hooks/exhaustive-deps

  const start = (allowMissing: boolean) => { setPending(0); setJob({ doc, allowMissing }) }
  return (
    <PanelShell title="Export your board">
      <div className="export-preview"><StaticBoard doc={doc} scale={290 / Math.max(doc.size.w, doc.size.h)} /></div>
      <Chips label="File type" value={format} options={{ png: 'PNG image', pdf: 'PDF page' }} onChange={setFormat} />
      <Chips label="Quality" value={scale} options={{ '2': 'Good', '3': 'High', '4': 'Print' }} onChange={setScale} />
      <p className="note">{doc.size.w * +scale} × {doc.size.h * +scale} pixels. The whole board is included, whatever you are zoomed in on.</p>
      {pending > 0 && <div className="form-error" role="alert">{pending === 1 ? '1 photo has' : `${pending} photos have`} not loaded and would be blank. Check your connection and try again, or <button type="button" className="underline" disabled={!!job} onClick={() => start(true)}>export without {pending === 1 ? 'it' : 'them'}</button>.</div>}
      <button type="button" className="btn btn-primary" disabled={!!job} onClick={() => start(false)}>{job ? <><LoaderCircle className="animate-spin" size={18} /> Preparing the page</> : <><Download size={18} /> Download {format.toUpperCase()}</>}</button>
      {job && createPortal(<div aria-hidden className="export-stage"><div ref={node} style={{ width: job.doc.size.w, height: job.doc.size.h }}><StaticBoard doc={job.doc} /></div></div>, document.body)}
    </PanelShell>
  )
}
