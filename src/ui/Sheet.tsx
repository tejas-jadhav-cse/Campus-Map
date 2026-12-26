import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

const EASE = 'transform .44s cubic-bezier(.32,.72,0,1)'
const flat = () => innerHeight < 500 && innerWidth > innerHeight // a phone held sideways

/**
 * The panel at the bottom of a phone. It follows the finger, rests half open or fully open, and a flick down closes it.
 * id: what it shows; null slides it away. keep: a flick down makes it small instead of closing it (used while walking).
 * onHeight: how much of the screen it covers, so the map can centre in the part that is left.
 */
export default function Sheet({ id, keep, label, onClose, onHeight, children }: { id: string | null; keep?: boolean; label: string; onClose: () => void; onHeight: (h: number) => void; children: ReactNode }) {
  const el = useRef<HTMLElement>(null), body = useRef<HTMLDivElement>(null), last = useRef<ReactNode>(null), [up, setUp] = useState(false), [full, setFull] = useState(false)
  const S = useRef({ H: 0, half: 0, vis: 0, at: 0, peek: 88 }), P = useRef({ keep, onClose, onHeight }); P.current = { keep, onClose, onHeight }
  if (id) last.current = children
  const shown = id != null || up

  const place = (vis: number, glide: boolean) => { const e = el.current!, s = S.current; s.vis = vis; e.style.transition = glide ? EASE : 'none'; e.style.transform = `translate3d(0,${(s.H - vis).toFixed(1)}px,0)` }
  const rest = (h: number, glide = true) => { const s = S.current; s.at = h; place(h, glide); setFull(h >= s.H - 1 && s.H > s.half); if (h) P.current.onHeight(Math.min(h, s.half)) }
  const measure = () => { const s = S.current; s.H = el.current!.offsetHeight; s.peek = 64 + parseFloat(getComputedStyle(body.current!).paddingBottom) /* with room for the iPhone home bar */; s.half = flat() ? s.H : Math.min(s.H, Math.round(innerHeight * .5)) }

  useLayoutEffect(() => {
    if (!el.current) return
    if (!id) { place(-40, true); const t = setTimeout(() => { S.current.vis = 0; setUp(false) }, 300); return () => clearTimeout(t) }
    setUp(true); const from = Math.max(0, S.current.vis); body.current!.scrollTop = 0; measure()
    place(from, false); el.current.getBoundingClientRect(); rest(S.current.half)
  }, [id])
  useEffect(() => { if (!shown) return; const f = () => { const s = S.current, wasFull = s.at === s.H; measure(); rest(wasFull ? s.H : s.half, false) }; addEventListener('resize', f); return () => removeEventListener('resize', f) }, [shown])

  useEffect(() => {
    const e = el.current; if (!e) return
    let x = 0, y = 0, v0 = 0, mode: '' | 'drag' | 'other' = '', ly = 0, lt = 0, v = 0
    const start = (t: TouchEvent) => { if (t.touches.length > 1) { mode = 'other'; return } x = t.touches[0].clientX; y = ly = t.touches[0].clientY; lt = t.timeStamp; v = 0; mode = ''
      const m = new DOMMatrix(getComputedStyle(e).transform).m42; v0 = S.current.H - m; if (Math.abs(v0 - S.current.at) > 2) { place(v0, false); mode = 'drag' } /* caught while gliding */ }
    const move = (t: TouchEvent) => {
      const a = t.touches[0], dx = a.clientX - x, dy = a.clientY - y, s = S.current; if (mode === 'other') return
      if (!mode) { if (Math.hypot(dx, dy) < 3) return
        if (Math.abs(dx) > Math.abs(dy)) { mode = 'other'; return }
        const open = s.at >= s.H - 1, scrolls = body.current!.scrollHeight > body.current!.clientHeight + 1
        if (open && scrolls && (dy < 0 || body.current!.scrollTop > 0)) { mode = 'other'; return }
        mode = 'drag'; y = a.clientY }
      if (t.cancelable) t.preventDefault()
      const dt = t.timeStamp - lt; if (dt > 0) { v = v * .3 + (a.clientY - ly) / dt * .7; ly = a.clientY; lt = t.timeStamp }
      let vis = v0 - (a.clientY - y); if (vis > s.H) vis = s.H + (vis - s.H) * .22; place(Math.max(0, vis), false)
    }
    const end = (t: TouchEvent) => {
      if (mode !== 'drag') return; mode = ''; const s = S.current; if (t.timeStamp - lt > 80) v = 0
      const aim = s.vis - v * 190, low = P.current.keep ? Math.min(s.peek, s.half) : 0, stops = [low, s.half, s.H]
      const to = stops.reduce((a, b) => Math.abs(b - aim) < Math.abs(a - aim) ? b : a)
      if (!to) P.current.onClose(); else rest(to)
    }
    e.addEventListener('touchstart', start, { passive: true }); e.addEventListener('touchmove', move, { passive: false }); e.addEventListener('touchend', end); e.addEventListener('touchcancel', end)
    return () => { e.removeEventListener('touchstart', start); e.removeEventListener('touchmove', move); e.removeEventListener('touchend', end); e.removeEventListener('touchcancel', end) }
  }, [shown])

  if (!shown) return null
  const grab = () => { const s = S.current; rest(s.at < s.half ? s.half : s.at < s.H ? s.H : P.current.keep ? Math.min(s.peek, s.half) : s.half) }
  return <section className={`card sheet-up${full ? ' full' : ''}`} ref={el} aria-label={label}><button className="grab" onClick={grab} aria-label={label} aria-expanded={full} /><div className="body" ref={body} onFocus={e => { if (e.target.matches(":focus-visible") && e.target.getBoundingClientRect().bottom > innerHeight) rest(S.current.H) }}><div className="swap" key={id ?? 'last'}>{last.current}</div></div></section>
}
