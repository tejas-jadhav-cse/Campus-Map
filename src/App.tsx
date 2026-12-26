import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, memo, startTransition, type CSSProperties, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Award, Bed, Building2, Bus, CalendarDays, Car, ChevronDown, ChevronRight, Clock3, Download, Drama, DoorOpen, ExternalLink, Flag, Footprints, Library, LifeBuoy, LocateFixed, Map as MapIcon, MapPin, Maximize, Minus, Music, Navigation, Palette, PersonStanding, Phone, Plane, Plus, Search, Store, TrafficCone, TrainFront, Trophy, Utensils, WifiOff, X, Check, BookOpen, Info } from 'lucide-react'
import app from './data/app.json'
import eventsRaw from './data/events.json'
import faqs from './data/faq.json'
import help from './data/help.json'
import reach from './data/reach.json'
import { LANGS, nm, tr, type Key, type Lang } from './lib/i18n'
import { byId, CAMPUS, grid, metres, places, route, type Cat, type LL, type Place, type Route } from './lib/geo'
import { install, isIos, usePwa } from './lib/pwa'
import MapView, { type MapApi } from './ui/MapView'
import Intro from './ui/Intro'
import Chips from './ui/Chips'
import Sheet from './ui/Sheet'
import { useBack } from './lib/back'
import Credit from './ui/Credit'
import Ad from './ui/Ad'

type Ev = { id: string; art: string; day: number; time: string | null; venue: string; note?: string; name: string[] }
const events = eventsRaw as Ev[]
type Tab = 'map' | 'events' | 'reach' | 'help'
type Mode = 'event' | 'campus'
type Me = LL & { acc: number }
const CATS: Cat[] = ['building', 'venue', 'hostel', 'food', 'gate', 'landmark', 'sports', 'parking', 'shop', 'service', 'closed']
const ICON: Record<Cat, any> = { venue: CalendarDays, building: Building2, hostel: Bed, food: Utensils, gate: DoorOpen, parking: Car, sports: Trophy, landmark: Flag, shop: Store, service: LifeBuoy, closed: TrafficCone }
const ART: Record<string, any> = { music: Music, dance: PersonStanding, theatre: Drama, literary: BookOpen, finearts: Palette, procession: Flag, ceremony: Award }
const store = { get: (k: string) => { try { return localStorage.getItem('cm-' + k) } catch { return null } }, set: (k: string, v: string) => { try { localStorage.setItem('cm-' + k, v) } catch { /* private mode */ } } }
const query = new URLSearchParams(location.search)
/** The place, cut out of the campus picture (scripts/place-pictures.mjs) */
const pic = (p: Place) => `${import.meta.env.BASE_URL}places/${p.confirmed === false ? 'soon' : p.id}.webp`
const pad = (n: number) => String(n).padStart(2, '0')
/** Festival clock, always India time */
const ist = () => { const d = new Date(Date.now() + 330 * 60000); return { date: d.toISOString().slice(0, 10), mins: d.getUTCHours() * 60 + d.getUTCMinutes() } }
const evDate = (e: Ev) => `2027-02-${pad(e.day)}`
const clock = (t: string) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}` }
const gmaps = (to: string, from?: string, mode = 'driving') => `https://www.google.com/maps/dir/?api=1${from ? `&origin=${encodeURIComponent(from)}` : ''}&destination=${encodeURIComponent(to)}&travelmode=${mode}`

/** One place decides the layout: phone (and upright tablet), side (phone held sideways) or wide (tablet sideways, computer) */
const shape = () => innerHeight < 500 && innerWidth > innerHeight ? 'side' : innerWidth >= 900 ? 'wide' : 'phone'
const panelW = () => Math.round(Math.min(480, Math.max(360, innerWidth * .27)))

/** Let the sliding marker start first, then do the heavy work, in small pieces */
const after = (work: () => void) => requestAnimationFrame(() => requestAnimationFrame(() => startTransition(work)))

