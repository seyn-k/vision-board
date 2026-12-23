import { FileText, ArrowRight, Check, Plus, Trash2, WandSparkles } from 'lucide-react'
import { motion, type Variants } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { STARTERS, makePhoto, makeSticker } from '../data/boards'
import { dressDoc, dressEl } from '../data/dress'
import { IDEAS, MOST_CARDS, buildSmart, suggest, titled, type IdeaKey, type Lean } from '../data/smart'
import { GROUPS, TEMPLATES, retitle } from '../data/templates'
import { requestSync, useAccount } from '../cloud/account'
import { local } from '../lib/db'
import { uid } from '../lib/random'
import { openNew, openSample, openSaved } from '../state/autosave'
import { useTheme } from '../state/theme'
import { useUi } from '../state/uiStore'
import type { BoardDoc, BoardEl, BoardRecord } from '../types'
import { AccountButton, CopyOffer, LookButton } from './AccountDialogs'
import { AmbientLayer } from './AmbientLayer'
import { Dialog, Field, IconButton } from './controls'
import { MusicButton } from './MusicButton'
import { ElementView, StaticBoard } from './ElementView'

const rise: Variants = { off: { opacity: 0, y: 40 }, on: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 110, damping: 18 } } }

/** Scales a miniature to whatever width its container has. */
function Miniature({ doc }: { doc: BoardDoc }) {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(0)
  // Drawn once it comes near the screen, so a long list of pages opens quickly.
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(ref.current!)
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setSeen(true); io.disconnect() } }, { rootMargin: '300px' })
    io.observe(ref.current!)
    return () => { ro.disconnect(); io.disconnect() }
  }, [])
  return <div ref={ref} aria-hidden style={{ aspectRatio: `${doc.size.w} / ${doc.size.h}` }}>{seen && w > 0 && <StaticBoard doc={doc} scale={w / doc.size.w} />}</div>
}

const Loose = ({ el, className }: { el: BoardEl; className: string }) => <motion.div variants={rise} aria-hidden className={`loose ${className}`}><div style={{ width: el.w, height: el.h, rotate: `${el.rot}deg`, position: 'relative' }}><ElementView el={el} /></div></motion.div>

const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  if (m < 1440) return `${Math.round(m / 60)} h ago`
  return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })
}

