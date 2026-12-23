import type { BoardDoc, BoardEl, CardEl, SurfaceKey } from '../types'
import { uid } from '../lib/random'
import { makePhoto, makeSticker, makeTitle } from './boards'
import { makeCard } from './cardTemplates'

/** Reads a board title and chooses cards that suit it. Runs in the browser, so nothing typed is sent anywhere. */

/* ---------- Cards it can choose from ---------- */
type Words = string | string[]
/** `look` borrows the paper and lettering of an existing card template. A string is a note, a list becomes a checklist or bullets. */
interface Idea { label: string; look: string; words: Words; bullets?: boolean; heading?: (year: string) => string; over?: Partial<CardEl> }
const idea = (label: string, look: string, words: Words, more: Partial<Idea> = {}): Idea => ({ label, look, words, ...more })
const dated = (before: string, after: string) => (y: string) => [before, y, after].filter(Boolean).join(' ')

export const IDEAS = {
  resolutions: idea('My resolutions', 'goals', ['Finish what I start', 'Learn one new thing', 'Say yes more often'], { heading: dated('MY', 'RESOLUTIONS') }),
  goals: idea('Top 3 goals', 'goals', ['The one that matters most', 'The one that scares me', 'The one just for fun']),
  habits: idea('Daily habits', 'habits', ['Morning walk', 'Drink more water', 'Ten quiet minutes']),
  letgo: idea('Letting go of', 'growth', 'Late nights, old worries, and saying yes when I mean no.'),
  word: idea('Word of the year', 'affirmations', 'Brave', { over: { bodySize: 46 } }),
  months: idea('Month by month', 'money', ['Jan to Mar: begin', 'Apr to Jun: build', 'Jul to Sep: keep going', 'Oct to Dec: celebrate'], { bullets: true }),
  books: idea('Reading list', 'career', ['One classic', 'One that friends love', 'One about real life']),
  gratitude: idea('Gratitude', 'gratitude', ['The people who stay', 'Small, quiet mornings', 'How far I have come'], { bullets: true }),
  affirmation: idea('Affirmation', 'affirmations', 'I am growing a little every day.'),
  growth: idea('Personal growth', 'growth', 'Be brave enough to be a beginner again.'),
  dreams: idea('My dreams', 'dreams', 'The life I picture when nobody is asking me to be sensible.'),
  why: idea('Why it matters', 'dreams', 'Because the future me will be so glad I began today.'),
  reward: idea('My reward', 'gratitude', 'When I get there, I will celebrate with...'),
  firststep: idea('First small steps', 'goals', ['Write the plan down', 'Tell one friend', 'Begin this week']),

  workouts: idea('Weekly workouts', 'health', ['Mon: strength', 'Wed: cardio', 'Fri: strength', 'Sun: long walk']),
  milestones: idea('Milestones', 'goals', ['First full week', 'First full month', 'Stronger than day one']),
  meals: idea('Eating well', 'habits', ['Cook at home more', 'Vegetables every day', 'Less sugar']),
  rest: idea('Rest and sleep', 'career', ['Bed by half past ten', 'One full rest day', 'Phone out of the bedroom']),
  body: idea('Kind to my body', 'growth', 'I move because it feels good, not to punish myself.'),

  places: idea('Places to go', 'travel', ['The one I always talk about', 'Somewhere by the sea', 'Somewhere with mountains'], { bullets: true }),
  packing: idea('Packing list', 'habits', ['Passport and tickets', 'Camera and charger', 'Comfortable shoes']),
  itinerary: idea('Day by day', 'money', ['Day 1: arrive and wander', 'Day 2: the big sight', 'Day 3: get happily lost'], { bullets: true }),
  food: idea('Food to try', 'gratitude', ['A famous street snack', 'Breakfast like a local', 'One brave choice'], { bullets: true }),
  tripfund: idea('Trip fund', 'money', ['Set the total', 'Save a little each week', 'Book the tickets']),
  moments: idea('Moments to catch', 'dreams', 'Sunrise on the first day, and a photo of us laughing.'),

  dreamjob: idea('My dream job', 'dreams', 'Work I am proud of, with people I like, and time left for life.'),
  skills: idea('Skills to learn', 'career', ['One that is needed now', 'One for the next role', 'Speaking with confidence']),
  career: idea('Career goals', 'career', ['Update my resume', 'Ask for the opportunity', 'Find a mentor']),
  network: idea('People to meet', 'travel', ['Someone a step ahead', 'An old colleague', 'One new face a month'], { bullets: true }),
  balance: idea('Work and life', 'growth', 'Finish on time. The rest of my life is waiting.'),

  vision: idea('The big idea', 'dreams', 'What we make, who it helps, and why it should exist.'),
  launch: idea('Launch plan', 'money', ['Build the first version', 'Show it to ten people', 'Fix what they stumble on', 'Open the doors']),
  customers: idea('Who we help', 'travel', ['Who they are', 'What bothers them', 'How we make it better'], { bullets: true }),
  targets: idea('Targets', 'goals', ['First customer', 'First hundred', 'First profitable month'], { heading: dated('', 'TARGETS') }),

  savings: idea('Savings goals', 'money', ['Emergency fund', 'A big purchase', 'Something for later'], { heading: dated('', 'SAVINGS GOALS') }),
  budget: idea('Monthly budget', 'health', ['Needs', 'Wants', 'Savings first']),
  debt: idea('Clearing debt', 'goals', ['List every loan', 'Smallest one first', 'No new ones']),
  freedom: idea('What freedom means', 'dreams', 'Choosing how I spend my days, without checking the balance first.'),
  earn: idea('Ways to earn', 'career', ['Ask for a raise', 'Sell what I do not use', 'Turn a skill into income'], { bullets: true }),

  studyplan: idea('Study plan', 'money', ['Hardest topic first', 'Two focused hours a day', 'Practise with past papers']),
  subjects: idea('Subjects', 'career', ['Strongest', 'Needs work', 'Revise every week'], { bullets: true }),
  dates: idea('Exam dates', 'travel', ['Applications close', 'Revision begins', 'The big day'], { bullets: true }),
  score: idea('My target', 'goals', ['The score I want', 'The place I want', 'The day I get the news']),
  focus: idea('Focus rules', 'habits', ['Phone in another room', 'Short breaks, on time', 'Sleep before exams']),

  guests: idea('Our people', 'family', 'Everyone we love, in one place, on one day.'),
  weddinglist: idea('To arrange', 'goals', ['The venue', 'The guest list', 'The photographer', 'The music']),
  look: idea('Colours and flowers', 'dreams', 'Soft pinks, sage green, and candlelight everywhere.'),
  weddingdays: idea('Dates to remember', 'travel', ['Send the invitations', 'The final fitting', 'The big day'], { bullets: true }),
  vows: idea('Our promises', 'affirmations', 'To choose each other, today and every day.'),
  honeymoon: idea('Honeymoon', 'travel', ['Somewhere warm', 'Somewhere quiet', 'No alarms at all'], { bullets: true }),

  family: idea('Family time', 'family', 'Sunday dinners, silly songs in the car, and one more story before bed.'),
  traditions: idea('Traditions', 'gratitude', ['One meal together daily', 'A yearly photo', 'Birthday breakfast in bed'], { bullets: true }),
  together: idea('To do together', 'goals', ['A trip we all choose', 'A weekly game night', 'Cook something new']),
  babylist: idea('Getting ready', 'habits', ['The little room', 'Tiny clothes', 'Rest while we can']),
  letter: idea('A letter to you', 'dreams', 'We cannot wait to meet you and show you everything.'),
  names: idea('Names we love', 'gratitude', ['A family name', 'A favourite', 'A surprise'], { bullets: true }),
  firsts: idea('Firsts to remember', 'family', 'First smile, first word, first wobbly steps.'),

  rooms: idea('Room by room', 'money', ['Kitchen', 'Living room', 'Bedroom', 'A corner just for me']),
  homestyle: idea('The feeling I want', 'dreams', 'Warm light, plants on the sill, and room for everyone.'),
  homelist: idea('Must haves', 'goals', ['Plenty of daylight', 'A real dining table', 'A place for books']),

  dateideas: idea('Date ideas', 'gratitude', ['Cook a new recipe', 'Sunset walk', 'Our first place again'], { bullets: true }),
  loveyou: idea('Why I love us', 'family', 'You make ordinary days my favourite ones.'),

  selfcare: idea('Self care', 'habits', ['Ten quiet minutes', 'Say no without guilt', 'Fresh air every day']),
  joy: idea('Things that lift me', 'gratitude', ['Music in the kitchen', 'A call with a friend', 'Clean sheets'], { bullets: true }),
  boundaries: idea('My boundaries', 'growth', 'My peace is worth protecting.'),

  projects: idea('Projects to finish', 'goals', ['The half-done one', 'The one I keep describing', 'A tiny one, this week']),
  practice: idea('Daily practice', 'habits', ['Make something small', 'Collect one idea', 'Share once a week']),
  inspiration: idea('What inspires me', 'travel', ['People I admire', 'Places that stay with me', 'Colours I love'], { bullets: true }),

  prayer: idea('Prayer and reflection', 'affirmations', 'Begin the day in stillness. End it in thanks.'),
  service: idea('Giving back', 'family', 'Someone I can help this month, quietly.'),

  party: idea('Party plan', 'goals', ['The place', 'The people', 'The cake', 'The playlist']),
  before: idea('Before my next birthday', 'travel', ['See somewhere new', 'Learn something odd', 'Do one brave thing'], { bullets: true }),
  proud: idea('Proud of', 'gratitude', ['Something I survived', 'Something I made', 'Someone I became'], { bullets: true }),
} satisfies Record<string, Idea>
export type IdeaKey = keyof typeof IDEAS

