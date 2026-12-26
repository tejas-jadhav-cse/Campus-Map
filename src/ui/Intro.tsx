import { useEffect, useRef, type CSSProperties } from 'react'
import Credit from './Credit'

const BASE = import.meta.env.BASE_URL
const FALL = 2200
// clouds: picture, side it leaves to, left %, top, width, rise while leaving. The last six are the bank he walks on.
const CLOUDS: [string, 'l' | 'r', number, string, string, string][] = [
  ['b', 'l', 16, '15%', 'max(24vw, 190px)', '-10vh'], ['a', 'r', 88, '9%', 'max(20vw, 170px)', '-14vh'], ['b', 'r', 62, '27%', 'max(11vw, 96px)', '-8vh'],
  ['a', 'l', 4, 'calc(50% - 14px)', 'max(46vw, 330px)', '-24vh'], ['c', 'r', 96, 'calc(50% - 26px)', 'max(48vw, 340px)', '-24vh'], ['b', 'r', 50, 'calc(50% + 8px)', 'max(50vw, 400px)', '-6vh'],
  ['c', 'l', 24, 'calc(50% + 58px)', 'max(56vw, 430px)', '6vh'], ['a', 'r', 78, 'calc(50% + 52px)', 'max(60vw, 450px)', '10vh'], ['b', 'l', -6, 'calc(50% + 150px)', 'max(60vw, 460px)', '30vh'],
]

/**
 * The opening: the lion walks above the clouds while the map loads, then the sky opens to both sides and the camera comes down to campus.
 * onDive: the map can start its fall. onDone: nothing of the opening is left.
 */
export default function Intro({ hold, onDive, onDone }: { hold: number; onDive: (ms: number) => void; onDone: () => void }) {
  const box = useRef<HTMLDivElement>(null), held = useRef(false), skip = useRef(false), cb = useRef({ onDive, onDone }); cb.current = { onDive, onDone }
  useEffect(() => {
    let ready = false, free = 0, end = 0; const t0 = performance.now()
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
    {CLOUDS.map(([k, side, left, top, width, dy], i) => <div key={i} className={`cl ${side}`} style={{ left: left + '%', top, width, '--dy': dy } as CSSProperties}><img src={`${BASE}sky/${k}.webp`} alt="" /></div>)}
    <div className="floor" />
    <div className="mid"><img src={`${BASE}simba.gif`} width={179} height={138} alt="" /><Credit onHold={v => { held.current = v }} /></div>
  </div>
}