function NewBoard({ onClose }: { onClose: () => void }) {
  const [chosen, setChosen] = useState<string | null>(null)
  const [group, setGroup] = useState<(typeof GROUPS)[number]['key']>('all')
  const [name, setName] = useState('')
  const [swaps, setSwaps] = useState<Partial<Record<IdeaKey, boolean>>>({})
  const theme = useTheme((s) => s.theme)
  const docs = useMemo(() => Object.fromEntries(TEMPLATES.map((t) => [t.key, dressDoc(t.build(), theme)])) as Record<string, BoardDoc>, [theme])
  const [lean, setLean] = useState<Lean>()
  const typed = name.trim()
  const idea = useMemo(() => suggest(typed, new Date(), lean), [typed, lean])
  const offered = [...idea.picks, ...idea.more]
  const cards = offered.filter((k) => swaps[k] ?? idea.picks.includes(k)).slice(0, MOST_CARDS)
  // Rebuilt only when the cards change, so the paper does not flicker with every letter typed.
  const base = useMemo(() => dressDoc(buildSmart(idea, cards), theme), [theme, cards.join(), idea.year, idea.subtitle]) // eslint-disable-line react-hooks/exhaustive-deps
  const smartDoc = useMemo(() => titled(base, typed || 'My Vision Board'), [base, typed])
  // A title we understand selects its own cards, until the person chooses a page themself.
  const pick = chosen === 'smart' && !typed ? 'starter' : chosen ?? (idea.about.length ? 'smart' : 'starter')
  const go = () => {
    if (pick === 'smart') return void openNew(uid(), smartDoc)
    const doc = docs[pick]
    void openNew(uid(), typed ? retitle(doc, typed) : doc)
  }
  return (
    <Dialog title="Start a new board" onClose={onClose} wide>
      <form onSubmit={(e) => { e.preventDefault(); go() }}>
        <Field label="What is it for?"><input type="text" data-autofocus className="text-input" aria-label="Board name" placeholder="My 2027 resolution" value={name} maxLength={60} onChange={(e) => { setName(e.target.value); setLean(undefined) }} /></Field>
        <section className="smart" data-on={pick === 'smart' || undefined} aria-label="Made for your title">
          {typed ? <>
            <button type="button" className="starter" aria-pressed={pick === 'smart'} onClick={() => setChosen('smart')}><Miniature doc={smartDoc} /><b><WandSparkles size={17} /> Made for your title</b></button>
            <div>
              <p aria-live="polite">{idea.note && `${idea.note} `}{idea.about.length ? <>Cards picked for <b>{new Intl.ListFormat('en').format(idea.about)}</b>.</> : 'We could not tell what this title is about, so here is a set that suits most boards.'} Tap to add or remove.</p>
              {idea.canTurn && <button type="button" className="smart-turn" onClick={() => { setLean(idea.looksBack ? 'ahead' : 'back'); setSwaps({}); setChosen('smart') }}>{idea.looksBack ? 'Plan ahead instead' : 'Look back instead'}</button>}
              <div className="chips" role="group" aria-label="Cards on this page">
                {offered.map((k) => { const on = cards.includes(k); return <button key={k} type="button" className="chip" aria-pressed={on} disabled={!on && cards.length >= MOST_CARDS} onClick={() => { setSwaps({ ...swaps, [k]: !on }); setChosen('smart') }}>{on ? <Check size={14} /> : <Plus size={14} />} {IDEAS[k].label}</button> })}
              </div>
            </div>
          </> : <p><WandSparkles size={18} /> Type a title, such as “My 2027 resolution”, and we will pick the cards for you.</p>}
        </section>
        <p className="smart-or">or start from one of these</p>
        <div className="chips" role="group" aria-label="Kind of page">{GROUPS.map((g) => <button key={g.key} type="button" className="chip" aria-pressed={group === g.key} onClick={() => setGroup(g.key)}>{g.label}</button>)}</div>
        <div className="starter-grid" role="group" aria-label="Starting page">
          {TEMPLATES.filter((t) => group === 'all' || t.group === group).map((t) => <button key={t.key} type="button" className="starter" aria-pressed={pick === t.key} onClick={() => setChosen(t.key)}><Miniature doc={docs[t.key]} /><b>{t.label}</b><span>{t.note}</span></button>)}
        </div>
        <div className="btn-row dialog-foot"><p className="note">Selected: <b>{pick === 'smart' ? 'Made for your title' : TEMPLATES.find((t) => t.key === pick)!.label}</b></p><button type="submit" className="btn btn-primary btn-big">Open the scrapbook <ArrowRight size={18} /></button></div>
      </form>
    </Dialog>
  )
}

/** The resume builder is its own site, one folder over on the same address. */
const RESUME_BUILDER = import.meta.env.DEV ? 'http://localhost:5200/' : '../resume-builder/'

