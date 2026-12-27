import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { buildings, village, water, woods, treeLines, palms, statues, trunk, roads, berry, tee, low, lowerCourt, fountainWall, arc, pit, sites, wall, rails, foodCourts, crescents, turf, O, oT, grove, palmSpots, sector, dry, yT, curve, billboard } from './geometry.js'
import { far, H, surface, raw, distTo, T0, TS, TN } from './terrain.js'
import { onWay, paintGround, paintFar, farTrees, FX, FY, FS, paintMask, rnd, X0, Y0, S } from './ground.js'

const scene = new THREE.Scene(), world = new THREE.Group(); scene.add(world); world.scale.y = 1.3
const V3 = (x, h, y) => new THREE.Vector3(x, h, y)
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o })
const cache = {}; const M = (c, o) => cache[c + JSON.stringify(o || '')] ||= mat(c, o)
let B = null // fixed ground level for the thing being built; null = follow the terrain
const mid = p => p.reduce((s, q) => s + H(q[0], q[1]), 0) / p.length
const add = (geo, m, x = 0, h = 0, y = 0, rot = 0, sc = 1, base) => { const e = new THREE.Mesh(geo, m); e.position.set(x, h + (base ?? B ?? (x || y ? H(x, y) : 0)), y); e.rotation.y = rot; if (sc !== 1) e.scale.setScalar(sc); e.castShadow = e.receiveShadow = true; world.add(e); return e }
const box = (x, y, w, d, h, c, h0 = 0, rot = 0) => add(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? M(c) : c, x, h0 + h / 2, y, rot)
const cyl = (x, y, r, h, c, h0 = 0, r2 = r, n = 20) => add(new THREE.CylinderGeometry(r2, r, h, n), typeof c === 'string' ? M(c) : c, x, h0 + h / 2, y)
const canvasTex = (w, h, fn, rep = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t }

