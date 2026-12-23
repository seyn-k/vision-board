import { useState } from 'react'
import { ReactCrop, centerCrop, makeAspectCrop, type PercentCrop } from 'react-image-crop'
import 'react-image-crop/dist/ReactCrop.css'
import { useImageUrl } from '../lib/images'
import { heightFor } from '../lib/photoActions'
import { useBoard } from '../state/boardStore'
import { useUi } from '../state/uiStore'
import type { PhotoEl } from '../types'
import { Chips, Dialog } from './controls'

const SHAPES = { free: 'Free', original: 'Original', square: 'Square', portrait: 'Portrait 4:5', landscape: 'Landscape 3:2' }
type Shape = keyof typeof SHAPES
const FULL: PercentCrop = { unit: '%', x: 0, y: 0, width: 100, height: 100 }

function Cropper({ el }: { el: PhotoEl }) {
  const src = el.src!
  const img = useImageUrl(src)
  const [shape, setShape] = useState<Shape>('free')
  const [crop, setCrop] = useState<PercentCrop>(el.crop ? { unit: '%', ...el.crop } : FULL)
  const aspect = { free: undefined, original: src.w / src.h, square: 1, portrait: 4 / 5, landscape: 3 / 2 }[shape]
  const close = () => useUi.getState().set({ cropId: null })
  const pick = (s: Shape) => {
    setShape(s)
    const a = { free: 0, original: src.w / src.h, square: 1, portrait: 4 / 5, landscape: 3 / 2 }[s]
    if (!a) return
    const wide = a > src.w / src.h
    setCrop(centerCrop(makeAspectCrop(wide ? { unit: '%', width: 100 } : { unit: '%', height: 100 }, a, src.w, src.h), src.w, src.h))
  }
  const apply = () => {
    const { x, y, width, height } = crop
    const full = width > 99.5 && height > 99.5
    useBoard.getState().patch(el.id, { crop: full ? null : { x, y, width, height }, h: heightFor(el, (src.w * width) / (src.h * height)) })
    close()
  }
  return (
    <Dialog title="Crop photo" onClose={close} wide>
      <div className="crop-stage">
        {img.status === 'ready' ? (
          <ReactCrop crop={crop} aspect={aspect} minWidth={24} minHeight={24} keepSelection ruleOfThirds onChange={(_, p) => setCrop(p)}><img src={img.url} alt="Photo being cropped" draggable={false} /></ReactCrop>
        ) : <p className="note">{img.status === 'loading' ? 'Opening the photo' : img.status === 'failed' ? 'The photo has not loaded yet. Check your connection; we keep trying.' : 'This photo is no longer stored in the browser.'}</p>}
      </div>
      <Chips label="Shape" value={shape} options={SHAPES} onChange={pick} />
      <div className="btn-row"><button type="button" className="btn" onClick={() => { setShape('free'); setCrop(FULL) }}>Use whole photo</button><button type="button" className="btn btn-primary" disabled={img.status !== 'ready'} onClick={apply}>Apply crop</button></div>
    </Dialog>
  )
}

export function CropModal() {
  const id = useUi((s) => s.cropId)
  const el = useBoard((s) => s.doc?.elements.find((e) => e.id === id))
  return el?.type === 'photo' && el.src ? <Cropper key={el.id} el={el} /> : null
}