/* ---------- What a title can be about ---------- */
interface Theme { label: string; words: string[]; cards: IdeaKey[]; subtitle: string; surface: SurfaceKey; stickers: [string, string, string]; broad?: boolean }

const THEMES: Theme[] = [
  { label: 'fitness', words: ['fit', 'fitness', 'gym', 'workout', 'weight', 'muscle', 'run', 'running', 'marathon', 'health', 'healthy', 'yoga', 'diet', 'exercise', 'body', 'strong', 'sport'], cards: ['workouts', 'milestones', 'meals', 'rest', 'body', 'why', 'reward'], subtitle: 'stronger, one day at a time', surface: 'sage', stickers: ['clover', 'star', 'eucalyptus'] },
  { label: 'travel', words: ['travel', 'trip', 'vacation', 'holiday', 'journey', 'tour', 'adventure', 'backpacking', 'bucket list', 'road trip', 'world', 'visit', 'japan', 'paris', 'bali', 'goa', 'europe', 'italy', 'london', 'dubai', 'thailand', 'kerala', 'beach'], cards: ['places', 'itinerary', 'packing', 'food', 'tripfund', 'moments'], subtitle: 'somewhere new is waiting', surface: 'kraft', stickers: ['postage', 'postmark', 'butterfly'] },
  { label: 'business', words: ['business', 'startup', 'company', 'entrepreneur', 'brand', 'shop', 'store', 'freelance', 'launch', 'side hustle', 'client'], cards: ['vision', 'launch', 'targets', 'customers', 'network', 'why'], subtitle: 'built from one good idea', surface: 'journal', stickers: ['star', 'sparkles', 'daisy'] },
  { label: 'career', words: ['career', 'job', 'work', 'promotion', 'office', 'interview', 'professional', 'resume', 'leadership', 'placement'], cards: ['career', 'skills', 'dreamjob', 'network', 'balance', 'firststep'], subtitle: 'work I am proud of', surface: 'journal', stickers: ['star', 'eucalyptus', 'daisy'] },
  { label: 'money', words: ['money', 'finance', 'financial', 'saving', 'save', 'budget', 'debt', 'loan', 'wealth', 'invest', 'income', 'rich'], cards: ['savings', 'budget', 'freedom', 'debt', 'earn', 'reward'], subtitle: 'a little set aside, every month', surface: 'cream', stickers: ['clover', 'star', 'eucalyptus'] },
  { label: 'studies', words: ['study', 'studies', 'exam', 'school', 'college', 'university', 'degree', 'student', 'learn', 'learning', 'semester', 'course', 'neet', 'jee', 'gate', 'upsc', 'ielts', 'gre', 'board exam'], cards: ['studyplan', 'score', 'subjects', 'focus', 'dates', 'affirmation', 'reward'], subtitle: 'one page at a time', surface: 'journal', stickers: ['star', 'bee', 'daisy'] },
  { label: 'a wedding', words: ['wedding', 'marriage', 'marry', 'bride', 'groom', 'engagement', 'married'], cards: ['weddinglist', 'look', 'vows', 'guests', 'honeymoon', 'weddingdays'], subtitle: 'the start of our always', surface: 'rose', stickers: ['rose', 'heart', 'butterfly'] },
  { label: 'a new baby', words: ['baby', 'pregnancy', 'pregnant', 'newborn', 'motherhood', 'fatherhood', 'nursery'], cards: ['letter', 'babylist', 'names', 'firsts', 'family', 'gratitude'], subtitle: 'small hands, big love', surface: 'rose', stickers: ['daisy', 'heart', 'bee'] },
  { label: 'family', words: ['family', 'kids', 'children', 'parents', 'mum', 'mom', 'dad', 'siblings', 'grandparents'], cards: ['family', 'together', 'traditions', 'gratitude', 'places', 'dreams'], subtitle: 'the life we are building', surface: 'cream', stickers: ['rose', 'heart', 'daisy'] },
  { label: 'home', words: ['home', 'house', 'renovation', 'renovate', 'decor', 'apartment', 'flat', 'room', 'garden', 'interior', 'moving'], cards: ['homestyle', 'rooms', 'homelist', 'budget', 'firststep', 'gratitude'], subtitle: 'a place that feels like us', surface: 'linen', stickers: ['eucalyptus', 'lavender', 'daisy'] },
  { label: 'love', words: ['love', 'couple', 'relationship', 'anniversary', 'boyfriend', 'girlfriend', 'husband', 'wife', 'partner', 'valentine', 'us'], cards: ['loveyou', 'dateideas', 'vows', 'places', 'together', 'moments'], subtitle: 'you and me, page by page', surface: 'rose', stickers: ['heart', 'rose', 'butterfly'] },
  { label: 'creative work', words: ['art', 'artist', 'creative', 'write', 'writing', 'book', 'novel', 'music', 'song', 'paint', 'painting', 'photography', 'craft', 'design', 'youtube', 'channel', 'content', 'dance'], cards: ['projects', 'practice', 'inspiration', 'skills', 'affirmation', 'reward'], subtitle: 'make something every day', surface: 'kraft', stickers: ['sparkles', 'poppies', 'star'] },
  { label: 'faith', words: ['faith', 'god', 'prayer', 'pray', 'spiritual', 'bible', 'quran', 'gita', 'temple', 'church', 'mosque', 'blessing'], cards: ['prayer', 'gratitude', 'service', 'word', 'letgo', 'habits'], subtitle: 'held, every day', surface: 'linen', stickers: ['lavender', 'daisy', 'star'] },
  { label: 'a birthday', words: ['birthday', 'bday', 'turning', 'party'], cards: ['party', 'before', 'proud', 'dreams', 'gratitude', 'guests'], subtitle: 'another year of me', surface: 'rose', stickers: ['sparkles', 'heart', 'bee'] },
  { label: 'looking after yourself', words: ['self', 'care', 'selfcare', 'glow', 'glow up', 'mindfulness', 'peace', 'healing', 'heal', 'calm', 'mental', 'happy', 'happiness', 'better me', 'best self', 'becoming', 'confidence', 'growth', 'myself'], cards: ['selfcare', 'affirmation', 'joy', 'boundaries', 'letgo', 'growth', 'habits'], subtitle: 'gently becoming myself', surface: 'sage', stickers: ['lavender', 'butterfly', 'sparkles'] },
  { label: 'a new year', words: ['new year', 'resolution', 'year', 'yearly', 'annual', 'fresh start', 'new me'], cards: ['resolutions', 'habits', 'goals', 'word', 'letgo', 'months', 'books', 'reward'], subtitle: 'a fresh page, a braver me', surface: 'cream', stickers: ['sparkles', 'clover', 'star'], broad: true },
  { label: 'goals', words: ['goal', 'plan', 'dream', 'vision', 'target', 'future', 'manifest', 'ambition', 'challenge'], cards: ['goals', 'why', 'firststep', 'habits', 'affirmation', 'reward', 'dreams'], subtitle: 'everything I am growing towards', surface: 'cream', stickers: ['star', 'butterfly', 'daisy'], broad: true },
]
const ANYTHING: Theme = { label: '', words: [], cards: ['goals', 'dreams', 'habits', 'firststep', 'gratitude', 'affirmation', 'why', 'reward', 'joy'], subtitle: 'everything I am growing towards', surface: 'cream', stickers: ['daisy', 'butterfly', 'heart'] }