// ---------- facades: one tile = 4 bays x 1 floor ----------
const glass = (g, x, y, w, h, fr = '#3b4650') => { g.fillStyle = fr; g.fillRect(x - 3, y - 3, w + 6, h + 6); const gr = g.createLinearGradient(x, y, x + w, y + h); const p = ['#6fa3bd', '#5c8fae', '#87b5c9', '#4f7f9c'][rnd() * 4 | 0]; gr.addColorStop(0, p); gr.addColorStop(1, '#2f556c'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = fr; g.fillRect(x + w / 2 - 1.5, y, 3, h); if (rnd() > .6) { g.fillStyle = 'rgba(255,248,225,.5)'; g.fillRect(x, y, w / 2 - 2, h * .6) } }
const bricks = (g, w, h, a = '#b85a3c') => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = -(y / 8 % 2) * 9; x < w; x += 18) { g.fillStyle = ['rgba(255,190,150,.13)', 'rgba(70,15,5,.13)', 'rgba(255,140,100,.10)', 'rgba(0,0,0,0)'][rnd() * 4 | 0]; g.fillRect(x, y, 17, 7) } }
const F = {
  brick: (g, w, h) => { bricks(g, w, h); g.fillStyle = '#f3e8d3'; g.fillRect(0, h - 34, w, 34); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, h - 36, w, 3); for (let i = 0; i < 4; i++) glass(g, i * 128 + 20, 28, 88, 118) },
  // white concrete frame, window strip, brick panel
  sblock: (g, w, h) => { g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) { const x = i * 256 + 14; glass(g, x, 20, 228, 40, '#4a4644'); g.fillStyle = '#4a4644'; for (let k = 1; k < 5; k++) g.fillRect(x + k * 45.6, 20, 3, 40); g.save(); g.beginPath(); g.rect(x, 62, 228, 88); g.clip(); bricks(g, w, h, '#a06350'); g.restore() } },
  oring: (g, w, h) => { g.fillStyle = '#fbf9f3'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(70,60,50,.22)'; g.fillRect(0, h - 5, w, 5); for (let i = 0; i < 2; i++) { glass(g, i * 256 + 60, 62, 60, 48, '#5a5550'); glass(g, i * 256 + 126, 62, 60, 48, '#5a5550') } },
  // SITRC: white frame, brick louvre band, deep window strip
  louvre: (g, w, h) => { g.fillStyle = '#fbf9f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#a4573c'; g.fillRect(0, 42, w, 78); for (let y = 42; y < 120; y += 9) { g.fillStyle = '#c98c6b'; g.fillRect(0, y, w, 2.5); g.fillStyle = 'rgba(60,20,10,.35)'; g.fillRect(0, y + 2.5, w, 2) } g.fillStyle = '#34393b'; g.fillRect(0, 124, w, 40); g.fillStyle = '#5d7f8c'; for (let i = 0; i < 8; i++) g.fillRect(i * 64 + 5, 127, 54, 33) },
  bare: (g, w, h) => { g.fillStyle = '#a9a398'; g.fillRect(0, 0, w, h); g.fillStyle = '#7d776d'; g.fillRect(0, 34, w, 6); g.fillStyle = '#34322f'; for (let i = 0; i < 4; i++) g.fillRect(i * 128 + 12, 62, 104, 84); g.fillStyle = 'rgba(80,60,40,.25)'; for (let i = 0; i < 26; i++) g.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 8, 10 + rnd() * 40) },
  ringw: (g, w, h) => { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(80,80,90,.16)'; g.fillRect(0, h - 5, w, 5); for (let i = 0; i < 2; i++) { g.fillStyle = '#e3dfd3'; g.fillRect(i * 256 + 66, 52, 124, 78); g.fillStyle = '#2d3236'; g.fillRect(i * 256 + 74, 58, 108, 64); g.fillStyle = '#5b7480'; g.fillRect(i * 256 + 80, 63, 46, 54) } },
  white: (g, w, h) => { g.fillStyle = '#f5eddd'; g.fillRect(0, 0, w, h); g.fillStyle = '#dccfb8'; g.fillRect(0, h - 14, w, 14); for (let i = 0; i < 4; i++) glass(g, i * 128 + 16, 42, 96, 92) },
  concrete: (g, w, h) => { g.fillStyle = '#e4dccc'; g.fillRect(0, 0, w, h); g.fillStyle = '#b9674a'; g.fillRect(0, h - 58, w, 58); g.fillStyle = '#f4eddf'; g.fillRect(0, h - 66, w, 10); for (let i = 0; i < 4; i++) { glass(g, i * 128 + 14, 34, 100, 84); g.fillStyle = '#cfc5b2'; g.fillRect(i * 128, 0, 7, h) } },
  yblock: (g, w, h) => { g.fillStyle = '#f7f0e2'; g.fillRect(0, 0, w, h); g.fillStyle = '#e6dac3'; g.fillRect(0, h - 20, w, 20); for (let i = 0; i < 4; i++) { glass(g, i * 128 + 22, 34, 84, 104); g.fillStyle = '#c56f50'; g.fillRect(i * 128 - 7, 0, 14, h) } },
  hostel: (g, w, h) => { g.fillStyle = '#f2e6cf'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { if (i % 2) { g.fillStyle = '#c4694a'; g.fillRect(i * 128, 0, 128, h) } glass(g, i * 128 + 30, 40, 68, 84); g.fillStyle = '#fffaf0'; g.fillRect(i * 128 + 22, 132, 84, 9) } g.fillStyle = '#ded0b5'; g.fillRect(0, h - 10, w, 10) },
  // girls' hostel: white with brick red, ochre and blue panels
  hostelg: (g, w, h) => { g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h); const c = ['#8f3f3a', '#c9a24a', '#fbfaf6', '#3f7fa8']; for (let i = 0; i < 4; i++) { g.fillStyle = c[i]; g.fillRect(i * 128 + 14, 30, 100, 112); glass(g, i * 128 + 38, 46, 52, 76) } g.fillStyle = 'rgba(70,60,50,.2)'; g.fillRect(0, h - 5, w, 5) },
  // boys' hostels: white frames with blue and beige panels
  hostelb: (g, w, h) => { g.fillStyle = '#fdfcf8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#3f79ad' : '#dcb98d'; g.fillRect(i * 128 + 10, 100, 108, 54); g.fillStyle = '#c9d3d8'; g.fillRect(i * 128 + 10, 26, 108, 70); glass(g, i * 128 + 24, 34, 80, 56) } },
  // SP and SIEM: white bays, slim tan piers, wide windows
  siem: (g, w, h) => { g.fillStyle = '#fdfbf5'; g.fillRect(0, 0, w, h); g.fillStyle = '#e4dccb'; g.fillRect(0, h - 18, w, 18); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#c2ab8c' : '#fdfbf5'; g.fillRect(i * 128, 0, 16, h); glass(g, i * 128 + 28, 34, 88, 98, '#4c5358') } },
  redframe: (g, w, h) => { bricks(g, w, h, '#9a4038'); for (let i = 0; i < 2; i++) { g.fillStyle = '#2c2a2a'; g.fillRect(i * 256 + 26, 34, 204, 104) } g.fillStyle = '#b8564a'; g.fillRect(0, 0, w, 18) },
  plain: (g, w, h) => { g.fillStyle = '#efe6d5'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) glass(g, i * 128 + 34, 60, 60, 62) },
}
const facade = Object.fromEntries(Object.entries(F).map(([n, f]) => [n, new THREE.MeshStandardMaterial({ map: canvasTex(512, 176, f), roughness: .7, side: THREE.DoubleSide })]))
const brickM = new THREE.MeshStandardMaterial({ map: canvasTex(144, 144, (g, w, h) => bricks(g, w, h)), roughness: .85 }); brickM.map.repeat.set(1, 2)
const area = p => p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y }, 0) / 2
const orient = (p, pos) => (area(p) > 0) === pos ? p : [...p].reverse()
const inset = (p, d) => p.map((c, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length]; const n = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l] }; const n1 = n(a, c), n2 = n(c, b); let mx = n1[0] + n2[0], my = n1[1] + n2[1]; const l = mx * mx + my * my; const s = l < .3 ? d : 2 * d / l; return [c[0] + mx * s, c[1] + my * s] })
const shapeOf = (p, holes = []) => { const s = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, -y))); holes.forEach(h => s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, -y))))); return s }
const flat = (p, holes, h, m) => { const g = new THREE.ShapeGeometry(shapeOf(p, holes)); g.rotateX(-Math.PI / 2); return add(g, m, 0, h, 0, 0, 1, B ?? mid(p)) }
const slab = (p, holes, h0, t, m) => { const g = new THREE.ExtrudeGeometry(shapeOf(p, holes), { depth: t, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return add(g, m, 0, h0, 0, 0, 1, B ?? mid(p)) }
function walls(p, h0, h1, floors, m) {
  const pos = [], uv = []; let run = 0
  p.forEach((b, i) => { const a = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) return; const small = p.length > 30; const u0 = small ? run : 0, u1 = u0 + (small ? L / 20 : Math.max(.25, Math.round(L / 5) / 4)); run += L / 20; const q = [[a[0], h0, a[1], u0, 0], [b[0], h0, b[1], u1, 0], [b[0], h1, b[1], u1, floors], [a[0], h1, a[1], u0, floors]]; for (const j of [0, 1, 2, 0, 2, 3]) { pos.push(q[j][0], q[j][1], q[j][2]); uv.push(q[j][3], q[j][4]) } })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return add(g, m)
}
const roofTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(90,80,60,${rnd() * .07})`; const r = 4 + rnd() * 30; g.beginPath(); g.arc(rnd() * w, rnd() * h, r, 0, 7); g.fill() } g.strokeStyle = 'rgba(90,80,60,.16)'; for (let i = 0; i < 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke() } })
roofTex.repeat.set(1 / 34, 1 / 34)
const ribTex = canvasTex(64, 8, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.18)'; for (let x = 0; x < 64; x += 16) g.fillRect(x, 0, 4, h) }); ribTex.repeat.set(1 / 12, 1 / 12)
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c } return c }
function building(b) {
  const lv = b.pts.map(q => H(q[0], q[1])); B = lv.reduce((a, c) => a + c, 0) / lv.length
  const p = orient(b.pts, true), holes = (b.holes || []).map(h => orient(h, false)), par = b.style === 'plain' ? .8 : 1.8
  slab(inset(orient(b.pts, true), -.9), [], Math.min(...lv) - B - 3, B - Math.min(...lv) + 3.7, M('#cfc4ae')); walls(p, 0, b.h, b.f, facade[b.style]); holes.forEach(h => walls(h, 0, b.h, b.f, facade[b.style]))
  const rim = M(b.style === 'brick' ? '#f1e6d2' : '#faf4e8')
  const out = inset(p, -.55), inn = inset(p, 1.1), hi = holes.map(h => inset(h, 1.1))
  slab(out, [inn], b.h - .9, par + .9, rim); hi.forEach((h, i) => slab(h, [holes[i]], b.h - .9, par + .9, rim))
  flat(p, holes, b.h + .15, new THREE.MeshStandardMaterial({ color: b.roof || '#d8d1c2', map: b.ribs ? ribTex : roofTex, roughness: .9 }))
  if (!b.ribs && !b.quiet) { const xs = p.map(q => q[0]), ys = p.map(q => q[1]), A = Math.abs(area(p)); let n = Math.min(26, A / 130), t = 0; while (n > 0 && t++ < 300) { const x = Math.min(...xs) + rnd() * (Math.max(...xs) - Math.min(...xs)), y = Math.min(...ys) + rnd() * (Math.max(...ys) - Math.min(...ys)); if (!inside(inset(p, 4), x, y) || holes.some(h => inside(inset(h, 4), x, y))) continue; n--; const r = rnd(); if (r < .6) box(x, y, 2.4, 1.6, 1.4, '#cfd3d3', b.h + .2); else if (r < .74) cyl(x, y, 1.5, 2.6, '#2f3338', b.h + .2); else if (r < .84 && A > 900) { box(x, y, 6, 5, 4.4, '#f3e9d6', b.h); box(x, y, 6.8, 5.8, .6, '#fffaf0', b.h + 4.4) } else if (A > 700) { const s = box(x, y, 5, 3, .25, M('#2b4a78', { roughness: .3 }), b.h + 1.2); s.rotation.x = .3 } } }
  B = b.skylights ? B : B
  if (b.skylights) { const [x0, y0, x1, y1] = b.skylights; for (let y = y0; y < y1; y += 5) box((x0 + x1) / 2, y, x1 - x0, 2.6, .9, M('#7d9db3', { roughness: .3 }), b.h + .2) }
  B = null
}
;[...buildings.filter(b => !b.custom), ...village].forEach(building)

// S Building projecting bays, fins and stair towers
const sph = (x, y, h, r, c, sx = 1, sy = 1, sz = 1) => { const e = add(new THREE.SphereGeometry(r, 20, 14), M(c), x, h, y); e.scale.set(sx, sy, sz); return e }
const HS = H(700, 300)
const bay = (cx, cy, r, a, w, d, h, c) => { const t = a * Math.PI / 180; const e = box(cx + r * Math.cos(t), cy + r * Math.sin(t), d, w, h, c); e.rotation.y = -t; return e }
function sector2(cx, cy, r0, r1, a0, a1) { return [...arc(cx, cy, r1, a0, a1, 30), ...arc(cx, cy, r0, a1, a0, 30)] }
// each block stands out with its own raised, white-edged roof
for (const c of crescents) { const cuts = [c.a0, ...c.out.flatMap(o => [o[0] - o[1] / 2, o[0] + o[1] / 2]), c.a1]; B = mid(c.id === 's1' ? buildings[0].pts : buildings[1].pts)
  for (let k = 0; k < cuts.length; k += 2) { const a = cuts[k], b = cuts[k + 1]; if (b - a < 3) continue; const up = 1.9 + (k / 2 % 3) * .9, depth = 13; slab(sector2(...c.c, c.r1 - depth, c.r1 + .9, a, b), [], c.h, up, M('#fdfcf8')); slab(sector2(...c.c, c.r1 - depth + 1, c.r1 - .4, a + .9, b - .9), [], c.h + up, .15, M('#bdbab3'))
    if (c.id === 's2') for (let q = a + 2.2; q < b - 1.4; q += 2.9) for (const [r, l] of [[c.r1 - 9.6, 4.6], [c.r1 - 4, 4.6]]) { const t = q * Math.PI / 180, e = box(c.c[0] + r * Math.cos(t), c.c[1] + r * Math.sin(t), l, 2.3, .3, M('#33425c', { roughness: .3 }), c.h + up + .5); e.rotation.y = -t }
    for (const e of [a + .5, b - .5]) { const t = e * Math.PI / 180, q = box(c.c[0] + (c.r1 + .2) * Math.cos(t), c.c[1] + (c.r1 + .2) * Math.sin(t), 2.6, 2.6, c.h + 1, '#fdfcf8'); q.rotation.y = -t } }
  slab(sector2(...c.c, c.r0 + 20, c.r0 + 23.5, c.a0 + 3, c.a1 - 3), [], c.h + .2, .5, M('#c9c0ae')); for (let a = c.a0 + 8; a < c.a1 - 6; a += 13) { const t = a * Math.PI / 180, q = box(c.c[0] + (c.r0 + 21.7) * Math.cos(t), c.c[1] + (c.r0 + 21.7) * Math.sin(t), 2.4, 5, .8, '#8fa3ad', c.h + .7); q.rotation.y = -t }
  for (const a of c.id === 's1' ? [196, 238] : [-24, 38]) { const t = a * Math.PI / 180, q = box(c.c[0] + (c.r0 + 13) * Math.cos(t), c.c[1] + (c.r0 + 13) * Math.sin(t), 13, 12, 6.5, '#dcc49c', c.h); q.rotation.y = -t; const l = box(c.c[0] + (c.r0 + 13) * Math.cos(t), c.c[1] + (c.r0 + 13) * Math.sin(t), 13.8, 12.8, .7, '#ead9b8', c.h + 6.5); l.rotation.y = -t }
  B = null }
const redSign = t => new THREE.MeshStandardMaterial({ map: canvasTex(768, 150, (g, W, h) => { g.fillStyle = '#d1242c'; g.fillRect(0, 0, W, h); g.fillStyle = '#fff'; g.font = '800 82px Arial'; g.textAlign = 'center'; g.fillText(t, W / 2, 104, W - 40) }, false), roughness: .5 })
const panelM = new THREE.MeshStandardMaterial({ map: canvasTex(144, 144, (g, w, h) => bricks(g, w, h, '#a06350')), roughness: .9 })
// entrance hall: blue roof with solar panels, curved brick front in a white frame, open dark entrance with the red sign
{ B = mid(buildings[2].pts); const q2 = [[667.4, 278.6], [672.4, 287.8], [679.6, 295], [690.2, 300]]; for (let k = 0; k < 3; k++) { const [a, b] = [q2[k], q2[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), r = -Math.atan2(b[1] - a[1], b[0] - a[0]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; for (const [w, d, h, c, h0] of [[l + .5, .8, 6.6, '#2b2f33', .4], [l + .8, 1.8, 1.6, '#fdfcf8', 7], [l + .5, 1.3, 8.6, panelM, 8.6], [l + .9, 1.9, 2.4, '#fdfcf8', 17.2]]) { const e = box(x, y, w, d, h, c, h0); e.rotation.y = r } if (k === 1) { const e = box(x - .8, y + .8, 9.6, .5, 1.9, redSign('SANDIP UNIVERSITY'), 6.7); e.rotation.y = r } }
  for (const [x, y] of [[667.8, 280], [673, 288.6], [680, 295.6], [689.4, 300]]) cyl(x, y, .8, 8, '#fdfcf8', 0, .8, 10); for (const [x, y] of [[680, 274], [684, 278], [688, 282], [676, 279], [680, 283]]) { const e = box(x, y, 5, 3.2, .4, M('#1f2f4a', { roughness: .3 }), 20.8); e.rotation.y = -.78 } B = null }
// grand entrance steps, rising from the road to the hall
{ const A = [[646, 309], [655, 318], [668, 325]], Z = [[669, 284], [676, 292], [689, 301]], n = 10, at = t => A.map((p, k) => [p[0] + (Z[k][0] - p[0]) * t, p[1] + (Z[k][1] - p[1]) * t]); for (let k = 0; k < n; k++) slab([...at(k / n), ...at(1).reverse()], [], 0, .55 + k * .62, M(k % 2 ? '#c9c5bb' : '#a5a299'))
  // brick planter terraces beside the steps, and brick-edged lawns next to the amphitheatre
  for (const [x, y, w, d, h] of [[663, 286, 7, 8, 6], [657, 291, 7, 8, 4.4], [651, 297, 7, 8, 2.8], [646, 303, 6, 6, 1.4]]) { const e = box(x, y, w, d, h, panelM); e.rotation.y = .75; const l = box(x, y, w + .6, d + .6, .5, '#e9e4d8', h); l.rotation.y = .75 }
  for (const [x, y, w, d, h] of [[687, 307.5, 9, 7, 3.4], [677, 317, 8, 7, 1.6]]) { const e = box(x, y, w, d, h, panelM); e.rotation.y = .75; const l = box(x, y, w - 1, d - 1, .3, '#5f9a42', h); l.rotation.y = .75 } }
// amphitheatre: round stage with stone tiers climbing to the building
for (let k = 0; k < 11; k++) slab(sector2(673, 334, 11 + k * 2.55, 39, -44 + k * .3, 84 - k * .2), [], 0, .6 + k * .72, M(k % 2 ? '#c4c1b8' : '#9d9b94'))
cyl(672, 334, 9, 1, '#c9c5bb'); cyl(672, 334, 7.8, 1.3, '#6d6d6b')
// clock tower court: curved steps with grass strips, planting along the building, brick wall to the tower
for (let k = 0; k < 5; k++) { slab(sector2(735, 217, 25 + k * 3, 40, 70, 266), [], 0, .5 + k * .6, M('#ead8b8')); if (k > 1) slab(sector2(735, 217, 25 + k * 3 + .3, 25 + k * 3 + 1.5, 95, 235), [], .5 + k * .6, .3, M('#7ab548')) }
for (let a = 150; a < 264; a += 3.4) { const t = a * Math.PI / 180; sph(735 + 41.2 * Math.cos(t), 217 + 41.2 * Math.sin(t), 3.8, 1.8, a % 2 > 1 ? '#5c9a3e' : '#4f8a36', 1, .9, 1) }
for (const l of [[738, 182, 738, 213], [744, 166, 747, 212]]) { const n = 6; for (let k = 0; k < n; k++) { const e = box(l[0] + (l[2] - l[0]) * (k + .5) / n, l[1] + (l[3] - l[1]) * (k + .5) / n, 1.4, (l[3] - l[1]) / n + .2, 4.4, brickM) } }
// Okra Canteen: dark roof terrace with colourful sculptures
[[645, 195], [640, 204], [639, 213], [645, 223], [636, 243], [649, 255], [643, 269], [657, 271]].forEach(([x, y], k) => { const c = ['#f0b429', '#3f8fc9', '#e2653f', '#4fae7a'], h = 7.2; cyl(x, y, 2.2, .7, '#e9e4d8', h); cyl(x, y, 2.6, 2.4, c[k % 4], h + .6, 1.7, 14); cyl(x, y, 1.75, .5, '#f6d34a', h + 2.9, 1.6, 14); cyl(x, y, 1.6, 1.6, c[(k + 1) % 4], h + 3.3, .7, 14); sph(x, y, h + 5.7, .95, c[(k + 2) % 4]); const a = box(x, y, 4.4, .5, .5, c[(k + 2) % 4], h + 4.2); a.rotation.y = k; a.rotation.z = .5 })
// SIPS curved screen walls
for (const [cx, cy, a0, a1] of [[515, 790, 120, 290], [619, 830, -70, 110]]) { slab(sector2(cx, cy, 15, 16, a0, a1), [], 0, 14, M('#fffaf0')) }
slab([...arc(563, 838, 8, 0, 180, 14), [555, 822], [571, 822]], [], 7, 1, M('#fff7e8')); for (const x of [556, 570]) cyl(x, 840, .7, 7, '#e9dfcc')
// SIPS stationery shop on the ground floor, on both sides of the entrance
for (const [x, y, t] of [[548.5, 821.4, 'STATIONERY'], [577.5, 824.2, 'STATIONERY']]) { B = H(x, y); const a = -.095, put = (dx, dy, w, d, h, c, h0) => { const e = box(x + dx, y + dy + dx * .095, w, d, h, c, h0); e.rotation.y = a; return e }
  put(0, .2, 12, .8, 5.4, '#1f5fae'); put(0, .7, 10.6, .4, 3.4, M('#a8d0da', { roughness: .15 }), .8); for (const k of [-5.3, 0, 5.3]) put(k, .8, .4, .5, 4, '#ffffff', .4); const w = put(0, 2, 12.4, 3.2, .3, '#f6b93b', 5); w.rotation.order = 'YXZ'; w.rotation.x = .22; put(0, .9, 11.6, .6, 2, new THREE.MeshStandardMaterial({ map: canvasTex(640, 110, (g, W, h) => { g.fillStyle = '#1f5fae'; g.fillRect(0, 0, W, h); g.fillStyle = '#fff'; g.font = '800 76px Arial'; g.textAlign = 'center'; g.fillText(t, W / 2, 82, W - 30) }, false), roughness: .5 }), 5.7); put(-3.6, 2.2, 2.4, 1.2, 1.8, '#c8402f'); put(3.4, 2.2, 2.4, 1.2, 1.6, '#4fae7a'); B = null }
// Y Building pylon canopies and brick towers

// ---------- festival stage on the Convocation Ground, on the white slab, with a German hangar in front ----------
{ const cx = 291, cy = 633, R2 = .17; const G = new THREE.Group(); G.position.set(cx, 0, cy); G.rotation.y = R2; world.add(G); G.position.y = H(300, 680); B = 0
  const b = (x, y, w, d, h, c, h0 = 0) => { const e = box(x, y, w, d, h, c, h0); G.add(e); return e }
  // the existing white slab, with two green-room tents behind the backdrop
  b(0, -11, 24, 20, 1.4, '#f1eee6'); for (const x of [-6, 6]) { b(x, -15, 9, 8, 5, '#ffffff', 1.4); const e = add(new THREE.ConeGeometry(7, 3.4, 4), M('#fdfdfb'), x, 8.1, -15, Math.PI / 4, 1, 0); G.add(e) }
  // big stage
  b(0, 0, 42, 21, 3.4, '#7a2e2a'); b(0, 0, 43, 22, .5, '#f3b63a', 3.2); b(0, 1, 40, 18, .2, '#a5382c', 3.7); for (let k = 0; k < 3; k++) for (const x of [-15, 15]) b(x, 11.6 + k * 1.3, 7, 1.3, 2.6 - k * .9, '#5d2320')
  b(0, -9, 42, 1.4, 21, new THREE.MeshStandardMaterial({ map: canvasTex(1000, 420, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#7b1fa2'); gr.addColorStop(.5, '#d4351c'); gr.addColorStop(1, '#f59e0b'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 150px Georgia'; g.fillText('Kalakumbh', w / 2, 178); g.font = '700 118px Georgia'; g.fillStyle = '#ffe08a'; g.fillText('2027', w / 2, 306) }, false), roughness: .6 }), 3.4)
  for (const x of [-22, 22]) for (const y of [-9, 10]) b(x, y, 1.7, 1.7, 27, '#454b54'); b(0, -9, 48, 4, 1.6, '#f6b93b', 27); b(0, 10, 46, 1.1, 1.1, '#454b54', 26.4); for (const x of [-22, 22]) b(x, 0, 1.1, 19, 1.1, '#454b54', 26.4); for (let i = -4; i <= 4; i++) b(i * 4.6, 10, 1.6, 1.6, 1.6, '#ffe08a', 24.6)
  for (const x of [-25, 26]) { b(x, 6, 4, 4, 13, '#2a2d33'); b(x, 6.4, 6, .8, 8, '#1f6fb5', 13) }
  // German hangar: aluminium frame, white roof in bays, open sides, chairs in blocks
  const HW = 20, Y0 = 19, BAYS = 9, BL = 7.2, EV = 8.6, RISE = 5.4, an = Math.atan2(RISE, HW), SL = Math.hypot(HW, RISE) + .5, alu = M('#c3c9cd', { roughness: .4 }), Y1 = Y0 + BAYS * BL
  for (let k = 0; k <= BAYS; k++) { const y = Y0 + k * BL; for (const s of [-1, 1]) { b(s * HW, y, .9, .9, EV, alu); const r = b(s * HW / 2, y, SL, .6, .6, alu, EV + RISE / 2 - .7); r.rotation.z = -s * an } if (k < BAYS) for (const s of [-1, 1]) { const p = b(s * HW / 2, y + BL / 2, SL, BL - .35, .3, k % 2 ? '#ffffff' : '#eef1f2', EV + RISE / 2); p.rotation.z = -s * an; b(s * (HW + .2), y + BL / 2, .3, BL - .4, 1.5, k % 2 ? '#d4351c' : '#f6b93b', EV - 1.3) } }
  for (const y of [Y0, Y1]) { const sh = new THREE.Shape([new THREE.Vector2(-HW, 0), new THREE.Vector2(HW, 0), new THREE.Vector2(0, RISE)]), e = add(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: '#fbfbf9', side: THREE.DoubleSide, roughness: .7 }), 0, EV, y, 0, 1, 0); G.add(e) }
  b(0, Y1 + .4, HW * 2 + 1, .7, 3, new THREE.MeshStandardMaterial({ map: canvasTex(1400, 104, (g, w, h) => { g.fillStyle = '#0e4b3b'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe08a'; g.font = '800 72px Georgia'; g.textAlign = 'center'; g.fillText('KALAKUMBH 2027', w / 2, 78) }, false), roughness: .5 }), EV - 2.6)
  b(0, (Y0 + Y1) / 2, 4, Y1 - Y0 + 8, .2, '#c0321c', .05); for (let r = 0; r < 15; r++) for (let i = -7; i <= 7; i++) if (i) b(i * 2.5, Y0 + 3 + r * 4.1, 1.8, 1.4, 1.5, r < 2 ? '#c0321c' : '#f7f5ef')
  const flag = ['#e24b2e', '#f6b93b', '#1f8a5b', '#d63e85', '#3b6fd8']; for (const x of [-26, 26]) for (let r = 0; r < 7; r++) { const y = 22 + r * 10; b(x, y, .6, .6, 14, '#e8e2d4'); b(x + 2.6, y, 5, .3, 3.4, flag[r % 5], 10.4) }
}
B = null
// ---------- gates ----------
function gate(x, y, rot, w, label, size) { const G = new THREE.Group(); G.position.set(x, H(x, y), y); G.rotation.y = rot; world.add(G); B = 0; const p = (a, b2, ww, d, h, c, h0 = 0) => { const e = box(a, b2, ww, d, h, c, h0); G.add(e) }
  for (const s of [-1, 1]) { p(s * w / 2, 0, 5, 6, 17, brickM); p(s * w / 2, 0, 6.4, 7.4, 1.2, '#fffaf0', 17); p(s * (w / 2 + 12), 0, 19, 1.6, 5, '#f1e6d2') }
  const t = new THREE.MeshStandardMaterial({ map: canvasTex(1024, 150, (g, W, H) => { g.fillStyle = '#c8202c'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = '800 92px Georgia'; g.textAlign = 'center'; g.fillText(label, W / 2, 108, W - 70) }, false), roughness: .5 })
  p(0, 0, w + 9, 5, 1.2, '#fffaf0', 19.6); p(0, 0, w + 7, 7.8, 5.6, t, 13.6); B = null; G.scale.setScalar(size) }
gate(303, 210, -.18, 22, 'SANDIP FOUNDATION', 1.3)

// ---------- landmarks (drawn larger than life so they are easy to spot) ----------
const ped = (x, y, r = 4) => { cyl(x, y, r, 1.6, '#e6dac4'); cyl(x, y, r - .8, 1.2, '#cdbfa5', 1.6) }
{ let [x, y] = statues.elephant; B = H(x, y); ped(x, y, 7); for (const [a, b] of [[-3, -1.8], [-3, 1.8], [3, -1.8], [3, 1.8]]) cyl(x + a, y + b, 1.2, 5, '#8d97a5', 2.8); sph(x, y, 9.4, 4.4, '#98a3b3', 1.25, 1, .95); sph(x - 6.2, y + 1, 11, 3, '#98a3b3'); for (const s of [-1, 1]) sph(x - 5, y + 1 + s * 3, 11, 2.3, '#b9a3b0', .5, 1.1, 1); for (let i = 0; i < 6; i++) sph(x - 8.6 - Math.sin(i / 2) * .9, y + 1.4, 10 - i * 1.3, 1.1 - i * .09, '#98a3b3') }
{ const [x, y] = statues.robot; B = H(x, y); ped(x, y); for (const s of [-1.3, 1.3]) box(x + s, y, 1.6, 1.8, 4, '#5a6b86', 2.8); box(x, y, 5.6, 3.4, 5.4, '#e3573c', 6.8); box(x, y + 1.8, 2.8, .4, 2.2, '#ffd35c', 8.4); for (const s of [-3.7, 3.7]) box(x + s, y, 1.4, 1.6, 5, '#5a6b86', 7); box(x, y, 3.8, 3, 3, '#f0f3f7', 12.8); box(x, y + 1.6, 2.8, .3, 1, '#28c0d8', 13.8); cyl(x, y, .25, 2, '#5a6b86', 15.8) }
{ const [x, y] = statues.submarine; B = H(x, y); ped(x, y, 5); const e = add(new THREE.CapsuleGeometry(2.8, 9, 6, 16), M('#f2c230'), x, 6.4, y); e.rotation.z = Math.PI / 2; box(x, y, 3.4, 2.4, 3, '#f2c230', 8.6); cyl(x + .6, y, .3, 3, '#555', 11.4) }
{ const [x, y] = statues.lizard, c = '#7f7a70', d = '#67625a'; B = H(x, y); cyl(x, y, 6, .5, '#8f8a7e'); sph(x, y, 3, 2.1, c, 2.3, .9, 1.1); sph(x - 5.2, y - .6, 4.6, 1.7, c, 1.3, .9, 1); for (let i = 0; i < 9; i++) sph(x + 4 + Math.sin(i * .5) * 3, y + i * .8 - 1, 2.6 - i * .15, 1.4 - i * .12, i % 2 ? c : d); for (let i = 0; i < 6; i++) sph(x - 3 + i * 1.3, y, 4.9, .55, d, 1, 1.4, 1); for (const a of [-2.4, 2.4]) for (const s of [-2.4, 2.4]) box(x + a, y + s, 1.2, 2.4, 1.6, d, .4) }
{ const [x, y] = statues.grasshopper; B = H(x, y); ped(x, y, 5); const e = sph(x, y, 6, 1.9, '#c9a24a', 2.4, .9, .9); e.rotation.z = .2; sph(x - 4.8, y, 7, 1.6, '#dcb65e'); for (const s of [-1.8, 1.8]) { const l = box(x + 2, y + s, .7, .7, 7, '#8a6428', 3.4); l.rotation.z = .6; const q = box(x + 4.6, y + s, .6, .6, 6, '#8a6428', 2.8); q.rotation.z = -.5 } }
{ const [x, y] = statues.horse; B = H(x, y); ped(x, y, 4.6); for (const [a, b] of [[-2.3, -1], [-2.3, 1], [2.3, -1], [2.3, 1]]) cyl(x + a, y + b, .55, 4.6, '#7a4a2b', 2.8); sph(x, y, 8.6, 2.3, '#8d5733', 1.7, .95, .9); const n = cyl(x - 3.8, y, 1.4, 5.4, '#8d5733', 8.4, .9); n.rotation.z = .5; sph(x - 5.6, y, 13.4, 1.3, '#8d5733', 1.7, .9, .8) ; sph(x + 4.2, y, 8, .8, '#3d2415', 1, 2.4, 1) }
{ const [x, y] = statues.man; B = H(x, y); ped(x, y, 4); box(x, y, 5, 4, 3.4, '#b7ad9c', 2.8); sph(x, y, 8.4, 1.9, '#c08a4e', 1, 1.35, .9); sph(x, y, 12, 1.25, '#c08a4e'); const r = box(x + 2.2, y, 1, 1, 4.4, '#c08a4e', 8.2); r.rotation.z = -.8 }
{ const [x, y] = statues.simba; B = H(x, y); ped(x, y, 5); for (const [a, b] of [[-2.4, -1.2], [-2.4, 1.2], [2.4, -1.2], [2.4, 1.2]]) cyl(x + a, y + b, .8, 3.6, '#e0a23c', 2.8); sph(x, y, 7.4, 2.3, '#eab04a', 1.6, .95, .95); sph(x - 4.2, y, 9.8, 2.9, '#a8561f', .8, 1, 1); sph(x - 5.4, y, 9.8, 1.8, '#f0bd5c'); cyl(x + 4.6, y, .3, 4.5, '#e0a23c', 7) }
{ const [x, y] = statues.tree; B = H(x, y); cyl(x, y, 5.4, .9, '#e9e4d8', 0, 5.4, 36); cyl(x, y, 4.6, .7, '#8f959b', .9, 4.6, 36); B = null
  const bark = M('#b4bdc6', { roughness: .32, metalness: .25 }), tips = [], up = new THREE.Vector3(0, 1, 0), g0 = H(x, y) + 1.6
  const limb = (p, dir, len, r, depth) => { const e = p.clone().addScaledVector(dir, len), m2 = new THREE.Mesh(new THREE.CylinderGeometry(r * .66, r, len, 9), bark); m2.position.copy(p).lerp(e, .5); m2.quaternion.setFromUnitVectors(up, dir); m2.castShadow = m2.receiveShadow = true; world.add(m2); if (depth === 0) { tips.push(e); return } if (depth < 3) tips.push(e.clone().lerp(p, .3)); const n = depth > 2 ? 4 : 3, off = rnd() * 6.28; for (let i = 0; i < n; i++) { const a = off + i * 6.283 / n + (rnd() - .5) * .5, s = depth > 2 ? .95 : .85, d = new THREE.Vector3(Math.cos(a) * s, .6 + rnd() * .3, Math.sin(a) * s).add(dir.clone().multiplyScalar(.55)).normalize(); limb(e, d, len * (.66 + rnd() * .12), r * .6, depth - 1) } }
  limb(new THREE.Vector3(x, g0, y), new THREE.Vector3(.05, 1, .03).normalize(), 6.2, 1.15, 4)
  // thousands of short, small leaves
  const N = 7000, leaf = new THREE.OctahedronGeometry(1, 0); leaf.scale(.44, .09, .25); const im = new THREE.InstancedMesh(leaf, mat('#fff', { roughness: .28, metalness: .2 }), N), o = new THREE.Object3D(), c = ['#f4f8fc', '#dbe3ea', '#c3ced8', '#ffffff', '#aebac5']
  for (let i = 0; i < N; i++) { const t = tips[rnd() * tips.length | 0], r = 2.7 * Math.cbrt(rnd()), a = rnd() * 6.283, b2 = Math.acos(2 * rnd() - 1); o.position.set(t.x + r * Math.sin(b2) * Math.cos(a), t.y + r * Math.cos(b2) * .8, t.z + r * Math.sin(b2) * Math.sin(a)); o.rotation.set(rnd() * 3, rnd() * 6.283, rnd() * 3); o.scale.setScalar(.75 + rnd() * .5); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, new THREE.Color(c[rnd() * 5 | 0])) } im.castShadow = im.receiveShadow = true; im.frustumCulled = false; world.add(im) }
{ const [x, y] = statues.clock; B = H(x, y); for (const [a, b] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) box(x + a, y + b, 2.4, 2.4, 25, brickM); const face = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, g => { g.fillStyle = '#b85a3c'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 9; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(128 + 84 * Math.cos(a), 128 + 84 * Math.sin(a)); g.lineTo(128 + 98 * Math.cos(a), 128 + 98 * Math.sin(a)); g.stroke() } g.lineWidth = 13; g.beginPath(); g.moveTo(76, 96); g.lineTo(128, 128); g.lineTo(176, 62); g.stroke() }, false) }); box(x, y, 9.5, 9.5, 9.5, face, 25) }
{ const [x, y] = statues.fountain; B = H(x, y); cyl(x, y, 4.4, 1.1, '#eadfca', 0, 4.4, 32); cyl(x, y, 3.8, .2, M('#5cc3e0', { roughness: .1 }), 1.05, 3.8, 32); cyl(x, y, .6, 2.2, '#eadfca', 1.1); cyl(x, y, 1.5, .35, '#eadfca', 3.2, 1.8); cyl(x, y, .4, 2, M('#e8fbff', { roughness: .2 }), 3.5, .08); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; sph(x + 2.5 * Math.cos(a), y + 2.5 * Math.sin(a), 1.8, .28, '#f3fdff', 1, 2, 1) } B = null }
B = null
{ const [x, y] = statues.bull; B = H(x, y); ped(x, y, 5.6); for (const [a, b] of [[-3, -1.3], [-3, 1.3], [2.8, -1.3], [2.8, 1.3]]) cyl(x + a, y + b, .8, 4, '#2c2320', 2.8); sph(x, y, 8.4, 2.9, '#3a2e29', 1.75, 1, 1); sph(x - 3.4, y, 10, 2.4, '#3a2e29'); sph(x - 6.4, y, 9.4, 1.7, '#2c2320', 1.2, 1, 1); for (const s of [-1, 1]) { const e = cyl(x - 6.2, y + s * 2.2, .5, 3.2, '#f3ead8', 10, .1); e.rotation.x = s * .9 } cyl(x + 5.2, y, .3, 4, '#2c2320', 5); B = null }
// dam wall
{ const e = slab([[256, 1186], [368, 1141], [371, 1149], [262, 1196]], [], -8, 14, M('#cbbd9f')); for (let i = 0; i < 9; i++) box(262 + i * 13, 1188 - i * 5.3, 2, 2, 2.4, '#fff7e6', 6) }
// tennis fences, sight screens, goals, floodlights
for (const y of [893, 1022]) { box(711, y + (y < 950 ? 9 : 3), 14, .7, .7, '#fff', 5); for (const s of [-7, 7]) box(711 + s, y + (y < 950 ? 9 : 3), .7, .7, 5.4, '#fff') }
box(886, 916, 16, 1, 7, '#fff'); box(892, 1096, 16, 1, 7, '#fff')
for (const [x, y] of [[800, 940], [990, 940], [800, 1070], [986, 1072], [1030, 756], [1108, 756], [1030, 876], [1108, 876]]) { cyl(x, y, .6, 24, '#c7ccd2', 0, .4, 8); box(x, y, 5, 1.2, 3, '#f5f7fa', 24) }

// ---------- ground and water ----------
const gc = paintGround(), gt = new THREE.CanvasTexture(gc); gt.onUpdate = () => { gt.onUpdate = null; setTimeout(() => { gc.width = gc.height = 1 }) }; gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 16
const mesh = (x0, y0, size, n, h, m, uv) => { const g = new THREE.PlaneGeometry(size, size, n, n); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = x0 + size / 2 + p.getX(i), y = y0 + size / 2 + p.getZ(i); p.setXYZ(i, x, h(x, y), y) } g.computeVertexNormals(); const e = new THREE.Mesh(g, m); e.receiveShadow = true; e.castShadow = true; world.add(e); return e }
mesh(T0, T0, TS, TN - 1, H, new THREE.MeshStandardMaterial({ map: gt, roughness: 1 }))
{ const t = new THREE.CanvasTexture(paintFar()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; mesh(FX, FY, FS, 306, (x, y) => far(x, y) - (x > T0 + 12 && x < T0 + TS - 12 && y > T0 + 12 && y < T0 + TS - 12 ? 60 : .15), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })) }
mesh(-4000, -4000, 9800, 100, (x, y) => far(x, y) - (x > FX + 100 && x < FX + FS - 100 && y > FY + 100 && y < FY + FS - 100 ? 90 : 1), M('#84a45a'))
for (const w of water) { if (w.dry) continue; const xs = w.pts.map(p => p[0]), ys = w.pts.map(p => p[1]); const t = canvasTex(512, 512, (g, W, H) => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#5fc0cc'); gr.addColorStop(.5, '#3aa3b8'); gr.addColorStop(1, '#2f8fae'); g.fillStyle = gr; g.fillRect(0, 0, W, H); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * .11})`; g.fillRect(rnd() * W, rnd() * H, 6 + rnd() * 26, 1.3) } }); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(1 / 260, 1 / 260); flat(orient(w.pts, true), [], .25, new THREE.MeshStandardMaterial({ map: t, roughness: .35 })) }

