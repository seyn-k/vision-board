import { CircleUserRound, CloudUpload, LoaderCircle, LogOut, Palette, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { chooseLook, copyGuestBoards, deleteAccount, guestBoardsToCopy, signOut, syncNow, useAccount, type AccountDialog } from '../cloud/account'
import { supabase } from '../cloud/supabase'
import { setTheme, useTheme, type Theme } from '../state/theme'
import { useUi } from '../state/uiStore'
import { Dialog, Field } from './controls'

const go = (dialog: AccountDialog) => useAccount.setState({ dialog })
const home = () => location.origin + location.pathname

function explain(e: unknown) {
  const m = e instanceof Error ? e.message : ''
  if (/invalid login/i.test(m)) return 'That email and password do not match an account.'
  if (/not confirmed/i.test(m)) return 'Confirm your email first. Look for our message in your inbox or spam folder.'
  if (/not authorized/i.test(m)) return 'This site cannot send email to that address yet. Please tell the person who runs it.'
  if (/rate limit|too many|security purposes/i.test(m)) return 'Too many tries for now. Wait a while, then try again.'
  if (/already registered/i.test(m)) return 'That email already has an account. Sign in instead.'
  if (/different from the old/i.test(m)) return 'Choose a password you have not used here before.'
  if (/fetch|network/i.test(m)) return 'No connection to the account service. Check your internet and try again.'
  return m || 'That did not work. Please try again.'
}

/** Runs one request at a time and keeps its error next to the form. */
function useTask() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async (task: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    setError('')
    try { await task() } catch (e) { console.warn('Account request failed', e); setError(explain(e)) } finally { setBusy(false) }
  }
  return { busy, error, run }
}

const Submit = ({ busy, children }: { busy: boolean; children: ReactNode }) => <button type="submit" className="btn btn-primary btn-big" disabled={busy}>{busy && <LoaderCircle className="animate-spin" size={18} />}{children}</button>
const Problem = ({ text }: { text: string }) => (text ? <p className="form-error" role="alert">{text}</p> : null)

const MIN = 8
const TITLES = { signin: 'Sign in', signup: 'Create your account', forgot: 'Reset your password', newpass: 'Choose a new password' }

const WHO = [['male', 'Male', 'bold'], ['female', 'Female', 'soft'], ['skip', 'Rather not say', null]] as const

