import type { BoardDoc, BoardEl, CardEl, PhotoFrame, SurfaceKey } from '../types'
import { uid } from '../lib/random'
import { STARTERS, makePhoto, makeSticker, makeTitle } from './boards'
import { makeCard } from './cardTemplates'
import { buildSmart, ideaCard, small, suggest, type Suggestion } from './smart'

/** Ready-made pages for the new board window: seven arrangements, a year planner and a page for each common subject. */

type Group = 'basics' | 'layouts' | 'topics'
export interface Template { key: string; group: Group; label: string; note: string; name: string; build: () => BoardDoc }
export const GROUPS: { key: Group | 'all'; label: string }[] = [{ key: 'all', label: 'All' }, { key: 'basics', label: 'Basics' }, { key: 'layouts', label: 'Layouts' }, { key: 'topics', label: 'Topics' }]

/** From October, people are planning the next year. */
export const planYear = (today = new Date()) => today.getFullYear() + (today.getMonth() >= 9 ? 1 : 0)

const at = (x: number, y: number, w: number, h: number, rot = 0) => ({ x, y, w, h, rot })
type Place = ReturnType<typeof at>
const photo = (p: Place, frame: PhotoFrame = 'stamp') => makePhoto({ ...p, frame })
const tape = (kind: string, p: Place, rot = -5) => makeSticker(kind, { x: p.x + p.w / 2 - 65, y: p.y - 18, rot })
const title = (p: Place, text: string, subtitle: string, size: number) => makeTitle({ ...p, text, subtitle, size, subSize: 30, paper: '#fdf8ec' })
function card(look: string, p: Place, heading: string, words: string | string[], over: Partial<CardEl> = {}, list: CardEl['list'] = 'check'): CardEl {
  const many = Array.isArray(words)
  const c = makeCard(look, { ...p, heading, body: many ? '' : words, list: many ? list : 'none', items: many ? words.map((text) => ({ id: uid(), text, done: false })) : [], pattern: 'none', bodySize: 27, headingSize: 27, ...over })
  return c.headingFont === 'aurore' ? { ...c, headingFont: 'fell' } : c
}
const page = (name: string, surface: SurfaceKey, elements: BoardEl[]): BoardDoc => ({ name, size: { w: 1600, h: 1120 }, surface, ambient: true, elements })
const tilt = (i: number) => [-1.4, 1.2, -0.8, 1.6][i % 4]

/* ---------- Arrangements ---------- */
function lifeAreas() {
  const areas: [string, string, string[]][] = [
    ['career', 'CAREER', ['Work I am proud of', 'One new skill']], ['health', 'HEALTH', ['Move every day', 'Sleep well']], ['goals', 'RELATIONSHIPS', ['Call home weekly', 'Be a better friend']],
    ['money', 'MONEY', ['Save each month', 'Clear one debt']], ['travel', 'TRAVEL', ['One big trip', 'Two short ones']],
    ['habits', 'GROWTH', ['Read each night', 'Learn by doing']], ['gratitude', 'HOME', ['A calm corner', 'Less clutter']], ['growth', 'FUN', ['Play more', 'Try a new hobby']],
  ]
  const cells = [0, 1, 2, 3, 5, 6, 7, 8].map((n) => ({ x: 50 + (n % 3) * 510, y: 50 + Math.floor(n / 3) * 350 }))
  return page('My Life Areas', 'linen', [
    ...cells.map((c, i) => photo(at(c.x + 2, c.y + 6, 200, 306, tilt(i)), i % 2 ? 'polaroid' : 'stamp')),
    ...areas.map(([look, head, words], i) => card(look, at(cells[i].x + 214, cells[i].y, 266, 320, tilt(i + 2)), head, words, { align: 'left', bodySize: 30, headingSize: Math.min(27, 290 / head.length) })),
    title(at(560, 402, 480, 316), 'MY LIFE AREAS', 'a little of everything', 54),
  ])
}

function pillars() {
  const cols: [string, string, string[]][] = [
    ['health', 'SELF', ['Health and energy', 'A habit I am proud of', 'Something new to learn', 'Time to do nothing']],
    ['goals', 'SOCIAL', ['Family time each week', 'Friends I want closer', 'One new person a month', 'Give some time away']],
    ['money', 'SECURITY', ['An emergency fund', 'Work that lasts', 'A home that feels safe', 'Papers in order']],
  ]
  const x = (i: number) => 60 + i * 510
  return page('My Three Pillars', 'kraft', [
    ...cols.map((_, i) => photo(at(x(i), 268, 460, 300, tilt(i) * 0.6), (['stamp', 'plain', 'torn'] as const)[i])),
    ...cols.map(([look, head, words], i) => card(look, at(x(i) + 10, 604, 440, 440, tilt(i + 1) * 0.6), head, words, { headingSize: 44, bodySize: 41 })),
    title(at(380, 28, 840, 218), 'MY THREE PILLARS', 'self, social, security', 62),
    ...cols.map((_, i) => tape(['tape', 'tape-stripe', 'tape-gingham'][i], at(x(i), 268, 460, 300))),
  ])
}

