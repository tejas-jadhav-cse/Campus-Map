import { useEffect, useImperativeHandle, useRef, forwardRef, type ReactNode } from 'react'
import { VIEW, grid, project, unproject, ungrid, type LL, type Place, type Route } from '../lib/geo'

export type MapApi = { flyTo: (p: LL, o?: { h?: number; zoom?: number }) => void; fit: (pts: [number, number][]) => void; zoom: (k: number) => void; whole: () => void; home: () => void; dive: (ms: number) => void }
type Pin = { p: Place; label: string; node: ReactNode; big?: boolean }
type Props = { pins: Pin[]; selected?: string | null; route?: Route | null; me?: (LL & { acc: number }) | null; onPick: (id: string | null) => void; onPoint?: (p: LL) => void; pad: { top: number; bottom: number; left: number } }

const BASE = import.meta.env.BASE_URL
const N = VIEW.W / VIEW.tile
const img = (src: string, done: () => void) => { const i = new Image(); i.decoding = 'async'; i.src = src; i.decode().then(() => { (i as any).ok = true; done() }).catch(() => {}); return i }
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export default forwardRef<MapApi, Props>(function MapView(props, ref) {
  const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), layer = useRef<HTMLDivElement>(null)
  const P = useRef(props); P.current = props
  const S = useRef({ x: .5, y: .5, z: 800, w: 0, h: 0, dirty: true, lab: 0, vx: 0, vy: 0, anim: null as null | { t: number; d: number; a: number[]; b: number[]; fall?: boolean }, tiles: new Map<string, HTMLImageElement>(), base: null as HTMLImageElement | null, ready: false })
  const touch = () => { S.current.dirty = true }

  // x, y: picture position (0..1) at the screen centre. z: picture width in css px.
  const limits = () => { const s = S.current; const min = Math.min(s.w * 1.08, (s.h - P.current.pad.top * .5) * 1.15); return [min, Math.max(min * 2, 6200)] }
  const clamp = () => { const s = S.current, [a, b] = limits(); s.z = Math.min(b, Math.max(a, s.z)); s.x = Math.min(.96, Math.max(.04, s.x)); s.y = Math.min(.96, Math.max(.04, s.y)) }
  const animate = (x: number, y: number, z: number, d = 650) => { const s = S.current, [a, b] = limits(); z = Math.min(b, Math.max(a, z)); s.vx = s.vy = 0; if (reduce()) { s.x = x; s.y = y; s.z = z; s.lab = 0; touch(); return } s.anim = { t: performance.now(), d, a: [s.x, s.y, Math.log(s.z)], b: [x, y, Math.log(z)] }; touch() }
  const centre = (u: number, w: number, z: number) => { const { pad } = P.current; return [u - pad.left / 2 / z, w - (pad.top - pad.bottom) / 2 / z] as const }
  const fitBox = (pts: number[][], m = 1.25, max = 2600) => { const s = S.current, { pad } = P.current; const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); const W = Math.max(.03, Math.max(...xs) - Math.min(...xs)), H = Math.max(.03, Math.max(...ys) - Math.min(...ys)); const z = Math.min(max, (s.w - pad.left) / W / m, (s.h - pad.top - pad.bottom) / H / m); const c = centre((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2, z); return [c[0], c[1], z] as const }
  /** The event diagonal: from the dam and Y Building up to S Building and University Gate */
  const homeView = () => fitBox([project(40, 850), project(746, 84, 62), project(200, 1100), project(810, 420)], 1.03)
  useImperativeHandle(ref, () => ({
    flyTo: (p, o = {}) => { const g = grid(p), q = project(g[0], g[1], o.h ?? 0), z = Math.max(S.current.z, o.zoom ?? 1700), c = centre(q[0], q[1], z); animate(c[0], c[1], z) },
    fit: pts => animate(...fitBox(pts.map(p => project(p[0], p[1])))),
    zoom: k => { const s = S.current; animate(s.x, s.y, s.z * k, 260) },
    whole: () => animate(.5, .5, limits()[0]),
    home: () => animate(...homeView()),
    // the opening: fall from high above to the usual view, tilting from looking down to the picture's own angle
    dive: ms => { const s = S.current, [x, y, z] = homeView(); if (!ms || reduce()) { animate(x, y, z); return }
      s.vx = s.vy = 0; s.anim = { t: performance.now(), d: ms, a: [.5, .5, Math.log(limits()[0] * .5)], b: [x, y, Math.log(z)], fall: true }; touch()
      cv.current!.animate([{ transform: 'perspective(1000px) rotateX(46deg) scale(1.5)' }, { transform: 'perspective(1000px) rotateX(0deg) scale(1)' }], { duration: ms, easing: 'cubic-bezier(.45,.05,.2,1)' }) },
  }), [])

  useEffect(() => {
    const s = S.current, el = box.current!, c = cv.current!, g = c.getContext('2d', { alpha: false })!
    let raf = 0, dpr = 1
    s.base = img(`${BASE}map/base.webp`, () => { s.ready = true; touch() })
    const size = () => { const r = el.getBoundingClientRect(), first = !s.w; s.w = r.width; s.h = r.height; dpr = Math.min(3, devicePixelRatio || 1); c.width = Math.round(s.w * dpr); c.height = Math.round(s.h * dpr); if (first && s.w) { 
      const [x, y, z] = homeView(); s.x = x; s.y = y; s.z = z } clamp(); touch() }
    const ro = new ResizeObserver(size); ro.observe(el); size()
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw)
      if (s.anim) { const { t, d, a, b, fall } = s.anim, k = Math.min(1, Math.max(0, (now - t) / d)), e = fall ? (k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2) : 1 - (1 - k) ** 3; s.x = a[0] + (b[0] - a[0]) * e; s.y = a[1] + (b[1] - a[1]) * e; s.z = Math.exp(a[2] + (b[2] - a[2]) * e); if (k >= 1) s.anim = null; s.dirty = true }
      else if (Math.abs(s.vx) + Math.abs(s.vy) > .05) { s.x -= s.vx / s.z; s.y -= s.vy / s.z; s.vx *= .93; s.vy *= .93; clamp(); s.dirty = true }
      const rt = P.current.route
      if (!s.dirty || !s.w) return; s.dirty = false
      const ox = s.w / 2 - s.x * s.z, oy = s.h / 2 - s.y * s.z
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#e8f3f4'; g.fillRect(0, 0, s.w, s.h); g.imageSmoothingQuality = 'high'
      if (s.ready) g.drawImage(s.base!, ox, oy, s.z, s.z)
      if (s.z * dpr > 1700) { const t = s.z / N, x0 = Math.max(0, Math.floor(-ox / t)), x1 = Math.min(N - 1, Math.floor((s.w - ox) / t)), y0 = Math.max(0, Math.floor(-oy / t)), y1 = Math.min(N - 1, Math.floor((s.h - oy) / t))
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = `${y}_${x}`; let i = s.tiles.get(k); if (!i) { i = img(`${BASE}map/${k}.webp`, touch); s.tiles.set(k, i) } else { s.tiles.delete(k); s.tiles.set(k, i) } if ((i as any).ok) { const X = Math.round((ox + x * t) * dpr) / dpr, Y = Math.round((oy + y * t) * dpr) / dpr; g.drawImage(i, X, Y, Math.round((ox + (x + 1) * t) * dpr) / dpr - X, Math.round((oy + (y + 1) * t) * dpr) / dpr - Y) } }
        const keep = (x1 - x0 + 1) * (y1 - y0 + 1) + 10; while (s.tiles.size > keep) s.tiles.delete(s.tiles.keys().next().value!) }
      const at = (x: number, y: number, h = 0) => { const q = project(x, y, h); return [ox + q[0] * s.z, oy + q[1] * s.z] }
      if (rt) { g.lineJoin = g.lineCap = 'round'; const line = () => { g.beginPath(); rt.pts.forEach((p, i) => { const q = at(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]) }) }
        line(); g.strokeStyle = '#1b292540'; g.lineWidth = 11; g.stroke(); line(); g.strokeStyle = '#ffffff'; g.lineWidth = 8.5; g.stroke(); line(); g.strokeStyle = '#1f6fb5'; g.lineWidth = 5; g.stroke() }
      // pins
      const kids = layer.current!.children, pins = P.current.pins
      const relabel = Math.abs(Math.log(s.z / (s.lab || 1))) > .06
      const pos = pins.map(({ p }) => { const q = grid(p); return at(q[0], q[1], p.h) })
      if (relabel) { s.lab = s.z; const taken: [number, number[]][] = []; const hit = (b: number[], me = -1) => taken.some(([i, t]) => i !== me && b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1])
        const order = pins.map((_, i) => i).sort((a, b) => (pins[b].p.id === P.current.selected ? 99 : pins[b].p.pr) - (pins[a].p.id === P.current.selected ? 99 : pins[a].p.pr))
        const shown = new Set<number>()
        for (const i of order) { const [x, y] = pos[i], r = pins[i].big ? 16 : 13, icon = [x - r, y - r * 2 - 6, x + r, y]; if (pins[i].big || pins[i].p.id === P.current.selected || !hit(icon)) { shown.add(i); taken.push([i, icon]) } }
        for (const i of order) { const e = kids[i] as HTMLElement; if (!e) continue; if (!shown.has(i)) { e.dataset.s = '0'; continue } const [x, y] = pos[i], sel = pins[i].p.id === P.current.selected, lw = Math.min(150, pins[i].label.length * 7.2 + 8) / 2, text = [x - lw, y, x + lw, y + 18]; const lab = sel || (!hit(text, i) && s.z > (pins[i].p.pr >= 9 ? 0 : 1100)); e.dataset.s = lab ? '2' : '1'; if (lab) taken.push([i, text]) } }
      for (let i = 0; i < pins.length; i++) { const e = kids[i] as HTMLElement; if (e) e.style.transform = `translate(${pos[i][0].toFixed(1)}px,${pos[i][1].toFixed(1)}px)` }
      const me = P.current.me, dot = kids[pins.length] as HTMLElement
      if (dot) { if (me) { const q = grid(me), a = at(q[0], q[1]), b = at(q[0] + me.acc / .762, q[1]); dot.style.transform = `translate(${a[0]}px,${a[1]}px)`; dot.style.setProperty('--r', Math.min(160, Math.hypot(b[0] - a[0], b[1] - a[1])) + 'px'); dot.style.display = '' } else dot.style.display = 'none' }
    }
    raf = requestAnimationFrame(draw)

    // gestures
    const pt = new Map<number, [number, number]>(); let moved = 0, last = 0, lastTap = 0, pinch = 0
    const zoomAt = (cx: number, cy: number, z: number) => { const [a, b] = limits(); z = Math.min(b, Math.max(a, z)); const dx = cx - s.w / 2, dy = cy - s.h / 2; s.x += dx / s.z - dx / z; s.y += dy / s.z - dy / z; s.z = z; clamp(); touch() }
    const rel = (e: PointerEvent | WheelEvent): [number, number] => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
    const down = (e: PointerEvent) => { if ((e.target as HTMLElement).closest('.pin')) { moved = 0; } pt.set(e.pointerId, rel(e)); s.anim = null; s.vx = s.vy = 0; if (pt.size === 1) moved = 0; pinch = 0 }
    const move = (e: PointerEvent) => { const o = pt.get(e.pointerId); if (!o) return; const n = rel(e)
      if (pt.size === 1) { const dx = n[0] - o[0], dy = n[1] - o[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 6) { if (!el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId); s.x -= dx / s.z; s.y -= dy / s.z; s.vx = s.vx * .4 + dx * .6; s.vy = s.vy * .4 + dy * .6; last = performance.now(); clamp(); touch() } pt.set(e.pointerId, n) }
      else { const before = [...pt.values()]; pt.set(e.pointerId, n); const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m0 = [(before[0][0] + before[1][0]) / 2, (before[0][1] + before[1][1]) / 2]; s.x -= (m[0] - m0[0]) / s.z; s.y -= (m[1] - m0[1]) / s.z; if (pinch) zoomAt(m[0], m[1], s.z * d / pinch); pinch = d; moved = 99 } }
    const up = (e: PointerEvent) => { const o = pt.get(e.pointerId); pt.delete(e.pointerId); if (pt.size) { pinch = 0; return } if (performance.now() - last > 70) s.vx = s.vy = 0
      if (!o || moved > 6 || e.type === 'pointercancel' || (e.target as HTMLElement).closest('.pin')) return
      const now = performance.now(), ox = s.w / 2 - s.x * s.z, oy = s.h / 2 - s.y * s.z
      if (P.current.onPoint) { P.current.onPoint(ungrid(unproject((o[0] - ox) / s.z, (o[1] - oy) / s.z))); return }
      if (now - lastTap < 300) { lastTap = 0; const z = s.z * 1.9, dx = o[0] - s.w / 2, dy = o[1] - s.h / 2; animate(s.x + dx / s.z - dx / z, s.y + dy / s.z - dy / z, z, 300); return }
      lastTap = now; let best: string | null = null, bd = 46; for (const { p } of P.current.pins) { const q = grid(p), a = project(q[0], q[1], p.h / 2), d = Math.hypot(ox + a[0] * s.z - o[0], oy + a[1] * s.z - o[1]); if (d < bd) { bd = d; best = p.id } } P.current.onPick(best) }
    const wheel = (e: WheelEvent) => { e.preventDefault(); s.anim = null; const [x, y] = rel(e); zoomAt(x, y, s.z * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016))) }
    const key = (e: KeyboardEvent) => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { e.preventDefault(); animate(s.x + k[0] * 120 / s.z, s.y + k[1] * 120 / s.z, s.z, 200) } else if (e.key === '+' || e.key === '=') animate(s.x, s.y, s.z * 1.4, 200); else if (e.key === '-') animate(s.x, s.y, s.z / 1.4, 200) }
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('keydown', key)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel); el.removeEventListener('keydown', key) }
  }, [])
  useEffect(() => { S.current.lab = 0; touch() }, [props.pins, props.selected, props.route, props.me])

  return <div className="map" ref={box} tabIndex={0} role="application" aria-label="Campus map">
    <canvas ref={cv} />
    <div className="pins" ref={layer}>
      {props.pins.map(({ p, label, node, big }) => <button key={p.id} className={`pin c-${p.cat}${big ? ' big' : ''}${p.confirmed === false ? ' tbd' : ''}${props.selected === p.id ? ' on' : ''}`} onClick={() => props.onPick(p.id)} aria-label={label} data-s="0"><span className="mk">{node}</span><span className="lb">{label}</span></button>)}
      <div className="me" style={{ display: 'none' }}><i /><b /></div>
    </div>
  </div>
})