// ---------- trees ----------
const blocked = paintMask([...buildings, ...village])
const blobGeo = (list, detail) => { const gs = list.map(([x, y, z, r, tint]) => { let g = new THREE.IcosahedronGeometry(r, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, .001); const p = g.attributes.position, col = []; for (let i = 0; i < p.count; i++) { const n = .86 + .28 * Math.abs(Math.sin(p.getX(i) * 3.1 + x * 7) * Math.cos(p.getZ(i) * 2.7 + z * 5) + .4 * Math.sin(p.getY(i) * 6)); p.setXYZ(i, p.getX(i) * n, p.getY(i) * n * .88, p.getZ(i) * n); const l = tint * (.62 + .42 * ((p.getY(i) / r + 1) / 2)); col.push(l, l, l * .96) } g.translate(x, y, z); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g }); const g = mergeGeometries(gs); g.computeVertexNormals(); return g }
const T1 = blobGeo([[0, 7.4, 0, 3.7, 1], [2.5, 5.9, 1, 2.7, .94], [-2.4, 6.1, .9, 2.8, .97], [.5, 6, -2.5, 2.7, .92], [.2, 5.7, 2.6, 2.5, 1], [-.6, 9.5, -.4, 2.4, 1.08]], 2)
const T2 = blobGeo([[0, 6, 0, 3, 1], [1.6, 7.4, .4, 2.2, 1.04], [-1.5, 7.2, -.6, 2.1, 1], [.2, 9.1, 0, 2, 1.08], [-.3, 5, 1.8, 2, .95]], 2)
const trunkG = new THREE.CylinderGeometry(.42, .62, 5, 7); trunkG.translate(0, 2.5, 0)
const spots = []; const put = (x, y, s, k) => { if (!blocked(x, y) && x > X0 && y > Y0 && x < X0 + S && y < Y0 + S) spots.push([x, y, s, k]) }
for (const [p, d, kind] of woods) { const xs = p.map(q => q[0]), ys = p.map(q => q[1]); const a = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; const n = (a[1] - a[0]) * (a[3] - a[2]) / 1000 * d * 1.7; for (let i = 0; i < n; i++) { const x = a[0] + rnd() * (a[1] - a[0]), y = a[2] + rnd() * (a[3] - a[2]); if (inside(p, x, y)) put(x, y, .85 + rnd() * .75, kind) } }
const along = (l, sp, off, fn) => { for (let i = 0; i < l.length - 1; i++) { const [a, b] = [l[i], l[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; for (let t = sp / 2; t < L; t += sp) fn(a[0] + (b[0] - a[0]) * t / L + nx * off, a[1] + (b[1] - a[1]) * t / L + ny * off) } }
for (const [l, sp, off] of treeLines) along(l, sp, off, (x, y) => put(x + rnd() * 2, y + rnd() * 2, .72 + rnd() * .35))
for (let i = 0; i < 5200; i++) { const x = X0 + rnd() * S, y = Y0 + rnd() * S; const core = x > 150 && x < 1030 && y > 60 && y < 1120; if (dry.some(p => inside(p, x, y))) continue; if (!core || rnd() < .22) { const c = Math.sin(x / 61) * Math.cos(y / 53) + Math.sin(x / 23 + y / 31) * .5; if (c > .05 || rnd() < .12) put(x, y, .8 + rnd() * .8) } }
const greens = ['#5b8a3f', '#4a7a38', '#6f9a48', '#3d6c35', '#84a552', '#52844a', '#658f42'], blooms = ['#e8893a', '#e4664a', '#eab13e', '#d978a8']
const leafM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }); const dummy = new THREE.Object3D()
const inst = (geo, m, list, colr) => { const im = new THREE.InstancedMesh(geo, m, list.length); list.forEach(([x, y, s], i) => { dummy.position.set(x, H(x, y), y); dummy.rotation.y = rnd() * 6.3; dummy.scale.set(s, s * (.9 + rnd() * .25), s); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); if (colr) im.setColorAt(i, new THREE.Color(colr(list[i]))) }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; world.add(im) }
const pick = q => rnd() < (q?.[3] === 'b' ? .3 : .05) ? blooms[rnd() * (q?.[3] === 'b' ? 2 : 4) | 0] : greens[rnd() * greens.length | 0]
inst(T1, leafM, spots.filter((_, i) => i % 3), pick); inst(T2, leafM, spots.filter((_, i) => !(i % 3)), pick); inst(trunkG, M('#7a5a3c'), spots)
// palms
// palms that would stand between the viewer and the fountain or its wall
const hidesWall = (x, y) => { for (let d = 0; d < 34; d += 2) if (Math.hypot(x + .5 * d - 337, y - .866 * d - 358) < 18) return true; return false }
{ const gs = []; for (let i = 0; i < 9; i++) { const g = new THREE.PlaneGeometry(1.5, 6.4, 1, 5); const p = g.attributes.position; for (let j = 0; j < p.count; j++) { const t = (p.getY(j) + 3.2) / 6.4; p.setXYZ(j, p.getX(j) * (1 - t * .7), 11 + Math.sin(t * 2.4) * 1.9 - t * t * 2.6, t * 5.6) } g.rotateY(i * .7); gs.push(g) } const g = mergeGeometries(gs); g.computeVertexNormals(); const list = []; palms.forEach(l => along(l, 11, 0, (x, y) => list.push([x, y, 1 + rnd() * .3]))); for (let i = 0; i < 9000; i++) { const x = 274 + rnd() * 206, y = 346 + rnd() * 124, along3 = (337 - x) * .5 + (y - 358) * .866, side = Math.abs((337 - x) * .866 - (y - 358) * .5); if (!inside(grove, x, y) || blocked(x, y) || hidesWall(x, y) || list.some(q => Math.hypot(q[0] - x, q[1] - y) < 5.8)) continue; list.push([x, y, 1 + rnd() * .45]) } list.push(...palmSpots); inst(g, new THREE.MeshStandardMaterial({ color: '#4b8437', side: THREE.DoubleSide }), list); const t = new THREE.CylinderGeometry(.35, .55, 11, 7); t.translate(0, 5.5, 0); inst(t, M('#a98c66'), list) }
// hedges, lamps, cars, buses, people
for (const l of [[[610, 190], [610, 262]], [[775, 278], [778, 332]], [[804, 290], [807, 322]], [[238, 852], [238, 930]], [[430, 850], [434, 868]], [[660, 885], [775, 885]]]) along(l, 3.2, 0, (x, y) => { if (!blocked(x, y)) box(x, y, 3.3, 2.2, 2, '#5d9a3c') })
roads.slice(0, 13).forEach(([p, w], n) => along(curve(p, 46), 46, w / 2 + 3, (x, y) => { if (onWay(x, y, n, 1.5)) return; cyl(x, y, .28, 9, '#59616b', 0, .22, 6); box(x, y, 2.6, .8, .5, '#fff3c9', 9) }))
const tilt = (G, x, y, a, l) => { G.rotation.order = 'YZX'; G.rotation.y = a; G.rotation.z = Math.atan2(H(x + Math.cos(a) * l, y - Math.sin(a) * l) - H(x - Math.cos(a) * l, y + Math.sin(a) * l), 2 * l); G.position.set(x, H(x, y) + .1, y) }
const cars = ['#ffffff', '#e8e8ea', '#c93a2e', '#2c5fb8', '#30343a', '#f0c03c', '#8f9aa5']; const car = (x, y, a, c = cars[rnd() * 7 | 0]) => { const G = new THREE.Group(); tilt(G, x, y, a, 2.8); world.add(G); G.add(box(0, 0, 5.6, 2.5, 1.3, c, .5)); G.add(box(-.2, 0, 3.2, 2.2, 1.1, '#33424f', 1.8)); G.add(box(-.2, 0, 2.7, 2.1, .2, c, 2.9)) }
for (let i = 0; i < 9; i++) if (i !== 4) car(256.5 + i * .9, 286 + i * 4.1, .15)
for (let i = 0; i < 11; i++) { if (rnd() < .85) car(395 - i * 3.6, 408 + i * 4.1, -.7); if (rnd() < .8) car(408 - i * 3.6, 422 + i * 4.1, -.7) } for (let i = 0; i < 6; i++) car(892 + i * 4, 314 + i * 2.6, -1); for (let i = 0; i < 9; i++) if (rnd() < .8) car(766 + i * .3, 396 + i * 5, 0); for (let i = 0; i < 9; i++) if (rnd() < .7) car(804, 898 + i * 5.6, 0); for (let i = 0; i < 10; i++) if (rnd() < .6) car(182, 1018 + i * 6.4, 0)
const along2 = (p, sp, side, fn) => { for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < sp) continue; for (let t = sp * rnd(); t < L; t += sp * (.7 + rnd())) { const nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; fn(a[0] + (b[0] - a[0]) * t / L + nx * side, a[1] + (b[1] - a[1]) * t / L + ny * side, -Math.atan2(b[1] - a[1], b[0] - a[0])) } } }
const bus = (x, y, a, c = '#f4c22b') => { const G = new THREE.Group(); tilt(G, x, y, a, 7); world.add(G); G.add(box(0, 0, 14, 4, 4.2, c, .8)); G.add(box(0, 0, 13, 4.15, 1.5, '#2d3c48', 2.9)); G.add(box(0, 0, 13.6, 3.8, .3, '#fff8e0', 5)) }
along2(trunk, 34, 7, (x, y, a) => rnd() < .2 ? bus(x, y, a, '#3b86d8') : car(x, y, a)); along2(trunk, 40, -7, (x, y, a) => car(x, y, a)); for (const i of [0, 1, 8, 9]) along2(roads[i][0], 85, 2.6, () => rnd()) // these lanes stay free for the golf carts (the draw keeps every other car as it was)
for (const [x, y] of [[620, 92], [623, 104], [643, 84], [645, 96], [666, 78], [668, 90], [688, 72]]) car(x + 4, y, .15); for (let i = 0; i < 5; i++) car(779 - i * 1.4, 128 + i * 9, .1)
for (let i = 0; i < 7; i++) bus(82 + i * 13, 600 + (i % 2) * 16, 1.35); for (let i = 0; i < 3; i++) bus(343 + i * 1.4, 708 + i * 5.4, .28, '#f7f7f4'); for (const [x, y, a] of [[118, 652, -.3], [114, 661, -.3], [136, 659, -.3], [132, 668, -.3], [154, 667, -.3], [150, 676, -.3]]) bus(x, y, a, '#f7f7f4'); bus(222, 600, 1.55)
const skin = ['#e24b2e', '#f6b93b', '#1f8a5b', '#d63e85', '#3b6fd8', '#f5f5f5', '#7a3fb8']; const ppl = []; const person = (x, y) => ppl.push([x, y])
for (let i = 0; i < 260; i++) { const r = i % 5; if (r === 0) person(286 + rnd() * 60, 718 + rnd() * 34); else if (r === 1) { const a = (20 + rnd() * 240) * Math.PI / 180, q = 20 + rnd() * 44; person(516 + q * Math.cos(a), 573 + q * Math.sin(a)) } else if (r === 2) person(262 + rnd() * 160, 838 + rnd() * 20); else if (r === 3) person(766 + rnd() * 50, 256 + rnd() * 70); else person(202 + rnd() * 36, 812 + rnd() * 20) }
{ const g = new THREE.CapsuleGeometry(.55, 1.4, 3, 8); g.translate(0, 1.4, 0); const g2 = new THREE.SphereGeometry(.5, 8, 6); g2.translate(0, 3, 0); inst(g, new THREE.MeshStandardMaterial({ roughness: .8 }), ppl.map(p => [...p, 1.05]), () => skin[rnd() * 7 | 0]); inst(g2, M('#7a4d33'), ppl.map(p => [...p, 1.05])) }

