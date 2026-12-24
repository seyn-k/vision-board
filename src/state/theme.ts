import { create } from 'zustand'

/** Soft is the original floral scrapbook; Bold is charcoal, leather and brass. */
export type Theme = 'soft' | 'bold'
export const isTheme = (t: unknown): t is Theme => t === 'soft' || t === 'bold'
const KEY = 'vision-board:theme'

const stored = (): Theme => { try { const t = localStorage.getItem(KEY); return isTheme(t) ? t : 'soft' } catch { return 'soft' } }
const paint = (theme: Theme) => {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'bold' ? '#2e3338' : '#e2d5c3')
}

export const useTheme = create<{ theme: Theme }>(() => ({ theme: stored() }))
paint(useTheme.getState().theme)

/** Wears a look for this page only, without changing what this person chose. */
export const showTheme = (theme: Theme) => { paint(theme); useTheme.setState({ theme }) }

export function setTheme(theme: Theme) {
  try { localStorage.setItem(KEY, theme) } catch { /* Still applies until the page closes. */ }
  paint(theme)
  useTheme.setState({ theme })
}
