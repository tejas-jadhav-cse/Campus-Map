import { useEffect, useRef } from 'react'
import { ExternalLink, X } from 'lucide-react'
import board from '../data/billboard.json'

/** The billboard's ad in full size, after a tap on the board */
export default function Ad({ i, open, close, onClose }: { i: number; open: string; close: string; onClose: () => void }) {
  const ad = board.ads[i], x = useRef<HTMLButtonElement>(null)
  useEffect(() => { const from = document.activeElement as HTMLElement | null, key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; x.current?.focus({ preventScroll: true }); addEventListener('keydown', key); return () => { removeEventListener('keydown', key); from?.focus({ preventScroll: true }) } }, [])
  return <div className="ad" role="dialog" aria-modal="true" aria-label={ad.text} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    <button ref={x} className="round" onClick={onClose} aria-label={close}><X size={22} /></button>
    <img src={import.meta.env.BASE_URL + ad.image} alt={ad.text} />
    {ad.link && <a className="btn primary" href={ad.link} target="_blank" rel="noreferrer"><ExternalLink size={18} />{open}</a>}
  </div>
}