export function WelcomeScreen() {
  const [boards, setBoards] = useState<BoardRecord[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [making, setMaking] = useState(false)
  const [doomed, setDoomed] = useState<BoardRecord | null>(null)
  const theme = useTheme((s) => s.theme)
  const demo = useMemo(() => dressDoc(STARTERS.sample.build(), theme), [theme])
  const loose = useMemo(() => [
    makePhoto({ w: 190, h: 236, rot: -9, src: { kind: 'asset', url: '/samples/mountain-lake.jpg', w: 800, h: 1000 } }),
    makePhoto({ w: 214, h: 204, rot: 7, frame: 'polaroid', caption: 'just drive', src: { kind: 'asset', url: '/samples/road-trip.jpg', w: 1000, h: 800 } }),
    makeSticker('lavender', { rot: 18, w: 104, h: 218 }),
  ].map((e) => dressEl(e as BoardEl, theme, { dark: true, swap: true })), [theme])
  const user = useAccount((s) => s.user)
  const version = useAccount((s) => s.version)
  const refresh = () => local().listBoards().then(setBoards, () => setFailed(true))
  useEffect(() => { void refresh() }, [version])
  const open = async (id: string) => {
    try { if (!(await openSaved(id))) throw new Error() } catch { useUi.getState().toast('That board could not be opened.', 'error'); void refresh() }
  }
  const remove = async () => {
    try { await local().deleteBoard(doomed!.id); requestSync(0); useUi.getState().toast('Board deleted') } catch { useUi.getState().toast('That board could not be deleted.', 'error') }
    setDoomed(null)
    void refresh()
  }
  return (
    <div className="welcome">
      <AmbientLayer on />
      <div className="account-corner"><MusicButton className="btn" /><LookButton /><AccountButton /></div>
      <a className="btn resume-link" href={RESUME_BUILDER}><FileText size={18} /> Want to make a resume?</a>
      <motion.main initial="off" animate="on" transition={{ staggerChildren: 0.12, delayChildren: 0.1 }}>
        <section className="hero">
          <div className="hero-words">
            <motion.h1 variants={rise}>The life you want, <em>pasted in.</em></motion.h1>
            <motion.p variants={rise}>Gather your photographs, write your goals on little pieces of paper, and tape them all to one page you will want to look at every day.</motion.p>
            <motion.div variants={rise} className="btn-row"><button type="button" className="btn btn-primary btn-big" onClick={() => setMaking(true)}><Plus size={19} /> Create a new board</button>
              {boards?.[0] ? <button type="button" className="btn btn-big" onClick={() => void open(boards[0].id)}>Continue “{boards[0].doc.name || 'Untitled'}”</button> : <button type="button" className="btn btn-big" onClick={() => openSample(uid(), dressDoc(STARTERS.sample.build(), theme))}>Try the sample</button>}</motion.div>
            <motion.p variants={rise} className="hero-note">{user ? 'Your boards save to your account, so you can open them on any device.' : 'Works without an account: boards stay in this browser. Sign in to open them on any device.'}</motion.p>
          </div>
          <div className="hero-board">
            <motion.div variants={rise} className="hero-page"><Miniature doc={demo} /></motion.div>
            <Loose el={loose[0]} className="loose-a" /><Loose el={loose[1]} className="loose-b" /><Loose el={loose[2]} className="loose-c" />
          </div>
        </section>
        {failed && <p className="note">This browser is blocking local storage, so boards cannot be saved here. Private windows often do this.</p>}
        <CopyOffer />
        {!!boards?.length && <motion.section variants={rise} className="shelf"><h2>Your boards</h2><ul>
          {boards.map((b) => <li key={b.id}><button type="button" className="shelf-page" aria-label={`Open ${b.doc.name || 'Untitled'}`} onClick={() => void open(b.id)}><Miniature doc={b.doc} /></button>
            <div><b>{b.doc.name || 'Untitled'}</b><span>{ago(b.updatedAt)}</span></div><IconButton label={`Delete ${b.doc.name || 'Untitled'}`} danger onClick={() => setDoomed(b)}><Trash2 /></IconButton></li>)}
        </ul></motion.section>}
      </motion.main>
      {making && <NewBoard onClose={() => setMaking(false)} />}
      {doomed && <Dialog title={`Delete “${doomed.doc.name || 'Untitled'}”?`} onClose={() => setDoomed(null)}><p className="note">The board and its arrangement will be gone for good{user ? ', on all your devices' : ''}. Export a copy first if you may want it later.</p>
        <div className="btn-row end"><button type="button" className="btn" onClick={() => setDoomed(null)}>Keep it</button><button type="button" className="btn btn-danger" onClick={() => void remove()}><Trash2 size={17} /> Delete board</button></div></Dialog>}
    </div>
  )
}