function quarters() {
  const cols: [string, string, string[]][] = [
    ['career', 'JAN TO MAR', ['Begin', 'One small step', 'Set the habit']], ['habits', 'APR TO JUN', ['Build', 'Ask for help', 'Halfway check']],
    ['gratitude', 'JUL TO SEP', ['Keep going', 'Drop what fails', 'Take a real rest']], ['travel', 'OCT TO DEC', ['Finish strong', 'Celebrate', 'Look back']],
  ]
  const x = (i: number) => 50 + i * 385, y = planYear()
  return page(`My ${y} Plan`, 'journal', [
    ...cols.map((_, i) => photo(at(x(i), 274, 345, 300, tilt(i)), i % 2 ? 'stamp' : 'polaroid')),
    ...cols.map(([look, head, words], i) => card(look, at(x(i) + 8, 612, 330, 420, tilt(i + 1)), head, words, { headingSize: 34, bodySize: 40 })),
    title(at(380, 28, 840, 224), `MY ${y} PLAN`, 'four quarters, one step at a time', 66),
    small('clover', 330, 180, -8), small('star', 1190, 176, 10),
  ])
}

function months() {
  const words = ['Start small', 'Be kind to myself', 'Spring clean my week', 'Try one new thing', 'Get outdoors', 'Halfway: check in', 'Take a proper break', 'Learn something', 'Begin again', 'Save a little more', 'Say thank you', 'Celebrate it all']
  const names = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER']
  const looks = ['career', 'goals', 'habits', 'gratitude', 'travel', 'health'], y = planYear()
  return page(`My ${y}`, 'cream', [
    ...names.map((n, i) => card(looks[(i + Math.floor(i / 4)) % 6], at(50 + (i % 4) * 385, 250 + Math.floor(i / 4) * 284, 345, 254, tilt(i)), n, words[i], { align: 'center', bodySize: 32, headingSize: 28, edge: i % 3 ? 'stamp' : 'stamp-bold' })),
    title(at(400, 22, 800, 212), `MY ${y}`, 'twelve small promises', 58),
    small('daisy', 340, 76, -8), small('sparkles', 1184, 80, 8),
  ])
}

const wordOfYear = () => page('My Word', 'rose', [
  photo(at(60, 56, 310, 350, -2.5), 'polaroid'), photo(at(420, 50, 360, 248, 1.5)), photo(at(1230, 56, 310, 350, 2.5), 'polaroid'),
  photo(at(64, 452, 300, 230, 1.5)), photo(at(1236, 452, 300, 210, -1.5), 'plain'), photo(at(60, 730, 340, 330, -2), 'torn'), photo(at(820, 812, 350, 256, 1.5)),
  card('affirmations', at(830, 46, 350, 250, -1.5), 'WHAT IT MEANS', 'Doing it scared, and doing it anyway.', { bodySize: 31 }),
  card('habits', at(446, 806, 334, 264, -1.5), 'HOW I WILL LIVE IT', ['Speak up once a day', 'Say yes to one risk'], { headingSize: 24 }),
  card('gratitude', at(1226, 704, 316, 354, 2), 'ON HARD DAYS', 'Start with five minutes. Courage shows up after I do.', { bodySize: 31 }),
  title(at(440, 338, 720, 420), 'BRAVE', `my word for ${planYear()}`, 170),
  tape('tape-stripe', at(60, 56, 310, 350), -6), tape('tape-floral', at(1230, 56, 310, 350), 6), small('butterfly', 1096, 706, 10), small('heart', 408, 700, -10),
])

