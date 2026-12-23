import { create } from 'zustand'
import { renderTune } from './render'

/** Background music. Browsers allow sound only after the visitor clicks or types, so it begins with their first click. */
const KEY = 'vision-board:music'
const VOLUME = 0.55
const wanted = () => { try { return localStorage.getItem(KEY) !== 'off' } catch { return true } }
const remember = (on: boolean) => { try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* Still applies until the page closes. */ } }

export const useMusic = create<{ playing: boolean }>(() => ({ playing: false }))

let on = wanted()
let ctx: AudioContext | undefined
let out: GainNode | undefined
let source: AudioBufferSourceNode | undefined
let loading: Promise<void> | undefined
let resting = 0

const fade = (to: number, seconds: number) => {
  if (!ctx || !out) return
  out.gain.cancelScheduledValues(ctx.currentTime)
  out.gain.setTargetAtTime(to, ctx.currentTime, seconds)
}

async function load(c: AudioContext) {
  const buffer = await renderTune()
  out = new GainNode(c, { gain: 0 })
  out.connect(c.destination)
  source = new AudioBufferSourceNode(c, { buffer, loop: true })
  // The slow drift of an old tape.
  const drift = new OscillatorNode(c, { frequency: 0.35 }), depth = new GainNode(c, { gain: 0.0018 })
  drift.connect(depth).connect(source.playbackRate)
  source.connect(out)
  drift.start()
  source.start()
}

/** Must be called from a click or key press the first time. */
export async function playMusic() {
  on = true
  clearTimeout(resting)
  useMusic.setState({ playing: true })
  try {
    ctx ??= new AudioContext()
    void ctx.resume().catch(() => {})
    await (loading ??= load(ctx))
    if (on) fade(VOLUME, 0.6)
  } catch (e) {
    console.warn('Music could not start', e)
    loading = undefined
    on = false
    useMusic.setState({ playing: false })
  }
}

export function stopMusic() {
  on = false
  useMusic.setState({ playing: false })
  fade(0, 0.08)
  clearTimeout(resting)
  resting = window.setTimeout(() => { if (!on) void ctx?.suspend() }, 600)
}

export function toggleMusic() {
  if (useMusic.getState().playing) stopMusic()
  else void playMusic()
  remember(on)
}

export function startMusic() {
  const wake = (e: Event) => {
    // The music button decides for itself.
    if (!on || (e.target as Element | null)?.closest?.('.music-btn')) return
    if (ctx?.state !== 'running') void playMusic()
  }
  const seen = () => {
    if (!ctx || !on) return
    void (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {})
  }
  addEventListener('pointerup', wake, true)
  addEventListener('keydown', wake, true)
  document.addEventListener('visibilitychange', seen)
  return () => { removeEventListener('pointerup', wake, true); removeEventListener('keydown', wake, true); document.removeEventListener('visibilitychange', seen) }
}