export default function App() {
  const from0 = byId(query.get('from'))
  const [lang, setLang] = useState<Lang>(() => (store.get('lang') as Lang) || (LANGS.find(l => navigator.language.startsWith(l.id))?.id ?? 'en'))
  const [mode, setMode] = useState<Mode>(() => (store.get('mode') as Mode) || 'event')
  const [welcome, setWelcome] = useState(!store.get('lang'))
  const [tab, setTab] = useState<Tab>('map')
  const [cat, setCat] = useState<Cat | null>(null)
  const [sel, setSel] = useState<string | null>(null)
  const [searching, setSearching] = useState(false)
  const [ad, setAd] = useState<number | null>(null)
  const [start, setStart] = useState<string | null>(from0?.id ?? null)
  const [me, setMe] = useState<Me | null>(null)
  const [dest, setDest] = useState<string | null>(null)
  const [picking, setPicking] = useState(false)
  const [toast, setToast] = useState<string | null>(from0 ? 'at' : null)
  const [intro, setIntro] = useState(!query.has('pick')), [first] = useState(() => !store.get('intro'))
  const [form, setForm] = useState(shape), [panel, setPanel] = useState(panelW), [ret, setRet] = useState<Tab | null>(null), [nav, setNav] = useState<Tab>('map'), [ready, setReady] = useState(false), [modeTab, setModeTab] = useState(mode), [over, setOver] = useState(0)
  useEffect(() => setNav(tab), [tab]); useEffect(() => setModeTab(mode), [mode])
  useEffect(() => { if (intro) return; const id = setTimeout(() => startTransition(() => setReady(true)), 1500); return () => clearTimeout(id) }, [intro]) // build the other pages quietly, so a tap only has to show them
  useEffect(() => { if (intro) return; const id = setTimeout(() => places.forEach(p => { if (p.no || p.aiu) { const i = new Image(); i.src = pic(p); i.decode().catch(() => {}) } }), 1200); return () => clearTimeout(id) }, [intro]) // have the venue pictures ready before Events is opened
  const wide = form === 'wide', side = form === 'side'
  const map = useRef<MapApi>(null), watch = useRef<number | null>(null), t = useMemo(() => tr(lang), [lang])
  const n = useCallback((p: { name: string[] }) => nm(lang, p.name), [lang])

  useEffect(() => { document.documentElement.lang = lang === 'kok' ? 'kok' : lang }, [lang])
  useEffect(() => { const f = () => { setForm(shape()); setPanel(panelW()) }; addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  useEffect(() => { if (!toast || welcome || intro) return; const id = setTimeout(() => setToast(null), 5200); return () => clearTimeout(id) }, [toast, welcome, intro])
  useEffect(() => { if (from0 && !intro) setTimeout(() => map.current?.flyTo(from0, { h: from0.h }), 300) }, [intro])
  useEffect(() => () => { if (watch.current != null) navigator.geolocation.clearWatch(watch.current) }, [])
  useEffect(() => { // keep search results above the phone keyboard
    const v = visualViewport; if (!v) return; const f = () => document.documentElement.style.setProperty('--kb', Math.max(0, Math.round(innerHeight - v.height - v.offsetTop)) + 'px')
    v.addEventListener('resize', f); v.addEventListener('scroll', f); return () => { v.removeEventListener('resize', f); v.removeEventListener('scroll', f) } }, [])
  useEffect(() => { // do not let the screen sleep while someone is walking a route
    if (!dest || !me) return; let lock: any = null, off = false; const ask = () => { if (document.visibilityState === 'visible') (navigator as any).wakeLock?.request('screen').then((l: any) => { off ? l.release() : lock = l }).catch(() => {}) }
    ask(); document.addEventListener('visibilitychange', ask); return () => { off = true; lock?.release(); document.removeEventListener('visibilitychange', ask) } }, [dest, !me])
  const enter = (m: Mode) => { pickLang(lang); pickMode(m); setWelcome(false); setTimeout(() => map.current?.home(1500), 60) }
  const pickLang = (l: Lang) => { setLang(l); store.set('lang', l) }
  const pickMode = (m: Mode) => { setMode(m); store.set('mode', m); setCat(null); setSel(null) }

  const locate = (then?: () => void) => {
    if (!navigator.geolocation) { setToast(t('loc_denied')); return }
    setToast(t('locating')); if (watch.current != null) navigator.geolocation.clearWatch(watch.current); let first = true
    watch.current = navigator.geolocation.watchPosition(p => {
      const m = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }, d = metres(m, CAMPUS)
      if (d > 1500) { setMe(null); if (first) setToast(t('loc_far', d > 10000 ? Math.round(d / 1000) : (d / 1000).toFixed(1))) }
      else { setMe(m); setStart(null); if (first) { setToast(null); setPicking(false); then ? then() : map.current?.flyTo(m, { zoom: 2200 }) } }
      first = false
    }, () => { if (first) { setToast(t('loc_denied')); first = false } }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 })
  }

  const target = byId(dest), origin = byId(start)
  const fromLL: LL | null = me ?? (origin ? origin.entrance ?? origin : null)
  // recompute the walk only after moving about 10 m, not on every GPS tick
  const key = fromLL ? `${fromLL.lat.toFixed(4)},${fromLL.lng.toFixed(4)}` : ''
  const way = useMemo<Route | null>(() => target && fromLL ? route(fromLL, target.entrance ?? target) : null, [dest, key])
  const fitted = useRef(''); useEffect(() => { const k = `${dest}|${start}|${!!me}`; if (way && fitted.current !== k) { fitted.current = k; setTimeout(() => map.current?.fit(way.pts, 1.5), 60) } if (!way) fitted.current = '' }, [way])

  const show = (p: Place) => { setRet(tab === 'map' ? null : tab); setTab('map'); setSearching(false); setDest(null); setPicking(false); setSel(p.id); if (mode === 'event' && !p.no && !p.aiu && p.cat !== 'gate') { setMode('campus') } setCat(null); setTimeout(() => map.current?.flyTo(p, { h: p.h }), 40) }
  const fns = useRef({ show, pickLang }); fns.current = { show, pickLang } // steady copies, so the waiting pages are not rebuilt all the time
  const showP = useCallback((p: Place) => fns.current.show(p), []), setL = useCallback((l: Lang) => fns.current.pickLang(l), [])
  const go = (p: Place) => { setTab('map'); setSearching(false); setSel(p.id); setDest(p.id); setPicking(!me && (!start || start === p.id)); if (start === p.id) setStart(null) }
  const visible = useMemo(() => places.filter(p => p.id === sel || p.id === dest || p.id === start || (cat ? p.cat === cat : mode === 'event' ? p.no || p.aiu || p.cat === 'gate' || p.id === 'pit' : p.cat !== 'venue' || p.no === 1 || p.no === 2)), [mode, cat, sel, dest, start])
  const pins = useMemo(() => visible.map(p => { const I = ICON[p.cat]; return { p, label: n(p) + (p.confirmed === false ? ` · ${t('soon_tag')}` : ''), big: !!p.no && mode === 'event', node: p.no && mode === 'event' ? <b>{p.no}</b> : <I size={15} strokeWidth={2.4} /> } }), [visible, n, mode, t])
  const place = byId(sel)
  const trip = tab === 'map' && target && (way || picking || !fromLL), card = tab === 'map' && !!(place || trip)
  const near = useMemo(() => !place || place.confirmed === false ? [] : places.filter(p => p.id !== place.id && p.confirmed !== false && p.cat !== 'closed').map(p => ({ p, d: metres(p, place) })).filter(x => x.d > 15).sort((a, b) => a.d - b.d).slice(0, 6).map(({ p }) => ({ p, w: route(place.entrance ?? place, p.entrance ?? p) })), [sel])
  const endTrip = () => { setDest(null); setPicking(false); const p = byId(sel); if (p) setTimeout(() => map.current?.flyTo(p, { h: p.h, zoom: 0 }), 40) }
  const closePlace = () => { setSel(null); if (ret) { setTab(ret); setRet(null) } }
  const closeCard = () => trip ? endTrip() : closePlace()
  useBack(welcome || intro ? 0 : +(tab !== 'map' || !!ret) + +!!place + +!!trip + +searching + +(ad !== null), () => ad !== null ? setAd(null) : searching ? setSearching(false) : card ? closeCard() : setTab('map'))
  const stop = () => { setMe(null); if (watch.current != null) { navigator.geolocation.clearWatch(watch.current); watch.current = null } }
  const tool = query.has('pick') // helper for finding coordinates: open /?pick and tap the map

  return <div style={{ '--panel': panel + 'px' } as CSSProperties} className={`app ${form} tab-${tab}${card ? ' has-card' : ''}${intro || welcome ? ' arriving' : ''}`}>
    <div className="ui" inert={intro}>
    <MapView ref={map} onAd={setAd} pins={pins} selected={dest ?? sel} route={way} me={me} onPick={id => { if (id) { setDest(null); setPicking(false); setSel(id); const p = byId(id)!; if (!wide) setTimeout(() => map.current?.flyTo(p, { h: p.h, zoom: 0 }), 40) } else if (!dest) { setSel(null); setRet(null) } }}
      onPoint={tool ? ll => { const s = `"lat":${ll.lat.toFixed(6)},"lng":${ll.lng.toFixed(6)}`; navigator.clipboard?.writeText(s); setToast(s) } : undefined}
      pad={welcome ? wide ? { top: 0, bottom: 0, left: Math.max(400, panel) + 32 } : { top: 10, bottom: side ? 230 : Math.min(innerHeight * .64, 560), left: 0 } : side ? { top: 16, bottom: 16, left: card ? 400 : 420 } : { top: wide ? 60 : card ? 70 : 190, bottom: wide ? 60 : card ? over : 100, left: wide ? panel + 32 : 0 }}
      hide={{ left: intro ? 0 : wide ? panel : side && card ? 376 : 0, bottom: wide || side ? 0 : welcome ? innerHeight * .5 : card ? Math.max(0, over - 40) : 0 }} />

    <div className={`shade${welcome ? ' tall' : ''}`} aria-hidden="true"><i /><i /></div>
    {wide && <div className="panel" />}
    <header className="top">
      <div className="search"><button className="q" onClick={() => setSearching(true)}><Search size={21} /><span>{t('search')}</span></button>{wide && <button className="round lime" onClick={() => locate()} aria-label={t('locate')} title={t('locate')}><LocateFixed size={21} /></button>}</div>
      <div className={`seg${modeTab === 'campus' ? ' two' : ''}`} role="group"><button aria-pressed={modeTab === 'event'} onClick={() => { setModeTab('event'); map.current?.home(); after(() => pickMode('event')) }}>{app.event.short}</button><button aria-pressed={modeTab === 'campus'} onClick={() => { setModeTab('campus'); map.current?.home(); after(() => pickMode('campus')) }}>{t('mode_campus')}</button></div>
      {mode === 'campus' && <Chips label={t('mode_campus')} value={cat} onPick={c => { setCat(c); setSel(null); c ? map.current?.fit(places.filter(p => p.cat === c).map(grid), 1.7) : map.current?.home() }} items={[{ id: null, name: t('all') }, ...CATS.map(c => ({ id: c, name: t(`cat_${c}` as Key) }))]} />}
      {wide && <ul className="plist">{[...visible].sort((a, b) => (a.no ?? 99) - (b.no ?? 99) || b.pr - a.pr).map(p => <PlaceRow key={p.id} p={p} lang={lang} onClick={() => show(p)} />)}</ul>}
    </header>

    <div className="tools">
      <button className="round" onClick={() => map.current?.whole()} aria-label={t('whole')} title={t('whole')}><Maximize size={20} /></button>
      {!wide && <button className="round lime" onClick={() => locate()} aria-label={t('locate')}><LocateFixed size={23} /></button>}
      {wide && <><button className="round" onClick={() => map.current?.zoom(1.5)} aria-label={t('zoom_in')}><Plus size={20} /></button><button className="round" onClick={() => map.current?.zoom(1 / 1.5)} aria-label={t('zoom_out')}><Minus size={20} /></button></>}
    </div>
    {card && !wide && <div className="over"><button className="round" onClick={closeCard} aria-label={t('back')}><ArrowLeft size={21} /></button><button className="round lime" onClick={() => locate()} aria-label={t('locate')}><LocateFixed size={21} /></button></div>}

    <Panel wide={wide} id={trip ? `t-${dest}-${picking || !fromLL}` : card && place ? `p-${sel}` : null} keep={!!trip && !picking && !!fromLL} p={trip ? target : place} back={t('back')} onClose={closeCard} onHeight={setOver}>{trip ? <>
      {way && !picking && <div className="walk"><Footprints size={26} /><b>{t('min_walk', way.min)}</b><span>{t('metres', way.m)}</span></div>}
      <div className="trip"><i /><div><small>{t('from')}</small><b>{me ? t('your_location') : origin ? n(origin) : '…'}</b>{!picking && fromLL && <button className="link" onClick={() => setPicking(true)}>{t('change')}</button>}</div><div><small>{t('to')}</small><b>{n(target)}</b></div></div>
      {picking || !fromLL ? <><h3>{t('choose_start')}</h3><div className="opts"><button className="btn primary" onClick={() => locate(() => {})}><LocateFixed size={18} />{t('your_location')}</button>{places.filter(p => p.confirmed !== false && p.id !== dest && (p.cat === 'gate' || p.no || p.cat === 'building' || p.cat === 'hostel')).sort((a, b) => b.pr - a.pr).map(p => <button key={p.id} className="btn" onClick={() => { stop(); setStart(p.id); setPicking(false) }}>{n(p)}</button>)}</div></>
        : way && <><a className="btn full" target="_blank" rel="noreferrer" href={gmaps(`${(target.entrance ?? target).lat},${(target.entrance ?? target).lng}`, undefined, 'walking')}><ExternalLink size={17} />{t('open_gmaps')}</a></>}
    </>
      : card && place && <>
        <div className="head"><h2>{n(place)}</h2><div className="tags"><span>{place.no ? t('venue_no', place.no) : t(`cat_${place.cat}` as Key)}</span></div></div>
        {place.cat === 'closed' ? <p className="note stop"><TrafficCone size={20} /><span><b>{t('closed')}</b><br />{t('closed_long')}</span></p> : place.confirmed === false ? <><p className="note"><Info size={18} /><span><b>{t('soon')}</b><br />{t('soon_long')}</span></p><a className="btn full" href={`tel:${help.festival[0].phone}`}><Phone size={18} />{t('c_control')}</a></> : <button className="btn primary full" onClick={() => go(place)}><Navigation size={19} />{t('go')}</button>}
        {events.some(e => e.venue === place.id) && <><h3>{t('events_here')}</h3><ul className="evs">{events.filter(e => e.venue === place.id).map(e => <EventRow key={e.id} e={e} lang={lang} day />)}</ul></>}
        {near.length > 0 && <><h3>{t('nearby')}</h3><div className="row">{near.map(({ p, w }) => <button key={p.id} className="pc" onClick={() => { setSel(p.id); map.current?.flyTo(p, { h: p.h }) }}><img src={pic(p)} alt="" loading="lazy" />{w && <em>{t('min_walk', w.min)}</em>}<b>{n(p)}</b></button>)}</div></>}
      </>}</Panel>

    {(ready || tab === 'events') && <Page on={tab === 'events'} kind="ev"><EventsPage lang={lang} show={showP} /></Page>}
    {(ready || tab === 'reach') && <Page on={tab === 'reach'}><ReachPage lang={lang} show={showP} /></Page>}
    {(ready || tab === 'help') && <Page on={tab === 'help'}><HelpPage lang={lang} setLang={setL} /></Page>}

    <nav className="tabs" style={{ '--i': ['map', 'events', 'reach', 'help'].indexOf(nav) } as CSSProperties}>{([['map', MapIcon], ['events', CalendarDays], ['reach', Bus], ['help', LifeBuoy]] as const).map(([k, I]) => <button key={k} aria-current={nav === k ? 'page' : undefined} onClick={() => { if (k === tab) document.querySelector('.page:not(.off)')?.scrollTo({ top: 0, behavior: 'smooth' }); setNav(k); after(() => { setTab(k); setRet(null); setSel(null); setDest(null); setPicking(false) }) }}><I size={21} /><span>{t(`tab_${k}`)}</span></button>)}</nav>

    {wide && <div className="corner"><Credit /></div>}
    {ad !== null && <Ad i={ad} open={t('ad_open')} close={t('close')} onClose={() => setAd(null)} />}
    {searching && <SearchSheet lang={lang} onClose={() => setSearching(false)} show={show} />}
    {toast && !welcome && !intro && <div className="toast" role="status">{toast === 'at' && from0 ? t('you_are_at', n(from0)) : toast}</div>}
    {welcome && !intro && <Clouds />}
    {welcome && !intro && <div className="welcome"><div className="in">
      <div className="w1"><p className="hello">{t('welcome_to')}</p><h1>{app.university}</h1><span className="badge"><MapPin size={16} />{app.city}</span><p>{t('find_way')}</p></div>
      <div className="w2"><div className="langs" role="group" aria-label={t('choose_lang')}>{LANGS.map(l => <button key={l.id} aria-pressed={lang === l.id} lang={l.id} onClick={() => setLang(l.id)}>{l.name}</button>)}</div>
      <button className="btn primary full pick" onClick={() => enter('event')}>{app.event.short} {t('mode_event')}<ArrowRight size={20} /></button>
      <button className="btn full pick" onClick={() => enter('campus')}>{t('mode_campus')}</button></div>
      <Credit />
    </div></div>}
    </div>
    {intro && <Intro hold={from0 ? 1.4 : first ? 3 : 2.4} onStart={() => map.current?.prepare()} onDive={ms => map.current?.dive(ms, welcome ? byId('university-gate') : undefined)} onDone={() => { store.set('intro', '1'); setIntro(false) }} />}
  </div>
}

