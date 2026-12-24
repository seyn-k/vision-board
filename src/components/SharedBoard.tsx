import { MotionConfig } from 'motion/react'
import { useEffect, useState } from 'react'
import { supabase } from '../cloud/supabase'
import { fontsReady } from '../lib/fonts'
import { Gone, retry } from '../lib/retry'
import { readShared } from '../lib/shared'
import { startMusic } from '../music/player'
import { useBoard } from '../state/boardStore'
import { showTheme } from '../state/theme'
import { useUi } from '../state/uiStore'
import { AmbientLayer } from './AmbientLayer'
import { ImageLightbox } from './ImageLightbox'
import { MusicButton } from './MusicButton'
import { VisionBoardCanvas } from './VisionBoardCanvas'

async function fetchShared(code: string) {
  if (!supabase) throw new Gone()
  const { data, error } = await supabase.rpc('shared_board', { p_token: code })
  if (error) throw error
  const got = readShared(data, (id) => supabase!.storage.from('shared').getPublicUrl(`${code}/${id}`).data.publicUrl)
  if (!got) throw new Gone()
  return got
}

/** What people see when they open a share link: one board, nothing to edit. It never touches boards stored here. */
export function SharedBoard({ code }: { code: string }) {
  const [state, setState] = useState<'loading' | 'ready' | 'gone' | 'failed'>('loading')
  const ambient = useBoard((s) => s.doc?.ambient ?? false), modal = useUi((s) => !!s.lightboxId)
  useEffect(startMusic, [])
  useEffect(() => {
    if (state !== 'loading') return
    let live = true
    const lettering = Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))])
    Promise.all([retry(() => fetchShared(code), [600, 2000], 15_000), lettering]).then(([got]) => {
      if (!live) return
      showTheme(got.theme)
      document.title = got.board.name || 'A vision board'
      useUi.getState().reset()
      useUi.getState().set({ presenting: true })
      useBoard.getState().open('shared', got.board, 0)
      setState('ready')
    }, (e) => { if (live) { console.warn('Shared board did not open', e); setState(e instanceof Gone ? 'gone' : 'failed') } })
    return () => { live = false }
  }, [state, code])
  const home = location.pathname

  if (state !== 'ready') return (
    <main className="shared-note" role="status">
      {state === 'loading' ? <p>Opening the board</p> : state === 'gone' ? <><h1>This link is not active</h1><p>The person who shared the board has turned the link off, or the address is incomplete. Ask them for a new one.</p><a className="btn" href={home}>Make your own vision board</a></>
        : <><h1>The board did not load</h1><p>Check your connection, then try again.</p><button type="button" className="btn btn-primary" onClick={() => setState('loading')}>Try again</button></>}
    </main>
  )
  return (
    <MotionConfig reducedMotion="user">
      <div className="studio" data-presenting>
        <div inert={modal} className="contents">
          <AmbientLayer on={ambient} />
          <VisionBoardCanvas />
          <MusicButton className="round-btn present-music shared-music" />
        </div>
        <ImageLightbox />
      </div>
    </MotionConfig>
  )
}
