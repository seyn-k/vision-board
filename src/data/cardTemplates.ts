import type { CardEl, ListStyle } from '../types'
import { uid } from '../lib/random'

type Look = Partial<Omit<CardEl, 'id' | 'type' | 'items'>>
interface Template { key: string; heading: string; list: ListStyle; body?: string; items?: string[]; look: Look }

const base: Omit<CardEl, 'id'> = {
  type: 'card', x: 0, y: 0, w: 270, h: 300, rot: 0, heading: '', body: '', items: [], list: 'none',
  headingFont: 'fell', bodyFont: 'caveat', headingSize: 30, bodySize: 25, headingColor: '#46372b', bodyColor: '#46372b',
  paper: '#fdf8ec', texture: 'grain', pattern: 'none', edge: 'stamp', align: 'left',
}

export const CARD_TEMPLATES: Template[] = [
  { key: 'goals', heading: 'MY GOALS', list: 'check', items: ['Read 24 books', 'Learn to make bread', 'Save for the big trip'], look: { headingColor: '#a45450' } },
  { key: 'habits', heading: 'DAILY HABITS', list: 'check', items: ['Morning walk', 'Drink more water', 'Ten quiet minutes', 'Phone away by nine'], look: { paper: '#dde3cf', texture: 'fibre', headingFont: 'typewriter', headingSize: 24, headingColor: '#596b4b' } },
  { key: 'dreams', heading: 'MY DREAMS', list: 'none', body: 'A little house with a big garden, and a long table where everyone fits.', look: { paper: '#f1d5cd', edge: 'scallop', align: 'center', headingFont: 'aurore', headingSize: 28, headingColor: '#a45450' } },
  { key: 'travel', heading: 'TRAVEL PLANS', list: 'bullet', items: ['Paris in spring', 'A slow train through the hills', 'One week by the sea'], look: { paper: '#ead9bb', edge: 'ticket', texture: 'fibre', headingFont: 'typewriter', headingSize: 24, headingColor: '#3f6066' } },
  { key: 'career', heading: 'CAREER', list: 'bullet', items: ['Work that feels useful', 'Learn one new skill a season', 'Ask for the opportunity'], look: { paper: '#d5dedc', texture: 'linen', headingColor: '#3f6066' } },
  { key: 'money', heading: 'FINANCIAL FREEDOM', list: 'check', items: ['Build an emergency fund', 'Clear the last loan', 'Set aside a little each month'], look: { paper: '#f5ead4', pattern: 'lines', edge: 'stamp-bold', headingSize: 26, headingColor: '#7a4f35' } },
  { key: 'family', heading: 'FAMILY', list: 'none', body: 'Sunday dinners, silly songs in the car, and always one more story before bed.', look: { edge: 'stamp-bold', align: 'center', headingColor: '#a45450', headingSize: 34 } },
  { key: 'health', heading: 'HEALTH & FITNESS', list: 'check', items: ['Move three times a week', 'Cook at home more', 'Sleep by half past ten'], look: { paper: '#dde3cf', pattern: 'grid', headingSize: 26, headingColor: '#596b4b' } },
  { key: 'affirmations', heading: 'AFFIRMATIONS', list: 'none', body: 'I am exactly where I need to be, and I am growing every day.', look: { paper: '#fdf8ec', texture: 'crumple', edge: 'torn', align: 'center', headingFont: 'typewriter', headingSize: 22, bodyFont: 'aurore', bodySize: 26, headingColor: '#c07f78' } },
  { key: 'gratitude', heading: 'GRATITUDE', list: 'bullet', items: ['Warm coffee, quiet house', 'The people who stay', 'Rain on the window'], look: { paper: '#f3dca4', edge: 'deckle', headingColor: '#7a4f35' } },
  { key: 'growth', heading: 'PERSONAL GROWTH', list: 'none', body: 'Be brave enough to be a beginner again.', look: { paper: '#dfb0a8', edge: 'stamp', align: 'center', pattern: 'frame', headingSize: 26 } },
  { key: 'blank', heading: 'Untitled note', list: 'none', body: 'Write something you want to remember.', look: { paper: '#f5ead4', pattern: 'lines', edge: 'torn', headingFont: 'caveat', headingSize: 32 } },
]

export function makeCard(key: string, over: Partial<CardEl> = {}): CardEl {
  const t = CARD_TEMPLATES.find((c) => c.key === key) ?? CARD_TEMPLATES[CARD_TEMPLATES.length - 1]
  return {
    ...base, ...t.look, heading: t.heading, list: t.list, body: t.body ?? '',
    items: (t.items ?? []).map((text) => ({ id: uid(), text, done: false })),
    ...over, id: uid(),
  }
}