function Panel({ wide, id, keep, p, back, onClose, onHeight, children }: { wide: boolean; id: string | null; keep: boolean; p?: Place; back: string; onClose: () => void; onHeight: (h: number) => void; children: ReactNode }) {
  if (!wide) return <Sheet id={id} keep={keep} label={p?.name[0] ?? ''} onClose={onClose} onHeight={onHeight}>{children}</Sheet>
  return id && p ? <section className="card" key={p.id}><div className="shot"><img src={pic(p)} alt="" /><button className="round" onClick={onClose} aria-label={back}><ArrowLeft size={21} /></button></div><div className="body">{children}</div></section> : null
}
const PlaceRow = ({ p, lang, onClick }: { p: Place; lang: Lang; onClick: () => void }) => <li><button onClick={onClick}><img src={pic(p)} alt="" loading="lazy" /><span><b>{nm(lang, p.name)}</b><small>{tr(lang)(`cat_${p.cat}` as Key)}</small></span>{p.confirmed === false ? <em>{tr(lang)('soon_tag')}</em> : <ChevronRight size={18} />}</button></li>
/** Clouds that keep drifting over the campus behind the welcome card */
const Clouds = () => <div className="clouds" aria-hidden="true">{['b', 'a', 'c', 'b', 'a'].map((k, i) => <img key={i} src={`${import.meta.env.BASE_URL}sky/${k}.webp`} alt="" />)}</div>
const Page = ({ children, on, kind = '' }: { children: ReactNode; on: boolean; kind?: string }) => {
  const [warm, setWarm] = useState(!on) // drawn once, too faint to see, so the first real opening does not wait for the graphics chip
  useEffect(() => { if (warm) { const id = setTimeout(() => setWarm(false), 500); return () => clearTimeout(id) } }, [])
  return <main className={`page ${kind}${on ? '' : warm ? ' off warm' : ' off'}`} inert={!on}><div className="in">{children}</div></main>
}

