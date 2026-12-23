import type { BoardDoc, BoardEl, CardEl, ImageRef, PhotoEl, StickerEl, TitleEl } from '../types'
import { uid } from '../lib/random'
import { makeCard } from './cardTemplates'
import { stickerDef } from './stickers'

const shot = (name: string, w: number, h: number): ImageRef => ({ kind: 'asset', url: `/samples/${name}.jpg`, w, h })

export const makePhoto = (over: Partial<PhotoEl>): PhotoEl => ({
  type: 'photo', x: 0, y: 0, w: 250, h: 300, rot: 0, src: null, frame: 'stamp', paper: '#fdf8ec', tone: 'none', caption: '', crop: null, ...over, id: uid(),
})
export function makeSticker(kind: string, over: Partial<StickerEl> = {}): StickerEl {
  const d = stickerDef(kind)!
  return { type: 'sticker', kind, x: 0, y: 0, w: d.w, h: d.h, rot: 0, color: d.color, text: d.text ?? '', ...over, id: uid() }
}
export const makeTitle = (over: Partial<TitleEl> = {}): TitleEl => ({
  type: 'title', x: 0, y: 0, w: 560, h: 230, rot: 0, text: 'MY VISION BOARD', subtitle: 'everything I am growing towards',
  font: 'fell', size: 66, color: '#46372b', subFont: 'aurore', subSize: 28, subColor: '#a45450', paper: null, texture: 'crumple', edge: 'stamp-bold', ...over, id: uid(),
})

const at = (x: number, y: number, w: number, h: number, rot: number) => ({ x, y, w, h, rot })
const card = (key: string, x: number, y: number, w: number, h: number, rot: number, over: Partial<CardEl> = {}) => makeCard(key, { ...at(x, y, w, h, rot), ...over })
const stk = (kind: string, x: number, y: number, rot: number, over: Partial<StickerEl> = {}) => makeSticker(kind, { x, y, rot, ...over })

function sample(): BoardEl[] {
  return [
    makePhoto({ ...at(48, 52, 392, 326, -3), src: shot('family-sunset', 1000, 800), frame: 'stamp' }),
    makePhoto({ ...at(1262, 40, 268, 344, 3.5), src: shot('paris-dusk', 800, 1000), frame: 'polaroid', caption: 'Paris, one spring' }),
    makePhoto({ ...at(36, 452, 258, 330, 3), src: shot('window-flowers', 800, 1000), frame: 'torn' }),
    makePhoto({ ...at(954, 66, 292, 240, -4), src: shot('home', 1000, 800), frame: 'stamp', caption: 'the house with the green door' }),
    makePhoto({ ...at(1286, 700, 268, 340, 4), src: shot('balloons', 800, 1000), frame: 'stamp', paper: '#f5ead4' }),
    makePhoto({ ...at(330, 758, 334, 288, -2.5), src: shot('beach', 1000, 800), frame: 'polaroid', caption: 'salt in our hair' }),
    makePhoto({ ...at(700, 792, 246, 270, 2.5), src: shot('coffee-journal', 1000, 1000), frame: 'plain' }),
    card('habits', 468, 40, 236, 268, 2, { bodySize: 23, headingSize: 22 }),
    card('dreams', 716, 60, 228, 250, -2.5, { bodySize: 23, headingFont: 'fell', headingSize: 27 }),
    card('goals', 1300, 408, 252, 262, -2.5, { edge: 'stamp-bold', bodySize: 22, headingSize: 27, heading: 'OUR GOALS', items: [{ id: uid(), text: 'Buy a home with a garden', done: false }, { id: uid(), text: 'Dinner together, every night', done: true }, { id: uid(), text: 'One big trip a year', done: false }] }),
    card('affirmations', 976, 726, 278, 176, -3, { bodySize: 23, body: 'We choose each other, today and every day.' }),
    card('gratitude', 44, 822, 252, 230, -3.5, { bodySize: 23, headingSize: 27 }),
    card('travel', 996, 926, 262, 158, 2.5, { bodySize: 23, headingSize: 22, heading: 'NEXT STOPS', items: [{ id: uid(), text: 'The coast road', done: false }, { id: uid(), text: 'Lakes and pine woods', done: false }] }),
    makeTitle({ ...at(412, 350, 796, 300, -1), text: 'OUR FAMILY', subtitle: 'the life we are building, page by page', size: 104, subSize: 34, paper: '#fdf8ec' }),
    stk('eucalyptus', 336, 360, -34, { w: 120, h: 228 }),
    stk('rose', 372, 582, 8, { w: 128, h: 128 }),
    stk('daisy', 460, 652, 14, { w: 78, h: 78 }),
    stk('poppies', 1140, 322, 14, { w: 122, h: 198 }),
    stk('butterfly', 1102, 632, 16),
    stk('tape-stripe', 176, 36, -6),
    stk('tape-gingham', 1328, 26, 8),
    stk('tape', 102, 438, 7),
    stk('tape-floral', 1046, 46, -9),
    stk('tape', 424, 744, -7, { color: '#d99a92' }),
    stk('clip', 736, 30, -8),
    stk('pin', 1406, 392, 0),
    stk('postmark', 664, 690, -7, { w: 160, h: 84 }),
    stk('postage', 604, 692, -7, { w: 88, h: 108 }),
    stk('clover', 1500, 632, 12, { w: 72, h: 78 }),
    stk('heart', 660, 300, -10, { w: 60, h: 57 }),
    stk('label-ribbon', 706, 628, -2, { text: 'est. together', w: 210, h: 58 }),
    stk('arrow-swoop', 296, 404, 26, { w: 92, h: 66 }),
    stk('star', 1238, 922, 10, { w: 56, h: 56 }),
    stk('label-torn', 748, 1046, -2, { text: 'slow mornings' }),
  ]
}

