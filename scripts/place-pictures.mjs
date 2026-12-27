// One small picture for every place, cut from the finished campus picture (public/map) -> public/places/<id>.webp
// Run it after render-map.mjs or after moving a place: node scripts/place-pictures.mjs
import fs from 'node:fs'; import sharp from 'sharp'
const J = f => JSON.parse(fs.readFileSync(`src/data/${f}.json`)), V = J('view'), T = J('terrain'), places = J('places'), v = V.vp
const ground = (x, y) => { const c = Math.min(T.nx - 1.001, Math.max(0, (x - T.x0) / T.st)), r = Math.min(T.ny - 1.001, Math.max(0, (y - T.y0) / T.st)), i = Math.floor(c), j = Math.floor(r), f = c - i, g = r - j, k = j * T.nx + i; return ((T.d[k] * (1 - f) + T.d[k + 1] * f) * (1 - g) + (T.d[k + T.nx] * (1 - f) + T.d[k + T.nx + 1] * f) * g) / 10 }
const project = (x, y, h) => { h = (h + ground(x, y)) * V.zScale; const w = v[3] * x + v[7] * h + v[11] * y + v[15]; return [((v[0] * x + v[4] * h + v[8] * y + v[12]) / w + 1) / 2 * V.W, (1 - (v[1] * x + v[5] * h + v[9] * y + v[13]) / w) / 2 * V.H] }
// picture width in map pixels: statues close, buildings wide
const WIDE = { venue: 800, building: 860, hostel: 640, food: 520, gate: 560, sports: 760, parking: 620, landmark: 380, shop: 380, service: 420, closed: 760 }
const ONE = { dam: 900, fountain: 460, cricket: 1050, football: 900, 'y-chowk': 640, 'silver-tree': 460, 'clock-tower': 520, 'sitrc-amphitheatre': 1000, sitrc: 1150, 'convocation-stage': 760, 's-building': 1150, 'central-canteen': 640 }
const MOVE = { cricket: [0, 120], 'convocation-stage': [170, 40] }
const t = V.tile, cut = async (cx, cy, w, out) => {
  const h = Math.round(w * 1.25), x = Math.round(Math.min(V.W - w, Math.max(0, cx - w / 2))), y = Math.round(Math.min(V.H - h, Math.max(0, cy - h / 2))), parts = []
  const x0 = Math.floor(x / t), y0 = Math.floor(y / t), x1 = Math.floor((x + w - 1) / t), y1 = Math.floor((y + h - 1) / t)
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) parts.push({ input: `public/map/${j}_${i}.webp`, left: (i - x0) * t, top: (j - y0) * t })
  const all = await sharp({ create: { width: (x1 - x0 + 1) * t, height: (y1 - y0 + 1) * t, channels: 3, background: '#fff' } }).composite(parts).png({ compressionLevel: 1 }).toBuffer()
  await sharp(all).extract({ left: x - x0 * t, top: y - y0 * t, width: w, height: h }).resize(480, 600).webp({ quality: 76, effort: 5 }).toFile(`public/places/${out}.webp`)
}
fs.mkdirSync('public/places', { recursive: true })
await Promise.all([cut(3900, 4100, 4600, 'soon'), ...places.filter(p => p.confirmed !== false).map(p => { const q = project((p.lng - 73.6645) / .0095 * 1300, (19.969 - p.lat) / .009 * 1310, p.h / 2), w = ONE[p.id] ?? WIDE[p.cat], m = MOVE[p.id] ?? [0, 0]; return cut(q[0] + m[0], q[1] + m[1], w, p.id) })])
console.log(fs.readdirSync('public/places').length, 'pictures')
