// Final render, clouds around the campus, then tiles for the app.
import sharp from 'sharp'; import fs from 'node:fs'
import { surface as ground } from './scene/terrain.js'
export const VIEW = { az: 30, el: 39, W: 8192, H: 8192, N: 40, shadow: 6144, target: [664, 702], span: 1430, fov: 16, sunAz: 245, sunEl: 38 }
const SKY = [232, 243, 244]
const hull = [[-10, 560], [-130, 760], [-130, 930], [20, 1060], [190, 1225], [420, 1345], [760, 1290], [1130, 1220], [1236, 1130], [1240, 730], [1190, 340], [890, 30], [740, -30], [560, 60], [280, 150], [60, 400]]
sharp.cache(false)
export default async function (shot) {
  const { m, img } = await shot(VIEW); const { W, H } = VIEW, v = m.vp
  const pr = (x, h, y) => { h += ground(x, y) * 1.3; const w = v[3] * x + v[7] * h + v[11] * y + v[15]; return [((v[0] * x + v[4] * h + v[8] * y + v[12]) / w * .5 + .5) * W, (.5 - (v[1] * x + v[5] * h + v[9] * y + v[13]) / w * .5) * H] }
  const n = 1024, hp = hull.map(([x, y]) => pr(x, 0, y).map(c => c / W * n))
  const rnd = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
  const ns = (x, y) => { const a = Math.floor(x), b = Math.floor(y); let f = x - a, g = y - b; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (rnd(a, b) * (1 - f) + rnd(a + 1, b) * f) * (1 - g) + (rnd(a, b + 1) * (1 - f) + rnd(a + 1, b + 1) * f) * g }
  const fbm = (x, y) => { let s = 0, a = .5; for (let i = 0; i < 6; i++) { s += a * ns(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5 } return s }
  const ss = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t) }
  const dist = (x, y) => { let d = 1e9, c = false; for (let i = 0, j = hp.length - 1; i < hp.length; j = i++) { const [a, b] = hp[i], [e, f] = hp[j]; const t = Math.max(0, Math.min(1, ((x - a) * (e - a) + (y - b) * (f - b)) / ((e - a) ** 2 + (f - b) ** 2))); d = Math.min(d, Math.hypot(x - a - t * (e - a), y - b - t * (f - b))); if ((b > y) !== (f > y) && x < (e - a) * (y - b) / (f - b) + a) c = !c } return c ? -d : d }
  const buf = Buffer.alloc(n * n * 4)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const wx = fbm(x / 95 + 40, y / 95) * 1.6, wy = fbm(x / 95, y / 95 + 70) * 1.6; const f = fbm(x / 120 + wx, y / 80 + wy), l = fbm(x / 120 + wx - .12, y / 80 + wy - .16)
    const d = dist(x, y), e = Math.min(x, y, n - x, n - y)
    let a = ss(.62, 1.0, f + .62 * ss(-10, 150, d) - .04) * ss(-25, 45, d); const solid = 1 - ss(6, 95, e + (f - .5) * 70); a = Math.min(1, a * .97 + solid)
    const sh = Math.max(-1, Math.min(1, (f - l) * 5)), i = (y * n + x) * 4; const base = [250, 253, 254]
    for (let c = 0; c < 3; c++) { const cloud = base[c] - (sh < 0 ? -sh * [30, 20, 14][c] : 0); buf[i + c] = cloud * (1 - solid) + SKY[c] * solid }
    buf[i + 3] = a * 255
  }
  const clouds = await sharp(buf, { raw: { width: n, height: n, channels: 4 } }).resize(W, H, { kernel: 'cubic' }).png().toBuffer()
  const { data: full, info } = await sharp(img, { limitInputPixels: false }).composite([{ input: clouds }]).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const src = () => sharp(full, { raw: { width: info.width, height: info.height, channels: 3 }, limitInputPixels: false })
  fs.rmSync('public/map', { recursive: true, force: true }); fs.mkdirSync('public/map', { recursive: true }); const T = 1024
  await src().resize(1536).webp({ quality: 74 }).toFile('public/map/base.webp'); await src().resize(1500).jpeg({ quality: 88 }).toFile('render-out/final.jpg')
  const jobs = []; for (let y = 0; y < H / T; y++) for (let x = 0; x < W / T; x++) jobs.push(src().extract({ left: x * T, top: y * T, width: T, height: T }).webp({ quality: 84, effort: 5 }).toFile(`public/map/${y}_${x}.webp`))
  await Promise.all(jobs); { const x0 = -200, y0 = -60, st = 16, nx = 94, ny = 88, d = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d.push(Math.round(ground(x0 + i * st, y0 + j * st) * 10)); fs.writeFileSync('src/data/terrain.json', JSON.stringify({ x0, y0, st, nx, ny, d })) }
  fs.writeFileSync('src/data/view.json', JSON.stringify({ W, H, tile: T, vp: v.map(n => +n.toPrecision(12)), zScale: 1.3 }))
  const crops = { sitrc: [505, 560], sbld: [710, 290], ugate: [715, 100], obld: [845, 390], bhos: [890, 790], ghos: [830, 560], cant: [605, 560], fgate: [320, 300], pit: [300, 680], east: [1080, 840], hill: [430, 700], dam: [330, 1180], ybld: [140, 930], siem: [380, 960], chowk: [225, 830], grove: [370, 410], stat: [955, 385], food: [600, 760], tee: [625, 545] }
  await Promise.all(Object.entries(crops).map(([k, [x, y]]) => { const [a, b] = pr(x, 0, y), q = 1700, c = t => Math.round(Math.max(0, Math.min(W - q, t - q / 2))); return src().extract({ left: c(a), top: c(b), width: q, height: q }).resize(1100).jpeg({ quality: 86 }).toFile('render-out/f_' + k + '.jpg') }))
}
