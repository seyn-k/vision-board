import { BARS, LENGTH, compose, seeded, type Note } from './tune'

const RATE = 32000
const TAIL = 3
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

/** One bar with its ringing tail. Times in the notes are counted from the start of the bar. */
function renderBar(notes: Note[], seed: number): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.ceil((LENGTH / BARS + TAIL) * RATE), RATE)
  const rnd = seeded(seed)
  const hiss = ctx.createBuffer(1, RATE, RATE)
  hiss.getChannelData(0).forEach((_, i, a) => { a[i] = rnd() * 2 - 1 })

  const filter = (type: BiquadFilterType, frequency: number, to: AudioNode, q = 0.7) => {
    const f = new BiquadFilterNode(ctx, { type, frequency, Q: q })
    f.connect(to)
    return f
  }
  const warm = filter('lowpass', 5200, filter('highpass', 38, ctx.destination), 0.4)
  // One filter per instrument, not per note: that is most of the work saved.
  const keysBus = filter('lowpass', 2300, warm), bassBus = filter('lowpass', 420, warm), snareBus = filter('bandpass', 1700, warm, 0.6), hatBus = filter('highpass', 5000, warm)
  // A short dark echo behind the bells.
  const bells = new GainNode(ctx, { gain: 1 })
  const echo = new DelayNode(ctx, { delayTime: 0.42 }), again = new GainNode(ctx, { gain: 0.3 })
  bells.connect(warm)
  bells.connect(echo).connect(filter('lowpass', 1500, again))
  again.connect(echo)
  again.connect(warm)

  const shape = (n: Note, to: AudioNode, peak: number, attack: number, fade: number) => {
    const g = new GainNode(ctx, { gain: 0 })
    g.gain.setValueAtTime(0, n.at)
    g.gain.linearRampToValueAtTime(peak * n.level, n.at + attack)
    g.gain.setTargetAtTime(0, n.at + attack, fade)
    g.connect(to)
    return g
  }
  const tone = (type: OscillatorType, f: number, n: Note, seconds: number, to: AudioNode) => {
    const o = new OscillatorNode(ctx, { type, frequency: f })
    o.connect(to)
    o.start(n.at)
    o.stop(n.at + seconds)
    return o
  }
  const noise = (n: Note, seconds: number, to: AudioNode) => {
    const s = new AudioBufferSourceNode(ctx, { buffer: hiss })
    s.connect(to)
    s.start(n.at, rnd() * 0.6, seconds)
  }

  for (const n of notes) {
    if (n.voice === 'keys') {
      // An electric piano: one sine gently bending another, brightest at the start of the note.
      const pan = new StereoPannerNode(ctx, { pan: (n.midi - 61) / 22 })
      pan.connect(keysBus)
      const f = hz(n.midi), end = n.length + 1.4
      const carrier = tone('sine', f, n, end, shape(n, pan, 0.25, 0.012, n.length * 0.55))
      tone('sine', f, n, end, shape({ ...n, level: 1 }, carrier.frequency as unknown as AudioNode, f * 1.1, 0.004, 0.22))
    } else if (n.voice === 'bass') {
      const g = shape(n, bassBus, 0.17, 0.02, n.length * 0.45)
      tone('sine', hz(n.midi), n, n.length + 1, g)
      tone('triangle', hz(n.midi + 12), n, n.length + 1, new GainNode(ctx, { gain: 0.35 })).connect(g)
    } else if (n.voice === 'bell') {
      const g = shape(n, bells, 0.2, 0.018, n.length * 0.5)
      tone('triangle', hz(n.midi), n, n.length + 1.4, g)
    } else if (n.voice === 'kick') {
      const o = tone('sine', 110, n, 0.45, shape(n, warm, 0.36, 0.004, 0.08))
      o.frequency.setValueAtTime(110, n.at)
      o.frequency.exponentialRampToValueAtTime(46, n.at + 0.11)
    } else if (n.voice === 'snare') {
      noise(n, 0.3, shape(n, snareBus, 0.42, 0.003, 0.055))
      tone('triangle', 185, n, 0.2, shape(n, warm, 0.12, 0.002, 0.04))
    } else noise(n, 0.12, shape(n, hatBus, 0.3, 0.002, 0.022))
  }

  return ctx.startRendering()
}

/**
 * Draws the whole tune once into memory. Playing it back then costs almost nothing, so dragging stays smooth.
 * Bars are drawn one by one, since every note in a drawing slows down all of it.
 */
export async function renderTune(): Promise<AudioBuffer> {
  const loop = new AudioBuffer({ numberOfChannels: 2, length: Math.round(LENGTH * RATE), sampleRate: RATE })
  const bar = LENGTH / BARS
  const notes = compose()
  for (let b = 0; b < BARS; b++) {
    const drawn = await renderBar(notes.filter((n) => Math.floor(n.at / bar) === b).map((n) => ({ ...n, at: n.at - b * bar })), 74 + b)
    const start = Math.round(b * bar * RATE)
    for (let c = 0; c < 2; c++) {
      const from = drawn.getChannelData(c), to = loop.getChannelData(c)
      // The last bar rings on over the first, so the join cannot be heard.
      for (let i = 0; i < from.length; i++) to[(start + i) % to.length] += from[i]
    }
  }
  for (let c = 0; c < 2; c++) {
    const to = loop.getChannelData(c)
    await new Promise((r) => setTimeout(r)) // Lets the page breathe between the two sides.
    // Record dust: a whisper of hiss, and a soft tick a few times a second.
    let tick = 0
    for (let i = 0; i < to.length; i++) {
      const r = Math.random()
      if (r > 0.9999) tick = (Math.random() - 0.5) * 0.09
      tick *= 0.86
      to[i] += (r - 0.5) * 0.0022 + tick
    }
  }
  return loop
}