// ================= details from the staff review =================
// strip that follows the ground: walls, rails, kerbs, sheets
const steps = (pts, d = 4) => pts.slice(1).reduce((o, b, i) => { const a = pts[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / d)); for (let t = i ? 1 : 0; t <= n; t++) o.push([a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n]); return o }, [])
const top = (x, y, fixed) => typeof fixed === 'function' ? fixed(x, y) : fixed ?? H(x, y)
function strip(pts, h0, h1, t, m, d = 4, level) {
  const q = steps(pts, d), pos = [], uv = []; let run = 0
  const off = q.map((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * t / 2, (b[0] - a[0]) / l * t / 2] })
  for (let i = 0; i < q.length - 1; i++) { const [a, b, oa, ob] = [q[i], q[i + 1], off[i], off[i + 1]], ga = top(a[0], a[1], level), gb = top(b[0], b[1], level), L = Math.hypot(b[0] - a[0], b[1] - a[1])
    const v = (p, o, s, g, h, u, w) => [p[0] + o[0] * s, g + h, p[1] + o[1] * s, u, w], u0 = run / 12, u1 = (run += L) / 12
    const quad = (A, B2, C, D) => { for (const z of [A, B2, C, A, C, D]) { pos.push(z[0], z[1], z[2]); uv.push(z[3], z[4]) } }
    for (const k of [1, -1]) quad(v(a, oa, k, ga, h0, u0, 0), v(b, ob, k, gb, h0, u1, 0), v(b, ob, k, gb, h1, u1, 1), v(a, oa, k, ga, h1, u0, 1)); quad(v(a, oa, 1, ga, h1, u0, .9), v(b, ob, 1, gb, h1, u1, .9), v(b, ob, -1, gb, h1, u1, 1), v(a, oa, -1, ga, h1, u0, 1)) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return add(g, m, 0, 0, 0, 0, 1, 0)
}
const ds = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, side: THREE.DoubleSide, ...o })
const many = (geo, m, list) => { const im = new THREE.InstancedMesh(geo, m, list.length); list.forEach(([x, y, h = 0, a = 0, c], i) => { dummy.position.set(x, H(x, y) + h, y); dummy.rotation.set(0, a, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); if (c) im.setColorAt(i, new THREE.Color(c)) }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; world.add(im) }
const FACE = -Math.PI / 6 // turned towards the viewer

// campus boundary: stone base, white rail, posts
const wallPosts = []
for (const w of wall) { strip(w, -3, 3.4, 1.3, ds('#d9c7a4')); strip(w, 3.4, 4, 1.8, ds('#fffaf0')); strip(w, 5, 5.5, .35, ds('#3d4a52')); strip(w, 6.3, 6.8, .35, ds('#3d4a52')); steps(w, 9).forEach(p => wallPosts.push([p[0], p[1], 3.6])) }
many(new THREE.BoxGeometry(1.7, 8, 1.7), M('#b9603f'), wallPosts); many(new THREE.BoxGeometry(2.3, .7, 2.3), M('#fffaf0'), wallPosts.map(p => [p[0], p[1], 7.9]))
strip([[662, 158], [652, 167], [644, 176], [639, 184], [636, 200], [634, 218], [631, 236], [630, 250], [634, 264], [641, 277], [651, 286]], 7, 8.6, 1.1, ds('#fffaf0'), 2); strip([[662, 158], [652, 167], [644, 176], [639, 184]], 0, 7.2, 1, ds('#efe4cf'), 2)
strip([[637, 153], [643, 164], [634, 180], [628, 196], [625, 220], [622.5, 244], [626, 262], [636, 284], [644, 300]], 0, 2.6, .9, ds('#efe4cf'), 2)
for (const [x, y] of [[633, 190], [629, 205], [628, 228], [625.5, 250], [631, 268], [639, 285]]) sph(x, y, 1.4, 1.9, '#5c9a3e', 1, .8, 1.5)
strip([[656, 403], [668, 420]], 0, 4, .9, ds('#fffaf0')); 
// barricades on the climb from Foundation Gate to the fountain
const stripes = canvasTex(128, 16, g => { for (let i = -1; i < 9; i++) { g.fillStyle = i % 2 ? '#fff' : '#e0402b'; g.beginPath(); g.moveTo(i * 16, 16); g.lineTo(i * 16 + 16, 16); g.lineTo(i * 16 + 24, 0); g.lineTo(i * 16 + 8, 0); g.fill() } })
const yb = canvasTex(128, 16, g => { for (let i = -1; i < 9; i++) { g.fillStyle = i % 2 ? '#22262a' : '#f8c02c'; g.beginPath(); g.moveTo(i * 16, 16); g.lineTo(i * 16 + 16, 16); g.lineTo(i * 16 + 24, 0); g.lineTo(i * 16 + 8, 0); g.fill() } })
const redM = new THREE.MeshStandardMaterial({ map: stripes, side: THREE.DoubleSide, roughness: .6 }), ybM = new THREE.MeshStandardMaterial({ map: yb, side: THREE.DoubleSide, roughness: .6 })
for (const r of rails) { strip(r, 2.6, 4.3, .5, ybM); strip(r, .8, 2, .5, ds('#fdf6e6')); many(new THREE.BoxGeometry(1, 5.4, 1), M('#3d4a52'), steps(r, 7).map(p => [p[0], p[1], 2.2])) }
// big wall behind the fountain: stone face with brick piers and a cream coping, lower wings at both ends
{ const lv = H(337, 358), face = new THREE.MeshStandardMaterial({ map: canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#cdb896'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = -(y / 16 % 2) * 16; x < w; x += 32) { g.fillStyle = ['#d9c6a5', '#c2ab86', '#cfba98', '#b9a27d'][rnd() * 4 | 0]; g.fillRect(x + 1, y + 1, 30, 14) } }), roughness: .9, side: THREE.DoubleSide })
  strip(fountainWall, -3, 6.6, 1.6, face, 2, lv); strip(fountainWall, 6.6, 7.5, 2.4, ds('#fffaf0'), 2, lv); fountainWall.forEach(([x, y], i) => { if (i % 6) return; B = lv; const e = box(x, y, 2.3, 2.3, 8.4, '#b9603f'); e.rotation.y = -Math.atan2(y - 358, x - 337); const c = box(x, y, 3, 3, .8, '#fffaf0', 8.4); c.rotation.y = e.rotation.y; B = null })
  strip([[352, 366], [366, 361], [393, 354.5], [416, 352.5], [438, 353], [458, 360], [476, 370]], -1, 2.4, 1, face, 3) }
// ring road edge around the SITRC hill: low white-black kerb stones
{ const k = []; for (const i of [1, 2, 6]) { const [l, w] = roads[i]; const cl = curve(l), d5 = []; cl.forEach((p, n) => { if (!n || Math.hypot(p[0] - d5.at(-1)[0], p[1] - d5.at(-1)[1]) >= 5) d5.push(p) }); for (const o of [-1, 1]) d5.forEach((p, n) => { const a = d5[Math.max(0, n - 1)], b = d5[Math.min(d5.length - 1, n + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = p[0] - (b[1] - a[1]) / L * o * (w / 2 + 1.6), y = p[1] + (b[0] - a[0]) / L * o * (w / 2 + 1.6); if (!onWay(x, y, i) && Math.hypot(x - 222.4, y - 829) > 17) k.push([x, y, .4, 0, n % 2 ? '#fff' : '#3a3f45']) }) } const m = mat('#fff'); many(new THREE.BoxGeometry(1.5, 1.2, 1.5), m, k) }

// University Gate, as in the satellite photos: curved name wall beside the road, then the guarded gate
{ const face = steps([[706, 71], [717, 69.5], [727, 66], [734, 59], [738, 48]], 2), run = [0]; face.forEach((p, i) => i && run.push(run[i - 1] + Math.hypot(p[0] - face[i - 1][0], p[1] - face[i - 1][1]))); const L = run.at(-1)
  strip(face, 0, 15, 2.4, new THREE.MeshStandardMaterial({ map: brickM.map, roughness: .85, side: THREE.DoubleSide }), 2); strip(face, 15, 16.4, 3.6, ds('#fffaf0'), 2)
  const tex = canvasTex(1400, 260, (g, W, h) => { g.fillStyle = '#c8202c'; g.fillRect(0, 0, W, h); g.strokeStyle = '#fff'; g.lineWidth = 10; g.strokeRect(14, 14, W - 28, h - 28); g.fillStyle = '#fff'; g.font = '800 142px Georgia'; g.textAlign = 'center'; g.fillText('SANDIP UNIVERSITY', W / 2, 180, W - 90) }, false)
  for (const side of [1, -1]) { const pos = [], uv = []; for (let i = 0; i < face.length - 1; i++) { const a = face[i], b = face[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * 1.5 * side, ny = (b[0] - a[0]) / l * 1.5 * side, y = H(720, 80), U = k => side > 0 ? run[k] / L / .74 : 1 - run[k] / L / .74; for (const [p, k, h, v] of [[a, i, 5, 0], [b, i + 1, 5, 0], [b, i + 1, 13.6, 1], [a, i, 5, 0], [b, i + 1, 13.6, 1], [a, i, 13.6, 1]]) { pos.push(p[0] + nx, y + h, p[1] + ny); uv.push(U(k), v) } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); add(g, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: .5 }), 0, 0, 0, 0, 1, 0) }
  const pil = (x, y, h, w = 4.4) => { box(x, y, w, w, h, brickM); box(x, y, w + 1.4, w + 1.4, 1.1, '#fffaf0', h) }
  pil(705, 69.5, 18); pil(739, 45.5, 18); pil(752, 46, 18)
  // guarded gate beside the cabin
  pil(741.5, 130, 11, 3.6); pil(762, 126.5, 11, 3.6); const bar = (x, y, l, a, h) => { const e = box(x, y, l, .7, 1.1, redM, h); e.rotation.y = a }; bar(748, 129, 11, .16, 4.4); bar(757, 127.4, 8, .16, 4.4)
  strip([[729, 132], [741, 130]], .5, 6, .4, ds('#3d4a52')); for (const x of [606, 622.5]) pil(x, x < 610 ? 148 : 143.5, 10, 3.4); box(597, 154, 9, 6, 6, '#f5eddd')
  for (const [x, y] of [[711, 60], [719, 58], [727, 52]]) { cyl(x, y, 1.8, 1.3, '#e9dfcc'); sph(x, y, 2.4, 1.7, '#5c9a3e', 1, .9, 1) } }

// signs
const signTex = (l1, l2, bg = '#f8c02c', fg = '#1d1f22') => canvasTex(1024, 384, (g, W, H2) => { g.fillStyle = fg; g.fillRect(0, 0, W, H2); g.fillStyle = bg; g.fillRect(16, 16, W - 32, H2 - 32); for (let x = 16; x < W - 32; x += 64) { g.fillStyle = fg; for (const y of [16, H2 - 48]) { g.beginPath(); g.moveTo(x, y + 32); g.lineTo(x + 32, y + 32); g.lineTo(x + 56, y); g.lineTo(x + 24, y); g.fill() } } g.fillStyle = fg; g.textAlign = 'center'; g.font = '800 98px Arial'; g.fillText(l1, W / 2, l2 ? 176 : 224, W - 90); if (l2) { g.font = '800 82px Arial'; g.fillStyle = '#c4231a'; g.fillText(l2, W / 2, 288, W - 90) } }, false)
const board = (x, y, w, l1, l2, bg, fg, lift = 9) => { const g = H(x, y), hgt = w * .375; B = g; const c = Math.cos(FACE), sn = Math.sin(FACE); for (const s2 of [-1, 1]) cyl(x + s2 * w * .36 * c, y - s2 * w * .36 * sn, .7, lift + hgt, '#5b636b', 0, .7, 8); const e = box(x + .9 * sn, y + .9 * c, w, 1.2, hgt, new THREE.MeshStandardMaterial({ map: signTex(l1, l2, bg, fg), roughness: .5 }), lift); e.rotation.y = FACE; B = null }
// construction land: blue sheet fence, boards, machines, heaps
const sheet = canvasTex(64, 64, g => { g.fillStyle = '#2f7fc4'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,255,.18)'; for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 3, 64); g.fillStyle = '#f8c02c'; g.fillRect(0, 0, 64, 7) }), sheetM = new THREE.MeshStandardMaterial({ map: sheet, side: THREE.DoubleSide, roughness: .5 })
for (const st of sites) { strip([...st.pts, st.pts[0]], 0, /hostel|boys/.test(st.id) ? 4.4 : 5.6, .5, sheetM); if (st.board) board(st.board[0], st.board[1], /hostel|boys/.test(st.id) ? 30 : 46, 'SITE UNDER CONSTRUCTION', 'NO ENTRY') }
board(1092, 716, 40, 'SITE UNDER CONSTRUCTION', 'NO ENTRY'); board(1090, 404, 38, 'SITE UNDER CONSTRUCTION', 'NO ENTRY')
// advertising billboard behind the stationery shop: steel legs, braces, walkway, lamps and a dark screen (the app puts the ads on it)
{ const { at: [x, y], w, h, lift, turn } = billboard, c = Math.cos(turn), sn = Math.sin(turn), k = w / 48; B = H(x, y)
  const put = (u, v, ww, d, hh, col, h0) => { const e = box(x + u * c + v * sn, y - u * sn + v * c, ww, d, hh, col, h0); e.rotation.y = turn; return e }
  for (const u of [-.2, 0, .2]) { put(u * w, -2.8, 2.6, 2.6, lift + h - 2, '#4b545c', 0); put(u * w, -2.8, 6, 6, 1, '#c9c5bb', 0) }
  for (const s of [-1, 1]) { const e = put(s * w * .1, -2.8, Math.hypot(w * .2, lift - 4), 1, 1, '#5b656c', lift / 2); e.rotation.order = 'YXZ'; e.rotation.z = s * Math.atan2(lift - 4, w * .2) }
  put(0, -.9, w + 2.4 * k, 1.4, h + 2.4 * k, '#20262b', lift - 1.2 * k); put(0, 0, w, .4, h, M('#0b1220', { roughness: .35 }), lift)
  put(0, 1.6, w + 2.4 * k, 2.6, .8, '#7b858c', lift - 1.2 * k - 1); for (let i = 0; i < 5; i++) { const u = (i - 2) * w * .22; put(u, 1.2, .6, 3, .6, '#4b545c', lift + h + 1.2 * k + 1.7); put(u, 2.8, 2.6 * k, 1, 1.4, '#f3f1e6', lift + h + 1.2 * k + 1) }
  B = null }
const heap = (x, y, r, c = '#b88350') => { const e = add(new THREE.ConeGeometry(r, r * .7, 14, 3), M(c), x, r * .3, y); e.scale.set(1, 1, .8 + rnd() * .4) }
for (const [x, y, r] of [[1080, 430, 9], [1100, 445, 6], [1128, 560, 10], [1060, 600, 7], [1140, 660, 9], [1076, 690, 6], [1040, 928, 7], [1192, 908, 6], [1196, 1096, 6], [-40, 806, 8], [-70, 850, 9], [1186, 780, 7]]) heap(x, y, r, rnd() > .5 ? '#b88350' : '#c9a06b')
const digger = (x, y, a, c = '#f6b21a') => { const G = new THREE.Group(); G.position.set(x, H(x, y), y); G.rotation.y = a; world.add(G); B = 0; for (const z of [-3, 3]) G.add(box(0, z, 11, 2.2, 2.6, '#2b2e33')); G.add(box(0, 0, 8, 6, 4, c, 2.8)); G.add(box(-1, -1, 4, 3.4, 4, '#35505f', 6.8)); const b1 = box(6, 0, 11, 1.5, 1.5, c, 8); b1.rotation.z = .6; G.add(b1); const b2 = box(13.2, 0, 9, 1.3, 1.3, c, 7.4); b2.rotation.z = -1; G.add(b2); G.add(box(15.6, 0, 3, 3, 2.6, '#3b3f45', 1)); B = null }
digger(1104, 590, .6); digger(1070, 470, 2.4); digger(1188, 926, -.4); digger(-78, 820, .3); digger(1144, 700, 3.6)
const truck = (x, y, a) => { const G = new THREE.Group(); tilt(G, x, y, a, 5); world.add(G); B = 0; G.add(box(4.6, 0, 3.4, 4, 4.6, '#e6602c', 1)); G.add(box(-1.6, 0, 8.4, 4.4, 3.6, '#f0b323', 1.6)); G.add(box(-1.6, 0, 7.4, 3.6, .8, '#9a6b3d', 5)); G.add(box(0, 0, 11, 3.6, 1.2, '#2b2e33', .4)); B = null }
truck(1126, 612, 1.2); truck(1086, 654, .4); truck(1036, 1086, 2); truck(1096, 384, .2)
for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const e = cyl(1046 + i * 5, 906 + j * 5, 1.2, 9, '#d5d7d6', 1.2, 1.2, 10); e.rotation.x = Math.PI / 2 }
for (let i = 0; i < 5; i++) box(1130 + i * 7, 480, 5.4, 9, 3, i % 2 ? '#b9674a' : '#c9c4ba')
// road closures: jersey barriers and a board
const barrier = (x, y, a, n) => { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 5.2, e = box(x + Math.cos(a) * o, y - Math.sin(a) * o, 4.8, 1.6, 3.2, redM); e.rotation.y = a } for (const k of [-1, 1]) { const o = k * n * 2.7; cyl(x + Math.cos(a) * o, y - Math.sin(a) * o, .9, 3.4, '#f26a21', 0, .2, 10) } }
barrier(1013, 890, 0, 4); board(1034, 905, 27, 'ROAD CLOSED', 'NO ENTRY', '#fff'); barrier(16, 819, Math.PI / 2, 4); board(4, 842, 30, 'ROAD CLOSED', 'NO ENTRY', '#fff')

// walled pit beside the Convocation Ground: stone sides, water at the bottom, fence and warning boards
{ const ring = [...pit, pit[0]]; const rim = Math.min(...pit.map(p => 0)), stone = ds('#a99b84'); const q = steps(ring, 5); const lip = (x, y) => H(x + (x > 250 ? 7 : -7), y); strip(ring, -52, .8, 1.6, stone, 5, lip); strip(ring, .8, 1.5, 3, ds('#e9dcc2'), 5, lip)
  const fl = pit.map(([x, y]) => [250 + (x - 250) * .8, y]); { const m = new THREE.MeshStandardMaterial({ color: '#3f8f94', roughness: .15 }); flat(orient(fl, true), [], .6, m).position.y = H(248.5, 610) + 2.6 }
  const out = [[239.5, 543], [255, 542], [257, 600], [260, 646], [263, 665], [248, 668], [242, 650], [240, 600], [239.5, 543]]; strip([[263, 665], [268, 700], [276, 756]], 0, 3.4, .8, ds('#cbbd9f')); strip(out, 3.4, 4.8, .4, redM); strip(out, 1.4, 2, .3, ds('#fff')); many(new THREE.BoxGeometry(.9, 5.4, .9), M('#3a3f45'), steps(out, 8).map(p => [p[0], p[1], 2.6])); board(238, 676, 22, 'DEEP PIT', 'KEEP AWAY', '#fff', '#c4231a', 7); board(236, 590, 22, 'DEEP PIT', 'KEEP AWAY', '#fff', '#c4231a', 9) }

// stadium stand on the east side of the cricket ground
{ B = H(1005, 1005); for (let i = 0; i < 6; i++) { slab(sector2(894, 1005, 102 + i * 2.6, 117, 5, 35), [], 0, 1.4 + i * 1.5, M(i % 2 ? '#e9e2d2' : '#d5ccb8')); for (let a = 6; a < 34.5; a += 1.3) if (Math.abs((a + 41) % 15.5 - 7) > .9) { const t = a * Math.PI / 180, e = box(894 + (103.2 + i * 2.6) * Math.cos(t), 1005 + (103.2 + i * 2.6) * Math.sin(t), 1.3, 1.7, 1.2, ['#2f6fd0', '#e8542f', '#f6b93b'][Math.floor((a + 41) / 15.5) % 3], 1.4 + i * 1.5); e.rotation.y = -t } }
  for (const a of [12.5, 27.5]) { const t = a * Math.PI / 180, x = 894 + 111 * Math.cos(t), y = 1005 + 111 * Math.sin(t); for (const [p, q] of [[-7, -9], [7, -9], [-7, 9], [7, 9]]) cyl(x + p, y + q, .45, 18, '#dfe3e6', 0, .45, 8); const e = add(new THREE.ConeGeometry(14.5, 7, 4), ds('#ffffff'), x, 21.5, y); e.rotation.y = Math.PI / 4 - t; e.scale.set(.86, 1, 1.05) } B = null }

// food courts: stalls with striped awnings, umbrellas, people
const awn = ['#e24b2e', '#1f8a5b', '#f0a21c'].map(c => new THREE.MeshStandardMaterial({ map: canvasTex(96, 16, g => { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff' : c; g.fillRect(i * 16, 0, 16, 16) } }), roughness: .7, side: THREE.DoubleSide }))
const stall = (x, y, a, i) => { const G = new THREE.Group(); G.position.set(x, H(x, y), y); G.rotation.y = a; world.add(G); B = 0; G.add(box(0, -1, 7.4, 4.4, 5.6, ['#fbe7c6', '#fff6e4', '#f7dccb'][i % 3])); G.add(box(0, 1.3, 7, .6, 2.6, '#7a4a2b')); const r = box(0, 2, 8, 5, .4, awn[i % 3], 6); r.rotation.x = .32; G.add(r); B = null }
const table = (x, y, i) => { cyl(x, y, 1.7, .3, '#fffaf0', 2, 1.7, 14); cyl(x, y, .2, 6, '#8a6a48', 0, .2, 6); const e = add(new THREE.ConeGeometry(3.3, 1.7, 8), ds(['#e24b2e', '#f6b93b', '#1f8a5b', '#3b6fd8'][i % 4]), x, 6.4, y); for (let k = 0; k < 4; k++) { const t = k * 1.57 + .4; cyl(x + 2.6 * Math.cos(t), y + 2.6 * Math.sin(t), .55, 1.1, '#7a4a2b', 0, .55, 8) } }
;[19.5, 28.5, 37.5, 46.5].forEach((s, i) => stall(...tee(s, 19.6), -.796, i)); [16, 23, 30, 37, 44, 50.5].forEach((s, i) => table(...tee(s, 12.4), i))
;[518.5, 528, 537.5, 547].forEach((x, i) => stall(x, 873.4, 0, i)); [517, 524, 531, 538, 545, 551].forEach((x, i) => table(x, 883 + (i % 2) * 1.6, i + 1))
// central canteen: tables in the round court, red awning over the door

// hillside rocks and scrub on every steep, unbuilt slope
{ const rk = [], sc = []; for (let i = 0; i < 26000; i++) { const x = 180 + rnd() * 900, y = 180 + rnd() * 1080, sl = Math.hypot(H(x + 4, y) - H(x - 4, y), H(x, y + 4) - H(x, y - 4)) / 8; if (sl < .2 || blocked(x, y) || (x > 664 && x < 1030 && y > 440 && y < 716) || (x > 885 && x < 1045 && y > 312 && y < 450) || (x > 325 && x < 770 && y > 330 && (y < 610 || x > 480 && y < 775))) continue; if (rnd() < sl * .5) (rnd() < .4 ? rk : sc).push([x, y, .5 + rnd() * .9]) }
  const rg = blobGeo([[0, .5, 0, 1.7, 1], [1.4, .3, .6, 1.1, .92]], 1), sg = blobGeo([[0, 1, 0, 1.7, 1], [1.4, .8, .7, 1.3, .95], [-1.2, .8, -.5, 1.2, .9]], 1); inst(rg, leafM, rk, () => ['#b9a68a', '#a8967c', '#c6b498', '#97897a'][rnd() * 4 | 0]); inst(sg, leafM, sc, () => ['#7f9a45', '#6b8f3e', '#97a354', '#a99c56', '#5b8a3f'][rnd() * 5 | 0]) }

// two-wheelers
{ const l = [], col = ['#23272c', '#c93a2e', '#2c5fb8', '#8f9aa5', '#1f6b4a', '#30343a']; const row = (x, y, dx, dy, n, a) => { for (let i = 0; i < n; i++) if (rnd() < .9) l.push([x + dx * i, y + dy * i, 1.1, a + (rnd() - .5) * .2, col[rnd() * 6 | 0]]) }
  for (let k = 0; k < 7; k++) if (k !== 3) row(245 + k * 5.2, 255 - k * .6, .36, 2, 15, .2); for (let k = 0; k < 6; k++) row(271 + k * 5.4, 293 - k * .4, .36, 2, 12, .2); row(240.5, 262, .3, 2, 34, .2); for (let k = 0; k < 2; k++) row(254 + k * 2, 325 + k * 6, 2.2, -.55, 20 - k * 3, 1.4); row(794.5, 898, 0, 2.3, 21, 0); row(760, 396, .05, 2.4, 18, 0); row(886, 316, 3, 2, 8, -1); row(420, 430, -1.55, 1.8, 24, .8); row(416, 427, -1.55, 1.8, 24, .8); row(640, 136, 2.3, -.95, 26, -1.1); row(582, 722, 1.7, -.15, 8, 1.5); row(626, 160, 0, 2.3, 9, 0); row(668, 553.6, 2.2, -.05, 27, 1.5); row(640, 566, 1.5, 1.72, 13, -.7)
  const g = mergeGeometries([new THREE.BoxGeometry(3, .9, .7), new THREE.BoxGeometry(.4, 1.6, 1.6).translate(1.1, .7, 0), new THREE.CylinderGeometry(.75, .75, .3, 10).rotateX(Math.PI / 2).translate(1.35, -.5, 0), new THREE.CylinderGeometry(.75, .75, .3, 10).rotateX(Math.PI / 2).translate(-1.35, -.5, 0)].map(x => x.toNonIndexed())); many(g, mat('#fff'), l) }
// security, post office and ATM signs near Foundation Gate parking
for (const [x, y, w, t, bg, fg] of [[266, 250, 15, 'SECURITY', '#1f3f8f', '#fff'], [291, 262, 15, 'POST OFFICE', '#c8202c', '#fff'], [296, 280, 10, 'ATM', '#0e6b4a', '#fff']]) { B = H(x, y); const e = box(x, y, w, .6, 3.8, new THREE.MeshStandardMaterial({ map: canvasTex(512, 128, (g, W, H2) => { g.fillStyle = bg; g.fillRect(0, 0, W, H2); g.fillStyle = fg; g.font = '800 74px Arial'; g.textAlign = 'center'; g.fillText(t, W / 2, 91, W - 30) }, false) }), 7.4); e.rotation.y = FACE; B = null }
// fenced turf court beside the S Building road
{ const l = [...turf, turf[0]], net = new THREE.MeshStandardMaterial({ color: '#5f8f80', transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false }); const e = strip(l, 0, 9, .15, net); e.castShadow = false; for (const h of [.4, 4.6, 9]) strip(l, h, h + .3, .3, ds('#23332f')); many(new THREE.BoxGeometry(.6, 9.6, .6), M('#23332f'), steps(l, 7).map(p => [p[0], p[1], 4.6])) }
// court furniture: nets, hoops, fences
for (const x of [1048, 1070]) { box(x, 801, 13, .3, 2, '#f4f4f4', .5) } for (const x of [1045.5, 1069.5]) for (const y of [836.5, 869.5]) { cyl(x, y, .35, 6, '#d8dce0', 0, .35, 8); box(x, y + (y < 850 ? 1 : -1), 3.4, .3, 2.2, '#fff', 5) }
for (const l of [[[1031, 757], [1107, 757], [1107, 829], [1031, 829], [1031, 757]], [[1031, 831], [1107, 831], [1107, 875], [1031, 875], [1031, 831]], [[1111, 795], [1163, 795], [1163, 855], [1111, 855], [1111, 795]]]) { for (const h of [2, 4.4, 6.8]) strip(l, h, h + .25, .25, ds('#4d7a63')); many(new THREE.BoxGeometry(.5, 7.4, .5), M('#3f6a55'), steps(l, 9).map(p => [p[0], p[1], 3.5])) }
// benches and flower beds on the walk between S and O buildings; planters on the clock tower court
for (const [x, y] of [[784, 338], [812, 340], [762, 292], [764, 366], [762, 382]]) { box(x, y, 5, 1.6, .5, '#a8693a', 1.5); for (const k of [-1.8, 1.8]) box(x + k, y, .6, 1.4, 1.5, '#6d7278') }
for (const [x, y] of [[756, 232], [757, 250], [799, 282], [812, 306]]) { cyl(x, y, 2.6, 1.6, '#e9dfcc', 0, 3); sph(x, y, 2.6, 2.1, ['#e8588a', '#6fae3f', '#f0a13c'][(x + y) % 3], 1, .7, 1) }
// hedge round the O Building lawn
along([[822, 268], [880, 311], [874, 318]], 3, 0, (x, y) => box(x, y, 3.2, 2, 2, '#4f8f35'))
// ================= O Building, from the drone photos =================
{ const lv = mid(O.outer), cream = '#f3ead8', E = 8.2, TOP = 15.2; B = lv
  const wide = (g, w, h) => { g.fillStyle = cream; g.fillRect(0, 0, w, h); g.fillStyle = '#fffdf6'; g.fillRect(34, 108, 188, 16); glass(g, 40, 46, 176, 58, '#2f3336') ; g.fillStyle = 'rgba(80,60,40,.14)'; g.fillRect(0, h - 6, w, 6) }
  const low = (g, w, h) => { g.fillStyle = '#4a4440'; g.fillRect(0, 0, w, h); glass(g, 40, 14, 176, 58, '#2f3336'); g.save(); g.beginPath(); g.rect(36, 78, 184, 46); g.clip(); bricks(g, w, h, '#a4553f'); g.restore(); glass(g, 40, 130, 176, 70, '#2f3336'); g.fillStyle = cream; g.fillRect(0, 0, 34, h); g.fillRect(222, 0, 34, h) }
  const slit = (g, w, h) => { g.fillStyle = cream; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3835'; for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { g.fillRect(16 + i * 27, 20 + r * 60, 8, 34) } }
  const inner = (g, w, h) => { g.fillStyle = '#efe6d4'; g.fillRect(0, 0, w, h); for (let r = 0; r < 3; r++) { g.fillStyle = '#4b4a48'; g.fillRect(0, 26 + r * 80, w, 34); g.fillStyle = '#efe6d4'; for (let i = 0; i < 4; i++) g.fillRect(i * 64, 26 + r * 80, 7, 34) } }
  const brickWin = (g, w, h) => { bricks(g, w, h, '#a3483a'); g.fillStyle = '#efe4cc'; g.fillRect(0, 0, w, 14); g.fillRect(0, 96, w, 9); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) glass(g, 18 + i * 62, 34 + r * 78, 22, 38, '#efe4cc') }
  const ends = (g, w, h) => { g.fillStyle = '#fdfbf4'; g.fillRect(0, 0, w, h); for (let r = 0; r < 3; r++) glass(g, 12, 34 + r * 78, w - 24, 34, '#26292c') }
  const tm = f => new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, f), roughness: .8, side: THREE.DoubleSide })
  const W = tm(wide), Lo = tm(low), SL = tm(slit), IN = tm(inner), BW = tm(brickWin), EN = tm(ends), roof = new THREE.MeshStandardMaterial({ color: '#bfbcb4', map: roofTex, roughness: .95 }), cap = M('#f6efdf')
  const body = orient(O.body, true), hs = O.holes.map(h => orient(h, false)), low2 = inset(body, 3)
  slab(inset(body, -3), [], -2, 2.4, M('#c9b9a0')); // plinth
  strip([...low2, low2[0]], -1, E, .4, Lo, 3, lv); slab(body, hs, E - .7, .8, M('#e6dcc8')); strip([...body, body[0]], E, TOP + 1.3, .8, W, 2.5, lv); slab(inset(body, -.5), [inset(body, 1)], TOP + 1.3, .5, cap); flat(body, hs, TOP, roof)
  // slanted columns showing under the wide upper floor
  steps([...body, body[0]], 12).forEach(([x, y]) => cyl(x + (838 - x) * .025, y + (384 - y) * .025, .8, E, cream, 0, .8, 8))
  // courts: floors with sweeping red bands, ringed walls
  O.holes.forEach((h, k) => { const c = O.holeC[k], r = O.holeR[k]; strip([...h, h[0]], 0, TOP + 1.2, .5, IN, 2, lv); strip([...h, h[0]], TOP + 1.2, TOP + 1.8, 1.1, ds('#f6efdf'), 2, lv)
    cyl(c[0], c[1], r - .4, .3, new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (g, w) => { g.fillStyle = '#5a5552'; g.fillRect(0, 0, w, w); for (let i = 0; i < 6; i++) { g.strokeStyle = i % 2 ? '#d9cdb8' : '#b8322c'; g.lineWidth = 16; g.beginPath(); g.arc(60 + i * 18, 470, 90 + i * 62, 3.6, 6.2); g.stroke() } }, false) }), .2, r - .4, 40)
    for (let i = 0; i < 3; i++) sph(c[0] + (r - 3.2) * Math.cos(i * 2.1 + k), c[1] + (r - 3.2) * Math.sin(i * 2.1 + k), 2.4, 1.9, '#4f8f3a') })
  // brick core with white window ends, triangular skylight
  const core = orient(O.core, true); strip([...core, core[0]], 0, 19.4, .4, BW, 2.5, lv); O.ends.forEach(e => { strip(e, 0, 19.4, 1.3, EN, 30, lv) }); slab(inset(core, -.5), [], 19.3, .5, cap); slab(inset(core, .5), [], 19.8, .15, M('#bdbab3')); slab(orient(O.tri, true), [], 19.9, 1.1, M('#a9cfc8', { roughness: .25 }))
  // stair towers between the lobes: slit walls, roof beams
  O.wedges.forEach((w, k) => { const p = orient(w, true), h = k === 2 ? 17.2 : 18.2; slab(p, [], 0, h, M(cream)); slab(inset(p, -.4), [inset(p, .7)], h, .8, cap); slab(inset(p, .7), [], h, .15, M('#bdbab3')) })
  O.beams.forEach(b => strip(b, 18, 19.6, .8, ds('#f3ead8'), 3, lv))
  O.slits.forEach((s, k) => strip(s, 0, k < 2 ? 18.4 : TOP + 1.6, 1.4, SL, 2, lv)); O.voids.forEach(v => { const p = orient(v, true); slab(p, [], TOP + .1, .15, M('#3b3835')); slab(inset(p, -.4), [inset(p, .4)], TOP, 1, cap) })
  // curved glass rooflights and air-conditioners round each court
  O.lights.forEach(([x, y], i) => { const c = O.holeC[O.lightHole[i]], a = Math.atan2(y - c[1], x - c[0]), r = Math.hypot(x - c[0], y - c[1]), d = 7.2 / r / 2 * 180 / Math.PI * (i ? 1 : 1.9), z = a * 180 / Math.PI, up = i > 10 ? 18.3 : TOP; slab(sector2(c[0], c[1], r - 2.1, r + 2.1, z - d, z + d), [], up, 1.1, M('#f6f1e4')); slab(sector2(c[0], c[1], r - 1.6, r + 1.6, z - d * .9, z + d * .9), [], up + 1.1, .25, M('#a9cfc8', { roughness: .25 })) })
  O.holeC.forEach((c, k) => { for (let i = 0; i < 9; i++) { const a = i * .7 + k, x = c[0] + (O.holeR[k] + 5.6) * Math.cos(a), y = c[1] + (O.holeR[k] + 5.6) * Math.sin(a); if (inside(inset(body, 3), x, y) && !O.wedges.some(w => inside(w, x, y)) && !hs.some(h => inside(h, x, y)) && !inside(core, x, y)) { const e = box(x, y, 1.6, 1, 1.4, '#eef0ee', TOP + .2); e.rotation.y = -a } } })
  // entrance canopy on slim columns, slotted roof edge
  slab(orient(O.canopy, true), [], TOP, 1.6, M('#fbf5e6')); steps(O.canMid, 1.9).forEach(([x, y], i, q) => { const n = q[Math.min(q.length - 1, i + 1)], o = q[Math.max(0, i - 1)], e = box(x, y, 1, 1.5, .1, '#55504a', TOP + 1.6); e.rotation.y = -Math.atan2(n[1] - o[1], n[0] - o[0]) }); steps(O.canOut, 11).forEach(([x, y]) => cyl(x + (838 - x) * .03, y + (384 - y) * .03, .7, TOP, '#fbf5e6', 0, .7, 12))
  B = null
  // low brick garden wall, shrubs, palms
  strip(inset(orient(O.outer, true), -5).slice(5, 22), 0, 2.4, .8, ds('#a3543f'), 4)
  steps([...O.outer, O.outer[0]], 3.4).forEach(([x, y], i) => { const d = Math.hypot(x - 838, y - 384), k = (d + 7 + (i % 3) * 1.6) / d, X = 838 + (x - 838) * k, Y = 384 + (y - 384) * k; if (X < 822 && Y < 352) return; sph(X, Y, 1.2, 1.5 + (i % 4) * .35, ['#4f8a36', '#6a9a3f', '#8a3a3c', '#5c9a3e', '#86a548'][i * 7 % 5], 1.1, .9, 1.1) })
  // white square planters around the garden court
  for (const p of [[133, 150], [100, 185], [70, 300], [355, 235], [395, 275], [275, 410], [470, 340], [505, 300], [510, 80], [465, 40], [585, 145], [620, 180], [560, 100]]) { const [x, y] = oT(p); box(x, y, 3.6, 3.6, 1.8, '#f1ede2').rotation.y = -.65; sph(x, y, 3, 1.5, p[0] % 2 ? '#5c9a3e' : '#7aa544', 1, 1.1, 1) }
  for (let i = 0; i < 9; i++) { const [x, y] = oT([215 + i * 33, 235 + i * 14 + (i % 2) * 40]); sph(x, y, 1.6, 2, i % 3 ? '#a8443f' : '#5c9a3e', 1.2, .8, 1) } }

// ---------- S Building, second pass from the photos ----------
{ B = mid(buildings[1].pts); const lv = B, white = ds('#fdfcf8'), a = [674.7, 373.6], b = [670.8, 419], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L
  // west end wall, gently curved inwards: white frame, wide and narrow brick panels, slit windows in the middle
  const at = (t, o) => { const k = t / L * 2 - 1, out = 1 + 2 * k * k + o; return [a[0] + ux * t - uy * out, a[1] + uy * t + ux * out] }, run = (t0, t1, o) => Array.from({ length: 9 }, (_, i) => at(t0 + (t1 - t0) * i / 8, o))
  slab([a, ...run(-.5, L + .5, 0), b], [], 0, 27, M('#fdfcf8')); strip(run(-.5, L + .5, .2), 0, 27.4, 1.2, white, 2, lv)
  const pm = new THREE.MeshStandardMaterial({ map: panelM.map, roughness: .9, side: THREE.DoubleSide }); for (let f = 0; f < 5; f++) { for (const [p, q] of [[1.6, 5], [6.6, 18.5], [27.2, 39.2], [40.8, 44.2]]) strip(run(p, q, 1), 1.2 + f * 5.1, 4.8 + f * 5.1, .5, pm, 2, lv); for (const p of [20.4, 23.6]) strip(run(p, p + 1.3, 1), 3.4 + f * 5.1 + (p > 22 ? -.7 : 0), 4 + f * 5.1 + (p > 22 ? -.7 : 0), .5, ds('#30363b'), 2, lv) }
  // O Building side: tall white porch on columns and the school sign
  for (const [x, y] of [[776, 320.5], [776, 327], [768, 320.5], [768, 327]]) box(x, y, 1.3, 1.3, 16, '#fdfcf8'); box(769, 323.8, 17, 9, 1.8, '#fdfcf8', 16); box(769, 323.8, 17, 9, .5, '#fdfcf8', 9)
  const s = box(762.6, 338, .5, 13, 1.9, redSign('SCHOOL OF COMPUTER SCIENCE'), 14.6)
  B = mid(buildings[0].pts); for (let i = 0; i < 9; i++) bay(735, 217, 80.6, 222.6 + i * 1.15, .7, 1.8, 15, '#fdfcf8').position.y = B + 7.5; B = null
  // curved brick wall round the amphitheatre stage
  strip(arc(672, 334, 11.4, 95, 215, 24), 0, 3.4, .9, new THREE.MeshStandardMaterial({ map: panelM.map, side: THREE.DoubleSide }), 2) }
// round canteen: stair towers on the ring; G1 stair block
{ B = H(599, 505); B = null }

// ================= boys' hostels: roofs and the two buildings going up between them =================
{ for (const id of ['b1', 'b2', 'b3', 'b4']) { const b = buildings.find(q => q.id === id), xs = b.pts.map(p => p[0]), ys = b.pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), ho = b.holes[0], hx0 = ho[0][0], hx1 = ho[1][0], hy0 = ho[0][1], hy1 = ho[2][1], pv = M('#22365c', { roughness: .3 }); B = mid(b.pts)
    // solar rows on B3 and B4, water tanks and stair houses on all four
    if (id === 'b3' || id === 'b4') { for (let y = y0 + 4; y < y1 - 6; y += 3.4) for (const [a, c] of [[x0 + 4, hx0 - 2], [hx1 + 2, x1 - 4]]) if (c - a > 3) { const e = box((a + c) / 2, y, c - a, 2.2, .3, pv, 19.1); e.rotation.x = .25 } for (let x = hx0 + 1; x < hx1; x += 3.4) { const e = box(x, y0 + 7, 2.4, 6, .3, pv, 19.1); e.rotation.x = .25 } }
    for (const [x, y] of [[x0 + 8, y1 - 5], [x1 - 8, y1 - 5]]) { box(x, y, 9, 6, 4.4, '#fbfaf5', 18); box(x, y, 9.8, 6.8, .6, '#e9e4d6', 22.4); cyl(x, y, 1.6, 2.4, '#2f3338', 23) } if (id === 'b1' || id === 'b2') for (let i = 0; i < 7; i++) box(x0 + 7 + i * 5, y0 + 6 + (i % 2) * 2, 2, 1.4, 1.2, '#d6d8d5', 18.2)
    B = null; inst(T2, leafM, [[(hx0 + hx1) / 2, (hy0 + hy1) / 2, id === 'b2' ? 1.3 : .7], [(hx0 + hx1) / 2 + 3, hy1 - 6, id === 'b2' ? 1.2 : .6], ...(id === 'b2' ? [[(hx0 + hx1) / 2 - 2, hy0 + 8, 1.2]] : [])], () => ['#4f8a3a', '#6a9a45'][rnd() * 2 | 0]) }
  // two courtyard blocks under construction: bare frame, scaffold, white and red formwork on the top deck
  const frame = (x0, y0, x1, y1, h, floors, kind) => { B = H((x0 + x1) / 2, (y0 + y1) / 2); const rect = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], hole = [[h[0], h[1]], [h[2], h[1]], [h[2], h[3]], [h[0], h[3]]], FH = 4.6, inH = (x, y, m = 0) => x > h[0] - m && x < h[2] + m && y > h[1] - m && y < h[3] + m
    const nx = 6, ny = 8; for (let f = 0; f < floors; f++) { slab(rect, [hole], f * FH, .8, M('#bdbab2')); for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const x = x0 + 1 + (x1 - x0 - 2) * i / nx, y = y0 + 1 + (y1 - y0 - 2) * j / ny; if (!inH(x, y, -1)) box(x, y, 1.4, 1.4, FH, '#a9aaa6', f * FH) } if (f < 1) for (let i = 0; i < nx; i += 2) box(x0 + 1 + (x1 - x0 - 2) * (i + .5) / nx, y1 - .8, (x1 - x0) / nx - 1.6, .7, 3.4, '#a9553c', f * FH + .8) }
    const top = floors * FH; slab(rect, [hole], top, .7, M(kind === 'red' ? '#7d3f3b' : kind === 'pink' ? '#a78f86' : '#d4d2cb'))
    // shuttering plates and beam trenches
    for (let x = x0 + 2.4; x < x1 - 1; x += 4.1) for (let y = y0 + 2.4; y < y1 - 1; y += 4.1) { if (inH(x, y, 1.6)) continue; const c = kind === 'pink' ? (x > h[2] || y < h[1] ? ['#c98f88', '#b87870', '#d6a29a', '#c08680'] : ['#b9b4aa', '#a8a298', '#cbc6bb', '#b87870'])[rnd() * 4 | 0] : kind === 'red' ? ['#a34b47', '#8f403d', '#b65a52', '#99504a'][rnd() * 4 | 0] : ['#f6f5f0', '#e2e1db', '#cfcec7', '#ffffff'][rnd() * 4 | 0]; box(x, y, 3.3, 3.3, .5 + rnd() * .5, c, top + .7) }
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j += 2) { const x = x0 + 1 + (x1 - x0 - 2) * i / nx, y = y0 + 1 + (y1 - y0 - 2) * j / ny; if (!inH(x, y, -1)) for (const o of [-.35, .35]) cyl(x + o, y, .14, 3, '#8c4a2c', top + .8, .14, 5) }
    // scaffold on the two sides facing the viewer
    for (let k = 0; k <= floors * 2 + 1; k++) { box((x0 + x1) / 2, y1 + 2.6, x1 - x0 + 4, .35, .35, '#d98a35', 1.4 + k * 2.3); box(x0 - 2.6, (y0 + y1) / 2, .35, y1 - y0 + 4, .35, '#d98a35', 1.4 + k * 2.3) } for (let x = x0 - 2; x <= x1 + 2; x += 5) cyl(x, y1 + 2.6, .22, top + 4, '#d98a35', 0, .22, 5); for (let y = y0 - 2; y <= y1 + 2; y += 5) cyl(x0 - 2.6, y, .22, top + 4, '#d98a35', 0, .22, 5); for (const k of [1, 2]) box((x0 + x1) / 2, y1 + 2, x1 - x0 + 2, 1.5, .25, '#b98a55', k * FH + .6)
    B = null }
  frame(838, 722, 878, 782, [851, 742, 862.5, 764], 3, 'white'); frame(884, 722, 923, 782, [899, 743, 911, 766], 3, 'red')
  // ---- girls' hostels: third courtyard block going up north of G2, roofs of G1, G2 and the building between
  frame(921, 465, 972, 517, [938, 482, 958, 505], 3, 'pink'); for (let i = 0; i < 12; i++) { const e = box(890 + rnd() * 16, 496 + rnd() * 12, 2 + rnd() * 3, 1.6, .8 + rnd(), ['#e9e6de', '#cfcac0', '#b9b2a4'][i % 3]); e.rotation.y = rnd() * 3 } heap(900, 478, 5, '#a9a49a'); heap(896, 503, 4, '#e4e1d9'); truck(898, 490, 1.4)
  for (const [x0, y0, sx, tx] of [[797, 521, 839, 803], [923, 529, 930, 942]]) { B = H(x0 + 25, y0 + 26); box(sx, y0 + 11, 9, 9, 5, '#fbfaf6', 14); box(sx, y0 + 11, 9.8, 9.8, .6, '#e9e4d6', 19); for (let i = 0; i < 4; i++) { const x = tx + i * 7.6; box(x, y0 + 5, 6, 6.6, 1.2, '#fbfaf6', 14.2); const e = box(x, y0 + 5, 5, 5.6, .3, M('#33445c', { roughness: .3 }), 15.8); e.rotation.x = .3 } for (let i = 0; i < 6; i++) box(x0 + 6 + i * 7.4, y0 + 47, 1.2, 1.2, 1.2, '#efece2', 14.2); B = null }
  B = H(884, 550); box(865, 558, 6, 12, 4.4, '#fbfaf6', 10); box(882, 536, 17, 5, 3.4, '#e6e0d2', 10); for (let i = 0; i < 10; i++) box(873 + (i % 5) * 7.4, 546 + (i / 5 | 0) * 12, 1.1, 1.1, 1, '#efece2', 10.2); B = null
  inst(T2, leafM, [[817, 541, 1], [826, 542, .95], [821, 549, 1.05], [941, 547, 1], [950, 548, 1.05], [945, 555, .95]], () => ['#4f8a3a', '#5d983f', '#447a34'][rnd() * 3 | 0]); inst(T1, leafM, [[871, 512, 1.15], [985, 524, 1.4], [907, 600, .9], [925, 601, .7], [952, 601, .8], [1003, 672, .9], [715, 651, .7]], () => ['#4a7a38', '#3f6f33'][rnd() * 2 | 0])
  strip([[791, 513.5], [910, 514.5]], 0, 2.6, .8, ds('#e4dccb'))
  // young plantations on the dry land, walls, sheds and stacks
  { const l = []; for (let x = 708; x < 772; x += 7.6) for (let y = 464; y < 562; y += 7.6) if (inside(dry[2], x, y) && !blocked(x, y)) l.push([x + rnd() * 2, y + rnd() * 2, .3 + rnd() * .22]); for (let x = 853; x < 904; x += 7) for (let y = 618; y < 692; y += 7) if (rnd() < .85) l.push([x + rnd() * 2, y + rnd() * 2, .26 + rnd() * .2]); inst(T2, leafM, l, () => ['#6f8a45', '#7d9650', '#5f7d3c'][rnd() * 3 | 0])
    const sc = []; for (let i = 0; i < 190; i++) { const x = 672 + rnd() * 126, y = 572 + rnd() * 132; if (inside(dry[0], x, y)) sc.push([x, y, .4 + rnd() * .6]) } inst(blobGeo([[0, .7, 0, 1.6, 1], [1.4, .5, .6, 1.1, .92]], 1), leafM, sc, () => ['#8f8250', '#7d7446', '#a3935c', '#6f7a42'][rnd() * 4 | 0]) }
  strip([[664, 562], [706, 559], [740, 556]], 0, 3, .8, ds('#cbbd9f')); strip([[664, 562], [664, 716]], 0, 3, .8, ds('#cbbd9f'))
  { B = H(945, 672); box(945, 672, 9, 32, 5, '#f1ede2'); box(945, 672, 10, 33, .5, '#c9cdcc', 5); B = null } for (let i = 0; i < 6; i++) { const e = cyl(975 + i * 1.6, 676, .5, 26, '#8d8f92', .6, .5, 6); e.rotation.x = Math.PI / 2; e.position.y -= 12.6 } for (let i = 0; i < 7; i++) box(976 + (i % 3) * 5, 640 + (i / 3 | 0) * 5, 4, 3, 1.6 + i % 2, ['#b9b4a9', '#a9553c', '#d3cdbf'][i % 3]); heap(925, 624, 5, '#dcd8ce'); heap(936, 630, 4, '#c9c4ba')
  // garden trees where the old stalls were drawn, low flowering hedge in front of the SIEM food court
  inst(T2, leafM, [[615, 612, .8], [623, 617, .75], [630, 628, .8], [635, 641, .85], [638, 652, .7], [628, 636, .6]], () => ['#4a7a38', '#5b8a3f'][rnd() * 2 | 0]); { const l = []; along([[512, 890.5], [554, 891.5]], 2, 0, (x, y) => l.push([x, y, .55])); inst(blobGeo([[0, .8, 0, 1.6, 1]], 1), leafM, l, () => ['#4f8a36', '#c23f3a', '#d9a634'][rnd() * 3 | 0]) }
  // Nescafe kiosk right at the T junction
  { const [x, y] = tee(9.6, 17.6), a = -.796, fx = Math.sin(a), fy = Math.cos(a); B = H(x, y); box(x, y, 7, 5, 5.6, '#b3202a').rotation.y = a; box(x + fx * 2.6, y + fy * 2.6, 5.4, .4, 2.4, '#3a1714', 2).rotation.y = a; box(x + fx * 1.2, y + fy * 1.2, 8.4, 8, .6, '#fdfaf2', 5.6).rotation.y = a; box(x + fx * 4.6, y + fy * 4.6, 7, .5, 2, redSign('NESCAFE'), 6.2).rotation.y = a; B = null; inst(T1, leafM, [[...tee(9, 26.5), .95]], () => '#d8762f') }
  // yard: stacks, sand, mixer truck, digger
  for (let i = 0; i < 8; i++) box(842 + (i % 4) * 5, 789 + (i / 4 | 0) * 4, 4, 2.8, 2 + i % 3, ['#a9553c', '#c9c4ba', '#b98a55'][i % 3]); for (let i = 0; i < 7; i++) { const e = cyl(884 + i * 1.1, 791, .4, 12, '#8c4a2c', .4, .4, 6); e.rotation.x = Math.PI / 2; e.position.y -= 5.8 } heap(915, 791, 5, '#d6b98a'); heap(906, 792, 3.6, '#9a968e'); truck(858, 818, .1); digger(908, 812, 2.8)
  // scrap yard west of B3 and B4
  strip([[684, 724], [768, 724], [768, 802]], 0, 3, .8, ds('#cbbd9f')); strip([[684, 738], [684, 834]], 0, 3, .8, ds('#cbbd9f')); for (let i = 0; i < 46; i++) { const x = 690 + rnd() * 72, y = 730 + rnd() * 72, e = box(x, y, 1 + rnd() * 4, 1 + rnd() * 2.4, .4 + rnd() * 1.4, ['#e4e0d7', '#b9b2a4', '#9c9488', '#b0623f', '#cfd4d4'][i % 5]); e.rotation.y = rnd() * 3 } heap(728, 766, 7, '#c08a52'); heap(733, 749, 5, '#d8d4ca'); heap(706, 742, 4.6, '#cfc9bc'); heap(728, 787, 4.4, '#dcd8ce') }

