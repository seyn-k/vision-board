import { toCanvas } from 'html-to-image'
import type { BoardDoc } from '../types'

export type ExportFormat = 'png' | 'pdf'

const slug = (s: string) => s.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'vision-board'

/** Raised instead of quietly exporting a page with blank photos. */
export class PhotosPending extends Error {
  constructor(readonly count: number) { super('Some photos have not loaded.') }
}

async function settled(node: HTMLElement, allowMissing: boolean) {
  await document.fonts.ready
  const until = Date.now() + 15000
  while (!allowMissing && node.querySelector('[data-loading]') && Date.now() < until) await new Promise((r) => setTimeout(r, 60))
  const pending = node.querySelectorAll('[data-loading], [data-failed]').length
  if (pending && !allowMissing) throw new PhotosPending(pending)
  await Promise.all([...node.querySelectorAll('img')].map((i) => i.decode().catch(() => {})))
}

/** Rasterises a StaticBoard node, which uses the same components as the editor canvas. */
export async function exportBoard(node: HTMLElement, doc: BoardDoc, format: ExportFormat, scale: number, allowMissing = false) {
  await settled(node, allowMissing)
  const canvas = await toCanvas(node, { pixelRatio: scale, width: doc.size.w, height: doc.size.h, preferredFontFormat: 'woff2', skipAutoScale: true, timeout: 60000 })
  let blob: Blob | null
  if (format === 'png') blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'))
  else {
    const { jsPDF } = await import('jspdf')
    const { w, h } = doc.size
    const pdf = new jsPDF({ orientation: w >= h ? 'landscape' : 'portrait', unit: 'px', format: [w, h], hotfixes: ['px_scaling'], compress: true })
    pdf.setProperties({ title: doc.name })
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, w, h)
    blob = pdf.output('blob')
  }
  if (!blob) throw new Error('This browser could not create an image that large. Try a smaller size.')
  const name = `${slug(doc.name)}.${format}`
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
  return { name, bytes: blob.size, width: canvas.width, height: canvas.height }
}
