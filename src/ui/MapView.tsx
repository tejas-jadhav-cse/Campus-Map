import { useEffect, useImperativeHandle, useRef, forwardRef, type ReactNode } from 'react'
import { VIEW, grid, project, unproject, ungrid, type LL, type Place, type Route } from '../lib/geo'
import { billboard, sponsors } from '../../scripts/scene/geometry.js'
import board from '../data/billboard.json'
import sponsor from '../data/sponsors.json'
import tour from '../data/cart.json'
import { CARTS, spot } from './carts'

export type MapApi = { flyTo: (p: LL, o?: { h?: number; zoom?: number }) => void; fit: (pts: [number, number][], room?: number) => void; zoom: (k: number) => void; whole: () => void; home: (ms?: number) => void; prepare: () => void; dive: (ms: number, to?: Place) => void }
type Pin = { p: Place; label: string; node: ReactNode; big?: boolean }
type Props = { pins: Pin[]; selected?: string | null; route?: Route | null; me?: (LL & { acc: number }) | null; onPick: (id: string | null) => void; onPoint?: (p: LL) => void; onAd: (i: number) => void; cartText: (stop: string, wait: boolean) => string[]; pad: { top: number; bottom: number; left: number }; hide: { left: number; bottom: number }; onEnd?: (end: 'in' | 'out' | null) => void }

const BASE = import.meta.env.BASE_URL
const N = VIEW.W / VIEW.tile
const img = (src: string, done: () => void) => { const i = new Image(); i.decoding = 'async'; i.src = src; i.decode().then(() => { (i as any).ok = true; done() }).catch(() => {}); return i }
// the billboard's screen on the picture: top left, top right, bottom left, bottom right
const SCREEN = (() => { const { at: [x, y], w, h, lift, turn } = billboard, c = Math.cos(turn) * w / 2, s = Math.sin(turn) * w / 2; return [[-1, lift + h], [1, lift + h], [-1, lift], [1, lift]].map(([k, z]) => project(x + k * c, y - k * s, z)) })()
// the ads on the cricket ground, same corner order: boards painted on the grass, and upright ones along the far boundary
const MATS = (() => { const { at, mats, shape, slant } = sponsors, [u, v] = project(at[0], at[1]); return mats.map(([x, y, w]) => { const h = w / shape, k = w * slant; return [[-w + k, -h], [w + k, -h], [-w - k, h], [w - k, h]].map(([a, b]) => [u + (x + a / 2) / VIEW.W, v + (y + b / 2) / VIEW.H]) }) })()
const RING = (() => { const { at, ring: { rx, ry, h, rows, each } } = sponsors, p = (a: number, z: number) => project(at[0] + rx * Math.cos(a * Math.PI / 180), at[1] + ry * Math.sin(a * Math.PI / 180), z)
  return rows.flatMap(([a, b]) => { const n = Math.round((b - a) / each), d = (b - a) / n; return Array.from({ length: n }, (_, i) => { const l = a + i * d + .25, r = a + (i + 1) * d - .25; return [p(l, h), p(r, h), p(l, 0), p(r, 0)] }) }) })()
