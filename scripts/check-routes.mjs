// Checks that every confirmed place can be walked to from every other one, and that map positions convert both ways.
import { createServer } from 'vite'
const s = await createServer({ server: { middlewareMode: true }, logLevel: 'error', appType: 'custom' })
const { places, route, metres, grid, project, unproject } = await s.ssrLoadModule('/src/lib/geo.ts'); const { default: ev } = await s.ssrLoadModule('/src/data/events.json')
const ok = places.filter(p => p.confirmed !== false && p.cat !== 'closed'); let bad = 0, n = 0; const odd = []
for (const a of ok) for (const b of ok) if (a !== b) { n++; const A = a.entrance ?? a, B = b.entrance ?? b, r = route(A, B); if (!r) { bad++; console.log('NO ROUTE', a.id, b.id) } else { const d = metres(A, B); if (d > 120 && r.m / d > 2.6) odd.push(`${a.id}>${b.id} ${r.m}m vs ${Math.round(d)}m`) } }
for (const p of places) { const g = grid(p), a = project(...g), b = project(...unproject(...a)); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-5) { bad++; console.log('PROJECTION', p.id) } }
for (const e of ev) if (!places.some(p => p.id === e.venue) || e.name.length !== 6) { bad++; console.log('EVENT', e.id) }
console.log(n, 'routes checked,', bad, 'problems; long detours:', odd.length, odd.slice(0, 12)); await s.close(); process.exit(bad ? 1 : 0)
