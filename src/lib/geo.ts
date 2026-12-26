import view from '../data/view.json'
import terrain from '../data/terrain.json'
import placesRaw from '../data/places.json'
import { roads, paths, curve } from '../../scripts/scene/geometry.js'

export type Cat = 'venue' | 'building' | 'hostel' | 'food' | 'gate' | 'parking' | 'sports' | 'landmark' | 'shop' | 'service' | 'closed'
export type LL = { lat: number; lng: number }
export type Place = LL & { id: string; cat: Cat; name: string[]; h: number; pr: number; entrance?: LL; no?: number; confirmed?: boolean; aiu?: boolean; kw?: string }
export const places = placesRaw as Place[]
export const byId = (id?: string | null) => places.find(p => p.id === id)
export const VIEW = view

const M = 0.762 // metres per grid unit
export const grid = (p: LL): [number, number] => [(p.lng - 73.6645) / .0095 * 1300, (19.969 - p.lat) / .009 * 1310]
export const ungrid = ([x, y]: [number, number]): LL => ({ lat: 19.969 - y / 1310 * .009, lng: 73.6645 + x / 1300 * .0095 })
const v = view.vp
const T = terrain
/** Ground height at a grid position */
export function ground(x: number, y: number) {
  const c = Math.min(T.nx - 1.001, Math.max(0, (x - T.x0) / T.st)), r = Math.min(T.ny - 1.001, Math.max(0, (y - T.y0) / T.st)), i = Math.floor(c), j = Math.floor(r), f = c - i, g = r - j, k = j * T.nx + i
  return ((T.d[k] * (1 - f) + T.d[k + 1] * f) * (1 - g) + (T.d[k + T.nx] * (1 - f) + T.d[k + T.nx + 1] * f) * g) / 10
}
/** Grid position and height above the ground -> 0..1 position on the picture */
export function project(x: number, y: number, h = 0): [number, number] {
  h = (h + ground(x, y)) * view.zScale; const w = v[3] * x + v[7] * h + v[11] * y + v[15]
  return [((v[0] * x + v[4] * h + v[8] * y + v[12]) / w + 1) / 2, (1 - (v[1] * x + v[5] * h + v[9] * y + v[13]) / w) / 2]
}
/** 0..1 position on the picture -> ground grid position */
export function unproject(u: number, w: number): [number, number] {
  const X = u * 2 - 1, Y = 1 - w * 2; 
  const at = (z: number): [number, number] => { // z = height of a level plane
  const a = v[0] - X * v[3], b = v[8] - X * v[11], c = X * (v[15] + v[7] * z) - v[12] - v[4] * z, d = v[1] - Y * v[3], e = v[9] - Y * v[11], f = Y * (v[15] + v[7] * z) - v[13] - v[5] * z, D = a * e - b * d
  return [(c * e - b * f) / D, (a * f - c * d) / D] }
  // go down the line of sight and stop at the first ground it meets (hills can hide what is behind them)
  const over = (z: number) => { const q = at(z); return z - ground(q[0], q[1]) * view.zScale }
  let hi = 130, lo = hi; while (lo > -130 && over(lo) > 0) { hi = lo; lo -= 2 }
  for (let i = 0; i < 30; i++) { const m = (hi + lo) / 2; over(m) > 0 ? hi = m : lo = m }
  return at((hi + lo) / 2)
}
export const CAMPUS: LL = { lat: 19.9647, lng: 73.6687 }
export const metres = (a: LL, b: LL) => { const k = Math.PI / 180 * 6371000, dx = (a.lng - b.lng) * Math.cos(a.lat * Math.PI / 180) * k, dy = (a.lat - b.lat) * k; return Math.hypot(dx, dy) }

// ---- walking network, built once from the drawn roads and paths ----
type Net = { pts: [number, number][]; adj: [number, number][][] }
let net: Net | null = null
function network(): Net {
  if (net) return net
  const pts: [number, number][] = [], adj: [number, number][][] = [], owner: number[] = []
  const lines = [...(roads as [number[][], number, string][]).map(r => curve(r[0], 6) as number[][]), ...(paths as number[][][]).map(p => curve(p, 6) as number[][])]
  const link = (a: number, b: number, k = 1) => { const d = Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]) * k; adj[a].push([b, d]); adj[b].push([a, d]) }
  lines.forEach((l, li) => { let prev = -1; for (let i = 0; i < l.length - 1; i++) { const [a, b] = [l[i], l[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let s = i ? 1 : 0; s <= n; s++) { pts.push([a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n]); adj.push([]); owner.push(li); const c = pts.length - 1; if (prev >= 0) link(prev, c); prev = c } } })
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (owner[i] !== owner[j] && Math.abs(pts[i][0] - pts[j][0]) < 8 && Math.abs(pts[i][1] - pts[j][1]) < 8) link(i, j, 1.15)
  return net = { pts, adj }
}
export type Route = { pts: [number, number][]; m: number; min: number }
export function route(from: LL, to: LL): Route | null {
  const { pts, adj } = network(), A = grid(from), B = grid(to)
  const near = (p: [number, number]) => { let b = 0, d = 1e9; pts.forEach((q, i) => { const e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < d) { d = e; b = i } }); return b }
  const s = near(A), t = near(B), dist = new Float64Array(pts.length).fill(Infinity), prev = new Int32Array(pts.length).fill(-1), done = new Uint8Array(pts.length)
  dist[s] = 0; const heap: [number, number][] = [[0, s]]
  while (heap.length) { // small network: a sorted insert is fast enough
    const [d, u] = heap.shift()!; if (done[u]) continue; done[u] = 1; if (u === t) break
    for (const [w, c] of adj[u]) if (d + c < dist[w]) { dist[w] = d + c; prev[w] = u; let lo = 0, hi = heap.length; while (lo < hi) { const m = (lo + hi) >> 1; heap[m][0] < d + c ? lo = m + 1 : hi = m } heap.splice(lo, 0, [d + c, w]) }
  }
  if (dist[t] === Infinity) return null
  const out: [number, number][] = []; for (let u = t; u >= 0; u = prev[u]) out.unshift(pts[u]); out.unshift(A); out.push(B)
  let len = 0; for (let i = 1; i < out.length; i++) len += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1])
  const m = Math.round(len * M / 10) * 10; return { pts: out, m, min: Math.max(1, Math.round(m / 75)) }
}
