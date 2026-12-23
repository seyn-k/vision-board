import { X } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState, type ReactNode } from 'react'
import { useUi } from '../state/uiStore'
import { IconButton } from './controls'

export function useSmallScreen() {
  const [small, set] = useState(() => matchMedia('(max-width: 767px)').matches)
  useEffect(() => {
    const m = matchMedia('(max-width: 767px)')
    const on = () => set(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return small
}

/** Side sheet on wide screens, bottom sheet on phones. */
export function PanelShell({ title, children }: { title: string; children: ReactNode }) {
  const small = useSmallScreen()
  const away = small ? { y: '105%' } : { x: 400, rotate: 2 }
  return (
    <motion.aside className="panel" aria-label={title} initial={away} animate={{ x: 0, y: 0, rotate: 0 }} exit={{ ...away, transition: { duration: 0.22, ease: 'easeIn' } }} transition={{ type: 'spring', stiffness: 280, damping: 30 }}>
      <header className="panel-head"><h2>{title}</h2><IconButton label="Close panel" onClick={() => useUi.getState().set({ panel: null })}><X /></IconButton></header>
      <div className="panel-body">{children}</div>
    </motion.aside>
  )
}
