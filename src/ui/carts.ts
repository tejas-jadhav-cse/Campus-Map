import tour from '../data/cart.json'

/** The golf carts' timetable: one round trip with stops, the same for everybody. Each cart follows the one before it. */
export const CARTS = 2
const { pts, stops, step } = tour, N = pts.length
const FAST = 13, PULL = 4, TURN = 5, WAIT = 5 // grid units a second, speeding up and braking, sideways in bends, seconds at a stop
const tan = pts.map((_, i) => { const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N]; return Math.atan2(b[1] - a[1], b[0] - a[0]) })
const turn = (a: number, b: number) => { const d = (b - a) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d }
const halt = new Map(stops.map((s, i) => [s.i, i]))
// speed at every point: slow in bends, zero at stops, and never a jump in between
const v = pts.map((_, i) => halt.has(i) ? 0 : Math.min(FAST, Math.sqrt(TURN * step * 2 / Math.max(.001, Math.abs(turn(tan[(i + N - 1) % N], tan[(i + 1) % N]))))))
for (let k = 1; k < N * 2; k++) { const i = k % N, a = (k - 1) % N; v[i] = Math.min(v[i], Math.sqrt(v[a] ** 2 + 2 * PULL * step)) }
for (let k = N * 2; k > 0; k--) { const i = k % N, a = (k - 1) % N; v[a] = Math.min(v[a], Math.sqrt(v[i] ** 2 + 2 * PULL * step)) }
const go: number[] = [], come: number[] = [] // when a cart leaves and reaches each point
let sum = 0; for (let i = 0; i < N; i++) { come.push(sum); if (halt.has(i)) sum += WAIT; go.push(sum); sum += 2 * step / (v[i] + v[(i + 1) % N]) }
export const ROUND = sum

export type Spot = { x: number; y: number; dir: number; stop: string; wait: boolean }
/** Where a cart is at a time in seconds, its direction, and its stop: the present one while waiting, otherwise the next one */
export function spot(cart: number, time: number): Spot {
  const t = (((time + cart * ROUND / CARTS) % ROUND) + ROUND) % ROUND
  let lo = 0, hi = N - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; come[m] <= t ? lo = m : hi = m - 1 }
  const j = (lo + 1) % N, d = Math.max(0, t - go[lo]), whole = (lo + 1 < N ? come[lo + 1] : ROUND) - go[lo], k = Math.min(1, (v[lo] * d + (v[j] - v[lo]) / whole * d * d / 2) / step)
  const wait = halt.has(lo) && t < go[lo], next = wait ? stops[halt.get(lo)!] : stops.find(s => s.i > lo) ?? stops[0]
  return { x: pts[lo][0] + (pts[j][0] - pts[lo][0]) * k, y: pts[lo][1] + (pts[j][1] - pts[lo][1]) * k, dir: tan[lo] + turn(tan[lo], tan[j]) * k, stop: next.id, wait }
}