/* ---------- Reading the title ---------- */
/** Counts single-letter slips: a missing, extra, wrong or swapped letter. */
function slips(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i && j ? 0 : i + j)))
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
  }
  return d[a.length][b.length]
}
const plain = (w: string) => w.replace(/(?<=[a-z]{3})s$/, '')
const exact = (token: string, word: string) => plain(token) === plain(word) || (word.length >= 5 && token.startsWith(word))
const nearly = (token: string, word: string) => token.length >= 6 && word.length >= 6 && slips(plain(token), plain(word)) <= (word.length >= 8 ? 2 : 1)

export interface Suggestion {
  /** What the title seems to be about. Empty when nothing matched. */
  about: string[]
  year: string
  picks: IdeaKey[]
  more: IdeaKey[]
  subtitle: string
  surface: SurfaceKey
  stickers: [string, string, string]
}
export const MOST_CARDS = 7
const USUAL = 6

export function suggest(title: string): Suggestion {
  const text = title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim()
  const tokens = text.split(' ').filter(Boolean)
  const year = text.match(/\b20\d\d\b/)?.[0] ?? ''
  const find = (hit: (t: string, w: string) => boolean) => THEMES
    .map((theme) => ({ theme, at: Math.min(...theme.words.map((w) => (w.includes(' ') ? ` ${text} `.indexOf(` ${w} `) : tokens.some((t) => hit(t, w)) ? text.indexOf(tokens.find((t) => hit(t, w))!) : -1)).map((i) => (i < 0 ? Infinity : i))) }))
    .filter((m) => m.at < Infinity)
  let found = find(exact)
  if (!found.length || (found.length === 1 && found[0].theme.broad)) {
    const guesses = find(nearly).filter((g) => !found.some((f) => f.theme === g.theme))
    found = [...found, ...guesses]
  }
  // "2028" alone means a new year; "Our wedding 2028" is still only a wedding.
  if (year && !found.length) found.push({ theme: THEMES.find((t) => t.label === 'a new year')!, at: Infinity })
  // Particular subjects lead; "goals" or a year only fill the remaining places.
  found.sort((a, b) => Number(!!a.theme.broad) - Number(!!b.theme.broad) || a.at - b.at)
  const themes = found.slice(0, 3).map((f) => f.theme)
  const lead = themes[0] ?? ANYTHING

  const queues = (themes.length ? themes : [ANYTHING]).map((t) => ({ take: t.broad ? 1 : 2, cards: [...t.cards] }))
  const order: IdeaKey[] = []
  while (queues.some((q) => q.cards.length)) for (const q of queues) for (const key of q.cards.splice(0, q.take)) if (!order.includes(key)) order.push(key)
  const more = [...order.slice(USUAL), ...ANYTHING.cards.filter((k) => !order.includes(k))].slice(0, 6)
  return { about: themes.map((t) => t.label), year, picks: order.slice(0, USUAL), more, subtitle: lead.subtitle, surface: lead.surface, stickers: lead.stickers }
}

