// Ground height for the picture and for the app. Real elevation data, with level pads under buildings, grounds and lakes.
import D from './dem.js'
import { buildings, water, pit, arc, trunk, convo, lowerDig } from './geometry.js'
export const BASE = 683, EXAG = 2.5, UNIT = .762 // base metres, vertical exaggeration, metres per grid unit
const u = m => (m - BASE) / UNIT * EXAG
export const T0 = -420, TS = 2200, TN = 734, STEP = TS / (TN - 1)

// The source includes roofs and tree tops: take a low percentile of neighbours, then smooth.
const { w, h } = D, px = (a, i, j) => a[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))]
const low = D.d.map((_, k) => { const i = k % w, j = k / w | 0, v = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) v.push(px(D.d, i + a, j + b)); return v.sort((p, q) => p - q)[3] })
const K = [.06, .24, .4, .24, .06], blur = a => { const t = a.map((_, k) => K.reduce((s, c, n) => s + c * px(a, k % w + n - 2, k / w | 0), 0)); return t.map((_, k) => K.reduce((s, c, n) => s + c * px(t, k % w, (k / w | 0) + n - 2), 0)) }
const dem = blur(low)
/** Height from elevation data only, any place on the wide map */
export function raw(x, y) {
  const c = (73.6645 + x / 1300 * .0095 - D.x0) / D.rx - .5, r = (19.969 - y / 1310 * .009 - D.y0) / D.ry - .5
  const i = Math.floor(c), j = Math.floor(r), f = c - i, g = r - j, cu = (a, b, c2, d, t) => b + .5 * t * (c2 - a + t * (2 * a - 5 * b + 4 * c2 - d + t * (3 * (b - c2) + d - a)))
  const row = q => cu(px(dem, i - 1, q), px(dem, i, q), px(dem, i + 1, q), px(dem, i + 2, q), f)
  return u(cu(row(j - 1), row(j), row(j + 1), row(j + 2), g))
}
const of = id => buildings.find(b => b.id === id).pts
/** The campus is one level surface, except the climb from Foundation Gate (8 m lower) up to the fountain. Hills are kept only outside it and around the Convocation Ground. */
export const LEVEL = 680
export const campus = [[180, 215], [330, 120], [600, 40], [740, -10], [860, -50], [880, 60], [850, 190], [900, 262], [980, 292], [1040, 336], [1176, 358], [1180, 736], [1222, 742], [1222, 1130], [1110, 1150], [716, 1135], [500, 1135], [240, 1135], [196, 1060], [-34, 1040], [-34, 780], [10, 770], [30, 560], [180, 540], [190, 430], [215, 350], [205, 260]]
// [outline, metres above sea level, flat margin, slope width]
export const pads = [
  [convo, 675.4, 2, 28],
  ...water.map((p, i) => [p.pts, [676.5, 678.2, 678.2, 679.4, 682][i], 1, 7]),
]
const inP = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c } return c }
export const distTo = (p, x, y, open) => { if (!open && inP(p, x, y)) return 0; let m = 1e9; for (let i = open ? 1 : 0, j = open ? 0 : p.length - 1; i < p.length; j = i++) { const [a, b] = p[j], [d, e] = p[i], l = (d - a) ** 2 + (e - b) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - a) * (d - a) + (y - b) * (e - b)) / l)); m = Math.min(m, Math.hypot(x - a - t * (d - a), y - b - t * (e - b))) } return m }
const dug = new Float32Array(TN * TN), grid = dug, W = new Float32Array(TN * TN), A = new Float32Array(TN * TN), MX = new Float32Array(TN * TN)
for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) grid[j * TN + i] = raw(T0 + i * STEP, T0 + j * STEP)
const ez = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
const CLIMB = 8, east = x => 1 - ez((x - 345) / 175) // the lower ground fades out east of the gate road
const level = (x, y) => LEVEL - CLIMB * (1 - Math.max(0, Math.min(1, (y - 213) / 128))) * east(x)
for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) { const x = T0 + i * STEP, y = T0 + j * STEP, k = j * TN + i, d = distTo(campus, x, y), out = u(LEVEL) + (grid[k] - u(LEVEL)) * .75, L = u(level(x, y)); grid[k] = L + (out - L) * ez(d / 130) }
const road = x => u(LEVEL - CLIMB * east(x) - 2 * ez((180 - x) / 420) - 7 * ez((x - 900) / 600))
/** Countryside outside the detailed land: joins it without a step, and stays level along the highway */
export function far(x, y) { const o = u(LEVEL) + (raw(x, y) - u(LEVEL)) * .75, d = distTo(trunk, x, y, true); return d < 90 ? o + (road(x) - o) * (1 - ez((d - 24) / 66)) : o }
// the highway passes both gates at campus level and falls away gently beyond them
{ const lvl = road
  for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) { const x = T0 + i * STEP, y = T0 + j * STEP; if (y > 640) break; const d = distTo(trunk, x, y, true); if (d < 90) { const k = j * TN + i; grid[k] += (lvl(x) - grid[k]) * (1 - ez((d - 24) / 66)) } } }
