// The campus golf cart. Run after render-map.mjs: node scripts/render-cart.mjs [tour] [cart] [hide]   (no word = all three)
//  tour: the round trip on the campus roads  -> src/data/cart.json
//  cart: the cart seen from the map's camera, in 72 directions -> public/cart/cart.webp
//  hide: which parts of the picture stand in front of the road, so that trees and buildings cover the cart -> public/cart/<row>_<column>.webp
import puppeteer from 'puppeteer-core'; import sharp from 'sharp'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url'
import { roads, curve } from './scene/geometry.js'; import { surface } from './scene/terrain.js'; import { VIEW } from './finish-map.mjs'
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(fs.existsSync)
const want = k => process.argv.length < 3 || process.argv.includes(k), J = f => JSON.parse(fs.readFileSync(`src/data/${f}.json`))
fs.mkdirSync('public/cart', { recursive: true }); fs.mkdirSync('render-out', { recursive: true })

// The tour passes these points of the road network (map grid), then starts again
const VIA = [[751, 105], [614, 152], [650, 443], [600, 572], [650, 765], [650, 870], [503, 860], [223, 828], [268, 386], [338, 358], [501, 377], [600, 572], [650, 443], [985, 450], [1016, 877], [772, 874], [772, 724], [932, 722], [1024, 726], [981, 430], [751, 105]]
const STOPS = ['university-gate', 'okra', 'central-canteen', 'elephant', 'siem-food', 'y-chowk', 'fountain', 'sitrc', 'g2', 'sports-complex', 'cricket', 'b1', 'stationery']
const CART = 10, FRAME = 17 // length of the cart and of its square picture, in grid units
const DIRS = 72, COLS = 9, PX = 240, LOOK = 2.4 // the picture's centre is this high above the road
const D = Math.PI / 180, el = VIEW.el * D, az = VIEW.az * D

function tour() {
  const pts = [], adj = [], own = []
  const link = (a, b, w) => { const d = Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]); adj[a].push([b, d, w]); adj[b].push([a, d, w]) }
  roads.forEach(([line, w], li) => { let prev = -1; const l = curve(line, 6); for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let s = i > 1 ? 1 : 0; s <= n; s++) { pts.push([a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n]); adj.push([]); own.push([li, w]); const c = pts.length - 1; if (prev >= 0) link(prev, c, w); prev = c } } })
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (own[i][0] !== own[j][0] && Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < 6) link(i, j, Math.min(own[i][1], own[j][1]))
  const near = p => pts.reduce((b, q, i) => Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(pts[b][0] - p[0], pts[b][1] - p[1]) ? i : b, 0)
  const way = (s, t) => { const dist = pts.map(() => 1e9), prev = [], done = []; dist[s] = 0; for (;;) { let u = -1; for (let i = 0; i < pts.length; i++) if (!done[i] && dist[i] < (u < 0 ? 1e9 : dist[u])) u = i; if (u < 0) throw new Error('no road'); if (u === t) break; done[u] = 1; for (const [v, d, w] of adj[u]) if (dist[u] + d < dist[v]) { dist[v] = dist[u] + d; prev[v] = [u, w] } } const o = []; for (let u = t; u !== s; u = prev[u][0]) o.unshift([...pts[u], prev[u][1]]); return o }
  let line = []; for (let i = 1; i < VIA.length; i++) line.push(...way(near(VIA[i - 1]), near(VIA[i])))
  const even = (l, st) => { const o = []; let rest = 0; for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let s = rest; for (; s < d; s += st) o.push(a.map((v, k) => v + (b[k] - v) * s / d)); rest = s - d } return o }
  const soft = (l, n) => { const N = l.length; return l.map((_, i) => { const r = l[0].map(() => 0); let t = 0; for (let k = -n * 2; k <= n * 2; k++) { const g = Math.exp(-k * k / n / n / 2); t += g; l[(i + k + N) % N].forEach((v, j) => r[j] += v * g) } return r.map(v => v / t) }) }
  line = soft(even(line, 1), 3); const N = line.length
  // keep to the left of the road, as in India
  line = even(soft(line.map((p, i) => { const a = line[(i + N - 2) % N], b = line[(i + 2) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = Math.max(0, Math.min(2.4, p[2] / 2 - 2.6)); return [p[0] + (b[1] - a[1]) / l * o, p[1] - (b[0] - a[0]) / l * o] }), 4), 1); const long = line.reduce((t, p, i) => { const q = line[(i + 1) % line.length]; return t + Math.hypot(q[0] - p[0], q[1] - p[1]) }, 0), step = long / Math.round(long / 3); line = even(line, step).slice(0, Math.round(long / 3))
  const places = J('places'); let from = 0
  const stops = STOPS.map(id => { const p = places.find(p => p.id === id), e = p.entrance ?? p, x = (e.lng - 73.6645) / .0095 * 1300, y = (19.969 - e.lat) / .009 * 1310, d = line.map(q => Math.hypot(q[0] - x, q[1] - y)); let m = Math.min(...d.slice(from)), i = from; while (d[i] > m + 7) i++; while (d[i + 1] < d[i]) i++; from = i + 5; console.log(id, 'at', i, 'distance', d[i].toFixed(0)); return { id, i } })
  const r = v => +v.toFixed(2); console.log('tour', line.length * 3, 'units', line.length, 'points')
  fs.writeFileSync('src/data/cart.json', JSON.stringify({ frame: FRAME, dirs: DIRS, cols: COLS, px: PX, foot: +(.5 + LOOK * Math.cos(el) / FRAME).toFixed(4), step: +step.toFixed(4), stops, pts: line.map(p => [r(p[0]), r(p[1])]) }))
}
if (want('tour')) tour()