// ================= Y Building to SIEM, from the current satellite view =================
{ const K = 2.72, w = '#fdfbf5', pv = M('#27385a', { roughness: .3 }), at = id => mid(buildings.find(b => b.id === id).pts)
  const bx = (x0, y0, x1, y1, h, c, h0) => { const [x, y] = yT([(x0 + x1) / 2, (y0 + y1) / 2]); return box(x, y, (x1 - x0) / K, (y1 - y0) / K, h, c, h0) }
  const sheet = (l, h, c) => flat(orient(l.map(yT), true), [], h, new THREE.MeshStandardMaterial({ color: c, map: ribTex, roughness: .7 }))
  const gable = (x0, x1, y0, y1, h, rise, c1, c2) => { const [a, y] = yT([(x0 + x1) / 2, (y0 + y1) / 2]), hw = (x1 - x0) / 2 / K, an = Math.atan2(rise, hw), l = Math.hypot(hw, rise) + .3; for (const s of [-1, 1]) { const e = box(a + s * hw / 2, y, l, (y1 - y0) / K, .4, s < 0 ? c1 : c2, h + rise / 2); e.rotation.z = -s * an } box(a, y, .7, (y1 - y0) / K, .5, '#dedce0', h + rise) }
  const room = (x0, y0, x1, y1, h0, h = 4.4) => { bx(x0, y0, x1, y1, h, w, h0); bx(x0 - 1.4, y0 - 1.4, x1 + 1.4, y1 + 1.4, .6, '#ece5d6', h0 + h) }
  const solarH = (x0, y0, x1, y1, n, h) => { for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (i + .5) / n, e = bx(x0, y - (y1 - y0) / n * .33, x1, y + (y1 - y0) / n * .33, .3, pv, h + .9); e.rotation.x = .28 } }
  const vents = (l, h) => l.forEach(([x, y]) => bx(x - 2, y - 2, x + 2, y + 2, 1.3, '#eeeae0', h))
  // Y Building: truss roof over the labs, solar hexagon, twin metal roofs, skylights
  B = at('y1'); for (const [x0, y0, x1, y1] of [[374, 243, 414, 276], [424, 248, 470, 306], [482, 240, 517, 286]]) { const q = (x, y) => [84.6 + (x - 370) / 3.416, 929.8 + (y - 538) / 3.416], [a, b] = q((x0 + x1) / 2, (y0 + y1) / 2); box(a, b, (x1 - x0) / 3.416, (y1 - y0) / 3.416, 2.6, '#e9e2d3', 17); box(a, b, (x1 - x0) / 3.416 - 2, (y1 - y0) / 3.416 - 2, .3, '#bdb5a6', 19.6) } for (let i = 0; i < 9; i++) bx(330 + i * 29, 238, 333 + i * 29, 276, 1.2, '#f1ecdf', 17.2); for (const y of [240, 257, 274]) bx(326, y, 586, y + 3, 1.2, '#f1ecdf', 17.4); for (let i = 0; i < 6; i++) bx(362 + i * 32, 296, 365 + i * 32, 326, 1.2, '#f1ecdf', 17.2); bx(358, 310, 528, 313, 1.2, '#f1ecdf', 17.4); { const [x, y] = yT([474, 283]); sph(x - 8, y + .5, 20, 1.5, '#f2c230', 1.3, .7, .8); const e = sph(x, y, 20, 2.2, '#2f6fae', 3.4, .7, .8); e.rotation.y = -.1; box(x - 5, y, 1, 7, .5, '#2f6fae', 19.6) }
  B = at('y2'); room(632, 196, 652, 214, 17); { const [x, y] = yT([664, 256]); cyl(x, y, 2.6, 1.6, '#efe9da', 17, 2.6, 20); cyl(x, y, 2.1, .5, M('#a9cfc8', { roughness: .25 }), 18.6, 2.1, 20) } vents([[690, 220], [710, 246], [700, 280], [645, 240]], 17.2)
  B = at('y3'); for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { const e = bx(552 + i * 18, 302 + r * 16, 567 + i * 18, 314 + r * 16, .3, pv, 20); e.rotation.x = .15 }
  B = at('y4'); gable(577, 614, 380, 586, 17.4, 2.4, '#a7a5b0', '#8f8d9a'); gable(636, 668, 338, 384, 17.4, 1.8, '#a9adc0', '#9195aa'); gable(632, 684, 388, 506, 17.4, 3, '#a7a5b0', '#8f8d9a'); gable(632, 668, 508, 594, 17.4, 2.2, '#a7a5b0', '#8f8d9a'); for (let i = 0; i < 7; i++) bx(618, 392 + i * 28, 628, 408 + i * 28, .9, M('#b8d0d0', { roughness: .3 }), 17.2); room(618, 604, 652, 624, 17, 3.6)
  B = at('w1'); gable(396, 457, 432, 566, 9.4, 3, '#a9a6b0', '#93909c'); gable(384, 457, 568, 689, 9.4, 3.4, '#a9a6b0', '#93909c'); B = at('w2'); gable(327, 378, 586, 689, 8.4, 2.2, '#a9a6b0', '#93909c')
  // white tensile canopies in the court and at the entrance
  for (const [x, y, r] of [[450, 340, 9.5], [560, 470, 9], [470, 572, 6.5], [716, 206, 6.5]]) { const [a, b] = yT([x, y]); B = H(a, b); const up = x === 716 ? 17 : 0; for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(a + p * r * .62, b + q * r * .62, .35, 6, '#e9ecec', up, .35, 8); add(new THREE.ConeGeometry(r, 5.6, 4), M('#ffffff'), a, up + 8.6, b, Math.PI / 4) }
  // SP Building
  B = at('p1'); sheet([[976, 260], [1077, 260], [1077, 300], [976, 300]], 17.9, '#a7a4b2'); sheet([[908, 322], [948, 322], [952, 420], [908, 420]], 17.9, '#a7a4b2'); sheet([[956, 382], [1028, 382], [1028, 312], [1077, 312], [1077, 427], [972, 427]], 17.9, '#9d9aa9'); room(920, 262, 948, 292, 16); vents([[960, 270], [935, 306]], 16.2)
  B = at('p2'); room(1134, 268, 1158, 288, 13, 3.4); bx(1206, 272, 1240, 300, 1.2, '#eee8da', 13); vents([[1100, 310], [1130, 320], [1180, 320], [1255, 290], [1262, 330], [1220, 335], [1142, 365]], 13.2); B = at('p3'); room(950, 470, 978, 494, 13, 3.6); room(910, 596, 984, 616, 13, 2.4); vents([[1000, 474], [1018, 496], [960, 520], [925, 562], [970, 570]], 13.2)
  // Junior College with its oval dome and porches
  B = at('jc'); solarH(1086, 100, 1138, 134, 5, 15); solarH(1160, 100, 1212, 134, 5, 15); { const [x, y] = yT([1151, 150]); const e = cyl(x, y, 4, 5, w, 15, 4, 28); e.scale.set(.8, 1, 1.5); const d = sph(x, y, 20, 4, '#f1ece0', .8, .4, 1.5) } B = null; for (const [x0, y0, x1, y1] of [[1140, 54, 1172, 76], [1136, 188, 1168, 200]]) { const [x, y] = yT([(x0 + x1) / 2, (y0 + y1) / 2]); B = H(x, y); bx(x0, y0, x1, y1, 1.2, w, 7); for (const p of [x0 + 3, x1 - 3]) for (const q of [y0 + 3, y1 - 3]) bx(p - 1.5, q - 1.5, p + 1.5, q + 1.5, 7, w, 0) }
  // round School of Design: colonnade, wide eave, stair dome, covered way
  { const [x, y] = yT([1168, 523]); B = at('sod'); const ring2 = (r0, r1, h0, t, c) => slab(arc(x, y, r1, 0, 351, 39), [arc(x, y, r0, 0, 351, 39)], h0, t, M(c)); ring2(20.6, 23.4, 11.2, 1.3, '#fbf8ef'); for (let i = 0; i < 26; i++) { const t = i / 26 * 6.283; cyl(x + 22.7 * Math.cos(t), y + 22.7 * Math.sin(t), .55, 11.4, '#fdfbf5', 0, .55, 10) } for (let i = 0; i < 26; i++) { const t = rnd() * 6.28, r = rnd() * 18; const e = box(x + r * Math.cos(t), y + r * Math.sin(t), 1 + rnd() * 3, .8, .5, ['#a98a6a', '#cfc6b4', '#8f7a62'][i % 3], 12.2); e.rotation.y = rnd() * 3 } const [a, b] = yT([1192, 560]); cyl(a, b, 3.6, 4.4, w, 12, 3.6, 24); sph(a, b, 16.4, 3.6, '#efe9da', 1, .45, 1); const c = box(...yT([1212, 590]), 5, 12, 1, w, 7); c.rotation.y = .75 }
  // SIEM: solar fields, metal sheet, curved corner skylight, bridge between the blocks
  B = at('e1'); sheet([[1349, 326], [1387, 326], [1387, 438], [1349, 438]], 18.4, '#a7a4b2'); for (let i = 0; i < 2; i++) solarH(1394 + i * 32, 338, 1423 + i * 32, 432, 12, 18); room(1412, 452, 1446, 476, 18); vents([[1400, 306], [1430, 310], [1460, 320], [1466, 400], [1466, 450]], 18.2)
  B = at('e2'); for (let i = 0; i < 2; i++) solarH(1345 + i * 51, 560, 1392 + i * 51, 700, 17, 18); solarH(1180, 712, 1314, 816, 7, 18); room(1290, 662, 1326, 690, 18); { const c = yT([1360, 745]); slab(sector2(c[0], c[1], 13, 22, -10, 62), [], 18, 1, M('#f6f1e4')); slab(sector2(c[0], c[1], 14, 21, -7, 59), [], 19, .3, M('#a9cfc8', { roughness: .25 })) } vents([[1150, 730], [1150, 790], [1340, 812], [1420, 720], [1450, 560], [1450, 640]], 18.2); bx(1392, 474, 1432, 518, 6, w, 8); bx(1200, 838, 1240, 852, 1.2, w, 7)
  // auditorium: bright roof, two round skylights, raised spine
  B = at('white'); bx(1014, 704, 1032, 832, 1.8, w, 13); for (const px of [975, 1050]) { const [x, y] = yT([px, 769]); cyl(x, y, 4, 1.4, w, 13, 4, 24); sph(x, y, 14.6, 3.2, '#e2b04a', 1, .4, 1) } room(998, 684, 1030, 704, 8, 3); for (const x of [948, 1090]) bx(x - 6, 720, x + 6, 732, 1.6, '#f3eee2', 13)
  B = null
  // yard sheds, courtyard trees, hedges and shrubs
  for (const [x0, y0, x1, y1] of [[165, 144, 222, 180], [132, 268, 234, 304]]) { const c = yT([(x0 + x1) / 2, (y0 + y1) / 2]); if (c[0] > 16) { B = H(...c); bx(Math.max(x0, 214), y0, x1, y1, 5, '#efe6d5', 0); B = null } }
  const tr = (l, s) => l.map(([x, y, q = 1]) => [...yT([x, y]), s * q])
  inst(T2, leafM, tr([[1108, 420], [1130, 410], [1165, 425, 1.1], [1190, 415], [1215, 430], [1040, 480], [1062, 470, 1.1], [1085, 500], [1055, 520, 1.15], [1090, 560], [1040, 570], [1070, 600, 1.1], [1012, 646], [1095, 642, .8], [1270, 468], [1300, 462], [1245, 560], [1268, 575, 1.1], [1295, 555], [1300, 590, .8], [890, 540], [878, 600, 1.1], [880, 470, .8], [882, 640], [964, 645], [1010, 204, .6], [1035, 204, .6], [1060, 204, .6], [1206, 212, .7], [1234, 208, .8], [1180, 240], [1200, 246, .9], [540, 400, .5], [548, 440, .5], [510, 350, .5], [418, 350, .5], [385, 460, .5], [384, 480, .5], [360, 480, .6], [365, 505, .6], [570, 200, .8], [575, 225, .8], [585, 604, .8], [600, 612, .7], [458, 492, .6]], 1.35), () => ['#5b8a3f', '#4a7a38', '#6f9a48'][rnd() * 3 | 0])
  { const l = []; for (let i = 0; i < 10; i++) for (let j = 0; j < 14; j++) if (rnd() < .8) l.push([...yT([114 + i * 13.5, 482 + j * 15.6]), .3 + rnd() * .25]); for (let i = 0; i < 40; i++) l.push([...yT([490 + rnd() * 150, 650 + rnd() * 230]), .3 + rnd() * .3]); for (let y = 300; y < 760; y += 24) l.push([...yT([1500, y]), .62]); for (let i = 0; i < 13; i++) l.push([...yT([950 + i * 30, 852 + i * .8]), .5]); for (const [x, y] of [[135, 435], [160, 440], [185, 440], [205, 444], [235, 490], [250, 520], [280, 520], [300, 540], [250, 640]]) l.push([...yT([x, y]), .75]); inst(T2, leafM, l, () => ['#5f8f3c', '#6f9a48', '#4f8038'][rnd() * 3 | 0]) }
  { const l = []; for (const p of [[[383, 412], [500, 412]], [[472, 436], [472, 686]], [[355, 373], [420, 373]], [[445, 373], [505, 373]], [[511, 490], [511, 538]], [[932, 675], [1004, 675]], [[1258, 478], [1318, 478]]]) along(p.map(yT), 2, 0, (x, y) => l.push([x, y, .62])); inst(blobGeo([[0, .8, 0, 1.6, 1]], 1), leafM, l, () => ['#5f9440', '#4f8a36', '#86a548'][rnd() * 3 | 0]) }
}