/* ---------- Laying out the page ---------- */
const at = (x: number, y: number, w: number, h: number, rot: number) => ({ x, y, w, h, rot })
/** Filled in this order, so any number of cards looks deliberate. Places left over become photo frames. */
const PLACES = [at(404, 48, 262, 284, -2), at(690, 40, 250, 288, 1.5), at(964, 52, 262, 280, -1.5), at(468, 690, 270, 290, 2), at(850, 700, 270, 290, -2), at(1272, 412, 268, 290, 2.5), at(62, 446, 268, 290, -2.5)]

function ideaCard(key: IdeaKey, year: string, place: (typeof PLACES)[number]): CardEl {
  const i: Idea = IDEAS[key]
  const list = Array.isArray(i.words) ? i.words : null
  const heading = i.heading?.(year) ?? i.label.toUpperCase()
  const card = makeCard(i.look, { ...place, heading, body: list ? '' : (i.words as string), list: !list ? 'none' : i.bullets ? 'bullet' : 'check', items: (list ?? []).map((text) => ({ id: uid(), text, done: false })), bodySize: list ? 26 : 29, pattern: 'none' })
  if (card.headingFont === 'aurore') card.headingFont = 'fell' // Script capitals are hard to read.
  return { ...card, headingSize: Math.round(Math.max(20, Math.min(28, 310 / heading.length))), ...i.over }
}