function EventRow({ e, lang, day, onClick }: { e: Ev; lang: Lang; day?: boolean; onClick?: () => void }) {
  const t = tr(lang), I = ART[e.art], v = byId(e.venue)!, now = ist(), m = e.time ? +e.time.slice(0, 2) * 60 + +e.time.slice(3) : null
  const live = evDate(e) === now.date && m != null && now.mins >= m && now.mins < m + 120
  const body = <><span className={"art"}><I size={19} /></span><span className="tx"><b>{nm(lang, e.name)}{e.note ? ` · ${e.note}` : ''}</b><small>{day ? `${e.day} ${t('feb')} · ` : ''}{e.time ? clock(e.time) : t('tba')}{!day ? ` · ${nm(lang, v.name)}` : ''}</small></span>{live && <em>{t('now')}</em>}{!day && <MapPin size={18} />}</>
  return <li>{onClick ? <button onClick={onClick}>{body}</button> : <div>{body}</div>}</li>
}

/** Venue cards held like a hand of cards: swipe, or tap one at the side */
function Fan({ lang, show }: { lang: Lang; show: (p: Place) => void }) {
  const t = tr(lang), list = useMemo(() => places.filter(p => p.no || p.aiu).sort((a, b) => (a.no ?? 99) - (b.no ?? 99)), []), [at, set] = useState(0), box = useRef<HTMLDivElement>(null), L = list.length
  const d = useRef({ x: 0, on: false, moved: false, v: 0, lx: 0, lt: 0, off: 0 })
  /** Put every card in its place; off = how far the finger has moved, in cards */
  const lay = (off: number) => { [...box.current!.children].forEach((c, i) => { let k = (((i - at + off) % L) + L) % L; if (k > L / 2) k -= L; const a = Math.abs(k), s = (c as HTMLElement).style, [shade, tag, name] = [...c.children].slice(1) as HTMLElement[], seen = String(Math.max(0, 1 - a * 2)); s.transform = `translateX(${(k * (31.5 - a * 3.7)).toFixed(1)}%) translateY(${(a * 2.3).toFixed(1)}%) rotate(${(k * 4).toFixed(2)}deg) scale(${(1 - a * .11).toFixed(3)})`; shade.style.opacity = (a * .17).toFixed(3); tag.style.opacity = name.style.opacity = seen; s.zIndex = String(20 - Math.round(a * 2)); s.opacity = a > 2.6 ? '0' : a > 2 ? String((2.6 - a) / .6) : '1'; s.pointerEvents = a > 2.3 ? 'none' : ''; }) }
  useLayoutEffect(() => { lay(0) }, [at])
  const step = (k: number) => set(a => (a + k + L) % L)
  const up = (go: boolean) => { const g = d.current; if (!g.on) return; g.on = false; box.current!.classList.remove('hand'); if (!g.moved) return; const k = go ? Math.max(-2, Math.min(2, Math.round(-(g.off + g.v * .9)))) || (Math.abs(g.v) > .3 ? (g.v < 0 ? 1 : -1) : 0) : 0; k ? step(k) : lay(0) }
  return <div className="fan" ref={box} role="group" aria-label={t('venues')} onPointerDown={e => { d.current = { x: e.clientX, on: true, moved: false, v: 0, lx: e.clientX, lt: e.timeStamp, off: 0 } }}
    onPointerMove={e => { const g = d.current; if (!g.on) return; const dx = e.clientX - g.x; if (!g.moved) { if (Math.abs(dx) < 6) return; g.moved = true; g.x = e.clientX; box.current!.classList.add('hand'); box.current!.setPointerCapture(e.pointerId); return } const dt = e.timeStamp - g.lt; if (dt > 0) { g.v = g.v * .4 + (e.clientX - g.lx) / dt * .6; g.lx = e.clientX; g.lt = e.timeStamp } g.off = dx / ((e.currentTarget.firstElementChild as HTMLElement).offsetWidth * .7); lay(g.off) }}
    onPointerUp={() => up(true)} onPointerCancel={() => up(false)} onKeyDown={e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1) }}>
    {list.map((p, i) => { const n = events.filter(e => e.venue === p.id).length
      return <button key={p.id} className={i === at ? 'mid-card' : ''} tabIndex={i === at ? 0 : -1} onClick={() => { if (d.current.moved) { d.current.moved = false; return } i === at ? show(p) : set(i) }}>
        <img src={pic(p)} alt="" draggable={false} decoding="async" /><i /><em>{p.no ? t('venue_no', p.no) : t('soon_tag')}</em><span><b>{nm(lang, p.name)}</b><small>{p.id === 'vc-summit' ? '12–13 Jan 2027' : p.confirmed === false ? t('soon') : n === 1 ? t('one_event') : t('n_events', n)}</small></span></button> })}
  </div>
}