// ================= Y-Building Chowk: shade trees =================
{ inst(T1, leafM, [[258, 776, 2.1], [272, 772, 2.2], [288, 774, 2.2], [304, 772, 2.1], [317, 776, 1.9], [265, 790, 2.2], [281, 788, 2.3], [297, 789, 2.1], [309, 787, 1.8], [252, 800, 2], [268, 805, 2.1], [285, 803, 1.9], [294, 805, 1.5], [243, 812, 1.7], [257, 816, 1.8], [241, 790, 1.7], [240, 774, 1.5], [214, 796, 1.3], [207, 806, 1.2]], () => ['#33602f', '#3c6d35', '#2f5a2b', '#47793b'][rnd() * 4 | 0])
  inst(T1, leafM, [[352, 768, 1.5], [366, 764, 1.7], [381, 764, 1.8], [394, 768, 1.6], [406, 778, 1.3]], () => ['#33602f', '#3c6d35'][rnd() * 2 | 0])
 }

// ================= berry farm and stationery courtyard, beside O Building =================
{ const bush = [], dots = [], posts = []; for (let i = -4; i < 14; i++) for (let y = 340; y < 432; y += 3.5) { const x = 902 + i * 5.4 + (y - 336) * .112; if (!inside(inset(orient(berry, true), 3), x, y)) continue; bush.push([x, y, .62 + rnd() * .12]); if (Math.round((y - 340) / 3.5) % 4 === 0) posts.push([x, y, 1.9]); for (let k = 0; k < 7; k++) { const a = rnd() * 6.283; dots.push([x + 1.15 * Math.cos(a), y + 1.15 * Math.sin(a), .8 + rnd() * 1.3, 0, ['#d3263c', '#b3183a', '#6b2a86', '#e0452f'][rnd() * 4 | 0]]) } }
  inst(blobGeo([[0, 1.5, 0, 1.7, 1], [.8, 1.1, .5, 1.2, .94], [-.8, 1.2, -.4, 1.2, .97]], 1), leafM, bush, () => ['#4c8a36', '#5a9a3e', '#437d32'][rnd() * 3 | 0]); many(new THREE.SphereGeometry(.27, 6, 5), mat('#fff', { roughness: .4 }), dots); many(new THREE.BoxGeometry(.28, 3.8, .28), M('#f3ede0'), posts)
  // decorative border: clipped hedge inside, flowering shrubs outside, topiary at the corners
  const ring = [...berry, berry[0]], hedge = [], fl = [[], [], [], []], out = inset(orient(berry, true), -3.4), oring = [...out, out[0]]; along(ring, 1.5, 0, (x, y) => hedge.push([x, y, .58])); let n = 0; along(oring, 2.6, 0, (x, y) => fl[n++ % 4].push([x, y, .62]))
  const ball = blobGeo([[0, .9, 0, 1.6, 1]], 2); inst(ball, leafM, hedge, () => ['#3f7f33', '#478a38'][rnd() * 2 | 0]); ['#e0457b', '#f6c33a', '#f7f3ee', '#c9302c'].forEach((c, i) => inst(ball, leafM, fl[i], () => c))
  for (const [x, y] of berry) { B = H(x, y); cyl(x, y, 1.5, 1.2, '#f1e9da', 0, 1.8, 16); const e = add(new THREE.ConeGeometry(1.9, 5.4, 14), M('#3c7a34'), x, 4, y); sph(x, y, 7, .7, '#4c8f3c'); B = null }
  // courtyard: low walls with an opening to the road, divider, small plants, sign, two parked cars
  const wl = ds('#efe6d3'); strip([[981, 385.6], [978.4, 380]], 0, 2.8, .7, wl); strip([[1012.6, 361.6], [1016.8, 377.4]], 0, 2.8, .7, wl); strip([[994.8, 364.6], [998.2, 381]], 0, 2.2, .6, wl)
  inst(T2, leafM, [[989.8, 374, .32], [999.2, 371.2, .36], [981, 376.4, .28], [1007, 370, .3], [1003, 374, .26]], () => '#5b8f3c')
  { const [x, y] = [998, 391.4]; B = H(x, y); const e = box(x, y, 17, .6, 2.6, new THREE.MeshStandardMaterial({ map: canvasTex(768, 118, (g, W, h) => { g.fillStyle = '#1f5fae'; g.fillRect(0, 0, W, h); g.fillStyle = '#fff'; g.font = '800 78px Arial'; g.textAlign = 'center'; g.fillText('STATIONERY', W / 2, 86, W - 40) }, false), roughness: .5 }), 8.2); e.rotation.y = .24; B = null }
  car(975.6, 378, 1.38, '#ffffff'); car(977.4, 390, 1.4, '#e8e8ea')
  // tidy flower line between the courtyard and the road, and round its outer side
  { const l = []; along([[983, 397], [1019, 388.6], [1020.4, 380], [1014.4, 356], [1011, 350.6], [984, 354.4]], 2.2, 0, (x, y) => l.push([x, y, .5])); inst(ball, leafM, l, () => ['#e0457b', '#4c8f3c', '#f6c33a', '#4c8f3c'][rnd() * 4 | 0]) } }

