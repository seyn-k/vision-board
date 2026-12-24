import { Check, Copy, ExternalLink, Link2, LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAccount } from '../cloud/account'
import { findShare, isBehind, linkOf, publish, unshare, type Share } from '../cloud/share'
import { useBoard } from '../state/boardStore'
import { useTheme } from '../state/theme'
import { useUi } from '../state/uiStore'
import { PanelShell } from './PanelShell'

export function SharePanel() {
  const user = useAccount((s) => s.user), boardId = useBoard((s) => s.boardId)!, doc = useBoard((s) => s.doc), theme = useTheme((s) => s.theme)
  const [share, setShare] = useState<Share | null>(), [busy, setBusy] = useState(false), [error, setError] = useState(''), [copied, setCopied] = useState(false), [ending, setEnding] = useState(false)

  const look = () => { setError(''); findShare(boardId).then(setShare, (e: Error) => setError(e.message)) }
  useEffect(() => { if (user) look() }, [user, boardId]) // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (task: () => Promise<Share | null>, done: string) => {
    setBusy(true); setError(''); setEnding(false)
    try { setShare(await task()); useUi.getState().toast(done) } catch (e) { setError((e as Error).message) } finally { setBusy(false) }
  }
  const copy = async (field: HTMLInputElement | null) => {
    try { await navigator.clipboard.writeText(linkOf(share!)); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { field?.select(); setError('Your browser blocked copying. The link is selected, so you can copy it yourself.') }
  }
  const spin = <LoaderCircle className="animate-spin" size={18} />
  const problem = error && <div className="form-error" role="alert">{error}</div>

  if (!user) return (
    <PanelShell title="Share a link">
      <p>Send someone a link that opens only this board, ready to look at. They do not need an account.</p>
      <p className="note">You need to be signed in, because the shared copy is kept in your account.</p>
      <div className="btn-row"><button type="button" className="btn btn-primary" onClick={() => useAccount.setState({ dialog: 'signin' })}>Sign in</button><button type="button" className="btn" onClick={() => useAccount.setState({ dialog: 'signup' })}>Create an account</button></div>
    </PanelShell>
  )
  if (share === undefined) return <PanelShell title="Share a link">{error ? <>{problem}<button type="button" className="btn" onClick={look}>Try again</button></> : <p className="note" role="status">Looking for a link</p>}</PanelShell>
  if (!share?.copy) return (
    <PanelShell title="Share a link">
      <p>Send someone a link that opens only this board, ready to look at. They cannot change it or see your other boards.</p>
      <p className="note">Anyone who has the link can open it, so share it only with people you trust. Photos open whole in the large view, including parts you cropped away.</p>
      {problem}
      <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void run(() => publish(user.id), 'Your link is ready')}>{busy ? <>{spin} Preparing the link</> : <><Link2 size={18} /> Create link</>}</button>
    </PanelShell>
  )
  const behind = !!doc && isBehind(share, { v: 1, theme, board: doc })
  return (
    <PanelShell title="Share a link">
      <label className="field"><span className="field-label">Link to this board</span><input id="share-link" className="share-link" readOnly value={linkOf(share)} onFocus={(e) => e.target.select()} /></label>
      <div className="btn-row">
        <button type="button" className="btn btn-primary" onClick={() => void copy(document.querySelector('#share-link'))}>{copied ? <><Check size={18} /> Copied</> : <><Copy size={18} /> Copy link</>}</button>
        <a className="btn" href={linkOf(share)} target="_blank" rel="noopener"><ExternalLink size={18} /> Open it</a>
      </div>
      {problem}
      {behind ? <>
        <p role="status">You changed this board after sharing it. The link still shows the earlier version.</p>
        <button type="button" className="btn" disabled={busy} onClick={() => void run(() => publish(user.id), 'The link shows your latest board')}>{busy ? <>{spin} Working</> : 'Update the link'}</button>
      </> : <p className="note" role="status">The link shows your latest board.</p>}
      <p className="note">Anyone who has the link can open it. They cannot change anything or see your other boards.</p>
      {ending ? <div className="form-error"><p className="mb-2">The link will stop working for everyone. A new link will have a different address.</p><div className="btn-row"><button type="button" className="btn btn-danger" disabled={busy} onClick={() => void run(async () => { await unshare(share); return null }, 'The link is turned off')}>Turn it off</button><button type="button" className="btn" onClick={() => setEnding(false)}>Keep it</button></div></div>
        : <button type="button" className="btn btn-danger self-start" disabled={busy} onClick={() => setEnding(true)}>Turn off the link</button>}
    </PanelShell>
  )
}