const COLLAGE: [Place, PhotoFrame][] = [
  [at(50, 50, 420, 330, -2), 'stamp'], [at(502, 36, 300, 372, 1.5), 'polaroid'], [at(836, 50, 326, 320, -1.5), 'torn'], [at(1194, 56, 356, 296, 2), 'stamp'], [at(48, 414, 304, 356, 1.5), 'polaroid'],
  [at(1240, 386, 310, 386, -2), 'polaroid'], [at(50, 802, 400, 272, -1.5), 'stamp'], [at(484, 734, 326, 340, 2), 'polaroid'], [at(844, 762, 352, 304, -1.5), 'stamp'], [at(1230, 806, 320, 264, 1.5), 'plain'],
]
const collage = () => page('My Collage', 'cork', [
  ...COLLAGE.map(([p, f]) => photo(p, f)), title(at(388, 446, 816, 250, -1), 'MY COLLAGE', 'pictures say it best', 84),
  tape('tape', COLLAGE[0][0]), tape('tape-gingham', COLLAGE[3][0], 5), tape('tape-stripe', COLLAGE[6][0], 4), makeSticker('pin', { x: 1000, y: 34 }), small('star', 1150, 640, 10), small('heart', 366, 642, -8),
])

function words() {
  const lines: [string, string][] = [
    ['affirmations', 'I begin before I feel ready.'], ['dreams', 'Small steps still count.'], ['habits', 'I keep the promises I make to myself.'], ['gratitude', 'There is enough time for what matters.'], ['career', 'I can do hard things.'],
    ['growth', 'Rest is part of the work.'], ['travel', 'My pace is a good pace.'], ['goals', 'I ask for what I need.'], ['health', 'I am proud of how far I have come.'], ['affirmations', 'Today is a good day to try.'],
  ]
  const x = (i: number) => 50 + i * 387
  const places = [0, 1, 2, 3].map((i) => at(x(i), 50, 339, 312, tilt(i))).concat([at(50, 404, 339, 306, 1.4), at(1211, 404, 339, 306, -1.4)], [0, 1, 2, 3].map((i) => at(x(i), 756, 339, 312, tilt(i + 1))))
  return page('Words to Live By', 'linen', [
    ...lines.map(([look, text], i) => card(look, places[i], '', text, { align: 'center', bodyFont: 'caveat', bodySize: 40 })),
    title(at(424, 412, 752, 290), 'WORDS TO LIVE BY', 'read these out loud', 66), small('sparkles', 398, 640, -8), small('daisy', 1108, 382, 10),
  ])
}

const bucket = () => page('My Bucket List', 'sage', [
  photo(at(1002, 56, 546, 330, 1.2)), photo(at(1000, 424, 262, 312, -2), 'polaroid'), photo(at(1290, 420, 262, 316, 2), 'polaroid'), photo(at(1002, 778, 546, 290, -1), 'torn'),
  card('goals', at(50, 312, 430, 756, -0.8), 'SEE AND DO', ['Watch a sunrise from a hill', 'Sleep under the stars', 'Swim in the sea at night', 'Ride a train to the last stop', 'See snow falling', 'Go to a big concert', 'Visit a new country'], { headingSize: 42, bodySize: 44 }),
  card('money', at(520, 312, 430, 756, 0.8), 'LEARN AND MAKE', ['Cook one dish perfectly', 'Learn a new language', 'Write a letter to future me', 'Run my first 5 km', 'Make something and sell it', 'Teach someone a skill', 'Plant a tree'], { headingSize: 38, bodySize: 43 }),
  title(at(50, 40, 900, 244), 'MY BUCKET LIST', 'before I forget to live a little', 84),
  tape('tape-stripe', at(1002, 56, 546, 330)), small('butterfly', 900, 232, 10), small('postmark', 1180, 716, -6),
])

