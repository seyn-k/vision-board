import { Volume2, VolumeX } from 'lucide-react'
import { toggleMusic, useMusic } from '../music/player'

export function MusicButton({ className }: { className: string }) {
  const playing = useMusic((s) => s.playing)
  const label = playing ? 'Mute music' : 'Play music'
  return <button type="button" className={`${className} music-btn`} aria-label={label} title={label} onClick={toggleMusic}>{playing ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>
}