// ================= parking beside the Elephant roundabout =================
{ for (let i = 0; i < 6; i++) if (i !== 4) car(595.8 + i * 3.1, 714.6 - i * 1.75, -1.05); for (let i = 0; i < 5; i++) if (i !== 1) car(605.2 + i * 3.1, 725.4 - i * 1.75, -1.05); for (let i = 0; i < 5; i++) if (i !== 3) car(586.2 + i * 3.1, 734.6, -1.45)
  // the tall beige tower on the corner with its small shed
  B = H(631, 738); const t = box(632, 738, 9, 3.4, 30, '#dccfae'); t.rotation.y = .5; const c = box(632, 738, 9.8, 4.2, 1, '#efe5c9', 30); c.rotation.y = .5; const s = box(625, 742, 7, 6, 4, '#c9d3d6'); s.rotation.y = .5; B = null
  // clipped hedges between the bays, small trees behind them
  const l = []; for (const p of [[[598, 721.5], [619, 710]], [[577, 717], [594, 709]], [[606, 733], [626, 722]], [[580, 741], [602, 742]]]) along(p, 1.5, 0, (x, y) => l.push([x, y, .7])); inst(blobGeo([[0, .8, 0, 1.6, 1]], 1), leafM, l, () => ['#4f8a36', '#5d983f', '#8f3038'][rnd() * 3 | 0])
  inst(T2, leafM, [[610, 741, .6], [617, 736, .6], [604, 747, .55], [592, 747, .5], [640, 731, .5]], () => ['#5b8a3f', '#6f9a48'][rnd() * 2 | 0]) }

