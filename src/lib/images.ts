import { useEffect, useState } from 'react'
import type { ImageRef } from '../types'
import { downloadPhoto } from '../cloud/supabase'
import { local } from './db'
import { uid } from './random'

const TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const ACCEPT = '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp'
const PREVIEW_MAX = 1600

interface Urls { preview: string; original: string }
const cache = new Map<string, Promise<Urls>>()

const toUrls = (i: { preview: Blob; original: Blob }): Urls => {
  const original = URL.createObjectURL(i.original)
  return { original, preview: i.preview === i.original ? original : URL.createObjectURL(i.preview) }
}

async function fetchPhoto(id: string) {
  const store = local()
  const have = await store.getImage(id)
  if (have) return toUrls(have)
  if (!store.owner) throw new Error('This photo is no longer stored in the browser.')
  // Added on another device: fetch it once, then keep it here.
  const blob = await downloadPhoto(store.owner, id)
  const bmp = await createImageBitmap(blob)
  const img = { id, original: blob, preview: blob, w: bmp.width, h: bmp.height, createdAt: Date.now(), uploaded: true }
  bmp.close()
  await store.putImage(img).catch((e) => console.warn('Photo not kept for offline use', e))
  return toUrls(img)
}

function load(id: string) {
  let p = cache.get(id)
  if (!p) {
    p = fetchPhoto(id)
    p.catch(() => cache.delete(id))
    cache.set(id, p)
  }
  return p
}

/** Forgets loaded photos, so nothing stays readable after someone signs out. */
export function clearPhotos() {
  for (const p of cache.values()) p.then((u) => { URL.revokeObjectURL(u.preview); URL.revokeObjectURL(u.original) }, () => {})
  cache.clear()
}

/** Stores the untouched original plus a lighter copy that keeps the board quick to move around. */
export async function ingest(file: File): Promise<ImageRef> {
  if (!TYPES.includes(file.type)) throw new Error(`${file.name} is not a JPG, PNG or WebP image.`)
  let bmp: ImageBitmap
  try {
    bmp = await createImageBitmap(file)
  } catch {
    throw new Error(`${file.name} could not be read. The file may be damaged.`)
  }
  const { width: w, height: h } = bmp
  const k = PREVIEW_MAX / Math.max(w, h)
  let preview: Blob = file
  if (k < 1) {
    const c = document.createElement('canvas')
    c.width = Math.round(w * k)
    c.height = Math.round(h * k)
    const ctx = c.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bmp, 0, 0, c.width, c.height)
    const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp'
    preview = (await new Promise<Blob | null>((r) => c.toBlob(r, type, 0.88))) ?? file
  }
  bmp.close()
  const img = { id: uid(), original: file as Blob, preview, w, h, createdAt: Date.now() }
  try {
    await local().putImage(img)
  } catch (e) {
    const full = e instanceof DOMException && e.name === 'QuotaExceededError'
    throw new Error(full ? 'Browser storage is full. Remove some photos or boards, then try again.' : `${file.name} could not be stored in this browser.`)
  }
  cache.set(img.id, Promise.resolve(toUrls(img)))
  void navigator.storage?.persist?.().catch(() => {})
  return { kind: 'stored', id: img.id, w, h }
}

export type ImageState = { status: 'loading' | 'missing'; url: null } | { status: 'ready'; url: string }

export function useImageUrl(src: ImageRef | null, quality: 'preview' | 'original' = 'preview'): ImageState {
  const key = src?.kind === 'stored' ? src.id : null
  const [got, setGot] = useState<{ key: string; urls: Urls | null } | null>(null)
  useEffect(() => {
    if (!key) return
    let live = true
    load(key).then((urls) => live && setGot({ key, urls }), () => live && setGot({ key, urls: null }))
    return () => { live = false }
  }, [key])
  if (!src) return { status: 'missing', url: null }
  if (src.kind === 'asset') return { status: 'ready', url: import.meta.env.BASE_URL + src.url.replace(/^\//, '') }
  if (got?.key !== key) return { status: 'loading', url: null }
  return got.urls ? { status: 'ready', url: got.urls[quality] } : { status: 'missing', url: null }
}
