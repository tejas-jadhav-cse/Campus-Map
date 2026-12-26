import { useMemo, useRef, useState, type CSSProperties } from 'react'
import { ChevronRight, Clock3 } from 'lucide-react'
import eventsRaw from '../data/events.json'
import app from '../data/app.json'
import { byId, type Place } from '../lib/geo'
import { nm, tr, type Lang } from '../lib/i18n'

type Ev = { id: string; day: number; time: string | null; venue: string; note?: string; name: string[] }
const events = eventsRaw as Ev[], DAYS = [...new Set(events.map(e => e.day))].sort((a, b) => a - b), LONG = 120 // minutes an event counts as "now"
// browsers without Maithili or Konkani dates use the nearest language they know
const LOCALE: Record<Lang, string[]> = { en: ['en-IN'], hi: ['hi-IN'], mr: ['mr-IN'], mai: ['mai-IN', 'hi-IN'], kn: ['kn-IN'], kok: ['kok-IN', 'mr-IN'] }
export const dateText = (lang: Lang, iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE[lang].map(l => l + '-u-nu-latn'), { timeZone: 'UTC', ...o }).format(new Date(iso + 'T00:00:00Z'))
const iso = (d: number) => `${app.event.start.slice(0, 8)}${String(d).padStart(2, '0')}`
const mins = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3)

/** The festival by day and start time. The number of each event is the number of its venue on the map. */
export default function Schedule({ lang, now, show }: { lang: Lang; now: { date: string; mins: number }; show: (p: Place) => void }) {
  const t = tr(lang), [at, setAt] = useState(() => Math.max(0, DAYS.findIndex(d => iso(d) === now.date))), dir = useRef(1), from = useRef<[number, number] | null>(null)
  const day = DAYS[at], list = events.filter(e => e.day === day)
  const slots = useMemo(() => { const out: { time: string | null; list: Ev[] }[] = []; for (const e of list) { const s = out.find(x => x.time === e.time); s ? s.list.push(e) : out.push({ time: e.time, list: [e] }) } return out }, [day])
  const go = (i: number) => { if (i === at || i < 0 || i >= DAYS.length) return; dir.current = i > at ? 1 : -1; setAt(i) }
  return <section className="sched">
    <div className="days" role="group" aria-label={t('schedule')} style={{ '--i': at, '--n': DAYS.length } as CSSProperties}>{DAYS.map((d, i) => <button key={d} aria-pressed={i === at} aria-label={dateText(lang, iso(d), { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => go(i)}><small>{dateText(lang, iso(d), { weekday: 'short' })}</small><b>{d}</b></button>)}</div>
    <div className="day" key={day} style={{ '--from': dir.current * 28 + 'px' } as CSSProperties}
      onTouchStart={e => { from.current = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null }}
      onTouchEnd={e => { const f = from.current; if (!f) return; const dx = e.changedTouches[0].clientX - f[0], dy = e.changedTouches[0].clientY - f[1]; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 2) go(at + (dx < 0 ? 1 : -1)) }}>
      <header><h2>{t('day', at + 1)}</h2><p>{dateText(lang, iso(day), { weekday: 'long', day: 'numeric', month: 'long' })}</p><span>{list.length === 1 ? t('one_event') : t('n_events', list.length)}</span></header>
      <ol>{slots.map(({ time, list }) => {
        const m = time ? mins(time) : null, today = iso(day) === now.date, live = today && m != null && now.mins >= m && now.mins < m + LONG, past = iso(day) < now.date || (today && m != null && now.mins >= m + LONG)
        return <li key={time ?? 'soon'} className={live ? 'live' : past ? 'past' : ''}>
          <div className="when">{time ? <time dateTime={`${iso(day)}T${time}+05:30`}><b>{`${+time.slice(0, 2) % 12 || 12}:${time.slice(3)}`}</b> {+time.slice(0, 2) < 12 ? 'AM' : 'PM'}</time> : <span>{t('tba')}</span>}{live && <em>{t('now')}</em>}</div>
          <ul>{list.map(e => { const v = byId(e.venue)!; return <li key={e.id}><button onClick={() => show(v)}><i>{v.no}</i><span><b>{nm(lang, e.name)}</b>{e.note && <small>{e.note}</small>}<small>{nm(lang, v.name)}</small></span><ChevronRight size={18} /></button></li> })}</ul>
        </li> })}</ol>
    </div>
    <p className="fine"><Clock3 size={16} />{t('tentative')}</p>
  </section>
}