const UNIT = VIEW.W / 1430 // pixels of the map picture for one grid unit
const FADE = 500
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export default forwardRef<MapApi, Props>(function MapView(props, ref) {
  const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), layer = useRef<HTMLDivElement>(null)
  const P = useRef(props); P.current = props
  const carts = useRef<HTMLDivElement>(null), tag = useRef<HTMLDivElement>(null)
  const S = useRef({ x: .5, y: .5, z: 800, w: 0, h: 0, dirty: true, lab: 0, vx: 0, vy: 0, gx: 0, gy: 0, anim: null as null | { t: number; d: number; a: number[]; b: number[]; c?: number[]; soft?: boolean }, born: new Map<string, number>(), px: 0, py: 0, pz: 0, tiles: new Map<string, HTMLImageElement>(), base: null as HTMLImageElement | null, ready: false, follow: -1, fz: 0, end: null as 'in' | 'out' | null, light: false })
  const wake = useRef(() => {}), resize = useRef(() => {})
  const touch = () => { S.current.dirty = true; wake.current() }

  // x, y: picture position (0..1) at the screen centre. z: picture width in css px.
  // The land always fills the screen: the view can never go past the edge of the picture.
  // hide: parts of the screen under a panel, where the edge may be, because nobody can see it there.
  const limits = () => { const s = S.current, { left, bottom } = P.current.hide, min = Math.max(s.w - left, s.h - bottom); return [min, Math.max(min * 2, 6200)] }
  const inside = (x: number, y: number, z: number) => { const s = S.current, { left, bottom } = P.current.hide, a = s.w / 2 / z, b = s.h / 2 / z; return [Math.min(1 - a, Math.max(a - left / z, x)), Math.min(1 - b + bottom / z, Math.max(b, y))] }
  const clamp = () => { const s = S.current, [a, b] = limits(); s.z = Math.min(b, Math.max(a, s.z)); const [x, y] = inside(s.x, s.y, s.z); if (x !== s.x) s.vx = 0; if (y !== s.y) s.vy = 0; s.x = x; s.y = y }
  const animate = (x: number, y: number, z: number, d = 650, soft = false) => { const s = S.current; s.follow = -1; const [a, b] = limits(); z = Math.min(b, Math.max(a, z)); [x, y] = inside(x, y, z); s.vx = s.vy = 0; if (reduce()) { s.x = x; s.y = y; s.z = z; s.lab = 0; touch(); return } s.anim = { t: performance.now(), d, soft, a: [s.x, s.y, Math.log(s.z)], b: [x, y, Math.log(z)] }; touch() }
  const centre = (u: number, w: number, z: number) => { const { pad } = P.current; return [u - pad.left / 2 / z, w - (pad.top - pad.bottom) / 2 / z] as const }
  const fitBox = (pts: number[][], m = 1.25, max = 2600) => { const s = S.current, { pad } = P.current; const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); const W = Math.max(.03, Math.max(...xs) - Math.min(...xs)), H = Math.max(.03, Math.max(...ys) - Math.min(...ys)); const z = Math.min(max, (s.w - pad.left) / W / m, (s.h - pad.top - pad.bottom) / H / m); const c = centre((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2, z); return [c[0], c[1], z] as const }
  /** The event diagonal: from the dam and Y Building up to S Building and University Gate */
  const homeView = () => fitBox([project(40, 850), project(746, 84, 62), project(200, 1100), project(810, 420)], 1.03)
  useImperativeHandle(ref, () => ({
    flyTo: (p, o = {}) => { const g = grid(p), q = project(g[0], g[1], o.h ?? 0), z = Math.max(S.current.z, o.zoom ?? 1700), c = centre(q[0], q[1], z); animate(c[0], c[1], z) },
    fit: (pts, room) => animate(...fitBox(pts.map(p => project(p[0], p[1])), room)),
    zoom: k => { const s = S.current; if (s.follow >= 0) { const [a, b] = limits(); s.fz = Math.min(b, Math.max(a, s.fz * k)); return } animate(s.x, s.y, s.z * k, 260) },
    whole: () => animate(.5, .5, limits()[0]),
    home: ms => { const [x, y, z] = homeView(); animate(x, y, z, ms, !!ms) },
    // the opening: wait over the countryside by the highway, then fly along it to the campus
    prepare: () => { const s = S.current; if (reduce()) return; s.light = true; resize.current(); s.x = .66; s.y = .1; s.z = Math.max(limits()[0] * 1.5, 1500); clamp(); touch() },
    dive: (ms, to) => { const s = S.current; let [x, y, z]: readonly number[] = homeView(); if (to) { const g = grid(to), q = project(g[0], g[1], to.h / 2); z = Math.max(limits()[0] * 1.15, 1900); [x, y] = centre(q[0], q[1], z) }
      if (!ms || reduce()) { animate(x, y, z, 1); return }
      z = Math.min(limits()[1], Math.max(limits()[0], z)); [x, y] = inside(x, y, z)
      s.vx = s.vy = 0; s.anim = { t: performance.now(), d: ms, soft: true, a: [s.x, s.y, Math.log(s.z)], b: [x, y, Math.log(z)], c: [(s.x + x) / 2 + .02, Math.min(s.y, y) - .02] }; touch()
      // the camera looks ahead while flying and settles at the picture's own angle
      cv.current!.animate([{ transform: 'perspective(900px) rotateX(30deg) scale(1.62)' }, { transform: 'perspective(900px) rotateX(0deg) scale(1)' }], { duration: ms, easing: 'cubic-bezier(.5,0,.15,1)' }) },
  }), [])

  useEffect(() => {
    const s = S.current, el = box.current!, c = cv.current!, g = c.getContext('2d', { alpha: false })!
    let raf = 0, dpr = 1, cap = 3, slow = 0, prev = 0
    wake.current = () => { if (!raf) raf = requestAnimationFrame(n => { chase(n); draw(n); drive(n) }) }
    s.base = img(`${BASE}map/base.webp`, () => { s.ready = true; touch() })
    const size = () => { const r = el.getBoundingClientRect(), first = !s.w; s.w = r.width; s.h = r.height; dpr = Math.min(s.light ? Math.min(cap, 1.7) : cap, devicePixelRatio || 1); c.width = Math.round(s.w * dpr); c.height = Math.round(s.h * dpr); if (first && s.w) { 
      const [x, y, z] = homeView(); s.x = x; s.y = y; s.z = z } clamp(); touch() }
    resize.current = size
    const ro = new ResizeObserver(size); ro.observe(el); size()
    // ads on the billboard: one after another, with a soft change
    const ads = board.ads.map(a => img(BASE + a.image, touch)); let ad = 0, old = -1, since = -1e9
    const turn = ads.length > 1 ? setInterval(() => { if (document.hidden) return; for (let k = 1; k < ads.length; k++) { const j = (ad + k) % ads.length; if ((ads[j] as any).ok) { old = ad; ad = j; since = performance.now(); touch(); return } } }, Math.max(2, board.seconds) * 1000) : 0
    const screen = (ox: number, oy: number) => SCREEN.map(q => [ox + q[0] * s.z, oy + q[1] * s.z])
    const paint = (m: any, q: number[][], al: number, W = 16, H = 9) => { if (!m?.ok) return; const k = Math.min(W / m.naturalWidth, H / m.naturalHeight), w = m.naturalWidth * k / W, h = m.naturalHeight * k / H // the whole ad is always seen
      g.save(); g.globalAlpha = al; g.transform(q[1][0] - q[0][0], q[1][1] - q[0][1], q[2][0] - q[0][0], q[2][1] - q[0][1], q[0][0], q[0][1]); g.drawImage(m, (1 - w) / 2, (1 - h) / 2, w, h); g.restore() }
    const poster = (i: number, q: number[][], al: number) => paint(ads[i], q, al)
    // ads on the cricket ground
    const logos = sponsor.boards.map(f => img(BASE + f, touch)), strips = sponsor.ring.map(f => img(BASE + f, touch))
    const area = (c: string, ...p: number[][]) => { g.fillStyle = c; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill() }
    const mix = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
    const cricket = (ox: number, oy: number) => { const on = (b: number[][]) => b.map(p => [ox + p[0] * s.z, oy + p[1] * s.z]), px = s.z / VIEW.W
      const [l] = on(MATS[0]), r = on(RING[RING.length - 1])[1], [, , , d] = on(MATS[1]), [, t] = on(RING[RING.length - 4]); if (r[0] < 0 || l[0] > s.w + 400 * px || d[1] < 0 || t[1] > s.h + 200 * px) return
      RING.forEach((b, i) => { const m = strips[i % strips.length] as any; if (!m.ok) return; const [tl, tr, bl, br] = on(b), e = 5 * px
        area('#0a180855', bl, br, [br[0] + 16 * px, br[1] - 9 * px], [bl[0] + 16 * px, bl[1] - 9 * px]) // shadow behind
        area('#171c20', [tl[0] - e, tl[1] - e], [tr[0] + e, tr[1] - e], [br[0] + e, br[1] + e], [bl[0] - e, bl[1] + e]); paint(m, [tl, tr, bl, br], 1, 4, 1) })
      // flat paint with a painted shadow on the right, which makes the boards look upright
      MATS.forEach((b, i) => { const m = logos[i] as any; if (!m?.ok) return; const q = on(b), [tl, tr, bl, br] = q, w = tr[0] - tl[0], c = mix(tr, br, .5)
        area('#0c1f09d9', br, mix(tr, br, .36), [c[0] + w * .085, c[1]]); area('#0c1f0966', bl, br, [br[0] - w * .01, br[1] + w * .018], [bl[0] + w * .01, bl[1] + w * .018])
        paint(m, q, 1, sponsors.shape, 1); g.strokeStyle = '#ffffffe6'; g.lineWidth = Math.max(.6, w * .009); g.lineJoin = 'miter'; g.beginPath(); for (const p of [tl, tr, br, bl]) g.lineTo(p[0], p[1]); g.closePath(); g.stroke() })
    }

    // golf carts: small canvases over the map that move on their own, so the map itself is not drawn again for them
    const sheet = img(`${BASE}cart/cart.webp`, () => wake.current()), hide = new Map<string, HTMLImageElement>(), cars = [...carts.current!.children] as HTMLElement[], still = reduce()
    const seconds = () => still ? 3 : Date.now() / 1000
    const size1 = () => { return Math.max(10 * UNIT * s.z / VIEW.W, 25) / 10 * tour.frame } // never too small to see
    const cartAt = (i: number) => { const c = spot(i, seconds()), [u, w] = project(c.x, c.y); return { ...c, u, w } }
    let clock = 0, rest = 0, said = '', look = 0, seen = true
    /** the camera stays with the cart that was tapped */
    const chase = (now: number) => { if (s.follow < 0) return; const dt = Math.min(50, now - clock), c = cartAt(s.follow), k = 1 - Math.exp(-dt / 240); s.z = Math.exp(Math.log(s.z) + (Math.log(s.fz) - Math.log(s.z)) * k); const [x, y] = centre(c.u, c.w, s.z); s.x += (x - s.x) * k; s.y += (y - s.y) * k; clamp(); s.dirty = true }
    const drive = (now: number) => {
      clock = now; if (!(sheet as any).ok || !s.w) return
      if (now - look > 400) { look = now; seen = getComputedStyle(el).visibility !== 'hidden' }
      const F = size1(), n = Math.round(F * dpr), ox = s.w / 2 - s.x * s.z, oy = s.h / 2 - s.y * s.z, tile = s.z / 4; let any = false
      if (seen) cars.forEach((e, i) => {
        const c = cartAt(i), X = ox + c.u * s.z, Y = oy + c.w * s.z, l = X - F / 2, t = Y - tour.foot * F, on = l < s.w && l + F > 0 && t < s.h && t + F > 0
        if (e.dataset.on !== String(+on)) e.dataset.on = String(+on); if (!on) return; any = true
        const v = e.firstElementChild as HTMLCanvasElement, h = v.getContext('2d')!; if (v.width !== n) { v.width = v.height = n; v.style.width = v.style.height = F + 'px' } else h.clearRect(0, 0, n, n)
        const f = ((Math.round(c.dir / (Math.PI * 2) * tour.dirs) % tour.dirs) + tour.dirs) % tour.dirs, q = tour.px, k = n / F
        h.imageSmoothingQuality = 'high'; h.globalCompositeOperation = 'source-over'; h.drawImage(sheet, f % tour.cols * q, Math.floor(f / tour.cols) * q, q, q, 0, 0, n, n)
        // trees and buildings in front of the road
        h.globalCompositeOperation = 'destination-out'; h.globalAlpha = i === s.follow || F < 54 ? .62 : 1 // the followed cart, and carts seen from far, shine through
        for (let r = Math.floor((t - oy) / tile); r <= Math.floor((t + F - oy) / tile); r++) for (let a = Math.floor((l - ox) / tile); a <= Math.floor((l + F - ox) / tile); a++) { const id = `${r}_${a}`; if (!tour.hide.includes(id)) continue; let m = hide.get(id); if (!m) hide.set(id, m = img(`${BASE}cart/${id}.webp`, () => wake.current())); if ((m as any).ok) h.drawImage(m, (ox + a * tile - l) * k, (oy + r * tile - t) * k, tile * k, tile * k) }
        h.globalAlpha = 1; e.style.transform = `translate3d(${l.toFixed(2)}px,${t.toFixed(2)}px,0)`
        if (i === s.follow) { const T = tag.current!, id = c.stop + c.wait, words = P.current.cartText(c.stop, c.wait), all = id + words.join(); if (all !== said) { said = all; const [a, b] = T.firstElementChild!.children; a.textContent = words[0]; b.textContent = words[1] } T.style.transform = `translate3d(${X.toFixed(2)}px,${(Y - F * .34).toFixed(2)}px,0)` }
      })
      tag.current!.dataset.on = String(+(s.follow >= 0))
      if (still && s.follow < 0) return
      if (any || s.follow >= 0 && seen) wake.current(); else { clearTimeout(rest); rest = window.setTimeout(() => wake.current(), 350) } // nothing to see: look again a little later
    }
    const cartHit = (p: number[]) => { if (!(sheet as any).ok) return -1; const F = size1(), ox = s.w / 2 - s.x * s.z, oy = s.h / 2 - s.y * s.z; let best = -1, bd = Math.max(26, F * .34); for (let i = 0; i < CARTS; i++) { const c = cartAt(i), d = Math.hypot(ox + c.u * s.z - p[0], oy + c.w * s.z - F * .12 - p[1]); if (d < bd) { bd = d; best = i } } return best }
    const draw = (now: number) => {
      raf = 0; const dt = prev ? Math.min(50, now - prev) : 16; prev = 0
      if (s.anim) { const { t, d, a, b, c, soft } = s.anim, k = Math.min(1, Math.max(0, (now - t) / d)), e = soft ? k * k * k * (k * (k * 6 - 15) + 10) : 1 - (1 - k) ** 3, za = Math.exp(a[2]), zb = Math.exp(b[2]); s.z = Math.exp(a[2] + (b[2] - a[2]) * e)
        // when zooming, move so that the target stays put on the screen, like a real camera
        const m = c || Math.abs(za / zb - 1) < .02 ? e : (1 / za - 1 / s.z) / (1 / za - 1 / zb), at = (i: number) => c ? (1 - m) ** 2 * a[i] + 2 * m * (1 - m) * c[i] + m * m * b[i] : a[i] + (b[i] - a[i]) * m
        s.x = at(0); s.y = at(1); if (k >= 1) { s.x = b[0]; s.y = b[1]; s.z = zb; s.anim = null; if (s.light) { s.light = false; size() } /* full sharpness once landed */ } clamp(); s.dirty = true }
      else if (Math.abs(s.vx) + Math.abs(s.vy) < .02) s.vx = s.vy = 0
      else { // glide after a flick; speed is px per ms, so it feels the same on 60 Hz and 120 Hz screens
        s.x -= s.vx * dt / s.z; s.y -= s.vy * dt / s.z; const k = Math.exp(-dt / 260); s.vx *= k; s.vy *= k; clamp(); s.dirty = true }
      if (s.anim || s.vx || s.vy) { prev = now; wake.current(); if (dt > 30) { if (++slow > 12 && cap > 1.5) { cap = cap > 2 ? 2 : 1.5; slow = 0; size() } } else if (slow) slow -= .5 }
      const rt = P.current.route
      if (!s.dirty || !s.w) return; s.dirty = false
      { const [a, b] = limits(), end = s.z <= a * 1.004 ? 'out' : s.z >= b * .996 ? 'in' : null; if (end !== s.end) { s.end = end; P.current.onEnd?.(end) } } // tell the + and - buttons when there is nothing left to zoom
      const ox = s.w / 2 - s.x * s.z, oy = s.h / 2 - s.y * s.z
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#8aa75f'; g.fillRect(0, 0, s.w, s.h); g.imageSmoothingQuality = 'high'
      if (s.ready) { const edge = (sx: number, sy: number, tx: number, ty: number) => { g.save(); g.translate(tx, ty); g.scale(sx, sy); g.drawImage(s.base!, 0, 0, s.z, s.z); g.restore() }
        if (ox > 0) edge(-1, 1, ox, oy); if (oy + s.z < s.h) edge(1, -1, ox, oy + 2 * s.z) // slivers round a panel: continue the land
        g.drawImage(s.base!, ox, oy, s.z, s.z) }
      if (s.z * dpr > 1700) { const t = s.z / N, x0 = Math.max(0, Math.floor(-ox / t)), x1 = Math.min(N - 1, Math.floor((s.w - ox) / t)), y0 = Math.max(0, Math.floor(-oy / t)), y1 = Math.min(N - 1, Math.floor((s.h - oy) / t))
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = `${y}_${x}`; let i = s.tiles.get(k); if (!i) { i = img(`${BASE}map/${k}.webp`, touch); s.tiles.set(k, i) } else { s.tiles.delete(k); s.tiles.set(k, i) } if ((i as any).ok) { const b = s.born.get(k) ?? (s.born.set(k, now), now), al = Math.min(1, (now - b) / 220); if (al < 1) { s.dirty = true; wake.current() } g.globalAlpha = al; const X = Math.round((ox + x * t) * dpr) / dpr, Y = Math.round((oy + y * t) * dpr) / dpr; g.drawImage(i, X, Y, Math.round((ox + (x + 1) * t) * dpr) / dpr - X, Math.round((oy + (y + 1) * t) * dpr) / dpr - Y); g.globalAlpha = 1 } }
        const keep = (x1 - x0 + 1) * (y1 - y0 + 1) + 24; while (s.tiles.size > keep) { const k = s.tiles.keys().next().value!; s.tiles.delete(k); s.born.delete(k) } }
      cricket(ox, oy)
      { const q = screen(ox, oy); if (q[1][0] > 0 && q[0][0] < s.w && q[3][1] > 0 && q[0][1] < s.h) { const al = reduce() ? 1 : Math.min(1, Math.max(0, (now - since) / FADE)); if (al < 1) { poster(old, q, 1); s.dirty = true; wake.current() } poster(ad, q, al) } }
      const at = (x: number, y: number, h = 0) => { const q = project(x, y, h); return [ox + q[0] * s.z, oy + q[1] * s.z] }
      if (rt) { g.lineJoin = g.lineCap = 'round'; const line = () => { g.beginPath(); rt.pts.forEach((p, i) => { const q = at(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]) }) }
        line(); g.strokeStyle = '#1b292540'; g.lineWidth = 11; g.stroke(); line(); g.strokeStyle = '#ffffff'; g.lineWidth = 8.5; g.stroke(); line(); g.strokeStyle = '#1f6fb5'; g.lineWidth = 5; g.stroke() }
      // pins: while the size stays the same, the whole layer moves as one piece
      const L = layer.current!; if (s.lab && s.pz === s.z) { L.style.transform = `translate3d(${ox - s.px}px,${oy - s.py}px,0)`; return }
      s.px = ox; s.py = oy; s.pz = s.z; L.style.transform = 'translate3d(0,0,0)'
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
    touch()

    // gestures
    const pt = new Map<number, [number, number]>(); let moved = 0, last = 0, lastTap = 0, pinch = 0, hold: null | { p: [number, number]; z: number } = null
    const zoomAt = (cx: number, cy: number, z: number) => { const [a, b] = limits(); z = Math.min(b, Math.max(a, z)); const dx = cx - s.w / 2, dy = cy - s.h / 2; s.x += dx / s.z - dx / z; s.y += dy / s.z - dy / z; s.z = z; clamp(); touch() }
    const rel = (e: PointerEvent | WheelEvent): [number, number] => [e.clientX, e.clientY] // the map fills the window
    const down = (e: PointerEvent) => { if ((e.target as HTMLElement).closest('.pin')) { moved = 0; } pt.set(e.pointerId, rel(e)); s.anim = null; s.vx = s.vy = s.gx = s.gy = 0; if (pt.size === 1) moved = 0; pinch = 0; hold = pt.size === 1 && performance.now() - lastTap < 300 ? { p: rel(e), z: s.z } : null }
    const move = (e: PointerEvent) => { const o = pt.get(e.pointerId); if (!o) { if (e.pointerType === 'mouse') el.style.cursor = cartHit(rel(e)) >= 0 ? 'pointer' : ''; return } const n = rel(e)
      if (hold && pt.size === 1) { moved += Math.abs(n[1] - o[1]); pt.set(e.pointerId, n); if (moved > 6) zoomAt(hold.p[0], hold.p[1], hold.z * Math.exp((n[1] - hold.p[1]) / 130)); return } // tap, then hold and slide: zoom with one thumb
      if (pt.size === 1) { const dx = n[0] - o[0], dy = n[1] - o[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 6) { s.follow = -1; if (!el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId); s.x -= dx / s.z; s.y -= dy / s.z; const now = e.timeStamp, dt = Math.max(1, now - last); if (dt < 80) { const k = Math.min(1, dt / 40); s.gx += (dx / dt - s.gx) * k; s.gy += (dy / dt - s.gy) * k } else s.gx = s.gy = 0; last = now; clamp(); touch() } pt.set(e.pointerId, n) }
      else { s.follow = -1; const before = [...pt.values()]; pt.set(e.pointerId, n); const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m0 = [(before[0][0] + before[1][0]) / 2, (before[0][1] + before[1][1]) / 2]; s.x -= (m[0] - m0[0]) / s.z; s.y -= (m[1] - m0[1]) / s.z; if (pinch) zoomAt(m[0], m[1], s.z * d / pinch); pinch = d; moved = 99 } }
    const up = (e: PointerEvent) => { const o = pt.get(e.pointerId); pt.delete(e.pointerId); if (pt.size) { pinch = 0; s.gx = s.gy = 0; return } const wasHold = hold; hold = null; if (!wasHold && moved > 6 && e.timeStamp - last < 60) { s.vx = s.gx; s.vy = s.gy; touch() }
      if (!o || moved > 6 || e.type === 'pointercancel' || (e.target as HTMLElement).closest('.pin')) return
      const now = performance.now(), ox = s.w / 2 - s.x * s.z, oy = s.h / 2 - s.y * s.z
      if (P.current.onPoint) { P.current.onPoint(ungrid(unproject((o[0] - ox) / s.z, (o[1] - oy) / s.z))); return }
      { const q = screen(ox, oy), m = 8; if ((ads[ad] as any)?.ok && o[0] > q[0][0] - m && o[0] < q[1][0] + m && o[1] > Math.min(q[0][1], q[1][1]) - m && o[1] < Math.max(q[2][1], q[3][1]) + m) { lastTap = 0; P.current.onAd(ad); return } }
      { const i = cartHit(o); if (i >= 0) { lastTap = 0; const [a, b] = limits(); P.current.onPick(null); s.follow = i; s.fz = Math.min(b, Math.max(a, s.z, 3900)); cars[i].firstElementChild!.animate([{ transform: 'none' }, { transform: 'translateY(-14%) scale(1.12)' }, { transform: 'none' }, { transform: 'translateY(-4%)' }, { transform: 'none' }], { duration: still ? 0 : 520, easing: 'ease-out' }); navigator.vibrate?.(12); touch(); return } s.follow = -1; touch() }
      if (now - lastTap < 300) { lastTap = 0; const z = s.z * 1.9, dx = o[0] - s.w / 2, dy = o[1] - s.h / 2; animate(s.x + dx / s.z - dx / z, s.y + dy / s.z - dy / z, z, 300); return }
      lastTap = now; let best: string | null = null, bd = 46; for (const { p } of P.current.pins) { const q = grid(p), a = project(q[0], q[1], p.h / 2), d = Math.hypot(ox + a[0] * s.z - o[0], oy + a[1] * s.z - o[1]); if (d < bd) { bd = d; best = p.id } } P.current.onPick(best) }
    const wheel = (e: WheelEvent) => { e.preventDefault(); s.anim = null; if (s.follow >= 0) { const [a, b] = limits(); s.fz = Math.min(b, Math.max(a, s.fz * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)))); return } const [x, y] = rel(e); zoomAt(x, y, s.z * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016))) }
    const key = (e: KeyboardEvent) => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { e.preventDefault(); animate(s.x + k[0] * 120 / s.z, s.y + k[1] * 120 / s.z, s.z, 200) } else if (e.key === '+' || e.key === '=') animate(s.x, s.y, s.z * 1.4, 200); else if (e.key === '-') animate(s.x, s.y, s.z / 1.4, 200) }
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('keydown', key)
    return () => { clearInterval(turn); clearTimeout(rest); cancelAnimationFrame(raf); ro.disconnect(); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel); el.removeEventListener('keydown', key) }
  }, [])
  useEffect(() => { P.current.onEnd?.(S.current.end); touch() }, [props.onEnd]) // a layout that has the buttons starts with the right state
  useEffect(() => { S.current.lab = S.current.pz = 0; touch() }, [props.pins, props.selected, props.route, props.me])

  return <div className="map" ref={box} tabIndex={0} role="application" aria-label="Campus map">
    <canvas ref={cv} />
    <div className="carts" ref={carts} aria-hidden="true">{Array.from({ length: CARTS }, (_, i) => <div key={i} data-on="0"><canvas /></div>)}</div>
    <div className="pins" ref={layer}>
      {props.pins.map(({ p, label, node, big }) => <button key={p.id} className={`pin c-${p.cat}${big ? ' big' : ''}${p.confirmed === false ? ' tbd' : ''}${props.selected === p.id ? ' on' : ''}`} onClick={() => props.onPick(p.id)} aria-label={label} data-s="0"><span className="mk">{node}</span><span className="lb">{label}</span></button>)}
      <div className="me" style={{ display: 'none' }}><i /><b /></div>
    </div>
    <div className="carttag" ref={tag} data-on="0"><div><small /><b /></div></div>
  </div>
})