// keep the climb itself even: one slope across the road and the parking beside it
for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) { const x = T0 + i * STEP, y = T0 + j * STEP, d = Math.hypot(Math.max(0, 228 - x, x - 345), Math.max(0, 213 - y, y - 341)); if (d < 22) { const k = j * TN + i; grid[k] += (u(level(x, y)) - grid[k]) * (1 - ez(d / 22)) } }
for (const [p, m, flat, slope] of pads) {
  const xs = p.map(q => q[0]), ys = p.map(q => q[1]), R = flat + slope, z = u(m), c = v => Math.min(TN - 1, Math.max(0, v))
  for (let j = c(Math.floor((Math.min(...ys) - R - T0) / STEP)); j <= c(Math.ceil((Math.max(...ys) + R - T0) / STEP)); j++) for (let i = c(Math.floor((Math.min(...xs) - R - T0) / STEP)); i <= c(Math.ceil((Math.max(...xs) + R - T0) / STEP)); i++) {
    const d = distTo(p, T0 + i * STEP, T0 + j * STEP); if (d >= R) continue; let t = d <= flat ? 1 : 1 - (d - flat) / slope; t = t * t * (3 - 2 * t); const k = j * TN + i, q = t >= 1 ? 1e4 : t ** 3 * 10 + t * .01; W[k] += q; A[k] += q * z; MX[k] = Math.max(MX[k], t) }
}
for (let k = 0; k < grid.length; k++) if (W[k]) grid[k] += (A[k] / W[k] - grid[k]) * MX[k]
const solid = Float32Array.from(grid) // before anything is dug out
// the walled pit beside the Convocation Ground
for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) { const x = T0 + i * STEP, y = T0 + j * STEP; if (x > 225 && x < 275 && y > 530 && y < 780 && inP(pit, x, y)) grid[j * TN + i] -= 15 }
for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) { const x = T0 + i * STEP, y = T0 + j * STEP; if (x > 575 && x < 620 && y > 515 && y < 565 && inP(lowerDig, x, y)) grid[j * TN + i] -= 15 }
/** Ground height without the pit and the sunken court: for map pins */
export const surface = (x, y) => H(x, y, solid)
export function H(x, y, grid = dug) {
  const c = (x - T0) / STEP, r = (y - T0) / STEP; if (c < 0 || r < 0 || c >= TN - 1 || r >= TN - 1) return far(x, y)
  const i = c | 0, j = r | 0, f = c - i, g = r - j, k = j * TN + i; return (grid[k] * (1 - f) + grid[k + 1] * f) * (1 - g) + (grid[k + TN] * (1 - f) + grid[k + TN + 1] * f) * g
}
