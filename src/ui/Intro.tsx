import { useEffect, useRef, type CSSProperties } from 'react'
import Credit from './Credit'

const BASE = import.meta.env.BASE_URL
const FALL = 3400
// clouds: picture, left %, top, width, depth (1 far .. 3 near). The near ones are the bank he walks on.
const CLOUDS: [string, number, string, string, number][] = [
  ['b', 12, '14%', 'max(24vw, 190px)', 1], ['a', 86, '8%', 'max(20vw, 170px)', 1], ['b', 60, '27%', 'max(12vw, 104px)', 1],
  ['a', 4, 'calc(50% - 14px)', 'max(46vw, 330px)', 2], ['c', 96, 'calc(50% - 26px)', 'max(48vw, 340px)', 2], ['b', 50, 'calc(50% + 8px)', 'max(50vw, 400px)', 2],
  ['c', 24, 'calc(50% + 58px)', 'max(56vw, 430px)', 3], ['a', 78, 'calc(50% + 52px)', 'max(60vw, 450px)', 3], ['b', -6, 'calc(50% + 150px)', 'max(60vw, 460px)', 3],
]

/**
 * The opening: the lion walks above moving clouds while the map loads, then the camera flies through the clouds and over the land to campus.
 * onStart: the map can take its place under the clouds. onDive: it can start flying. onDone: nothing of the opening is left.
 */
export default function Intro({ hold, onStart, onDive, onDone }: { hold: number; onStart: () => void; onDive: (ms: number) => void; onDone: () => void }) {
  const box = useRef<HTMLDivElement>(null), held = useRef(false), skip = useRef(false), cb = useRef({ onDive, onDone }); cb.current = { onDive, onDone }
  useEffect(() => {
    onStart(); let ready = false, free = 0, end = 0; const t0 = performance.now()
    const im = new Image(); im.src = `${BASE}map/base.webp`; im.decode().catch(() => {}).then(() => { ready = true })
    const tick = setInterval(() => {
      const t = performance.now() - t0; if (held.current) free = t + 700
      if (!(ready || t > 9000) || !(skip.current || t >= hold * 1000 && t >= free)) return
      clearInterval(tick); const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
      box.current!.classList.add('go'); cb.current.onDive(calm ? 0 : FALL); end = window.setTimeout(() => cb.current.onDone(), calm ? 50 : FALL)
    }, 50)
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') skip.current = true }; addEventListener('keydown', key)
    return () => { clearInterval(tick); clearTimeout(end); removeEventListener('keydown', key) }
  }, [])
  return <div className="intro" ref={box} onClick={e => { if (!(e.target as HTMLElement).closest('.by') && !held.current) skip.current = true }}>
    <div className="air" />
    {CLOUDS.map(([k, left, top, width, d], i) => <div key={i} className={`cl d${d}`} style={{ left: left + '%', top, width, '--x': (left < 50 ? -1 : 1) * (30 + Math.abs(left - 50) * .9) + 'vw', '--y': (d === 1 ? -26 : d === 2 ? 8 : 46) + 'vh' } as CSSProperties}><img src={`${BASE}sky/${k}.webp`} alt="" style={{ animationDelay: -i * 1.7 + 's' }} /></div>)}
    <div className="floor" />
    <div className="mid"><img src={`${BASE}simba.gif`} width={179} height={138} alt="" /><Credit onHold={v => { held.current = v }} /></div>
  </div>
}
