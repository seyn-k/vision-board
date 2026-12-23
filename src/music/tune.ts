/** The background tune as plain notes: sixteen swung bars at 74 beats a minute. Original, so there is no licence to worry about. */
export type Voice = 'keys' | 'bass' | 'bell' | 'kick' | 'snare' | 'hat'
export interface Note { voice: Voice; at: number; midi: number; length: number; level: number }

export const BARS = 16
export const BEAT = 60 / 74
export const LENGTH = BARS * 4 * BEAT
const SWING = 0.08

type Chord = [bass: number, ...voices: number[]]
const F: Chord = [41, 57, 60, 64, 67], E: Chord = [40, 55, 59, 62, 67], D: Chord = [38, 53, 57, 60, 64], C: Chord = [36, 52, 55, 59, 62], A: Chord = [45, 55, 60, 64, 71], G: Chord = [43, 53, 57, 60, 64]
const CHORDS = [F, E, D, C, F, E, A, G, D, G, E, A, D, G, C, C]
/** Each phrase is [beat, note, length]; the empty bars leave room to breathe. */
const PHRASES: Record<number, [number, number, number][]> = {
  0: [[1.5, 76, 1], [2.5, 79, 1.2]], 1: [[0.5, 74, 1.5]], 3: [[1, 72, 0.6], [1.5, 74, 0.6], [2, 76, 1.8]],
  4: [[2, 81, 0.8], [3, 79, 1]], 6: [[0.5, 76, 0.6], [1, 74, 0.6], [1.5, 72, 1.6]], 8: [[1.5, 77, 0.7], [2.5, 76, 1.2]],
  10: [[1, 79, 0.8], [2, 76, 0.8], [3, 74, 1]], 11: [[1, 72, 2]], 13: [[1.5, 74, 0.6], [2, 72, 0.6], [2.5, 69, 1.4]], 14: [[1, 67, 0.8], [2, 72, 2]],
}

/** A small repeatable wobble, so the playing sounds human but is the same every time. */
export function seeded(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
}

export function compose(): Note[] {
  const rnd = seeded(2027)
  const notes: Note[] = []
  const add = (voice: Voice, bar: number, beat: number, midi: number, beats: number, level: number) => {
    const late = beat % 1 === 0.5 ? SWING : 0
    notes.push({ voice, midi, at: (bar * 4 + beat + late) * BEAT + rnd() * 0.012, length: beats * BEAT, level: level * (0.88 + rnd() * 0.24) })
  }
  CHORDS.forEach(([bass, ...voices], bar) => {
    voices.forEach((m) => add('keys', bar, 0, m, 2.4, 0.5))
    voices.slice(1).forEach((m) => add('keys', bar, 2.5, m, 1.3, 0.34))
    add('bass', bar, 0, bass, 1.7, 0.8)
    add('bass', bar, 2.5, bar % 4 === 3 ? bass + 7 : bass, 1.2, 0.62)
    add('kick', bar, 0, 0, 0.5, 0.9)
    add('kick', bar, 2.5, 0, 0.5, 0.7)
    if (bar % 4 === 3) add('kick', bar, 1.5, 0, 0.5, 0.45)
    add('snare', bar, 1, 0, 0.5, 0.6)
    add('snare', bar, 3, 0, 0.5, 0.64)
    for (let i = 0; i < 8; i++) add('hat', bar, i / 2, 0, 0.2, i % 2 ? 0.2 : 0.32)
    for (const [beat, midi, beats] of PHRASES[bar] ?? []) add('bell', bar, beat, midi, beats, 0.4)
  })
  return notes
}
