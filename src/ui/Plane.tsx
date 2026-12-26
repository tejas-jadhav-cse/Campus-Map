import { useEffect, useRef } from 'react'

const BASE = import.meta.env.BASE_URL
const load = (f: string) => { const i = new Image(); i.src = `${BASE}plane/${f}.webp`; return i.decode().then(() => i) }
const FRAMES = 8, CW = 520, CH = 380, TAIL = [.1618, .6747] // the plane picture: propeller positions, size of one, where the rope starts
const SLOPE = Math.tan(35 * Math.PI / 180) * Math.sin(39 * Math.PI / 180) // level flight, 35 degrees away from us, seen from the height of the campus view

/**
 * A small plane that pulls the university flag across the campus, from the lower left to the upper right, coming closer as it flies.
 * left: width of a side panel it flies out from behind; low: the lower part is covered by the welcome card.
 * It passes once after landing and then now and then, only while the map is free (quiet = false).
 */
export default function Plane({ quiet, left, low }: { quiet: boolean; left: number; low: boolean }) {
  const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), sh = useRef<HTMLCanvasElement>(null), q = useRef(quiet), at = useRef({ left, low }); q.current = quiet; at.current = { left, low }
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0, timer = 0, off = false, first = true
    Promise.all(['plane', 'shadow', 'logo'].map(load)).then(([plane, shadow, logo]) => {
      const fly = () => {
        if (off) return; if (document.hidden || (q.current && !first)) { timer = window.setTimeout(fly, 5000); return } first = false
        const { left, low } = at.current, W = innerWidth, H = innerHeight, V = W - left, tallScreen = V < H, c = cv.current!, s = sh.current!, g = c.getContext('2d')!, d = s.getContext('2d')!, dpr = Math.min(2, devicePixelRatio || 1)
        const flag = Math.max(250, Math.min(V * .72, H * .66, 600)), tall = flag * logo.height / logo.width * .95, pw = flag * .56, ph = pw * CH / CW, rope = flag * .13, pad = tall * .5
        const w = Math.ceil(flag + rope + pw + pad), rise = (flag + rope) * SLOPE, h = Math.ceil(rise + ph + tall + pad)
        // plane at the right, rope from its tail, flag behind and lower: everything on one level line
        const px = w - pw, py = 0, tx = px + TAIL[0] * pw, ty = py + TAIL[1] * ph, fx = Math.round((tx - rope) * dpr) / dpr, fy = ty + rope * SLOPE
        for (const e of [c, s]) { e.width = w * dpr; e.height = h * dpr; e.style.width = w + 'px'; e.style.height = h + 'px' }
        // shadow on the ground: soft, drawn once
        d.setTransform(dpr, 0, 0, dpr, 0, 0); d.drawImage(shadow, px, py, pw, ph); d.lineCap = 'round'; for (let i = 0; i < 6; i++) { d.strokeStyle = 'rgb(0 0 0/.16)'; d.lineWidth = tall * (.05 + i * .035); d.beginPath(); d.moveTo(fx, fy); d.lineTo(fx - flag, fy + flag * SLOPE); d.stroke() }

        // the waving flag, drawn once as a loop of ready pictures; in flight only one of them is shown per frame
        const top = tall * .8, bw = flag + rope + 6, bh = flag * SLOPE + top * 2 + rope * SLOPE, bs = Math.min(dpr, (V < 900 ? 660 : 940) / bw), bx = fx - flag - 3, by = ty - top // box of the flag inside the whole picture
        const dx = 2 / bs, strips = Math.round(flag / dx), sw = logo.width / strips, FX = Math.round((fx - bx) * bs) / bs, FY = fy - by
        const shades = Array.from({ length: 41 }, (_, i) => { const l = (i - 20) / 20; return l > 0 ? `rgb(14 22 30/${(l * .34).toFixed(3)})` : `rgb(255 255 255/${(-l * .3).toFixed(3)})` })
        const cloth = (phase: number) => {
          const k = document.createElement('canvas'); k.width = Math.ceil(bw * bs); k.height = Math.ceil(bh * bs); const g = k.getContext('2d')!; g.scale(bs, bs)
          const wave = (u: number) => { const a = tall * (.02 + .17 * u); return a * Math.sin(u * 9.5 - phase) + a * .35 * Math.sin(u * 17 - phase * 2 + 1) } // u: 0 at the rope, 1 at the free end
          const y0 = wave(0), X = tx - bx, Y = ty - by
          g.strokeStyle = '#2b2f28'; g.lineWidth = Math.max(1, flag / 420); for (const n of [-.5, 0, .5]) { g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo((X + FX) / 2, (Y + FY + n * tall) / 2 + 2, FX + 1, FY + y0 + n * tall); g.stroke() }
          for (let i = strips - 1; i >= 0; i--) { // the logo, cut in slices exactly two dots wide that ride the wave
            const u = 1 - i / strips, x = FX - (strips - i) * dx, y = FY + u * flag * SLOPE + wave(u) - tall / 2, lean = (wave(u + .01) - wave(u - .01)) / (flag * .02), ht = tall * (1 - Math.min(.05, Math.abs(lean) * .12))
            g.drawImage(logo, i * sw, 0, sw, logo.height, x, y, dx, ht); g.fillStyle = shades[Math.max(0, Math.min(40, Math.round(20 + lean * 27)))]; g.fillRect(x, y, dx, ht)
          }
          g.strokeStyle = '#c40a12'; g.lineCap = 'round'; g.lineWidth = Math.max(2.5, flag / 110); g.beginPath(); g.moveTo(FX, FY + y0 - tall * .54); g.lineTo(FX, FY + y0 + tall * .54); g.stroke()
          return k
        }
        const LOOP = 28, PERIOD = .9, loop: HTMLCanvasElement[] = []
        const paint = (t: number) => {
          g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
          g.drawImage(loop[Math.floor(t / PERIOD * LOOP) % LOOP], bx, by, bw, bh)
          g.drawImage(plane, (Math.floor(t * 46) % FRAMES) * CW, 0, CW, CH, px, py + Math.sin(t * 2.1) * 1.5, pw, ph)
        }
        // the path crosses the upper middle of the screen; growing makes it come closer
        const S0 = .72, S1 = 1.12, cx = w * .52, cy = h * .5, climb = tallScreen ? .74 : SLOPE + .06, tilt = Math.atan(SLOPE) - Math.atan(climb), X0 = left - w * S0 * .56, X1 = W + w * S1 * .56, midX = left + V * (tallScreen ? .6 : .52), midY = low ? H * .24 : H * (tallScreen ? .44 : .47)
        const ms = 9500 + (X1 - X0) * 2.6, node = box.current!; let t0 = 0
        const step = (now: number) => {
          const k = Math.min(1, (now - t0) / ms), t = (now - t0) / 1000, z = S0 + (S1 - S0) * k * k * (3 - 2 * k), x = X0 + (X1 - X0) * k, y = midY - (x - midX) * climb + Math.sin(t * 1.3) * 4
          c.style.transform = `translate3d(${(x - cx).toFixed(2)}px,${(y - cy).toFixed(2)}px,0) rotate(${(tilt + Math.sin(t * .9) * .012).toFixed(4)}rad) scale(${z.toFixed(4)})`
          s.style.transform = `translate3d(${(x - cx + 70 * z).toFixed(2)}px,${(y - cy + 150 * z).toFixed(2)}px,0) rotate(${tilt.toFixed(4)}rad) scale(${(z * .92).toFixed(4)})`
          paint(t); if (k < 1 && !off) raf = requestAnimationFrame(step); else { node.style.display = 'none'; timer = window.setTimeout(fly, 75000) }
        }
        const prepare = () => { if (off) return; loop.push(cloth(loop.length / LOOP * Math.PI * 2)); if (loop.length < LOOP) raf = requestAnimationFrame(prepare); else { t0 = performance.now(); paint(0); node.style.display = 'block'; raf = requestAnimationFrame(step) } }
        raf = requestAnimationFrame(prepare)
      }
      if (!off) timer = window.setTimeout(fly, 900)
    }).catch(() => {})
    return () => { off = true; cancelAnimationFrame(raf); clearTimeout(timer) }
  }, [])
  return <div className="plane" ref={box} aria-hidden="true"><canvas ref={sh} /><canvas ref={cv} /></div>
}
