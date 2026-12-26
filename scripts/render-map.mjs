// Renders the one-angle 3D campus picture. `npm run render` = final map; `node scripts/render-map.mjs test 20 30 40` = quick angle tests.
import { createServer } from 'vite'; import puppeteer from 'puppeteer-core'; import sharp from 'sharp'; import fs from 'node:fs'
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(fs.existsSync)
if (process.argv[2] === 'finish') { // redo clouds and tiles from the last drawing
  await (await import('./finish-map.mjs')).default(async () => ({ m: JSON.parse(fs.readFileSync('render-out/raw.json')), img: fs.readFileSync('render-out/raw.png') })); process.exit(0)
}
const srv = await createServer({ root: 'scripts/scene', configFile: false, server: { port: 5199, fs: { allow: ['../..'] } }, logLevel: 'error', cacheDir: '../../node_modules/.vite-scene' }); await srv.listen()
let b, p
async function open() {
  await b?.close()
  b = await puppeteer.launch({ executablePath: chrome, headless: true, protocolTimeout: 540000, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] })
  p = await b.newPage(); p.on('pageerror', e => { console.log('PAGE', e.message); process.exit(1) }); p.on('console', m => m.type() === 'error' && !/WebGL|404|vite|Shader/.test(m.text()) && console.log(m.text().slice(0, 300)))
  await p.goto(srv.resolvedUrls.local[0]); await p.waitForFunction('window.ready', { timeout: 60000 }); console.log(await p.evaluate('gpu'))
  // small warm-up picture: loads textures and shaders before the heavy work
  await p.evaluate(() => renderMap({ W: 256, H: 256, N: 2, shadow: 1024 })); await new Promise(z => setTimeout(z, 400))
}
await open()
// Large pictures are drawn in parts so they fit in graphics memory
export async function shot(o, tries = 3) {
  try { return await draw(o) } catch (e) { if (tries < 2) throw e; console.log('retrying:', e.message.slice(0, 200)); await new Promise(z => setTimeout(z, 2500)); await open(); return shot(o, tries - 1) }
}
async function draw(o) {
  const t = Date.now(), Q = o.W > 4096 ? 4096 : 4096, parts = []; let m
  for (let ry = 0; ry < o.H; ry += Q) for (let rx = 0; rx < o.W; rx += Q) {
    const rw = Math.min(Q, o.W - rx), rh = Math.min(Q, o.H - ry); m = await p.evaluate(o => renderMap(o), { ...o, rx, ry, rw, rh })
    for (let y = 0; y < rh; y += 1024) parts.push({ input: Buffer.from(await p.evaluate((y, h) => grab(y, h), y, Math.min(1024, rh - y)), 'base64'), top: ry + y, left: rx })
  }
  console.log('render', o.W, o.H, 'trees', m.trees, (Date.now() - t) / 1000 + 's')
  const img = await sharp({ create: { width: o.W, height: o.H, channels: 3, background: '#fff' }, limitInputPixels: false }).composite(parts).png({ compressionLevel: 1 }).toBuffer()
  if (o.W > 4096) { fs.writeFileSync('render-out/raw.png', img); fs.writeFileSync('render-out/raw.json', JSON.stringify(m)) }
  { const st = await sharp(img, { limitInputPixels: false }).removeAlpha().resize(64, 64, { fit: 'fill' }).stats(); if (st.channels.every(c => c.stdev < 5)) throw new Error('the picture came out blank') }
  const g = await sharp(img, { limitInputPixels: false }).resize(3, 3, { fit: 'fill' }).removeAlpha().raw().toBuffer(); for (let i = 0; i < 27; i += 3) if (g[i + 1] > 215 || g[i + 1] < 60) throw new Error('part of the picture came out blank: ' + g.join(' '))
  return { m, img }
}
fs.mkdirSync('render-out', { recursive: true })
try {
  if (process.argv[2] === 'test') for (const az of process.argv.slice(3).map(Number)) { const { img } = await shot({ az, W: 1200, H: 1200, N: 14, el: Number(process.env.EL || 43), span: 1230, target: [600, 660] }); await sharp(img, { limitInputPixels: false }).jpeg({ quality: 88 }).toFile(`render-out/az${az}.jpg`) }
  else if (process.argv[2] === 'view') for (let k = 3; k < process.argv.length; k += 5) { const [x, y, span, az, el] = process.argv.slice(k, k + 5).map(Number); const { img } = await shot({ ...(await import('./finish-map.mjs')).VIEW, az, el, W: 1600, H: 1000, N: 16, target: [x, y], span, fov: 30 }); await sharp(img).jpeg({ quality: 88 }).toFile('render-out/' + 'view' + (k > 3 ? (k - 3) / 5 + 1 : '') + '.jpg') } // any angle, to lay beside a photo
  else if (process.argv[2] === 'top') { // straight-down view of a box, to lay beside a satellite photo: top x0 y0 x1 y1
    for (let k = 3; k < process.argv.length; k += 4) { const [x0, y0, x1, y1] = process.argv.slice(k, k + 4).map(Number), H = 1100, W = Math.round(H * (x1 - x0) / (y1 - y0)); const { img } = await shot({ az: 0, el: 89.9, W, H, N: 14, fov: 4, shadow: 4096, target: [(x0 + x1) / 2, (y0 + y1) / 2], span: y1 - y0 })
    let g = ''; const s = H / (y1 - y0); for (let x = Math.ceil(x0 / 20) * 20; x < x1; x += 20) g += `<line x1="${(x - x0) * s}" x2="${(x - x0) * s}" y1="0" y2="${H}" stroke="#ff06"/><text x="${(x - x0) * s + 2}" y="12" font-size="12">${x}</text>`; for (let y = Math.ceil(y0 / 20) * 20; y < y1; y += 20) g += `<line y1="${(y - y0) * s}" y2="${(y - y0) * s}" x1="0" x2="${W}" stroke="#ff06"/><text y="${(y - y0) * s - 2}" x="2" font-size="12">${y}</text>`
    await sharp(img).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${g}</svg>`) }]).jpeg({ quality: 88 }).toFile('render-out/top' + (k > 3 ? (k - 3) / 4 + 1 : '') + '.jpg') }
  }
  else if (process.argv[2] === 'check') { // close-ups: name:x:y:size
    const { H } = await import('./scene/terrain.js'); const { VIEW } = await import('./finish-map.mjs'); const { m, img } = await shot({ ...VIEW, W: 6144, H: 6144, N: 14, shadow: 8192 }); const v = m.vp
    await sharp(img, { limitInputPixels: false }).resize(1400).jpeg({ quality: 88 }).toFile('render-out/all.jpg')
    await Promise.all(process.argv.slice(3).map(async a => { const [n, x, y, z] = a.split(':'), h = H(+x, +y) * 1.3, w = v[3] * x + v[7] * h + v[11] * y + v[15], cx = ((v[0] * x + v[4] * h + v[8] * y + v[12]) / w + 1) / 2 * 6144, cy = (1 - (v[1] * x + v[5] * h + v[9] * y + v[13]) / w) / 2 * 6144, q = +z; await sharp(img, { limitInputPixels: false }).extract({ left: Math.round(Math.max(0, Math.min(6144 - q, cx - q / 2))), top: Math.round(Math.max(0, Math.min(6144 - q, cy - q / 2))), width: q, height: q }).resize(1000).jpeg({ quality: 88 }).toFile('render-out/c_' + n + '.jpg') }))
  }
  else await (await import('./finish-map.mjs')).default(shot)
} finally { await b.close(); await srv.close() }
