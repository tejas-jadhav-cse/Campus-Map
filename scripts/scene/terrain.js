// Ground height for the picture and for the app. Real elevation data, with level pads under buildings, grounds and lakes.
import D from './dem.js'
import { buildings, water, pit, arc, trunk, convo } from './geometry.js'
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
// [outline, metres above sea level, flat margin, slope width]
export const pads = [
  // highway, University Gate, S Building and the walk to O Building: one level area
  [[[556, 58], [700, 8], [864, -44], [860, 50], [800, 100], [800, 190], [880, 262], [932, 306], [926, 336], [896, 322], [842, 338], [776, 344], [778, 446], [646, 452], [642, 350], [600, 262], [580, 150]], 674, 3, 44], [of('o'), 675.4, 12, 26], [[[776, 440], [900, 330], [940, 330], [990, 372], [992, 462], [984, 520], [786, 516]], 677, 2, 40], [[[772, 256], [838, 262], [842, 336], [800, 344], [768, 340]], 674, 0, 18], [arc(600, 505, 41, 0, 345, 24), 684, 5, 46], 
  // everything in front of SITRC is one level area: lawn, arrival court, parking, coconut grove and both roads
  [[[350, 494], [340, 440], [346, 400], [366, 362], [440, 344], [488, 364], [514, 390], [538, 428], [550, 470], [558, 524], [540, 532], [522, 441], [492, 439], [440, 470], [404, 492]], 684, 6, 60], [[[974, 350], [1018, 346], [1024, 392], [978, 396]], 679.5, 4, 26],
  [[[372, 520], [405, 486], [446, 450], [520, 436], [530, 520], [560, 590], [606, 604], [640, 640], [646, 668], [612, 694], [588, 716], [512, 738], [470, 726], [380, 640]], 684, 3, 70],
  // ring road between the amphitheatre and the canteen, and the elephant parking: flat
  [[[536, 424], [552, 446], [562, 500], [574, 534], [608, 564], [654, 612], [660, 660], [656, 690], [600, 690], [530, 560], [538, 500]], 684, 4, 105], [[[572, 716], [600, 694], [658, 690], [658, 754], [566, 752]], 685, 3, 100],
  [convo, 675.5, 2, 28],
  [[[50, 834], [215, 832], [214, 1002], [110, 1026], [56, 1026]], 687, 2, 20], [[[262, 842], [434, 842], [490, 868], [490, 1070], [440, 1082], [270, 1084]], 683.5, 2, 24], [of('jc'), 681, 6, 16],
  [[[504, 776], [635, 786], [640, 850], [508, 850]], 686.5, 4, 26],
  [[[833, 715], [930, 715], [930, 868], [833, 868]], 691.5, 3, 18],
  ...['b1', 'b2', 'b3', 'b4', 'bm'].map(i => [of(i), 691.5, 6, 16]), [[[790, 522], [978, 526], [976, 582], [790, 580]], 678.6, 5, 122], [[[912, 458], [981, 458], [981, 523], [912, 523]], 677.6, 3, 14],
  [arc(894, 1005, 122, 0, 345, 30), 692, 2, 20], [[[644, 884], [782, 884], [784, 1040], [642, 1042]], 691, 2, 20], [[[1028, 754], [1164, 754], [1164, 880], [1028, 880]], 692.5, 3, 18], [arc(1100, 1024, 76, 0, 345, 24), 693, 3, 20],
  [[[238, 246], [300, 236], [310, 318], [262, 344], [246, 335]], 670.5, 3, 16], [arc(340, 372, 13, 0, 330, 12), 680.5, 2, 30], [[[285, 170], [320, 168], [318, 228], [290, 232]], 669, 2, 30],
  ...water.map((p, i) => [p.pts, [679.5, 686, 687.5, 683.5, 690][i], 1, 16]),
]
const inP = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c } return c }
export const distTo = (p, x, y, open) => { if (!open && inP(p, x, y)) return 0; let m = 1e9; for (let i = open ? 1 : 0, j = open ? 0 : p.length - 1; i < p.length; j = i++) { const [a, b] = p[j], [d, e] = p[i], l = (d - a) ** 2 + (e - b) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - a) * (d - a) + (y - b) * (e - b)) / l)); m = Math.min(m, Math.hypot(x - a - t * (d - a), y - b - t * (e - b))) } return m }
const grid = new Float32Array(TN * TN), W = new Float32Array(TN * TN), A = new Float32Array(TN * TN), MX = new Float32Array(TN * TN)
for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) grid[j * TN + i] = raw(T0 + i * STEP, T0 + j * STEP)
// the highway runs at an even, gentle grade
{ const ez = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }, lvl = x => u(669.5 + 4.5 * ez((x - 320) / 240) * (1 - ez((x - 860) / 700)))
  for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) { const x = T0 + i * STEP, y = T0 + j * STEP; if (y > 640) break; const d = distTo(trunk, x, y, true); if (d < 90) { const k = j * TN + i; grid[k] += (lvl(x) - grid[k]) * (1 - ez((d - 24) / 66)) } } }
for (const [p, m, flat, slope] of pads) {
  const xs = p.map(q => q[0]), ys = p.map(q => q[1]), R = flat + slope, z = u(m), c = v => Math.min(TN - 1, Math.max(0, v))
  for (let j = c(Math.floor((Math.min(...ys) - R - T0) / STEP)); j <= c(Math.ceil((Math.max(...ys) + R - T0) / STEP)); j++) for (let i = c(Math.floor((Math.min(...xs) - R - T0) / STEP)); i <= c(Math.ceil((Math.max(...xs) + R - T0) / STEP)); i++) {
    const d = distTo(p, T0 + i * STEP, T0 + j * STEP); if (d >= R) continue; let t = d <= flat ? 1 : 1 - (d - flat) / slope; t = t * t * (3 - 2 * t); const k = j * TN + i, q = t >= 1 ? 1e4 : t ** 3 * 10 + t * .01; W[k] += q; A[k] += q * z; MX[k] = Math.max(MX[k], t) }
}
for (let k = 0; k < grid.length; k++) if (W[k]) grid[k] += (A[k] / W[k] - grid[k]) * MX[k]
// the walled pit beside the Convocation Ground
for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) { const x = T0 + i * STEP, y = T0 + j * STEP; if (x > 225 && x < 275 && y > 530 && y < 780 && inP(pit, x, y)) grid[j * TN + i] -= 15 }
export function H(x, y) {
  const c = (x - T0) / STEP, r = (y - T0) / STEP; if (c < 0 || r < 0 || c >= TN - 1 || r >= TN - 1) return raw(x, y)
  const i = c | 0, j = r | 0, f = c - i, g = r - j, k = j * TN + i; return (grid[k] * (1 - f) + grid[k + 1] * f) * (1 - g) + (grid[k + TN] * (1 - f) + grid[k + TN + 1] * f) * g
}
