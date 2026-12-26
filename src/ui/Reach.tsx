import { useEffect, useRef, useState } from 'react'
import { Bus, Car, Check, ChevronDown, ChevronRight, Copy, Info, MapPin, Navigation, Plane, TrainFront } from 'lucide-react'
import reach from '../data/reach.json'
import { byId, type Place } from '../lib/geo'
import { nm, tr, type Lang } from '../lib/i18n'

const ADDRESS = 'Sandip University, Mahiravani, Trimbak Road, Nashik 422 213, Maharashtra'
const ICON: Record<string, typeof Bus> = { plane: Plane, train: TrainFront, bus: Bus }
/** Google Maps directions; without a start it uses where the phone is */
const maps = (p: Place, from?: string) => `https://www.google.com/maps/dir/?api=1${from ? `&origin=${encodeURIComponent(from)}` : ''}&destination=${p.lat},${p.lng}&travelmode=driving`

/** Pick where you come from; the journey opens right below it */
export default function Reach({ lang, show }: { lang: Lang; show: (p: Place) => void }) {
  const t = tr(lang), [open, set] = useState<string | null>(reach[0].id), [copied, setCopied] = useState(false), box = useRef<HTMLUListElement>(null), first = useRef(true)
  useEffect(() => { // keep the opened place on the screen once the others have closed
    if (first.current) { first.current = false; return } if (!open) return
    const id = setTimeout(() => { const e = box.current?.querySelector('.on'), page = e?.closest('.page'); if (e && page && e.getBoundingClientRect().top < page.getBoundingClientRect().top + 8) e.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }, 440)
    return () => clearTimeout(id) }, [open])
  useEffect(() => { if (!copied) return; const id = setTimeout(() => setCopied(false), 2200); return () => clearTimeout(id) }, [copied])
  return <>
    <h1>{t('reach_title')}</h1>
    <a className="meet" target="_blank" rel="noreferrer" href={maps(byId('university-gate')!)}><span><Navigation size={22} /></span><span><b>{t('from_here')}</b><small>{t('open_gmaps')}</small></span><ChevronRight size={18} /></a>
    <h2>{t('reach_sub')}</h2>
    <ul className="trips" ref={box}>{reach.map(r => { const I = ICON[r.icon], gate = byId(r.gate)!, on = open === r.id
      return <li key={r.id} className={on ? 'on' : ''}>
        <button className="from" aria-expanded={on} aria-controls={`way-${r.id}`} onClick={() => set(on ? null : r.id)}><i><I size={20} /></i><span><b>{nm(lang, r.name)}</b>{(r.km || r.min) && <small>{[r.km && t('km', r.km), r.min && t('drive', r.min)].filter(Boolean).join(' · ')}</small>}</span><ChevronDown size={20} /></button>
        <div className="fold" id={`way-${r.id}`} inert={!on}><div><div className="ride">
          <ol>
            {r.bus.length > 0 && <li><i><Bus size={17} /></i><div><b>{t('city_bus')}</b><p className="nos">{r.bus.map(b => <span key={b}>{b}</span>)}<small>{t('fare', r.fare!)}</small></p></div></li>}
            <li><i><Car size={17} /></i><div><b>{t('taxi')}</b></div></li>
            <li className="end"><i><MapPin size={17} /></i><button onClick={() => show(gate)}><img src={`${import.meta.env.BASE_URL}places/${gate.id}.webp`} alt="" loading="lazy" /><span><small>{t('get_down')}</small><b>{nm(lang, gate.name)}</b></span><ChevronRight size={18} /></button></li>
          </ol>
          <a className="btn primary full" target="_blank" rel="noreferrer" href={maps(gate, r.query)}><Navigation size={18} />{t('open_gmaps')}</a>
        </div></div></div>
      </li> })}</ul>
    <p className="fine"><Info size={16} />{t('bus_note')}</p>
    <h2>{t('address')}</h2>
    <div className="addr"><p>{ADDRESS}</p><button className="btn full" onClick={() => { navigator.clipboard?.writeText(ADDRESS).then(() => setCopied(true)).catch(() => {}) }}>{copied ? <Check size={18} /> : <Copy size={18} />}<span role="status">{t(copied ? 'copied' : 'copy')}</span></button></div>
  </>
}
