export type EdgeStyle = 'stamp' | 'stamp-bold' | 'scallop' | 'torn' | 'deckle' | 'ticket' | 'plain'
export type PaperTexture = 'smooth' | 'grain' | 'linen' | 'fibre' | 'crumple'
export type PaperPattern = 'none' | 'lines' | 'grid' | 'dots' | 'frame'
export type FontKey = 'fell' | 'garamond' | 'caveat' | 'reenie' | 'aurore' | 'typewriter' | 'block'
export type ListStyle = 'none' | 'bullet' | 'check'
export type PhotoFrame = 'stamp' | 'polaroid' | 'torn' | 'plain'
export type PhotoTone = 'none' | 'warm' | 'faded' | 'sepia' | 'mono'

export type ImageRef =
  | { kind: 'asset'; url: string; w: number; h: number }
  | { kind: 'stored'; id: string; w: number; h: number }

/** Percentages (0-100) of the original image. */
export interface CropRect { x: number; y: number; width: number; height: number }

interface Base {
  id: string
  /** Top-left of the unrotated box, in board units. */
  x: number
  y: number
  w: number
  h: number
  /** Degrees, around the centre. */
  rot: number
}

export interface PhotoEl extends Base {
  type: 'photo'
  src: ImageRef | null
  frame: PhotoFrame
  paper: string
  tone: PhotoTone
  caption: string
  crop: CropRect | null
}

export interface ListItem { id: string; text: string; done: boolean }

export interface CardEl extends Base {
  type: 'card'
  heading: string
  body: string
  items: ListItem[]
  list: ListStyle
  headingFont: FontKey
  bodyFont: FontKey
  headingSize: number
  bodySize: number
  headingColor: string
  bodyColor: string
  paper: string
  texture: PaperTexture
  pattern: PaperPattern
  edge: EdgeStyle
  align: 'left' | 'center'
  /** Shape of the bullets; hearts when missing. */
  mark?: 'heart' | 'square'
}

export interface TitleEl extends Base {
  type: 'title'
  text: string
  subtitle: string
  font: FontKey
  size: number
  color: string
  subFont: FontKey
  subSize: number
  subColor: string
  /** null prints the title straight onto the board. */
  paper: string | null
  texture: PaperTexture
  edge: EdgeStyle
}

export interface StickerEl extends Base {
  type: 'sticker'
  kind: string
  color: string
  text: string
}

export type BoardEl = PhotoEl | CardEl | TitleEl | StickerEl
export type ElPatch = Partial<Omit<PhotoEl, 'type' | 'id'>> | Partial<Omit<CardEl, 'type' | 'id'>> | Partial<Omit<TitleEl, 'type' | 'id'>> | Partial<Omit<StickerEl, 'type' | 'id'>>

export type SurfaceKey = 'cream' | 'linen' | 'kraft' | 'cork' | 'rose' | 'sage' | 'journal' | 'slate' | 'leather' | 'olive' | 'blueprint'

export interface BoardDoc {
  name: string
  size: { w: number; h: number }
  surface: SurfaceKey
  ambient: boolean
  /** Array order is the layering order, back to front. */
  elements: BoardEl[]
}

export interface BoardRecord {
  id: string
  doc: BoardDoc
  createdAt: number
  updatedAt: number
  /** Version of the online copy this one is based on. Missing until the first upload. */
  rev?: number
  /** True while edits on this device still have to reach the account. */
  dirty?: boolean
}