const EventsPage = memo(function EventsPage({ lang, show }: { lang: Lang; show: (p: Place) => void }) {
  const t = tr(lang), now = ist(), today = now.date >= app.event.start && now.date <= app.event.end ? +now.date.slice(8) : 3
  const [day, setDay] = useState(today), [art, setArt] = useState<string | null>(null)
  const left = Math.round((Date.parse(app.event.start) - Date.parse(now.date)) / 864e5)
  const list = events.filter(e => e.day === day && (!art || e.art === art)), arts = [...new Set(events.filter(e => e.day === day).map(e => e.art))]
  return <>
    <header className="hi"><div><h1>{app.event.name}</h1><p>3–7 {t('feb')} 2027</p></div><span className="count">{left > 0 ? t('days_left', left) : now.date <= app.event.end ? t('today') : t('ended')}</span></header>
    <Fan lang={lang} show={show} />
    <h2>{t('schedule')}</h2>
    <div className="days">{[3, 4, 5, 6, 7].map(d => <button key={d} aria-pressed={day === d} onClick={() => { setDay(d); setArt(null) }}><b>{d}</b><small>{t('feb')}</small></button>)}</div>
    {arts.length > 1 && <Chips key={day} label={t('schedule')} value={art} onPick={setArt} items={[{ id: null, name: t('all') }, ...arts.map(a => ({ id: a, name: t(`art_${a}` as Key) }))]} />}
    <ul className="evs fresh" key={`${day}-${art}`}>{list.map(e => <EventRow key={e.id} e={e} lang={lang} onClick={() => show(byId(e.venue)!)} />)}</ul><p className="fine"><Clock3 size={16} />{t('tentative')}</p>
    <h2>{t('faq')}</h2><div className="faq">{faqs.map((f, i) => <details key={i}><summary>{nm(lang, f.q)}<ChevronDown size={20} /></summary><p>{nm(lang, f.a)}</p></details>)}</div>
    <a className="btn full" target="_blank" rel="noreferrer" href={app.event.website}><ExternalLink size={18} />{t('official')}</a>
  </>
})