function starter(): BoardEl[] {
  return [
    makePhoto({ ...at(80, 80, 300, 370, -4), frame: 'polaroid' }),
    makePhoto({ ...at(1190, 70, 340, 290, 3), frame: 'stamp' }),
    makePhoto({ ...at(110, 660, 340, 300, 3), frame: 'stamp' }),
    makePhoto({ ...at(1220, 690, 280, 350, -3), frame: 'torn' }),
    card('goals', 486, 676, 266, 270, -2),
    card('dreams', 786, 690, 270, 230, 2.5),
    card('gratitude', 1240, 400, 260, 250, -2),
    card('affirmations', 590, 70, 330, 206, 1.5),
    makeTitle({ ...at(396, 352, 808, 238, -1), size: 70, subSize: 32, paper: '#fdf8ec' }),
    stk('tape-stripe', 160, 64, -8), stk('tape-floral', 1290, 54, 6), stk('eucalyptus', 330, 474, -40), stk('daisy', 384, 552, 12, { w: 84, h: 84 }),
    stk('butterfly', 1092, 300, 14), stk('clip', 640, 48, -6), stk('heart', 1084, 850, 10, { w: 62, h: 59 }), stk('postage', 1072, 926, 7),
  ]
}

export type StarterKey = 'sample' | 'starter' | 'blank'

export const STARTERS: Record<StarterKey, { label: string; note: string; name: string; build: () => BoardDoc }> = {
  sample: { label: 'Finished sample', note: 'A full family page. Swap in your own photos and words.', name: 'Our Family', build: () => doc('Our Family', sample()) },
  starter: { label: 'Starter page', note: 'Empty photo frames and a few cards, ready to fill.', name: 'My Vision Board', build: () => doc('My Vision Board', starter()) },
  blank: { label: 'Blank page', note: 'Only paper. Begin wherever you like.', name: 'My Vision Board', build: () => doc('My Vision Board', []) },
}

const doc = (name: string, elements: BoardEl[]): BoardDoc => ({ name, size: { w: 1600, h: 1120 }, surface: 'cream', ambient: true, elements })
