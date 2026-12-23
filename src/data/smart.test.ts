import { describe, expect, it } from 'vitest'
import { IDEAS, MOST_CARDS, buildSmart, suggest, titled } from './smart'

const on = (day: string) => new Date(`${day}T12:00:00`)
const DEC = on('2026-12-23')
const about = (t: string, today = DEC) => suggest(t, today).about

describe('cards from a title', () => {
  it('reads the example title', () => {
    const s = suggest('My 2027 resolution', DEC)
    expect(s.about).toEqual(['a new year'])
    expect(s.year).toBe('2027')
    expect(s.picks).toContain('resolutions')
    const words = buildSmart(s, s.picks).elements.flatMap((e) => (e.type === 'card' ? [e.heading] : []))
    expect(words[0]).toBe('MY 2027 RESOLUTIONS')
  })
  it.each([
    ['Gym goals', 'fitness'], ['Trip to Japan', 'travel'], ['Our wedding', 'a wedding'], ['NEET 2027', 'studies'], ['Dream home', 'home'], ['Travelling with friends', 'travel'],
    ['Startup plan', 'business'], ['Clear my debts', 'money'], ['Baby on the way', 'a new baby'], ['Self care', 'looking after yourself'], ['Working on my job search', 'career'],
  ])('%s is about %s', (title, theme) => expect(about(title)[0]).toBe(theme))
  it.each([['My resoultion', 'a new year'], ['Finacial freedom', 'money'], ['Vaction ideas', 'travel'], ['My busines', 'business']])('forgives the slip in %s', (title, theme) => expect(about(title)).toContain(theme))
  it.each([['Workout week', 'career'], ['Grunge', 'fitness'], ['Department', 'creative work'], ['Mouse', 'love'], ['Carefree', 'looking after yourself']])('%s is not about %s', (title, theme) => expect(about(title)).not.toContain(theme))
  it('lets the subject win over a year beside it', () => {
    expect(about('Our wedding 2028')).toEqual(['a wedding'])
    expect(about('2028')).toEqual(['the years ahead'])
  })
  it('keeps everything on the page', () => {
    for (const t of ['home', 'gym', 'faith', 'art', 'wedding', 'trip', 'exam']) {
      const s = suggest(t, DEC)
      for (const e of buildSmart(s, s.picks).elements) expect(e.x >= 0 && e.y >= 0 && e.x + e.w <= 1600 && e.y + e.h <= 1120).toBe(true)
    }
  })
  it('mixes cards when a title has two subjects', () => {
    const s = suggest('2027 fitness and travel goals', DEC)
    expect(s.about.slice(0, 2)).toEqual(['fitness', 'travel'])
    expect(s.picks).toEqual(expect.arrayContaining(['workouts', 'places']))
  })
  it.each(['Zxqv', '', '!!!', 'என் கனவு', '😀'])('still offers a full set for "%s"', (t) => {
    const s = suggest(t, DEC)
    expect(s.about).toEqual([])
    expect(s.picks).toHaveLength(6)
  })
  it('never repeats a card and always finds one to draw', () => {
    for (const t of ['My 2027 resolution', 'family trip', 'love', 'money goals 2030', 'x']) {
      const s = suggest(t, DEC), all = [...s.picks, ...s.more]
      expect(new Set(all).size).toBe(all.length)
      expect(all.every((k) => IDEAS[k])).toBe(true)
    }
  })
  it('fills spare places with photo frames and carries the title', () => {
    const s = suggest('home', DEC)
    for (let n = 0; n <= MOST_CARDS; n++) {
      const d = titled(buildSmart(s, [...s.picks, ...s.more].slice(0, n)), 'Home')
      expect(d.elements.filter((e) => e.type === 'card')).toHaveLength(n)
      expect(d.elements.filter((e) => e.type === 'photo')).toHaveLength(4 + MOST_CARDS - n)
      expect(d.elements.find((e) => e.type === 'title')).toMatchObject({ text: 'HOME' })
    }
  })

  it.each([
    ['2026-12-23', 'My 2026', 'looking back'], ['2026-06-10', 'My 2026', 'the year so far'], ['2026-01-05', 'My 2026', 'a new year'], ['2025-12-23', 'My 2026', 'a new year'],
    ['2026-12-23', 'My 2024', 'looking back'], ['2026-12-23', 'My 2035', 'the years ahead'], ['2026-12-23', 'My 2026 resolution', 'looking back'],
    ['2026-12-23', 'Last year', 'looking back'], ['2026-12-23', 'Next year', 'a new year'], ['2026-06-10', '2026 recap', 'looking back'], ['2026-12-23', 'From 2026 to 2027', 'a new year'],
  ])('on %s, "%s" is about %s', (day, title, label) => expect(about(title, on(day))).toEqual([label]))
  it('remembers a past trip instead of packing for it', () => {
    const s = suggest('Japan trip 2024', DEC)
    expect(s.about).toEqual(['travel', 'looking back'])
    expect(s.picks).toContain('lovedplaces')
    expect([...s.picks, ...s.more]).not.toContain('packing')
    expect(suggest('Japan trip 2027', DEC).picks).toContain('packing')
  })
  it('explains the date and can be turned the other way', () => {
    const s = suggest('My 2026', DEC)
    expect(s).toMatchObject({ note: '2026 is almost over.', looksBack: true, canTurn: true })
    expect(s.picks).toHaveLength(6)
    expect(suggest('My 2026', DEC, 'ahead')).toMatchObject({ about: ['a new year'], looksBack: false, canTurn: true })
    expect(suggest('My 2027', DEC).canTurn).toBe(false)
  })
  it('treats memories still to be made as plans', () => {
    expect(suggest('Memories to make in 2027', DEC).looksBack).toBe(false)
    expect(suggest('Family memories', DEC).looksBack).toBe(true)
  })
})