const ReachPage = memo(function ReachPage({ lang, show }: { lang: Lang; show: (p: Place) => void }) {
  const t = tr(lang), [id, setId] = useState('cbs'), r = reach.find(x => x.id === id)!, gate = byId(r.gate)!
  const icon = (k: string) => k === 'plane' ? <Plane size={20} /> : k === 'train' ? <TrainFront size={20} /> : <Bus size={20} />
  return <><h1>{t('reach_title')}</h1><p className="lead">{t('reach_sub')}</p>
    <div className="froms">{reach.map(x => <button key={x.id} aria-pressed={x.id === id} onClick={() => setId(x.id)}>{icon(x.icon)}<b>{nm(lang, x.name)}</b>{x.km && <small>{t('km', x.km)}</small>}</button>)}</div>
    <section className="way"><h2>{nm(lang, r.name)}</h2>{(r.km || r.min) && <p>{r.km ? t('km', r.km) : ''}{r.min ? ` · ${t('drive', r.min)}` : ''}</p>}
      <ol>{r.bus.length > 0 && <li><Bus size={20} /><span><b>{t('city_bus')}: {r.bus.join(', ')}</b><small>{t('fare', r.fare!)}</small></span></li>}<li><Car size={20} /><span><b>{t('taxi')}</b></span></li><li><MapPin size={20} /><span><b>{t('get_down')}: {nm(lang, gate.name)}</b><button className="link" onClick={() => show(gate)}>{t('tab_map')}</button></span></li></ol>
      <a className="btn primary full" target="_blank" rel="noreferrer" href={gmaps(`${gate.lat},${gate.lng}`, r.query)}><Navigation size={19} />{t('open_gmaps')}</a>{r.bus.length > 0 && <p className="fine"><Info size={16} />{t('bus_note')}</p>}</section>
    <section className="way"><h3>{t('address')}</h3><p>Sandip University, Mahiravani, Trimbak Road, Nashik 422 213, Maharashtra</p></section></>
})