const open = args => puppeteer.launch({ executablePath: chrome, headless: true, protocolTimeout: 540000, args: ['--allow-file-access-from-files', '--use-angle=d3d11', '--ignore-gpu-blocklist', ...args] })
async function cart() {
  fs.writeFileSync('render-out/cart.html', `<body style="margin:0;background:transparent"><script type="importmap">{"imports":{"three":"${pathToFileURL('node_modules/three/build/three.module.js')}"}}</script><script type="module">
import * as T from '${pathToFileURL('node_modules/three/build/three.module.js')}'
import { RoundedBoxGeometry } from '${pathToFileURL('node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js')}'
const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(${PX * 3}, ${PX * 3}); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1; document.body.append(r.domElement)
const s = new T.Scene(), P = new T.Group(); s.add(P)
const M = (c, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: .5, side: T.DoubleSide, ...o })
const gold = M('#c9952f', { roughness: .32, clearcoat: .8, clearcoatRoughness: .25 }), white = M('#ffffff', { roughness: .4 }), trim = M('#c3c8cb'), black = M('#1f2224', { roughness: .7 }), tan = M('#c98f63', { roughness: .65 }), tyre = M('#1b1c1d', { roughness: .95 }), steel = M('#c3c8cb', { metalness: .4, roughness: .35 }), glass = M('#bfe6f5', { transparent: true, opacity: .42, roughness: .1 }), lamp = M('#fff6cf', { emissive: '#ffe9a0', emissiveIntensity: .5 }), red = M('#d9271c')
const add = (g, m, x = 0, y = 0, z = 0, to = P) => { const e = new T.Mesh(g, m); e.position.set(x, y, z); e.castShadow = m !== glass; e.receiveShadow = true; to.add(e); return e }
const box = (x0, x1, y0, y1, w, m, R = .15, z = 0) => add(new RoundedBoxGeometry(x1 - x0, y1 - y0, w, 4, Math.min(R, (x1 - x0) / 2.01, (y1 - y0) / 2.01, w / 2.01)), m, (x0 + x1) / 2, (y0 + y1) / 2, z)
const bar = (pts, R, m = black) => add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'catmullrom', .15), 30, R, 8), m)
const side = (pts, w, m, z = 0) => { const h = new T.Shape(); pts.forEach((p, i) => i ? p.length > 2 ? h.quadraticCurveTo(...p) : h.lineTo(...p) : h.moveTo(...p)); const g = new T.ExtrudeGeometry(h, { depth: w - .3, bevelSize: .12, bevelThickness: .15, bevelSegments: 4, curveSegments: 16 }); g.translate(0, 0, -w / 2 + .15); return add(g, m, 0, 0, z) }
// floor, front cowl, middle seat box, rear body with wheel arches
box(-2.6, 5.2, 1.12, 1.4, 4.7, black); for (const z of [-2.36, 2.36]) box(-2.4, 5.1, 1.0, 1.32, .14, steel, .05, z)
side([[4.7, 1.3], [5.3, 1.45], [5.45, 2.3, 6.4, 2.35], [7, 2.4, 7.05, 2.75], [6.9, 3.3, 6.2, 3.65], [5.4, 4.05, 4.7, 4.05], [4.85, 2.6, 4.4, 1.3]], 4.5, gold); box(4.1, 4.8, 3.2, 3.95, 4.1, black)
box(.7, 2.4, 1.3, 2.6, 4.3, gold)
side([[-.45, 1.3], [-.45, 2.6], [-2.6, 2.6], [-3.2, 3.15, -4, 3.1], [-5.1, 3.05], [-5.4, 2.4, -5.5, 1.75], [-5.1, 1.7], [-4.9, 2.4, -3.75, 2.4], [-2.6, 2.4, -2.45, 1.3]], 4.5, gold); box(-5.65, -5.2, 1.35, 1.85, 4.6, black); box(-7, -5.3, 1.2, 1.36, 3.9, black, .06)
for (const z of [-1.65, 1.65]) { add(new T.SphereGeometry(.33, 20, 14), lamp, 6.72, 3.0, z).scale.set(.7, .8, 1.3); box(-5.52, -5.38, 2.2, 2.55, .55, red, .05, z) }
// seats
const seat = (x0, x1, y, back, lean) => { box(x0, x1, y, y + .75, 4.2, tan, .34); for (const z of [-1.06, 1.06]) { const e = box(-.24, .24, 0, 1.95, 1.98, tan, .24, z); e.position.set(back, y + 1.75, z); e.rotation.z = lean; const f = box(-.1, .1, 0, 2, 2.06, black, .1, z); f.position.set(back - Math.sign(lean) * .27, y + 1.72, z); f.rotation.z = lean } for (const z of [-2.12, 2.12]) bar([[x0 + .2, y + .2, z], [x0 + .45, y + 1, z], [(x0 + x1) / 2 + .3, y + 1.25, z], [x1 - .1, y + .5, z]], .1) }
seat(.6, 2.55, 2.6, .35, .22); seat(-2.5, -.4, 2.6, -2.75, .2); seat(-5.8, -3.8, 3.3, -3.4, -.12)
// steering wheel
{ const e = add(new T.TorusGeometry(.62, .09, 10, 28), black, 3.35, 4.45, 1.05); e.rotation.set(0, Math.PI / 2, 0); e.rotateX(-.75); bar([[4.4, 2.9, 1.05], [3.4, 4.42, 1.05]], .11) }
// frame, windscreen, roof
for (const z of [-2.1, 2.1]) { bar([[5.75, 2.7, z], [5.95, 3.4, z], [5.2, 7, z]], .1); bar([[-3.05, 3, z], [-3.05, 5.6, z], [-2.95, 7, z]], .1); bar([[-6.3, 1.3, z], [-6.3, 4.1, z], [-5.9, 4.3, z], [-4.2, 4.3, z]], .09); bar([[5.75, 5.9, z], [5.5, 6, z * 1.22]], .07); box(5.4, 5.52, 5.6, 6.15, .42, black, .05, z * 1.24) }
bar([[-6.95, 1.3, -1], [-7, 4.2, -1], [-7, 4.45, 0], [-7, 4.2, 1], [-6.95, 1.3, 1]], .09)
{ const e = add(new T.BoxGeometry(.05, 3.5, 4), glass, 5.58, 5.25, 0); e.rotation.z = .2 }
box(-7.3, 5.9, 6.95, 7.45, 5, trim, .24); { const e = box(-7.1, 5.6, 7.2, 8, 4.7, white, .4); e.rotation.z = -.012 } for (const z of [-1.2, 0, 1.2]) box(-6.4, 4.6, 7.95, 8.06, .22, trim, .05, z)
// wheels
for (const x of [6.25, -3.75]) for (const z of [-2.05, 2.05]) { add(new T.CylinderGeometry(1, 1, .75, 36).rotateX(Math.PI / 2), tyre, x, 1, z); add(new T.CylinderGeometry(.6, .6, .8, 24).rotateX(Math.PI / 2), black, x, 1, z); const k = Math.sign(z) * .42; for (let i = 0; i < 7; i++) { const e = add(new T.BoxGeometry(.13, .52, .06), steel, x + Math.sin(i * .9) * .3, 1 + Math.cos(i * .9) * .3, z + k); e.rotation.z = -i * .9 } add(new T.CylinderGeometry(.16, .16, .1, 16).rotateX(Math.PI / 2), steel, x, 1, z + k) }
for (const z of [-2.0, 2.0]) add(new T.TorusGeometry(1.2, .16, 8, 24, Math.PI), black, 6.25, 1.05, z)
// people: a driver (right side, as in India) and visitors
const man = (x, y, z, shirt, hair, f = 1, wheel) => { const c = M(shirt, { roughness: .8 }), skin = M('#b57a50', { roughness: .8 }), leg = M('#34405a', { roughness: .8 }); const b = add(new T.CapsuleGeometry(.5, .75, 6, 16), c, x, y + 1.05, z); b.scale.set(.85, 1, 1.12); add(new T.SphereGeometry(.43, 22, 16), skin, x + .08 * f, y + 2.35, z); const h = add(new T.SphereGeometry(.47, 22, 14, 0, 7, 0, 1.75), M(hair, { roughness: .9 }), x - .05 * f, y + 2.42, z); h.rotation.z = .3 * f
  for (const k of [-.25, .25]) { const e = [[x + .1 * f, y + .3, z + k], [x + 1.15 * f, y + .32, z + k], [x + 1.3 * f, y - .95, z + k]]; bar(e, .2, leg); bar([[x, y + 1.5, z + k * 2.2], [x + .5 * f, y + 1, z + k * 2.3], [x + (wheel ? 1.75 : .95) * f, y + (wheel ? 1.35 : .5), z + k * 1.7]], .14, wheel ? c : skin) } }
man(1.35, 3.15, 1.05, '#f4f4ef', '#8c1220', 1, 1); man(1.35, 3.15, -1.05, '#2f7fd0', '#20180f'); man(-1.65, 3.15, 1.05, '#e4572e', '#20180f'); man(-4.75, 3.85, -1, '#8bc21f', '#20180f', -1)
// road that only shows the shadow
const g = new T.Mesh(new T.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: .36, color: '#0d1408' })); g.receiveShadow = true; s.add(g)
const K = 14.2 / ${CART}, F = ${FRAME} * K / 2, cam = new T.OrthographicCamera(-F, F, F, -F, .1, 300), look = ${LOOK} * K
cam.position.set(-100 * ${Math.sin(az) * Math.cos(el)}, 100 * ${Math.sin(el)} + look, 100 * ${Math.cos(az) * Math.cos(el)}); cam.lookAt(0, look, 0)
s.add(new T.HemisphereLight('#e8f2ff', '#a8b07a', 1.7)); const sun = new T.DirectionalLight('#fff0d2', 3.5), A = ${VIEW.sunAz * D}, E = ${VIEW.sunEl * D}; sun.position.set(60 * Math.sin(A) * Math.cos(E), 60 * Math.sin(E), -60 * Math.cos(A) * Math.cos(E)); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 140 }); sun.shadow.normalBias = .04; sun.shadow.radius = 4; s.add(sun)
window.shot = i => { P.rotation.y = -i / ${DIRS} * Math.PI * 2; r.render(s, cam); return r.domElement.toDataURL('image/png') }; window.ok = 1
</script>`)
  const b = await open([]), p = await b.newPage(); p.on('pageerror', e => { console.log(e.message); process.exit(1) }); await p.setViewport({ width: 800, height: 800 })
  await p.goto(pathToFileURL('render-out/cart.html').href); await p.waitForFunction('window.ok')
  const parts = []; for (let i = 0; i < DIRS; i++) { const f = Buffer.from((await p.evaluate(i => shot(i), i)).split(',')[1], 'base64'); if (i === 63) fs.writeFileSync('render-out/cart-big.png', f); parts.push({ input: await sharp(f).resize(PX, PX).png().toBuffer(), left: i % COLS * PX, top: Math.floor(i / COLS) * PX }) }
  await b.close(); await sharp({ create: { width: PX * COLS, height: PX * DIRS / COLS, channels: 4, background: '#0000' } }).composite(parts).webp({ quality: 84, alphaQuality: 88, effort: 6 }).toFile('public/cart/cart.webp')
  console.log('cart.webp', fs.statSync('public/cart/cart.webp').size)
}
async function hide() {
  const { createServer } = await import('vite'), srv = await createServer({ root: 'scripts/scene', configFile: false, server: { port: 5198, fs: { allow: ['../..'] } }, logLevel: 'error', cacheDir: '../../node_modules/.vite-scene' }); await srv.listen()
  const b = await open(['--enable-gpu']), p = await b.newPage(); p.on('pageerror', e => { console.log('PAGE', e.message); process.exit(1) }); await p.goto(srv.resolvedUrls.local[0]); await p.waitForFunction('window.ready', { timeout: 60000 })
  const v = J('view').vp, S = VIEW.W / 2, { pts } = J('cart'), road = []
  pts.forEach((a, i) => { const c = pts[(i + 1) % pts.length]; for (const k of [0, .5]) { const x = a[0] + (c[0] - a[0]) * k, y = a[1] + (c[1] - a[1]) * k, h = surface(x, y) * 1.3, w = v[3] * x + v[7] * h + v[11] * y + v[15]; road.push([((v[0] * x + v[4] * h + v[8] * y + v[12]) / w + 1) / 2 * S, (1 - (v[1] * x + v[5] * h + v[9] * y + v[13]) / w) / 2 * S, w]) } })
  for (const f of fs.readdirSync('public/cart')) if (/^\d_\d\.webp$/.test(f)) fs.unlinkSync('public/cart/' + f)
  const T = 1024, made = []; for (let r = 0; r < S / T; r++) for (let c = 0; c < S / T; c++) { const m = await p.evaluate(o => hideMap(o), { ...VIEW, W: S, H: S, rx: c * T, ry: r * T, size: T, road }); if (!m) continue
    const alpha = await sharp(Buffer.from(m, 'base64'), { raw: { width: T, height: T, channels: 1 } }).blur(.6).toColourspace('b-w').raw().toBuffer()
    await sharp({ create: { width: T, height: T, channels: 3, background: '#000' } }).joinChannel(alpha, { raw: { width: T, height: T, channels: 1 } }).webp({ quality: 40, alphaQuality: 60, effort: 6 }).toFile(`public/cart/${r}_${c}.webp`); made.push(`${r}_${c}`) }
  await b.close(); await srv.close(); const j = J('cart'); j.hide = made; fs.writeFileSync('src/data/cart.json', JSON.stringify(j)); console.log('hide', made.join(' '))
}
await Promise.all([want('cart') && cart(), want('hide') && hide()])
