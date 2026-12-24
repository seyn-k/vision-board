import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { startAccount, tidyOnline } from './cloud/account'
import { AccountDialogs } from './components/AccountDialogs'
import { SharedBoard } from './components/SharedBoard'
import { VisionBoard } from './components/VisionBoard'
import { WelcomeScreen } from './components/WelcomeScreen'
import { local } from './lib/db'
import { fontsReady } from './lib/fonts'
import { shareCode } from './lib/shared'
import { startMusic } from './music/player'
import { applyRescue, lastOpenId, openSaved, startAutosave } from './state/autosave'
import { useBoard } from './state/boardStore'
import { useUi } from './state/uiStore'

function Toasts() {
  const toasts = useUi((s) => s.toasts)
  return (
    <div className="toasts" role="status" aria-live="polite"><AnimatePresence>
      {toasts.map((t) => <motion.button layout key={t.id} type="button" className="toast" data-tone={t.tone} title="Dismiss" initial={{ opacity: 0, y: -20, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: -0.6 }} exit={{ opacity: 0, y: -14 }} onClick={() => useUi.getState().dismiss(t.id)}>{t.text}</motion.button>)}
    </AnimatePresence></div>
  )
}

const code = shareCode(location.hash)
// A share link opened in a tab that already shows the app, or the other way round, starts afresh.
addEventListener('hashchange', () => shareCode(location.hash) !== code && location.reload())

export const App = () => (code ? <SharedBoard code={code} /> : <Studio />)

function Studio() {
  useEffect(startMusic, [])
  const open = useBoard((s) => !!s.doc)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    // A refresh returns to the open board; a new visit starts at the welcome screen.
    const id = lastOpenId()
    const board = startAccount().then(applyRescue).then(() => (id ? openSaved(id) : false)).catch((e) => console.error('Could not reopen the board', e))
    // Waits briefly for the lettering, so handwriting does not swap in after the entrance animation.
    const lettering = Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))])
    void Promise.all([board, lettering]).then(() => {
      setReady(true)
      Promise.all([local().sweepImages(), tidyOnline()]).catch((e) => console.warn('Photo clean-up skipped', e))
    })
    return startAutosave()
  }, [])
  if (!ready) return null
  return <MotionConfig reducedMotion="user">{open ? <VisionBoard /> : <WelcomeScreen />}<AccountDialogs /><Toasts /></MotionConfig>
}