/* ---------- Subjects ---------- */
/** Title across the top, cards in the middle, photos down both sides. */
function banner(s: Suggestion): BoardDoc {
  const x = (i: number) => 352 + i * 304
  const [a, b, c] = s.stickers
  return page('', s.surface, [
    ...[40, 406, 760].flatMap((y, i) => [photo(at(46, y, 274, 318, tilt(i)), i % 2 ? 'polaroid' : 'stamp'), photo(at(1280, y, 274, 318, tilt(i + 1)), i % 2 ? 'stamp' : 'polaroid')]),
    ...s.picks.slice(0, 6).map((k, i) => ideaCard(k, s.year, at(x(i % 3), i < 3 ? 320 : 706, 288, 344, tilt(i) * 0.8))),
    title(at(352, 44, 896, 230), '', s.subtitle, 76), tape('tape-stripe', at(46, 40, 274, 318)), tape('tape-floral', at(1280, 40, 274, 318), 6),
    small(a, 312, 214, -10), small(b, 1180, 212, 10), small(c, 762, 620, 8),
  ])
}
/** Title and a big photo on the left, everything else on the right. */
function side(s: Suggestion): BoardDoc {
  const x = (i: number) => 716 + i * 284
  const [a, b, c] = s.stickers
  return page('', s.surface, [
    photo(at(56, 392, 604, 380, -1)), photo(at(56, 806, 290, 264, 1.5), 'polaroid'), photo(at(370, 806, 290, 264, -1.5)),
    ...[0, 1, 2].map((i) => photo(at(x(i) + 4, 762, 260, 308, tilt(i)), i % 2 ? 'stamp' : 'polaroid')),
    ...s.picks.slice(0, 6).map((k, i) => ideaCard(k, s.year, at(x(i % 3), i < 3 ? 50 : 404, 270, 324, tilt(i + 1) * 0.8))),
    title(at(50, 50, 616, 300), '', s.subtitle, 66), tape('tape-gingham', at(56, 392, 604, 380), 4), small(a, 604, 296, 10), small(b, 24, 700, -10), small(c, 620, 1000, 8),
  ])
}
const ring = (s: Suggestion) => buildSmart(s, s.picks)
/** A touch smaller, so the longer lists stay on their paper. */
const snug = (doc: BoardDoc): BoardDoc => ({ ...doc, elements: doc.elements.map((e) => (e.type === 'card' ? { ...e, bodySize: e.bodySize - 3 } : e)) })

const TOPICS: [key: string, label: string, note: string, name: string, seed: string, arrange: (s: Suggestion) => BoardDoc][] = [
  ['travel', 'Travel', 'Places, packing, food to try and a trip fund.', 'See the World', 'travel', side],
  ['fitness', 'Health and fitness', 'Workouts, meals, rest and milestones.', 'Stronger Every Day', 'fitness', banner],
  ['career', 'Career', 'Your next role, new skills and people to meet.', 'My Career', 'career', ring],
  ['startup', 'Startup', 'The big idea, launch plan, customers and targets.', 'My Startup', 'startup', side],
  ['money', 'Money', 'Savings, budget, debts and ways to earn.', 'Money Goals', 'money', banner],
  ['studies', 'Studies and exams', 'Study plan, subjects, dates and focus rules.', 'Study Goals', 'exam', side],
  ['wedding', 'Wedding', 'What to arrange, colours, guests and honeymoon.', 'Our Wedding', 'wedding', banner],
  ['couple', 'Couple', 'Date ideas, promises and plans for two.', 'You and Me', 'couple', ring],
  ['home', 'Dream home', 'Room by room, must haves and budget.', 'Our Dream Home', 'house', side],
  ['selfcare', 'Self care', 'Calm habits, boundaries and small joys.', 'Better Me', 'self care', ring],
  ['faith', 'Faith', 'Prayer, thanks and giving back.', 'Faith First', 'faith', banner],
  ['review', 'Year in review', 'Highlights, lessons and thank yous.', 'Looking Back', 'year in review', ring],
]

/** Sizes the title to its own paper. */
export const retitle = (doc: BoardDoc, text: string): BoardDoc => ({
  ...doc, name: text,
  elements: doc.elements.map((e) => (e.type === 'title' ? { ...e, text: text.toUpperCase(), size: Math.round(Math.max(36, Math.min(e.size, ((e.w - 92) * 1.5) / Math.max(1, text.length)))) } : e)),
})

const layout = (key: string, label: string, note: string, build: () => BoardDoc): Template => ({ key, group: 'layouts', label, note, name: build().name, build })
export const TEMPLATES: Template[] = [
  ...(Object.keys(STARTERS) as (keyof typeof STARTERS)[]).map((key): Template => ({ key, group: 'basics', ...STARTERS[key] })),
  layout('areas', 'Life areas', 'Eight parts of life in a neat grid.', lifeAreas),
  layout('quarters', 'Four quarters', 'Your year in four steps.', quarters),
  layout('months', 'Month by month', 'One small promise for each month.', months),
  layout('word', 'Word of the year', 'One word in the middle, photos all around.', wordOfYear),
  layout('pillars', 'Three pillars', 'Self, social and security, side by side.', pillars),
  layout('collage', 'Photo collage', 'Ten photo frames and a title.', collage),
  layout('words', 'Words only', 'Ten affirmations, no photos needed.', words),
  layout('bucket', 'Bucket list', 'Two long lists to tick off.', bucket),
  ...TOPICS.map(([key, label, note, name, seed, arrange]): Template => ({ key, group: 'topics', label, note, name, build: () => retitle(snug(arrange(suggest(seed))), name) })),
]