function AuthForm({ mode }: { mode: keyof typeof TITLES }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [sent, setSent] = useState('')
  const [who, setWho] = useState('')
  // Picking an answer shows its look straight away; leaving without an account puts the old one back.
  const look = useRef({ before: useTheme.getState().theme, trying: false })
  useEffect(() => { const l = look.current; return () => { if (l.trying) setTheme(l.before) } }, [])
  const pickWho = (key: string, theme: Theme | null) => { setWho(key); look.current.trying = true; setTheme(theme ?? look.current.before) }
  const { busy, error, run } = useTask()
  const fresh = mode === 'signup' || mode === 'newpass'

  const submit = (e: FormEvent) => {
    e.preventDefault()
    void run(async () => {
      const auth = supabase!.auth
      if (mode === 'forgot') {
        const r = await auth.resetPasswordForEmail(email.trim(), { redirectTo: home() })
        if (r.error) throw r.error
        return setSent(`If ${email.trim()} has an account, a reset link is on its way. Open it in this browser.`)
      }
      if (mode === 'signup') {
        const r = await auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: home(), data: { theme: useTheme.getState().theme } } })
        if (r.error) throw r.error
        look.current.trying = false
        if (!r.data.session) return setSent(`We sent a link to ${email.trim()}. Open it to finish. If you already have an account, no message will come: sign in instead.`)
      } else {
        const r = mode === 'signin' ? await auth.signInWithPassword({ email: email.trim(), password }) : await auth.updateUser({ password })
        if (r.error) throw r.error
      }
      go(null)
      useUi.getState().toast(mode === 'newpass' ? 'Password changed' : 'You are signed in')
    })
  }

  return (
    <Dialog title={sent ? 'Check your email' : TITLES[mode]} onClose={() => go(null)}>
      {sent ? <><p>{sent}</p><div className="btn-row end"><button type="button" className="btn" onClick={() => { setSent(''); go('signin') }}>Back to sign in</button></div></> : <form onSubmit={submit}>
        {mode !== 'newpass' && <Field label="Email"><input type="email" required data-autofocus className="text-input" aria-label="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>}
        {mode !== 'forgot' && <Field label={fresh ? 'New password' : 'Password'} hint={fresh ? `At least ${MIN} characters` : undefined}><input type="password" required data-autofocus={mode === 'newpass' || undefined} minLength={fresh ? MIN : undefined} className="text-input" aria-label="Password" autoComplete={fresh ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>}
        {mode === 'signup' && <fieldset className="who"><legend className="field-label">Are you male or female?</legend>
          <div className="chips">{WHO.map(([key, label, theme]) => <label key={key} className="chip" data-on={who === key || undefined}><input type="radio" name="who" required checked={who === key} onChange={() => pickWho(key, theme)} />{label}</label>)}</div>
          <p className="note">This only sets the look of the site. We save the look, not your answer, and you can change it at any time.</p></fieldset>}
        {mode === 'signup' && <p className="note">Your boards and photos are stored online with Supabase. Other users cannot see them, but the person who runs this site technically could. You can delete your account and everything in it at any time.</p>}
        <Problem text={error} />
        <div className="btn-row end"><Submit busy={busy}>{{ signin: 'Sign in', signup: 'Create account', forgot: 'Send reset link', newpass: 'Save password' }[mode]}</Submit></div>
        {mode !== 'newpass' && <div className="btn-row tight">
          {mode !== 'signup' && <button type="button" className="btn btn-quiet" onClick={() => go('signup')}>Create an account</button>}
          {mode !== 'signin' && <button type="button" className="btn btn-quiet" onClick={() => go('signin')}>I have an account</button>}
          {mode === 'signin' && <button type="button" className="btn btn-quiet" onClick={() => go('forgot')}>Forgot password?</button>}
        </div>}
      </form>}
    </Dialog>
  )
}

function LookChoice() {
  const theme = useTheme((s) => s.theme)
  return <div role="group" aria-label="Look"><p className="field-label">Look</p><div className="chips">{([['bold', 'Bold'], ['soft', 'Soft']] as const).map(([k, label]) => <button key={k} type="button" className="chip" aria-pressed={theme === k} onClick={() => void chooseLook(k)}>{label}</button>)}</div></div>
}

/** On the welcome screen, so people without an account can choose too. */
export function LookButton() {
  const next = useTheme((s) => s.theme) === 'bold' ? 'soft' : 'bold'
  const label = `Switch to the ${next} look`
  return <button type="button" className="btn look-btn" title={label} aria-label={label} onClick={() => void chooseLook(next)}><Palette size={18} /><span>{next === 'bold' ? 'Bold look' : 'Soft look'}</span></button>
}

function AccountPanel() {
  const user = useAccount((s) => s.user)
  const sync = useAccount((s) => s.sync)
  const [erasing, setErasing] = useState(false)
  const [typed, setTyped] = useState('')
  const { busy, error, run } = useTask()
  if (!user) return null
  if (erasing) return (
    <Dialog title="Delete your account?" onClose={() => setErasing(false)}>
      <form onSubmit={(e) => { e.preventDefault(); void run(deleteAccount) }}>
        <p className="note">Every board and photo saved to {user.email} will be erased, online and in this browser. This cannot be undone.</p>
        <Field label="Type DELETE to confirm"><input type="text" data-autofocus className="text-input" aria-label="Type DELETE to confirm" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} /></Field>
        <Problem text={error} />
        <div className="btn-row end"><button type="button" className="btn" onClick={() => setErasing(false)}>Keep my account</button><button type="submit" className="btn btn-danger" disabled={busy || typed.trim() !== 'DELETE'}><Trash2 size={17} /> Delete everything</button></div>
      </form>
    </Dialog>
  )
  const state = { idle: 'Getting ready', syncing: 'Saving to your account', synced: 'Everything is saved to your account', offline: 'You are offline. Changes stay in this browser and upload later.', error: 'Your account could not be reached. Changes stay in this browser, and we keep trying.' }[sync]
  return (
    <Dialog title="Your account" onClose={() => go(null)}>
      <p style={{ overflowWrap: 'anywhere' }}><b>{user.email}</b><br />{state}</p>
      <LookChoice />
      <Problem text={error} />
      <div className="btn-row">
        <button type="button" className="btn" disabled={busy || sync === 'syncing'} onClick={() => void syncNow()}><CloudUpload size={17} /> Save now</button>
        <button type="button" className="btn" disabled={busy} onClick={() => void run(signOut)}>{busy ? <LoaderCircle className="animate-spin" size={17} /> : <LogOut size={17} />} Sign out</button>
      </div>
      <p className="note">Signing out removes your boards from this browser once they are safe in your account.</p>
      <div className="btn-row"><button type="button" className="btn btn-danger" disabled={busy} onClick={() => setErasing(true)}><Trash2 size={17} /> Delete my account</button></div>
    </Dialog>
  )
}

export function AccountDialogs() {
  const dialog = useAccount((s) => s.dialog)
  if (!dialog || !supabase) return null
  return dialog === 'account' ? <AccountPanel /> : <AuthForm key={dialog} mode={dialog} />
}

export function AccountButton({ compact }: { compact?: boolean }) {
  const user = useAccount((s) => s.user)
  if (!supabase) return null
  const label = user ? `Your account, ${user.email}` : 'Sign in'
  const open = () => go(user ? 'account' : 'signin')
  if (compact) return <button type="button" className="icon-btn" title={label} aria-label={label} onClick={open}><CircleUserRound /></button>
  return <button type="button" className="btn" aria-label={label} onClick={open}><CircleUserRound size={18} /><span className="account-name">{user ? user.email : 'Sign in'}</span></button>
}

/** After signing in, offers to bring along boards made before. */
export function CopyOffer() {
  const user = useAccount((s) => s.user)
  const version = useAccount((s) => s.version)
  const [count, setCount] = useState(0)
  const [hidden, setHidden] = useState(false)
  const { busy, error, run } = useTask()
  useEffect(() => { void guestBoardsToCopy().then((b) => setCount(b.length), () => setCount(0)) }, [user, version])
  if (!user || !count || hidden) return null
  const what = count === 1 ? '1 board' : `${count} boards`
  return (
    <div className="copy-offer"><div><b>This browser has {what} made without an account.</b><br />Copy {count === 1 ? 'it' : 'them'} to your account? Only do this if {count === 1 ? 'it is' : 'they are'} yours. The originals stay here.<Problem text={error} /></div>
      <div className="btn-row"><button type="button" className="btn" onClick={() => setHidden(true)}>Not now</button><button type="button" className="btn btn-primary" disabled={busy} onClick={() => void run(async () => { useUi.getState().toast(`${await copyGuestBoards() === 1 ? 'Board' : 'Boards'} copied to your account`) })}>Copy {what}</button></div></div>
  )
}
