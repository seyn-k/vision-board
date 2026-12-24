import { useEffect, useState } from 'react'
import type { ImageRef } from '../types'
import { downloadPhoto } from '../cloud/supabase'
import { local, type LocalStore } from './db'
import { uid } from './random'
import { Gone, retry } from './retry'

const TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const ACCEPT = '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp'
const PREVIEW_MAX = 1600

interface Urls { preview: string; original: string }
const cache = new Map<string, Promise<Urls>>()
/** Finished downloads, so a photo seen before appears without a flicker. */
const loaded = new Map<string, Urls>()
/** Photos on a shared board come straight from its public folder. */
const isRemote = (key: string) => /^https?:\/\//.test(key)
const isAsset = (key: string) => key.startsWith('/') || isRemote(key)

const toUrls = (i: { preview: Blob; original: Blob }): Urls => {
  const original = URL.createObjectURL(i.original)
  return { original, preview: i.preview === i.original ? original : URL.createObjectURL(i.preview) }
}

async function fetchAsset(path: string) {
  const r = await fetch(isRemote(path) ? path : import.meta.env.BASE_URL + path.slice(1))
  if (r.status === 404 || (isRemote(path) && r.status === 400)) throw new Gone('This picture is no longer on the site.')
  if (!r.ok) throw new Error(`The site answered ${r.status}.`)
  const blob = await r.blob()
  return toUrls({ preview: blob, original: blob })
}

async function fetchPhoto(store: LocalStore, id: string) {
  const have = await store.getImage(id)
  if (have) return toUrls(have)
  if (!store.owner) throw new Gone('This photo is no longer stored in the browser.')
  // Added on another device: fetch it once, then keep it here.
  const blob = await downloadPhoto(store.owner, id).catch((e) => { throw String(e?.statusCode ?? e?.status) === '404' ? new Gone('This photo is no longer in the account.') : e })
  const bmp = await createImageBitmap(blob)
  const img = { id, original: blob, preview: blob, w: bmp.width, h: bmp.height, createdAt: Date.now(), uploaded: true }
  bmp.close()
  await store.putImage(img).catch((e) => console.warn('Photo not kept for offline use', e))
  return toUrls(img)
}

function load(key: string) {
  let p = cache.get(key)
  if (!p) {
    const store = local()
    p = retry(() => (isAsset(key) ? fetchAsset(key) : fetchPhoto(store, key)))
    cache.set(key, p)
    p.then((u) => cache.get(key) === p && loaded.set(key, u), (e) => { console.warn('Photo did not load', e); if (cache.get(key) === p) cache.delete(key) })
  }
  return p
}

/** Forgets loaded photos, so nothing stays readable after someone signs out. */
export function clearPhotos() {
  for (const [key, p] of cache) {
    if (isAsset(key)) continue
    p.then((u) => { URL.revokeObjectURL(u.preview); URL.revokeObjectURL(u.original) }, () => {})
    cache.delete(key)
    loaded.delete(key)
  }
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
  const urls = toUrls(img)
  cache.set(img.id, Promise.resolve(urls))
  loaded.set(img.id, urls)
  void navigator.storage?.persist?.().catch(() => {})
  return { kind: 'stored', id: img.id, w, h }
}

/** `missing` photos are gone for good; `failed` ones are still being tried now and then. */
export type ImageState = { status: 'loading' | 'missing' | 'failed'; url: null } | { status: 'ready'; url: string }
const TRY_AGAIN = 20_000

export function useImageUrl(src: ImageRef | null, quality: 'preview' | 'original' = 'preview'): ImageState {
  const key = !src ? null : src.kind === 'stored' ? src.id : src.url
  const [got, setGot] = useState<{ key: string; result: Urls | 'missing' | 'failed' } | null>(null)
  useEffect(() => {
    if (!key) return
    let live = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const attempt = () => {
      clearTimeout(timer)
      load(key).then((result) => live && setGot({ key, result }), (e) => {
        if (!live) return
        setGot({ key, result: e instanceof Gone ? 'missing' : 'failed' })
        if (!(e instanceof Gone)) timer = setTimeout(attempt, TRY_AGAIN)
      })
    }
    attempt()
    addEventListener('online', attempt)
    return () => { live = false; clearTimeout(timer); removeEventListener('online', attempt) }
  }, [key])
  if (!key) return { status: 'missing', url: null }
  const result = got?.key === key ? got.result : loaded.get(key)
  if (!result) return { status: 'loading', url: null }
  return typeof result === 'string' ? { status: result, url: null } : { status: 'ready', url: result[quality] }
}
