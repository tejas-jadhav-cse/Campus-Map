// Final render, then tiles for the app. The land fills the whole picture; the app never shows past its edge.
import sharp from 'sharp'; import fs from 'node:fs'
import { surface as ground } from './scene/terrain.js'
export const VIEW = { az: 30, el: 39, W: 8192, H: 8192, N: 40, shadow: 6144, target: [664, 702], span: 1430, fov: 16, sunAz: 245, sunEl: 38 }
sharp.cache(false)
export default async function (shot) {
  const { m, img } = await shot(VIEW); const { W, H } = VIEW, v = m.vp
  const pr = (x, h, y) => { h += ground(x, y) * 1.3; const w = v[3] * x + v[7] * h + v[11] * y + v[15]; return [((v[0] * x + v[4] * h + v[8] * y + v[12]) / w * .5 + .5) * W, (.5 - (v[1] * x + v[5] * h + v[9] * y + v[13]) / w * .5) * H] }
  const { data: full, info } = await sharp(img, { limitInputPixels: false }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const src = () => sharp(full, { raw: { width: info.width, height: info.height, channels: 3 }, limitInputPixels: false })
  fs.rmSync('public/map', { recursive: true, force: true }); fs.mkdirSync('public/map', { recursive: true }); const T = 1024
  await src().resize(1536).webp({ quality: 74 }).toFile('public/map/base.webp'); await src().resize(1500).jpeg({ quality: 88 }).toFile('render-out/final.jpg')
  const jobs = []; for (let y = 0; y < H / T; y++) for (let x = 0; x < W / T; x++) jobs.push(src().extract({ left: x * T, top: y * T, width: T, height: T }).webp({ quality: 84, effort: 5 }).toFile(`public/map/${y}_${x}.webp`))
  await Promise.all(jobs); { const x0 = -200, y0 = -60, st = 16, nx = 94, ny = 88, d = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d.push(Math.round(ground(x0 + i * st, y0 + j * st) * 10)); fs.writeFileSync('src/data/terrain.json', JSON.stringify({ x0, y0, st, nx, ny, d })) }
  fs.writeFileSync('src/data/view.json', JSON.stringify({ W, H, tile: T, vp: v.map(n => +n.toPrecision(12)), zScale: 1.3 }))
  const crops = { sitrc: [505, 560], sbld: [710, 290], ugate: [715, 100], obld: [845, 390], bhos: [890, 790], ghos: [830, 560], cant: [605, 560], fgate: [320, 300], pit: [300, 680], east: [1080, 840], hill: [430, 700], dam: [330, 1180], ybld: [140, 930], siem: [380, 960], chowk: [225, 830], grove: [370, 410], stat: [955, 385], food: [600, 760], tee: [625, 545] }
  await Promise.all(Object.entries(crops).map(([k, [x, y]]) => { const [a, b] = pr(x, 0, y), q = 1700, c = t => Math.round(Math.max(0, Math.min(W - q, t - q / 2))); return src().extract({ left: c(a), top: c(b), width: q, height: q }).resize(1100).jpeg({ quality: 86 }).toFile('render-out/f_' + k + '.jpg') }))
}