// ================= SITRC, from the drone photos =================
{ const lv = mid(buildings.find(b => b.id === 'r7').pts), white = ds('#fbf9f2'), cream = '#eadfc4', W2 = M('#fbf9f2'); B = lv
  const louv = new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, g => { g.fillStyle = '#a4573c'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 16) { g.fillStyle = '#cf9473'; g.fillRect(0, y, 64, 5) } }), side: THREE.DoubleSide, roughness: .8 })
  const slate = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, g => { g.fillStyle = '#34383c'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 9) { g.fillStyle = '#565c61'; g.fillRect(0, y, 128, 2); g.fillStyle = '#212427'; g.fillRect(0, y + 2, 128, 2) } }), side: THREE.DoubleSide, roughness: .7 })
  const glassM = new THREE.MeshStandardMaterial({ color: '#7fa9b4', roughness: .15, side: THREE.DoubleSide })
  // white corner posts on every block
  for (const id of ['r1', 'r2', 'r3', 'r4', 'r4b', 'r6', 'r7', 'r8']) { const b = buildings.find(q => q.id === id); b.pts.forEach(([x, y], i) => { const a = b.pts[(i + 1) % b.pts.length], c = b.pts[(i + b.pts.length - 1) % b.pts.length], n = Math.abs(Math.atan2(a[1] - y, a[0] - x) - Math.atan2(y - c[1], x - c[0])); if (n > .6 && n < 5.7) { const e = box(x, y, 2.2, 2.2, b.h + 1.7, W2); e.rotation.y = -Math.atan2(a[1] - y, a[0] - x) } }) }
  // place things in a block's own directions: u along it, v across it
  const kit = (cx, cy, deg) => (u, v, w, d, h, c, h0) => { const a = deg * Math.PI / 180, e = box(cx + u * Math.cos(a) - v * Math.sin(a), cy + u * Math.sin(a) + v * Math.cos(a), w, d, h, c, h0); e.rotation.order = 'YXZ'; e.rotation.y = -a; return e }
  // the three finished rear blocks: rooflight strips, raised stair house, rows of air-conditioners
  for (const [cx, cy, deg, L, s] of [[452, 659, 129.5, 56, 1], [503, 691, 102.5, 72, -1], [561, 684, 76, 56, -1]]) { const k = kit(cx, cy, deg)
    for (const v of [-3.4, 3.4]) { k(0, v, L * .84, 2.2, 1, W2, 16); k(0, v, L * .82, 1.2, .3, M('#9fc0c0', { roughness: .3 }), 17) }
    k(L * .14, 10.5 * s, 13, 8, 4.4, cream, 16); k(L * .14, 10.5 * s, 14, 9, .7, '#fbf5e4', 20.4); k(L * .14 - 5, 10.5 * s - 4.2 * s, 1.8, .4, 3, '#4b4f50', 16.2)
    k(-L * .22, -10 * s, 6.5, 4.5, 1, W2, 16); k(-L * .22, -10 * s, 5.5, 3.6, .3, M('#9fc0c0', { roughness: .3 }), 17)
    for (let r = 0; r < 2; r++) for (let i = 0; i < L / 5; i++) { const u = -L * .42 + i * 4.4, v = (r ? 7.4 : 12.4) * (i % 2 ? 1 : -1) * s; if (Math.abs(u - L * .14) < 9 && v * s > 0) continue; k(u, v, 1.3, .9, 1.1, '#e8e9e6', 16.2) } }
  // unfinished block: heavy raw slab edge, roof beams, opening, planks and rubble
  { const p = orient(buildings.find(b => b.id === 'r5').pts, true); slab(inset(p, -2.2), [inset(p, 1.4)], 12.6, 3.2, M('#8f887b')); const k = kit(414, 610, 151); k(-6, 2, 9, 5, .5, '#33312e', 14.2); for (const u of [-18, -12, 10, 16]) k(u, 0, 1.4, 19, .9, '#99917f', 14.2); for (let i = 0; i < 16; i++) { const e = k(-20 + rnd() * 40, -9 + rnd() * 18, 2 + rnd() * 5, .5, .35, ['#b98a55', '#d6b27c', '#8a8378'][i % 3], 14.3); e.rotation.y += rnd() * 3 } }
  // two blocks getting another floor: timber props, raw slab, pinkish sheet roofs
  { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) cyl(409 + i * 3.4, 546 + j * 4.4, .3, 6, '#a9773f', 8, .3, 6); box(417.5, 552.6, 21, 17, 1, '#c9b28c', 14); for (let i = 0; i < 9; i++) cyl(409 + (i % 3) * 8, 547 + (i / 3 | 0) * 6, .18, 3, '#9a5530', 15, .18, 5); for (let i = 0; i < 9; i++) { const e = box(408 + rnd() * 22, 566 + rnd() * 4, 4, .5, .4, '#b98a55', 8.4); e.rotation.y = rnd() * 3 }
    for (let i = 0; i < 3; i++) { const e = box(381.5 + i * 7.6, 552, 7, 20, .5, '#dcb8a4', 15.4); e.rotation.z = .1; for (const q of [-9, 0, 9]) cyl(381.5 + i * 7.6, 552 + q, .3, 5.4, '#b9b2a4', 10, .3, 6) } box(392, 541.5, 18, 5, 4.6, cream, 10) }
  // solar roofs on the two sheds beside the food court
  for (const [cx, cy] of [[599.5, 644.5], [614, 670]]) { const k = kit(cx, cy, 46.5); for (const v of [-10.4, 0, 10.4]) for (const s of [-1, 1]) { const e = k(0, v + s * 2.6, 25, 5.6, .4, '#f3f1ea', 9.4); e.rotation.x = s * .36; const p = k(0, v + s * 2.6, 20, 3.6, .3, M('#3c4654', { roughness: .35 }), 9.85); p.rotation.x = s * .36 } }
  // curved covered walkway: roof, brick louvres, slim white columns
  const WX = 529, WY = 562; slab(sector2(WX, WY, 81, 87.5, 33, 199), [], 8.6, 1, M('#e6e0d2')); slab(sector2(WX, WY, 80.6, 81.4, 33, 199), [], 8.6, 1.7, W2); slab(sector2(WX, WY, 87.1, 87.9, 33, 199), [], 8.6, 1.7, W2); strip(arc(WX, WY, 81.4, 34, 198, 60), 6.7, 8.5, .4, louv, 3, lv)
  for (let a = 35; a < 199; a += 4.4) { const t = a * Math.PI / 180; for (const r of [81.4, 87]) box(WX + r * Math.cos(t), WY + r * Math.sin(t), 1, 1, 8.7, W2).rotation.y = -t }
  slab([[438, 527], [524, 529], [524, 535.5], [438, 534]], [], 8.6, 1, M('#e6e0d2')); for (const l of [[[438, 527], [524, 529]], [[446, 534], [524, 535.5]]]) { strip(l, 8.6, 10.3, .8, white, 9, lv); steps(l, 7).forEach(([x, y]) => box(x, y, 1, 1, 8.7, W2)) } strip([[446, 533.6], [523, 535.1]], 6.7, 8.5, .4, louv, 9, lv)
  slab([[438, 533], [447, 533], [447, 540], [442, 580], [438, 580]], [], 8.6, 1, M('#e6e0d2')); slab([[476, 480], [486, 480], [486, 528], [476, 528]], [], 8.8, 1, M('#ddd6c7')); slab([[411, 516], [438, 517], [438, 528], [411, 528]], [], 7.6, 1, M('#ddd6c7'))
  // end porches
  for (const [x, y, a] of [[526, 532, 0], [605, 606, -1]]) { for (const [p, q] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) box(x + p, y + q, 1.2, 1.2, 7, W2); const e = box(x, y, 9, 8, 1.2, W2, 7); e.rotation.y = a * .7 }
  // white pergola beams between the walkway and the blocks
  { const beams = []; for (const [a, b, y0, y1] of [[413, 428, 518, 527], [447, 475, 519, 528], [488, 513, 521, 528.5]]) for (let x = a; x < b; x += 2.3) box(x, (y0 + y1) / 2, .8, y1 - y0, 1, W2, 9); for (let y = 483; y < 517; y += 2.3) box(487.4, y, 3.4, .8, 1, W2, 9)
    const bl = ['r5', 'r6', 'r7', 'r8', 'r9'].map(i => buildings.find(b => b.id === i).pts); for (let a = 56; a < 152; a += 1.9) { const t = a * Math.PI / 180, x = WX + 91 * Math.cos(t), y = WY + 91 * Math.sin(t); if (bl.some(p => inside(p, x, y))) continue; const e = box(x, y, 7, .8, .9, W2, 8.6); e.rotation.y = -t } }
  // links between the rear blocks, half-round stair, round steel frame
  for (const l of [[[462, 663], [490, 681]], [[516, 685], [548, 685]], [[576, 679], [592, 671]], [[404, 572], [412, 596]]]) { strip(l, 7.4, 8.8, 5.4, ds('#e6dcc6'), 8, lv); strip(l, 0, 7.4, .8, white, 30, lv) } cyl(532, 696, 7.5, 9.5, cream, 0, 7.5, 24); cyl(532, 696, 7.9, .7, '#fbf5e4', 9.5, 7.9, 24)
  for (let i = 0; i < 14; i++) { const t = i / 14 * 6.283; cyl(427 + 8 * Math.cos(t), 641 + 8 * Math.sin(t), .35, 11, '#8d877c', 0, .35, 6) } for (const h of [5.4, 10.8]) { const e = add(new THREE.TorusGeometry(8, .45, 6, 30), M('#a79f90'), 427, h, 641); e.rotation.x = Math.PI / 2 }
  // cream round stair tower with slit windows
  cyl(400, 526, 8.4, 14, new THREE.MeshStandardMaterial({ map: canvasTex(1024, 128, (g, w, h) => { g.fillStyle = '#e8dcb8'; g.fillRect(0, 0, w, h); g.fillStyle = '#4b4636'; for (let i = 0; i < 30; i++) g.fillRect(i * 34 + 10, 26, 7, 76) }) }), 0, 8.4, 36); slab(arc(400, 526, 8.9, 0, 350, 35), [arc(400, 526, 7.6, 0, 350, 35)], 14, 1.6, M('#f3ead0')); box(405, 519, 8, 5, 6, louv, 5)
  // front building: vents, stair house, planters down the middle
  for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { const x = 455 + j * 9.4, y = 449 + i * 6.8; if (y > 459 - (x - 455) * .32 + 4 && Math.abs(x - 486) > 4) box(x, y, 1.2, 1.2, 1.2, '#f8f5ec', 11.2) } box(475, 475, 5.4, 6, 4.4, cream, 11); box(475, 475, 6.2, 6.8, .6, '#fbf5e4', 15.4); for (let i = 0; i < 11; i++) { cyl(486.5, 446 + i * 3.2, .9, 1.1, '#8a8275', 11.2, 1.1, 10); cyl(490, 446 + i * 3.2, .9, 1.1, '#8a8275', 11.2, 1.1, 10) }
  for (let i = 0; i < 6; i++) { box(494 + (i % 3) * 8, 501 + (i / 3 | 0) * 9, 1.2, 1.2, 1.1, '#f8f5ec', 11.2); box(446 + (i % 3) * 9, 498 + (i / 3 | 0) * 12, 1.2, 1.2, 1.1, '#f8f5ec', 11.2) }
  // phone masts on the roof
  for (const [x, y, h] of [[425, 505, 20], [441, 505, 16]]) { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(x + a, y + b, .3, .3, h, '#dfe3e4', 11); for (let q = 2; q < h; q += 2.4) box(x, y, 2.4, 2.4, .25, '#cfd4d5', 11 + q); for (let q = 0; q < 6; q++) { const t = q * 1.05; box(x + 2.3 * Math.cos(t), y + 2.3 * Math.sin(t), .7, .7, 4, '#ffffff', 11 + h - 5 - (q % 2) * 4) } box(x + 4, y + 2, 2.4, 1.6, 2.6, '#f4f5f3', 11) }
  // dark curved front wall: glass entrance, corner glass box, two garden openings
  { const c = [[503, 438.6], [491, 441], [480, 444.6], [469, 449.6], [460, 454.9], [453, 460.4], [447, 465.8], [442.5, 470.6], [438, 476.6], [434, 483], [430, 489.5]], q = steps(c, 1), n = q.length, seg = (a, b) => q.slice(Math.round(a * (n - 1)), Math.round(b * (n - 1)) + 1)
    strip(q, 10.6, 13.6, 1.8, slate, 1, lv); for (const [a, b] of [[0, .27], [.67, .72], [.81, .85], [.94, 1]]) strip(seg(a, b), 0, 10.8, 1.8, slate, 1, lv); strip(seg(.27, .5), .2, 10.6, .7, glassM, 1, lv); for (const t of [.27, .33, .39, .45, .5]) { const [x, y] = q[Math.round(t * (n - 1))]; box(x, y, .8, .8, 10.8, W2) }
    for (const l of [[[449, 456], [461, 456]], [[449, 456], [449, 466]]]) { const o = l === 0 ? 0 : -.9; strip(l.map(([x, y]) => [x + (l[0][0] === l[1][0] ? o : 0), y + (l[0][1] === l[1][1] ? o : 0)]), .6, 9, .5, glassM, 12, lv); strip(l.map(([x, y]) => [x + (l[0][0] === l[1][0] ? o : 0), y + (l[0][1] === l[1][1] ? o : 0)]), 9, 12.8, .8, white, 12, lv) } box(448.4, 455.4, 2.6, 2.6, 13, W2)
    const e = box(470, 446.4, 7, 4, .5, '#e9eef0', 5.4); e.rotation.y = .42 }
  // wide entrance steps down to the arrival court
  { const lo = H(455, 430) - lv, n = 9; for (let k = 0; k < n; k++) { const t = k / n, L = [447 + 14 * t, 437 + 14 * t], Q = [470 + 9 * t, 425 + 17 * t]; slab([L, Q, [479, 443], [461, 452]], [], lo - 1, 1.3 + (k + 1) * -lo / n, M(k % 2 ? '#d9d5cb' : '#8f8b84')) } }
  // amphitheatre: pink stage, grass terraces with stone edges and paved stretches
  { const CX = 516, CY = 573.5, col = ['#8aa04c', '#7c9544', '#93a553', '#829b48']; for (let i = 0; i < 7; i++) { const r = 21.5 + i * 5.7, a0 = i < 2 ? 0 : 22, a1 = i < 2 ? 290 : 264, h = .5 + i * .85; slab(sector2(CX, CY, r, r + 5.9, a0, a1), [], 0, h, M(col[i % 4])); slab(sector2(CX, CY, r, r + .9, a0, a1), [], 0, h + .45, M(['#e0ddd4', '#b9a183', '#c4ad8d', '#e6e3db', '#b79c7c', '#c9b08f', '#e0ddd4'][i])) }
    for (const [i, a, b, c] of [[1, 60, 128, '#d9d7d0'], [2, 78, 140, '#b8a68e'], [3, 160, 215, '#cbb291'], [4, 180, 236, '#d5d3cb'], [4, 60, 86, '#c4ab8b'], [5, 100, 132, '#cdb18e'], [5, 205, 246, '#c8a883'], [6, 62, 92, '#cbb291'], [6, 126, 158, '#d0b795'], [6, 214, 252, '#cfcdc6']]) { const r = 21.5 + i * 5.7; slab(sector2(CX, CY, r + .5, r + 4.4, a, b), [], 0, .8 + i * .85, M(c)) }
    cyl(CX, CY, 18.4, .7, '#dcd8cc', 0, 18.4, 48); cyl(CX, CY, 17.6, .9, '#8d8a83', 0, 17.6, 48); cyl(CX, CY, 15, 2, '#e79c8d', 0, 15, 48) }
  B = null
  // big banyan beside the stage, umbrella trees around the terraces, blossom trees by the steps
  inst(T1, leafM, [[527, 545, 1.6], [532, 551, 1.4], [522, 549, 1.3], [447, 616, 2.1], [453, 611, 1.7]], () => ['#2f7038', '#357a3c', '#2b6834'][rnd() * 3 | 0])
  inst(T2, leafM, [[455, 546, 1.1], [466, 543, 1], [457, 582, 1.1], [462, 592, 1], [487, 630, 1], [495, 634, 1.1], [527, 634, 1], [560, 618, 1], [568, 610, .9]], () => ['#728253', '#7d8a58', '#66794c'][rnd() * 3 | 0])
  inst(T2, leafM, [[446, 447, .62], [441, 451, .6], [452, 443, .6], [481, 436, .62], [476, 431, .55], [437, 456, .55]], () => ['#e6cfd2', '#d9bcc4', '#efe2dc'][rnd() * 3 | 0]); inst(T1, leafM, [[507, 436, .75], [514, 437, .7], [521, 440, .7]], () => '#5f9438')
  // flowering hedges along the front path and beds in the garden
  { const l = [], pth = [[394, 500], [408, 477], [428, 447], [442, 437], [468, 420], [484, 409], [499, 398], [509, 399], [523, 420], [534, 448], [540, 478], [543, 513]]; for (const o of [-3.2, 3.2]) along(pth, 1.05, o, (x, y) => { if (Math.hypot(x - 455, y - 428) > 17) l.push([x + rnd() * .5, y + rnd() * .5, .42 + rnd() * .16]) }); for (let i = 0; i < 9; i++) l.push([424 + i * 1.7, 468 - i * 1.5, .8], [418 + i * 1.6, 480 - i * 1.6, .75]); inst(blobGeo([[0, .8, 0, 1.6, 1]], 1), leafM, l, q => ['#8f3038', '#7d2b34', '#5f8436', '#a03a3a', '#b98a34', '#547a32'][(Math.floor(q[1] / 9) + (rnd() < .25 ? 1 : 0)) % 6]) }
  // floodlight mast at the arrival court
  cyl(446, 414, .5, 30, '#c9ced1', 0, .35, 8); box(446, 414, 5, 1, 1.6, '#f4f6f7', 30)
  // Central Canteen: white horseshoe, three red balcony bands round an open court (from the drone photos)
  { const l2 = mid(buildings.find(b => b.id === 'canteen').pts), CX = 603, CY = 503, red = ds('#d23a3c'), wh = ds('#fdfcf7'); B = l2; const pt = (r, a) => [CX + r * Math.cos(a * Math.PI / 180), CY + r * Math.sin(a * Math.PI / 180)]
    // recessed gallery wall with small dark windows
    strip(arc(CX, CY, 22.5, 213, 410, 60), 0, 17, .5, new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#efece2'; g.fillRect(0, 0, w, h); for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) { g.fillStyle = '#c9c3b4'; g.fillRect(i * 128 + 34, r * 85 + 26, 48, 50); g.fillStyle = '#2b2f33'; g.fillRect(i * 128 + 38, r * 85 + 30, 40, 42) } }), side: THREE.DoubleSide, roughness: .8 }), 2, l2)
    // balcony floors, red bands, roof edge
    for (const h of [5.2, 10.8, 16.4]) { slab(sector2(CX, CY, 18.6, 23, 213, 410), [], h, .6, M('#e9e5da')); strip(arc(CX, CY, 18.5, 213, 410, 60), h - .5, h + 2.3, .6, red, 2, l2) } slab(sector2(CX, CY, 18.6, 23, 213, 410), [], 17, .3, M('#ddd5c4')); strip(arc(CX, CY, 18.9, 213, 410, 60), 18.7, 19.3, 1.2, wh, 2, l2); strip(arc(CX, CY, 37.6, 213, 410, 60), 16.6, 19.4, .9, wh, 2, l2)
    // white end walls with two red stripes, red edge down to the court
    for (const [a, o] of [[410, .5], [213, -.5]]) { const p = pt(18.2, a + o), q = pt(38, a + o), p2 = pt(18, a + o * 2.6), q2 = pt(38, a + o * 1.8); strip([p, q], -1, 19.3, .9, wh, 30, l2); for (const h of [6, 12]) strip([p2, q2], h, h + 1, .5, red, 30, l2); const e = box(p[0], p[1], 1.3, 1.3, 18.7, M('#d23a3c')); e.rotation.y = -a * Math.PI / 180 }
    // roof rooms: tall stair house on the east, lower room on the west end
    { const rm = (a, r, w, d, h) => { const [x, y] = pt(r, a), t = -a * Math.PI / 180; box(x, y, w, d, h, W2, 17).rotation.y = t; box(x, y, w + .9, d + .9, .7, '#efeade', 17 + h).rotation.y = t; const [u, v] = pt(r - w / 2 - .1, a); box(u, v, .4, 1.8, 3.2, '#55595b', 17.2).rotation.y = t }; rm(357, 27.5, 9, 9, 7.6); rm(357, 34.5, 5.5, 7, 4.6); rm(225, 28.5, 17, 7.6, 3.6) }
    for (let a = 236; a < 350; a += 8) { const [x, y] = pt(25, a); box(x, y, 1.1, 1.1, 1.4, '#f3efe4', 17.2) } for (let a = 366; a < 406; a += 6) { const [x, y] = pt(33, a); box(x, y, 1.1, 1.1, 1.1, '#f3efe4', 17.2) }
    // curved outer stairs at both ends
    for (const [a0, d] of [[413, -1.7], [211, 1.7]]) for (let i = 0; i < 30; i++) { const a = a0 + d * i, [x, y] = pt(40, a), e = box(x, y, 4, 1.6, 1 + i * .3, '#f1ede2'); e.rotation.y = -a * Math.PI / 180; const [u, v] = pt(41.8, a), f = box(u, v, .5, 1.7, 2.6 + i * .3, W2); f.rotation.y = -a * Math.PI / 180 }
    // open court: grey paving, curved steps, low red wall trailing off at the east end
    cyl(CX, CY, 18, .4, '#a7a196', 0, 18, 48); for (let i = 0; i < 4; i++) { slab(sector2(CX, CY + 10, 5.5 + i * 2.5, 6.1 + i * 2.5, 192, 348), [], .3, .7, M('#ebe7dc')); slab(sector2(CX, CY + 10, 6.1 + i * 2.5, 8 + i * 2.5, 194, 346), [], .3, .35, M(i % 2 ? '#8e887d' : '#989287')) }
    for (let i = 0; i < 22; i++) { const a = 53 + i * 3.4, b = pt(19, a), c = pt(19, a + 3.5); strip([b, c], 0, 4.6 - i * .16, .8, red, 5, l2) }
    B = null
    // ventilation fans of the underground floor: white duct, drum and turning blades
    for (const [x, y, sc] of [[573, 517, 1], [583, 525, 1.1], [584.5, 533.5, 1], [604, 527, 1.1], [609, 536.5, 1], [566, 511, 1]]) { B = surface(x, y); cyl(x, y, 2.5 * sc, .6, '#d8d2c4', 0, 2.5 * sc, 20); cyl(x, y, 1.35 * sc, 2.6, '#f4f3ee', .6, 1.35 * sc, 18); cyl(x, y, 1.4 * sc, .8, '#dfe3e4', 3, 2.2 * sc, 22); cyl(x, y, 2.2 * sc, 1.2, '#ffffff', 3.8, 2.2 * sc, 24); cyl(x, y, 1.9 * sc, .08, '#262b30', 4.98, 1.9 * sc, 24); for (let k = 0; k < 6; k++) { const a = k * 1.047 + x, e = box(x + 1 * sc * Math.cos(a), y + 1 * sc * Math.sin(a), 1.65 * sc, .62 * sc, .1, '#dfe6ea', 5.12); e.rotation.order = 'YXZ'; e.rotation.y = -a; e.rotation.x = .35 } cyl(x, y, .42 * sc, .4, '#c8402f', 5.05, .42 * sc, 12) }
    B = surface(576, 530); cyl(576, 530, 3, 1, '#f3f1ea', 0, 3, 24); cyl(576, 530, 2.5, .3, M('#4fb3d6', { roughness: .1 }), .9, 2.5, 24); cyl(576, 530, .7, 2.8, '#e8f6fb', 1, .25, 10)
    // lower ground floor: steps go down from the SITRC road to a paved court and the glass front of the canteen below
    { const LV = H(576, 552), P2 = (u0, u1, v0, v1) => orient([low(u0, v0), low(u1, v0), low(u1, v1), low(u0, v1)], true), ang = -Math.atan2(.692, .722), put = (u, v, w, d, h, c, h0) => { const [x, y] = low(u, v), e = box(x, y, w, d, h, c, h0); e.rotation.y = ang; return e }; B = LV
      // paving round the opening
      { const ap = P2(-6, 32, -1.8, 22.4), hole = orient(P2(.6, 25.4, 1.9, 15.9), false); slab(ap, [hole], -.5, .72, M('#d9ccb3')); for (const l of [[low(-6, -1.8), low(32, -1.8)], [low(32, -1.8), low(32, 22.4)], [low(32, 22.4), low(-6, 22.4)], [low(-6, 22.4), low(-6, -1.8)]]) strip(l, -.4, .5, .7, ds('#f1e9da'), 40, LV) }
      slab(P2(.4, 25.6, 1.6, 16.2), [], -10.4, .8, M('#cbb796')); for (let k = 0; k < 11; k++) slab(P2(3, 23, 2 + k * .7, 2.7 + k * .7), [], -9.7, 9.7 - .84 * (k + 1), M(k % 2 ? '#f0e8d8' : '#b5a98f'))
      const wl = ds('#e9dfcb'); for (const l of [[low(1, 1.6), low(1, 15.5)], [low(25, 1.6), low(25, 15.5)], [low(1, 15.5), low(25, 15.5)]]) strip(l, -10.4, .3, .8, wl, 40, LV); for (const u of [2, 24]) slab(P2(u - 1, u + 1, 2, 9.8), [], -9.7, 10.2, M('#d8ccb4'))
      // glass front, doors, red band, name
      for (let i = 0; i < 7; i++) put(3.4 + i * 3.2, 14.9, 2.8, .3, 6.2, i === 3 ? M('#39505a', { roughness: .2 }) : M('#8fc2cf', { roughness: .15 }), -9.4); for (let i = 0; i <= 7; i++) put(1.8 + i * 3.2, 14.8, .45, .5, 6.6, '#ffffff', -9.6); put(13, 14.7, 23.4, .6, .8, '#d23a3c', -3); put(13, 14, 23.4, 2.2, .35, '#ffffff', -2.2)
      put(13, 16.8, 21, .6, 3, new THREE.MeshStandardMaterial({ map: canvasTex(1200, 156, (g, w, h) => { g.fillStyle = '#d23a3c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 92px Arial'; g.textAlign = 'center'; g.fillText('CENTRAL CANTEEN', w / 2, 112, w - 50) }, false), roughness: .5 }), 4.2); for (const u of [5, 21]) put(u, 16.9, .6, .6, 7, '#8a8f94', 0)
      // coping and handrail round the opening, tables in the lower court
      for (const l of [[low(1, 1.4), low(1, 16)], [low(25, 1.4), low(25, 16)], [low(.4, 15.9), low(25.6, 15.9)]]) { strip(l, -.3, .7, 2.6, ds('#f5efe1'), 40, LV); strip(l, 2.9, 3.3, .3, ds('#5b656c'), 40, LV); strip(l, 1.8, 2, .2, ds('#5b656c'), 40, LV) } for (const v of [1.6, 6, 10.6, 15.8]) for (const u of [1, 25]) put(u, v, .4, .4, 3.3, '#5b656c', 0); for (const u of [5, 9, 13, 17, 21]) put(u, 15.9, .4, .4, 3.3, '#5b656c', 0)
      for (const u of [6, 20]) { const [x, y] = low(u, 12); cyl(x, y, 1.3, .3, '#fffaf0', -7.6, 1.3, 14); cyl(x, y, .2, 2, '#8a6a48', -9.6, .2, 6) } }
    B = null
    // creeper and small trees at the court edges, avenue of flame trees along the ring road, wide shade trees
    inst(T2, leafM, [[581.5, 500, 1.25], [584, 505, 1], [590, 522, .7], [586, 517, .6]], () => ['#4f7f38', '#5d8c3e'][rnd() * 2 | 0])
    const fl = []; along([[561, 440], [563, 520]], 9, 0, (x, y) => fl.push([x, y, .9])); inst(T1, leafM, fl, () => ['#6c8a3f', '#7a9444', '#5f8038', '#c8743a'][rnd() * 4 | 0])
    inst(T1, leafM, [[656, 566, 1.7], [659, 584, 1.6], [646, 562, 1.4], [736, 549, .8], [664, 509, .8]], () => ['#33602f', '#3a6a34', '#2e5729'][rnd() * 3 | 0])
    // Central Canteen parking: cars in marked bays, a blue parking sign at the entrance
    for (const [x0, n, y] of [[678, 8, 507.5], [666, 14, 526.5], [664, 17, 545.5]]) for (let i = 0; i < n; i++) if (rnd() < .82) car(x0 + 2.05 + i * 4.1, y, Math.PI / 2 + (rnd() < .3 ? Math.PI : 0))
    { const [x, y] = [657, 535]; B = H(x, y); cyl(x, y, .5, 9, '#6d7278', 0, .5, 8); const e = box(x, y, 6.4, .6, 6.4, new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#1f5fae'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 12; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#fff'; g.font = '800 190px Arial'; g.textAlign = 'center'; g.fillText('P', w / 2, 196) }, false), roughness: .5 }), 8.4); e.rotation.y = FACE; B = null } }
}

// ---------- light accumulation renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
document.body.append(renderer.domElement)
const amb = new THREE.HemisphereLight('#dcebff', '#a8b07a', .55); scene.add(amb)
const sun = new THREE.DirectionalLight('#fff', 1); sun.castShadow = true; scene.add(sun, sun.target); Object.assign(sun.shadow.camera, { left: -1000, right: 1000, top: 1000, bottom: -1000, near: 10, far: 4200 }); sun.shadow.normalBias = .5; sun.shadow.bias = -.0004
const center = V3(560, 0, 640)
window.gpu = (() => { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) + ' max ' + gl.getParameter(gl.MAX_TEXTURE_SIZE) })()
// countryside trees come last, so the campus keeps every tree where it was
inst(T1, leafM, farTrees.filter((_, i) => i % 3), pick); inst(T2, leafM, farTrees.filter((_, i) => !(i % 3)), pick); inst(trunkG, M('#7a5a3c'), farTrees)
window.renderMap = ({ az = 30, el = 50, W: FW = 1200, H: FH = 1200, rx = 0, ry = 0, rw = FW, rh = FH, N = 24, shadow = 4096, target = [600, 640], span = 1500, fov = 16, sunAz = 245, sunEl = 44 }) => {
  const W = rw, H = rh // one part of the full picture
  if (renderer.getContext().isContextLost()) throw new Error('graphics context lost')
  sun.shadow.mapSize.set(shadow, shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null }
  const cam = new THREE.PerspectiveCamera(fov, FW / FH, Math.min(200, span * .5), Math.max(12000, span * 20)); const A = az * Math.PI / 180, E = el * Math.PI / 180; const D = span / 2 / Math.tan(fov * Math.PI / 360)
  const T = V3(target[0], 0, target[1]); cam.position.set(T.x - D * Math.sin(A) * Math.cos(E), D * Math.sin(E), T.z + D * Math.cos(A) * Math.cos(E)); cam.lookAt(T); cam.updateMatrixWorld(); cam.updateProjectionMatrix()
  const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).toArray()
  const o = { type: THREE.HalfFloatType, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }
  const rt = new THREE.WebGLRenderTarget(W, H, o), ac = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: false })
  const q = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const pass = (fs, u, blend) => new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: fs, depthTest: false, depthWrite: false, ...(blend ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true } : {}) }))
  const ad = new THREE.Scene(); ad.add(pass('uniform sampler2D t;uniform float k;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(t,v).rgb*k,1.);}', { t: { value: rt.texture }, k: { value: 1 / N } }, true))
  renderer.setClearColor('#dfeef0', 1); renderer.setRenderTarget(ac); renderer.setClearColor(0, 0); renderer.clear(); renderer.setClearColor('#dfeef0', 1)
  const hal = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = i / b | 0 } return r }
  const nSun = Math.round(N * .5)
  for (let i = 0; i < N; i++) {
    let a, e; const isSun = i < nSun
    if (isSun) { a = sunAz + (hal(i + 1, 2) - .5) * 5; e = sunEl + (hal(i + 1, 3) - .5) * 5; sun.color.set('#fff0d2'); sun.intensity = 3.5 * N / nSun }
    else { const j = i - nSun + 1; a = 360 * hal(j, 2); e = Math.asin(Math.sqrt(.06 + .94 * hal(j, 3))) * 180 / Math.PI; sun.color.set('#cfe2ff'); sun.intensity = 1.75 * N / (N - nSun) }
    const r = a * Math.PI / 180, s = e * Math.PI / 180; sun.target.position.copy(center); sun.position.set(center.x + 2000 * Math.sin(r) * Math.cos(s), 2000 * Math.sin(s), center.z - 2000 * Math.cos(r) * Math.cos(s))
    cam.setViewOffset(FW, FH, rx + hal(i + 1, 2) - .5, ry + hal(i + 1, 3) - .5, W, H); renderer.setRenderTarget(rt); renderer.autoClear = true; renderer.render(scene, cam)
    renderer.autoClear = false; renderer.setRenderTarget(ac); renderer.render(ad, q)
  }
  { const gl = renderer.getContext(); if (gl.isContextLost() || gl.getError() === gl.OUT_OF_MEMORY) throw new Error('graphics memory ran out') }
  renderer.autoClear = true
  const out = new THREE.Scene(); out.add(pass('uniform sampler2D t;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb*.66;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.0);gl_FragColor=vec4(c,1.);}', { t: { value: ac.texture } }))
  const TS = 1024, tiles = []; const ot = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false }); renderer.setRenderTarget(ot); renderer.render(out, q)
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')
  for (let y = 0; y < H; y += TS) { const h = Math.min(TS, H - y), b = new Uint8Array(W * h * 4); renderer.readRenderTargetPixels(ot, 0, H - y - h, W, h, b); const d = g.createImageData(W, h); for (let r = 0; r < h; r++) d.data.set(b.subarray((h - 1 - r) * W * 4, (h - r) * W * 4), r * W * 4); g.putImageData(d, 0, y) }
  renderer.setRenderTarget(null); rt.dispose(); ac.dispose(); ot.dispose(); window.out = cv; return { vp, W: FW, H: FH, trees: spots.length }
}
// what stands in front of the golf cart's road: 255 where something hides the cart (render-cart.mjs). road: [x, y, distance from the camera] on the picture
window.hideMap = ({ az, el, W: FW, H: FH, rx, ry, size, target, span, fov, road }) => {
  const R = 60, near = road.filter(p => p[0] > rx - R && p[0] < rx + size + R && p[1] > ry - R && p[1] < ry + size + R); if (!near.length) return null
  const n = Math.min(200, span * .5), f = Math.max(12000, span * 20), cam = new THREE.PerspectiveCamera(fov, FW / FH, n, f), A = az * Math.PI / 180, E = el * Math.PI / 180, D = span / 2 / Math.tan(fov * Math.PI / 360), T = V3(target[0], 0, target[1])
  cam.position.set(T.x - D * Math.sin(A) * Math.cos(E), D * Math.sin(E), T.z + D * Math.cos(A) * Math.cos(E)); cam.lookAt(T); cam.setViewOffset(FW, FH, rx, ry, size, size); cam.updateMatrixWorld()
  const rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: new THREE.DepthTexture(size, size, THREE.FloatType) }), ft = new THREE.WebGLRenderTarget(size, size, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  renderer.setRenderTarget(rt); renderer.render(scene, cam)
  const q = new THREE.Scene(); q.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: rt.depthTexture } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(t,v).r,0.,0.,1.);}', depthTest: false, depthWrite: false })))
  renderer.setRenderTarget(ft); renderer.render(q, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); const d = new Float32Array(size * size * 4); renderer.readRenderTargetPixels(ft, 0, 0, size, size, d); renderer.setRenderTarget(null); rt.dispose(); ft.dispose()
  const best = new Float32Array(size * size).fill(R * R), want = new Float32Array(size * size), unit = FH / span
  for (const [px, py, w] of near) { const cx = px - rx, cy = py - ry; for (let y = Math.max(0, Math.ceil(cy - 10 - R)); y < Math.min(size, cy - 10 + R); y++) for (let x = Math.max(0, Math.ceil(cx - R)); x < Math.min(size, cx + R); x++) { const e = (x - cx) ** 2 + (y - cy + 10) ** 2, i = y * size + x; if (e < best[i]) { best[i] = e; want[i] = w - Math.max(0, y - cy) / unit / Math.tan(E) } } }
  const out = new Uint8Array(size * size); let any = 0
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = y * size + x; if (!want[i]) continue; const z = d[((size - 1 - y) * size + x) * 4]; if (n * f / (f - z * (f - n)) < want[i] - 6) { out[i] = 255; any++ } }
  if (!any) return null; let s = ''; for (let i = 0; i < out.length; i += 32768) s += String.fromCharCode(...out.subarray(i, i + 32768)); return btoa(s)
}
window.grab = async (y0, h) => { const c = document.createElement('canvas'); c.width = out.width; c.height = h; c.getContext('2d').drawImage(out, 0, -y0); const b = await new Promise(r => c.toBlob(r, 'image/png')); const a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s) }
window.ready = true