/** Tall stickers shrink so they stay on the page. */
function small(kind: string, x: number, y: number, rot: number) {
  const s = makeSticker(kind, { x, y, rot })
  const k = Math.min(1, 118 / s.h)
  return { ...s, w: s.w * k, h: s.h * k }
}

export function buildSmart(s: Suggestion, keys: IdeaKey[]): BoardDoc {
  const cards = keys.slice(0, MOST_CARDS).map((k, i) => ideaCard(k, s.year, PLACES[i]))
  const spare = PLACES.slice(cards.length).map((p, i) => makePhoto({ ...p, frame: i % 2 ? 'polaroid' : 'stamp' }))
  const [a, b, c] = s.stickers
  const elements: BoardEl[] = [
    makePhoto({ ...at(60, 60, 288, 350, -3), frame: 'polaroid' }), makePhoto({ ...at(1262, 58, 284, 322, 3), frame: 'stamp' }),
    makePhoto({ ...at(74, 776, 344, 290, 3), frame: 'stamp' }), makePhoto({ ...at(1186, 742, 340, 316, -3), frame: 'torn' }),
    ...spare, ...cards,
    makeTitle({ ...at(396, 372, 808, 262, -1), subtitle: s.subtitle, subSize: 32, paper: '#fdf8ec' }),
    makeSticker('tape-stripe', { x: 142, y: 44, rot: -8 }), makeSticker('tape-floral', { x: 1342, y: 42, rot: 6 }), makeSticker('clip', { x: 894, y: 8, rot: -6 }),
    small(a, 352, 556, -12), small(b, 1146, 562, 10), small(c, 744, 950, 8),
  ]
  return { name: '', size: { w: 1600, h: 1120 }, surface: s.surface, ambient: true, elements }
}

/** Puts the person's own words on the page, at a size that fits. */
export const titled = (doc: BoardDoc, text: string): BoardDoc => ({
  ...doc, name: text,
  elements: doc.elements.map((e) => (e.type === 'title' ? { ...e, text: text.toUpperCase(), size: Math.round(Math.max(40, Math.min(84, 1080 / Math.max(1, text.length)))) } : e)),
})
