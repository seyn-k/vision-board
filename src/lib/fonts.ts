import { FONTS } from '../data/papers'

/** Text must not be measured while a fallback font is showing, or cards grow for no reason. */
export const fonts = { loaded: false }

export const fontsReady: Promise<void> = Promise.allSettled(
  Object.values(FONTS).flatMap((f) => ['500', '600'].map((weight) => document.fonts.load(`${weight} 20px ${f.css.split(',')[0]}`))),
).then(() => { fonts.loaded = true })