const HelpPage = memo(function HelpPage({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  const t = tr(lang), pwa = usePwa(), [how, setHow] = useState(false)
  return <><h1>{t('tab_help')}</h1><h2>{t('emergency')}</h2>
    <div className="sos">{help.emergency.map((e, i) => <a key={e.key} href={`tel:${e.phone}`} className={i ? '' : 'main'}><Phone size={20} /><b>{e.phone}</b><small>{t(e.key as Key)}</small></a>)}</div>
    <h2>{t('festival_help')}</h2><ul className="ppl">{help.festival.map(c => <li key={c.key}><a href={`tel:+91${c.phone}`}><span><b>{t(c.key as Key)}</b><small>{c.name}</small></span><i><Phone size={17} />{c.phone}</i></a></li>)}</ul>
    <h2>{t('app')}</h2>
    <div className="inst">{pwa.installed ? <p><Check size={20} />{t('installed')}</p> : <><button className="btn primary full" onClick={async () => { if (!(await install())) setHow(true) }}><Download size={19} />{t('install')}</button><p>{how ? t(isIos ? 'install_ios' : 'install_menu') : t('install_sub')}</p></>}
      <p className="off">{pwa.offline === 100 ? <Check size={18} /> : <WifiOff size={18} />}{pwa.offline === 100 ? t('offline_ready') : pwa.offline == null ? t('offline_wait') : t('offline_saving', pwa.offline)}</p></div>
    <h2>{t('language')}</h2><div className="langs">{LANGS.map(l => <button key={l.id} aria-pressed={lang === l.id} lang={l.id} onClick={() => setLang(l.id)}>{l.name}</button>)}</div>
    <p className="credit">{t('credits')}</p><div className="made"><Credit /></div></>
})

function SearchSheet({ lang, onClose, show }: { lang: Lang; onClose: () => void; show: (p: Place) => void }) {
  const t = tr(lang), [q, setQ] = useState(''), input = useRef<HTMLInputElement>(null)
  useEffect(() => { input.current?.focus(); const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const norm = (s: string) => s.toLowerCase().normalize('NFC').replace(/[-–,.()’']/g, ' ').replace(/\s+/g, ' ').trim()
  const words = norm(q).split(' ').filter(Boolean)
  const score = (names: string[], extra = '') => { const all = names.map(norm), hay = all.join(' ') + ' ' + norm(extra); if (!words.every(w => hay.includes(w))) return 0; const f = words.join(' '); return all.some(x => x === f) ? 4 : all.some(x => x.startsWith(f)) ? 3 : all.some(x => x.includes(f)) ? 2 : 1 }
  const ps = words.length ? places.map(p => [score(p.name, `${p.kw ?? ''} ${t(`cat_${p.cat}` as Key)} ${p.cat}`), p] as const).filter(x => x[0]).sort((a, b) => b[0] - a[0] || b[1].pr - a[1].pr).map(x => x[1]) : places.filter(p => p.pr >= 9 && p.confirmed !== false)
  const es = words.length ? events.map(e => [score(e.name, `${e.art} ${t(`art_${e.art}` as Key)}`), e] as const).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]) : []
  return <div className="sheet" role="dialog" aria-label={t('search')}><div className="bar"><button onClick={onClose} aria-label={t('back')}><ArrowLeft size={22} /></button><input ref={input} value={q} onChange={e => setQ(e.target.value)} placeholder={t('search')} enterKeyHint="search" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} onKeyDown={e => { if (e.key === 'Enter') { if (ps[0]) show(ps[0]); else if (es[0]) show(byId(es[0].venue)!) } }} />{q && <button onClick={() => { setQ(''); input.current?.focus() }} aria-label={t('close')}><X size={20} /></button>}</div>
    <div className="res" onTouchMove={() => { if (document.activeElement === input.current) input.current?.blur() }}>{!ps.length && !es.length && <p className="none"><Library size={30} />{t('no_results')}</p>}
      {ps.length > 0 && <><h3>{words.length ? t('places') : t('popular')}</h3><ul className="plist">{ps.map(p => <PlaceRow key={p.id} p={p} lang={lang} onClick={() => show(p)} />)}</ul></>}
      {es.length > 0 && <><h3>{t('tab_events')}</h3><ul className="evs">{es.map(e => <EventRow key={e.id} e={e} lang={lang} onClick={() => show(byId(e.venue)!)} />)}</ul></>}</div></div>
}
