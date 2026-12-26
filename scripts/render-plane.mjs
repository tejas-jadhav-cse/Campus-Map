// Draws the small plane that pulls the university flag: 8 propeller positions side by side -> public/plane/plane.webp, and its ground shadow.
// It is seen from the same height as the campus, flying away to the upper right. Run: node scripts/render-plane.mjs
import puppeteer from 'puppeteer-core'; import sharp from 'sharp'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url'
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(fs.existsSync)
const W = 1040, H = 760, N = 8
fs.mkdirSync('public/plane', { recursive: true }); fs.mkdirSync('render-out', { recursive: true })
fs.writeFileSync('render-out/plane.html', `<body style="margin:0;background:transparent"><script type="module">
import * as T from '${pathToFileURL('node_modules/three/build/three.module.js')}'
const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(2); r.setSize(${W}, ${H}); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .98; document.body.append(r.domElement)
const s = new T.Scene(), P = new T.Group(); s.add(P)
const M = (c, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: .38, clearcoat: .6, clearcoatRoughness: .3, side: T.DoubleSide, ...o })
const red = M('#c40a12', { clearcoat: .25 }), white = M('#fbfaf6'), black = M('#1d1b1c'), gold = M('#d9a441'), glass = M('#20343f', { roughness: .08, clearcoat: 1 }), steel = M('#c9ced3', { metalness: .6, roughness: .3 }), tyre = M('#222', { roughness: .9, clearcoat: 0 })
const add = (g, m, x = 0, y = 0, z = 0, to = P) => { const e = new T.Mesh(g, m); e.position.set(x, y, z); e.castShadow = e.receiveShadow = true; to.add(e); return e }
// body: rings along the length [x, half height, half width, centre height]
const R = [[-5.3, .16, .06, .62], [-4.6, .3, .16, .56], [-3.4, .5, .36, .42], [-2, .74, .6, .24], [-.8, .9, .78, .12], [.5, .94, .84, .06], [1.7, .88, .84, 0], [2.7, .8, .8, -.04], [3.25, .66, .68, -.05], [3.5, .4, .42, -.05]]
const smooth = i => { const k = Math.min(R.length - 1.001, i), a = k | 0, f = k - a, g = f * f * (3 - 2 * f) * .35 + f * .65; return R[a].map((v, j) => v + (R[a + 1][j] - v) * g) }
const skin = (from, to, m, grow = 0) => { const L = 60, C = 40, p = [], ix = []; for (let i = 0; i <= L; i++) { const [x, h, w, y] = smooth((i / L) * (R.length - 1)); for (let j = 0; j <= C; j++) { const a = from + (to - from) * j / C, c = Math.cos(a), d = Math.sin(a), e = 2 / 2.5; p.push(x, y + Math.sign(c) * Math.abs(c) ** e * (h + grow), Math.sign(d) * Math.abs(d) ** e * (w + grow)) } } for (let i = 0; i < L; i++) for (let j = 0; j < C; j++) { const a = i * (C + 1) + j, b = a + C + 1; ix.push(a, b, a + 1, b, b + 1, a + 1) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return add(g, m) }
skin(0, Math.PI * 2, white); for (const k of [1, -1]) { skin(k * Math.PI * .56, k * Math.PI * 1.001, red, .012); skin(k * Math.PI * .5, k * Math.PI * .545, gold, .016) }
{ const e = add(new T.SphereGeometry(.66, 32, 20), red, 3.12, -.05, 0); e.scale.set(.72, 1.02, 1.05) } // nose cowl
for (const z of [-.33, .33]) add(new T.CylinderGeometry(.13, .13, .1, 18).rotateZ(Math.PI / 2), black, 3.52, .06, z)
// cabin
{ const e = add(new T.SphereGeometry(1, 40, 24), glass, .55, .82, 0); e.scale.set(1.42, .62, .74); const c = add(new T.SphereGeometry(1, 40, 24), white, .1, .98, 0); c.scale.set(1.25, .52, .62); for (const z of [-.7, .7]) add(new T.BoxGeometry(.09, .62, .06), white, .75, .84, z * .98).rotation.z = -.25 }
// wings: a rounded aerofoil pulled along the span
const wing = (span, c0, c1, th, sweep, m) => { const S = 24, C = 28, p = [], ix = []; for (let i = 0; i <= S; i++) { const u = i / S * 2 - 1, k = Math.abs(u), tip = Math.sqrt(Math.max(0, 1 - Math.max(0, (k - .86) / .14) ** 2)), c = (c0 + (c1 - c0) * k) * (.35 + .65 * tip); for (let j = 0; j <= C; j++) { const a = j / C * Math.PI * 2, x = Math.cos(a) * .5, y = Math.sin(a) * th * Math.sqrt(Math.max(0, .5 + x)) * (1.15 - x) * tip; p.push(x * c - k * sweep, y + k * k * span * .03, u * span / 2) } } for (let i = 0; i < S; i++) for (let j = 0; j < C; j++) { const a = i * (C + 1) + j, b = a + C + 1; ix.push(a, a + 1, b, b, a + 1, b + 1) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g }
const top = add(wing(11.4, 1.85, 1.5, .17, .12, 0), white, .62, 1.5, 0)
for (const k of [1, -1]) { // red wing tips with a gold line, ailerons and struts
  const g = wing(11.42, 1.87, 1.52, .178, .12), pos = g.attributes.position, idx = g.index.array, cut = (a, b) => { const o = []; for (let i = 0; i < idx.length; i += 6) { const z = (pos.getZ(idx[i]) + pos.getZ(idx[i + 2])) / 2 * k; if (z > a && z < b) o.push(...idx.slice(i, i + 6)) } const q = g.clone(); q.setIndex(o); return q }
  add(cut(3.75, 9), red, .62, 1.5, 0); add(cut(3.3, 3.75), gold, .62, 1.5, 0)
  add(new T.BoxGeometry(.03, .02, 4.4), black, -.02, 1.64, k * 3.1).material = M('#9aa0a4')
  for (const x of [1.05, .1]) { const a = new T.Vector3(x * .8 + .1, -.35, k * .72), b = new T.Vector3(x, 1.5, k * 2.7), e = add(new T.CylinderGeometry(.055, .055, a.distanceTo(b), 10), steel); e.position.copy(a).lerp(b, .5); e.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()) }
  // wheels
  const e = add(new T.CylinderGeometry(.07, .07, 1.15, 10), steel, 1.2, -1.2, k * .82); e.rotation.x = -k * .5; add(new T.TorusGeometry(.3, .15, 14, 26), tyre, 1.25, -1.72, k * 1.12); const f = add(new T.SphereGeometry(.42, 24, 16), red, 1.2, -1.55, k * 1.12); f.scale.set(1.35, .72, .5)
}
add(wing(3.9, 1.15, .8, .09, .25), white, -4.55, .72, 0); { const g = wing(3.92, 1.16, .81, .096, .25), pos = g.attributes.position, o = []; const idx = g.index.array; for (let i = 0; i < idx.length; i += 6) if (Math.abs(pos.getZ(idx[i]) + pos.getZ(idx[i + 2])) / 2 > 1.3) o.push(...idx.slice(i, i + 6)); g.setIndex(o); add(g, red, -4.55, .72, 0) }
{ const h = new T.Shape(); h.moveTo(-3.5, .7); h.quadraticCurveTo(-4.3, .95, -4.75, 2.1); h.quadraticCurveTo(-4.85, 2.35, -5.1, 2.35); h.lineTo(-5.45, 2.3); h.quadraticCurveTo(-5.62, 1.4, -5.45, .5); h.lineTo(-3.5, .6); const g = new T.ExtrudeGeometry(h, { depth: .1, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 4, curveSegments: 20 }); g.translate(0, 0, -.05); add(g, red); const l = add(new T.BoxGeometry(.75, .1, .23), gold, -5.02, 1.72, 0) }
// propeller
const prop = new T.Group(); prop.position.set(3.72, -.05, 0); P.add(prop); { const e = add(new T.SphereGeometry(.3, 24, 18), black, 0, 0, 0, prop); e.scale.set(1.5, 1, 1) }
for (let i = 0; i < 3; i++) { const g = new T.BoxGeometry(.07, 1.75, .27, 1, 12, 1), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const y = p.getY(j) + .875, t = y / 1.75, a = .9 - t * .6, z = p.getZ(j) * (1.15 - .5 * t), x = p.getX(j); p.setXYZ(j, x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a)) } g.computeVertexNormals(); const h = new T.Group(); h.rotation.x = i * Math.PI * 2 / 3; prop.add(h); add(g, black, 0, .12, 0, h); const q = add(new T.BoxGeometry(.09, .2, .2), gold, 0, 1.76, 0, h); q.rotation.y = .3 }
const disc = add(new T.CircleGeometry(1.92, 64).rotateY(Math.PI / 2), new T.MeshBasicMaterial({ color: '#dfe5e6', transparent: true, opacity: .2, side: T.DoubleSide, depthWrite: false }), 0, 0, 0, prop); disc.castShadow = false
// same height of view as the campus (39 degrees); the plane flies 35 degrees away from us
P.rotation.y = 35 * Math.PI / 180; const span = 13.2, cam = new T.OrthographicCamera(-span / 2, span / 2, span / 2 * ${H} / ${W}, -span / 2 * ${H} / ${W}, .1, 100), el = 39 * Math.PI / 180; cam.position.set(0, 40 * Math.sin(el), 40 * Math.cos(el)); cam.lookAt(0, .2, 0)
s.add(new T.HemisphereLight('#e8f2ff', '#8a9a5c', 1.9)); const sun = new T.DirectionalLight('#fff0d2', 3.6); sun.position.set(-9, 13, 8); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); sun.shadow.normalBias = .04; sun.shadow.radius = 5; s.add(sun)
window.frame = i => { prop.rotation.x = -i / ${N} * Math.PI * 2 / 3; r.render(s, cam) }
window.flat = () => { P.scale.y = .001; P.traverse(e => { if (e.isMesh) e.material = new T.MeshBasicMaterial({ color: '#000', side: T.DoubleSide }) }); disc.visible = false; r.render(s, cam) }
// where the tow rope starts, as a part of the picture
const v = new T.Vector3(-5.45, .55, 0).applyMatrix4(new T.Matrix4().makeRotationY(P.rotation.y)).project((cam.updateMatrixWorld(), cam)); window.tail = [(v.x + 1) / 2, (1 - v.y) / 2]; window.ok = 1
</script>`)
const b = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--allow-file-access-from-files', '--use-angle=d3d11', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => { console.log(e.message); process.exit(1) }); p.on('console', m => m.type() === 'error' && console.log(m.text()))
await p.setViewport({ width: W, height: H }); await p.goto(pathToFileURL('render-out/plane.html').href); await p.waitForFunction('window.ok')
const grab = async code => Buffer.from((await p.evaluate(c => { eval(c); return document.querySelector('canvas').toDataURL('image/png') }, code)).split(',')[1], 'base64')
const w = 520, h = 380, parts = []; for (let i = 0; i < N; i++) parts.push({ input: await sharp(await grab(`frame(${i})`)).resize(w, h).png().toBuffer(), left: i * w, top: 0 })
await sharp({ create: { width: w * N, height: h, channels: 4, background: '#0000' } }).composite(parts).webp({ quality: 86, alphaQuality: 92, effort: 6 }).toFile('public/plane/plane.webp')
await sharp(await grab('flat()')).resize(w / 2, h / 2).blur(4).webp({ quality: 70 }).toFile('public/plane/shadow.webp')
console.log('rope starts at', await p.evaluate('tail')); await b.close()
