import { roads, paths, trunk, fields, water, woods, arc, sector, sites, pit, foodCourts, statues, turf, O, oT, elephantPark, dry, convo, yT, curve, berry, canteenPark, lowerCourt, low } from './geometry.js'
import { H } from './terrain.js'
// Paints the ground texture. World rect: X0..X0+S on both axes.
export const X0 = -420, Y0 = -420, S = 2200, RES = 8192
const k = RES / S
let seed = 7
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
export function paintGround() {
  const c = document.createElement('canvas'); c.width = c.height = RES
  const g = c.getContext('2d', { willReadFrequently: false })
  g.scale(k, k); g.translate(-X0, -Y0)
  const poly = p => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath() }
  const line = p => { g.beginPath(); curve(p).forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)) }
  const fill = (p, col) => { poly(p); g.fillStyle = col; g.fill() }
  const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h) }
  g.lineJoin = g.lineCap = 'round'
  rect(X0, Y0, S, S, '#84a45a')
  const blot = (n, r0, r1, cols, a) => { for (let i = 0; i < n; i++) { const x = X0 + rnd() * S, y = Y0 + rnd() * S, r = r0 + rnd() * (r1 - r0); const gr = g.createRadialGradient(x, y, 0, x, y, r); const col = cols[rnd() * cols.length | 0]; gr.addColorStop(0, col + a); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r) } }
  blot(500, 30, 130, ['#97ad62', '#719a4e', '#a6ad6c', '#6b9450', '#b8ab74'], '77')
  blot(5000, 4, 18, ['#99b265', '#638f49', '#a9b270', '#5b8847'], '66')
  // dry open land in the east and near the buses
  for (const p of [[[1040, 580], [1400, 560], [1500, 900], [1130, 890], [1035, 760]], [[30, 560], [190, 540], [205, 700], [190, 790], [20, 790]], [[660, 735], [765, 735], [765, 850], [658, 850]]]) { g.save(); g.filter = 'blur(12px)'; fill(p, '#c0a672'); g.restore() }
  // farm fields with crop rows
  for (const [p, col, ang] of fields) {
    fill(p, col); g.save(); poly(p); g.clip(); const xs = p.map(q => q[0]), ys = p.map(q => q[1]); const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, R = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys))
    g.translate(cx, cy); g.rotate(ang * Math.PI / 180)
    for (let y = -R; y < R; y += 3.6) { g.fillStyle = 'rgba(40,60,10,.17)'; g.fillRect(-R, y, 2 * R, 1.5); g.fillStyle = 'rgba(255,255,200,.10)'; g.fillRect(-R, y + 1.8, 2 * R, .9) }
    g.restore(); poly(p); g.strokeStyle = 'rgba(120,95,50,.55)'; g.lineWidth = 1.6; g.stroke()
  }
  // darker floor below the woods
  for (const [p] of woods) { g.save(); g.filter = 'blur(10px)'; g.globalAlpha = .55; fill(p, '#4c8038'); g.restore() }
  // lawns
  for (const p of [[[820, 268], [900, 316], [884, 318], [830, 320]], [[868, 325], [915, 330], [900, 366], [874, 358]], [[475, 408], [505, 404], [525, 425], [534, 450], [538, 510], [522, 512], [520, 440], [470, 425]], [[655, 372], [700, 380], [700, 392], [655, 390]]]) fill(p, '#86c653')
  const pave = (p, a, b, st = 3) => { fill(p, a); g.save(); poly(p); g.clip(); g.strokeStyle = b; g.lineWidth = .35; const xs = p.map(q => q[0]), ys = p.map(q => q[1]); g.beginPath(); for (let x = Math.min(...xs); x < Math.max(...xs); x += st) { g.moveTo(x, Math.min(...ys)); g.lineTo(x, Math.max(...ys)) } for (let y = Math.min(...ys); y < Math.max(...ys); y += st) { g.moveTo(Math.min(...xs), y); g.lineTo(Math.max(...xs), y) } g.stroke(); g.restore() }
  // University Gate plaza and forecourts
  // tree-shaded parking west of the gate: red paver aisles
  pave([[586, 92], [612, 76], [692, 51], [700, 98], [640, 116], [612, 128], [586, 138]], '#cdbd96', '#b8a67c', 4)
  for (const [x, y] of [[592, 88], [616, 80], [638, 73], [660, 66], [682, 59]]) fill([[x, y], [x + 7, y - 2], [x + 15, y + 38], [x + 7, y + 41]], '#d29a7c')
  // entrance court: apron, name wall court with planted strips and a red walk
  pave([[698, 44], [736, 26], [739, 44], [729, 59], [707, 67]], '#e3cfae', '#c9b48f', 4); g.strokeStyle = '#cf8f72'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(702, 52); g.lineTo(737, 42); g.moveTo(711, 40); g.lineTo(714, 64); g.stroke()
  pave([[706, 72], [728, 65], [739, 52], [743, 98], [706, 98]], '#ead9ba', '#cbb792', 4)
  for (const y of [80, 87, 94]) { rect(707, y, 10, 2, '#6fae45'); rect(727, y, 13, 2, '#6fae45') } fill([[715, 71], [721, 69], [729, 98], [722, 98]], '#cf8f72')
  // forecourt of S Building and its two-wheeler strip
  pave([[637, 150], [652, 145], [700, 121], [738, 117], [738, 130], [700, 137], [674, 151], [656, 168], [643, 166]], '#b9b3a6', '#a19a8b', 4)
  pave([[622, 145], [645, 131], [700, 113], [728, 111], [700, 119], [652, 142], [632, 148]], '#d9a184', '#b97f64', 3)
  pave([[621, 152], [637, 150], [641, 166], [631, 188], [621, 188]], '#d9a184', '#b97f64', 3)
  pave([[764, 131], [775, 129], [776, 120], [791, 121], [783, 151], [777, 174], [770, 168]], '#d9a184', '#b97f64')
  // drop-off, tiled court and the brick walk between S and O Buildings
  pave([[795, 262], [814, 254], [826, 262], [820, 285], [797, 285]], '#c9c2b4', '#b1a998', 4)
  pave([[803, 285], [820, 285], [828, 300], [829, 323], [808, 326]], '#dcc09c', '#c0a27c', 4)
  fill([[774, 274], [795, 283], [803, 288], [807, 324], [778, 332]], '#6da843')
  pave([[760, 240], [772, 242], [778, 330], [782, 346], [777, 392], [766, 392], [768, 346], [764, 300]], '#cfa184', '#b07f64', 3)
  for (const [x, y, w, h] of [[772, 262, 9, 8], [785, 262, 9, 8], [779, 246, 10, 10]]) rect(x, y, w, h, '#6da843')
  pave([[619, 190], [631, 190], [627, 250], [636, 284], [656, 312], [662, 340], [656, 352], [640, 312], [620, 270]], '#ddd3c0', '#c2b69e', 4)
  // Clock tower court: round, sandstone paving in large squares
  { const tan = '#d9bd98', ln = '#bf9f78'; pave([...arc(735, 217, 41, 62, 272, 60), [741, 178], [750, 200], [764, 226], [766, 256]], tan, ln, 3); g.strokeStyle = '#f0e2c8'; g.lineWidth = 1.3; for (const x of [718, 732, 746]) { g.beginPath(); g.moveTo(x, 184); g.lineTo(x + 3, 254); g.stroke() } for (const y of [200, 226, 244]) { g.beginPath(); g.moveTo(704, y); g.lineTo(762, y); g.stroke() } }
  fill([[709, 200], [717, 199], [719, 234], [710, 235]], '#7fb850'); fill([[726, 211], [745, 210], [745, 218], [737, 218], [737, 223], [726, 223]], '#7fb850')
  // bare play field and fenced turf court west of the road
  g.save(); g.filter = 'blur(3px)'; fill([[598, 264], [613, 276], [640, 326], [639, 341], [600, 354]], '#b98c66'); g.restore()
  fill(turf, '#35b56a'); poly(turf); g.strokeStyle = '#fff'; g.lineWidth = .7; g.stroke(); g.beginPath(); g.moveTo(619.5, 350.5); g.lineTo(621, 367); g.stroke()
  // lower court, grand steps and stage surrounds on the west side
  pave([[618, 268], [628, 262], [646, 296], [668, 322], [662, 334], [652, 338]], '#d3cab8', '#b8ad98', 3)
  pave([[651, 350], [670, 348], [674, 376], [671, 420], [656, 414], [652, 386]], '#b9b1a2', '#a1988a', 3)
  fill([[655, 320], [664, 322], [664, 342], [655, 338]], '#a89f62')
  pave([[688, 424], [712, 421], [716, 440], [690, 441]], '#cf9478', '#b0745a', 3)
  // Y Building court, SP and SIEM commons: paving, garden beds and lawns, from the current satellite view
  { const Q = l => l.map(yT), PV = '#d3cabb', PL = '#b5aa98', bed = (l, c = '#7da548') => fill(Q(l), c), box4 = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
    pave(Q([[340, 330], [545, 330], [580, 376], [570, 590], [545, 625], [482, 628], [482, 560], [500, 400], [340, 400]]), PV, PL, 3); pave(Q([[318, 160], [735, 165], [735, 186], [620, 200], [600, 236], [395, 222], [318, 222]]), '#c9bda8', '#aa9d88', 4)
    for (const b of [box4(355, 366, 420, 380), box4(445, 366, 505, 380), box4(383, 396, 500, 424), box4(462, 430, 482, 690), box4(500, 488, 522, 540), box4(500, 555, 520, 606), box4(310, 240, 330, 350)]) bed(b, '#6f9f42')
    bed(box4(676, 338, 736, 620), '#a08157'); for (let y = 346; y < 616; y += 15) for (const x of [680, 709]) bed(box4(x, y, x + 24, y + 9), ['#6f9a45', '#8aa552', '#5f8c3c'][(y / 15 | 0) % 3])
    for (let i = 0; i < 6; i++) bed(box4(645 + i * 15, 308, 654 + i * 15, 330), '#e6ddcb')
    // lemon orchard with white mulch rows, scrub to the south
    bed([[112, 466], [246, 466], [318, 520], [318, 700], [96, 706]], '#a98a5c'); for (let i = 0; i < 10; i++) bed(box4(112 + i * 13.5, 474, 116 + i * 13.5, 696), '#e4dfd2')
    bed([[480, 640], [650, 640], [650, 900], [480, 900]], '#b08f62')
    pave(Q([[868, 236], [1326, 236], [1334, 470], [1330, 655], [1275, 690], [1120, 702], [916, 696], [862, 640]]), PV, PL, 3)
    for (const b of [[[1095, 398], [1240, 392], [1235, 452], [1200, 456], [1100, 452]], [[1002, 520], [1090, 460], [1104, 520], [1112, 590], [1012, 650]], [[1168, 358], [1282, 356], [1310, 320], [1312, 380], [1240, 420], [1170, 392]], [[868, 440], [898, 440], [896, 640], [866, 624]], box4(930, 660, 1006, 690), box4(1040, 660, 1070, 690), box4(1255, 440, 1320, 484), [[1230, 560], [1310, 545], [1316, 600], [1290, 640], [1240, 600]], box4(1290, 250, 1320, 300), box4(1090, 240, 1126, 288)]) bed(b, '#7ca347')
    bed(box4(1125, 632, 1256, 690), '#a77f58'); for (let i = 0; i < 4; i++) bed(box4(1130, 637 + i * 13, 1250, 643 + i * 13), '#6f9a45')
    bed([[1040, 60], [1240, 60], [1286, 130], [1288, 200], [1200, 210], [1010, 206], [985, 196], [1020, 130]], '#7ea64a'); pave(Q([[1135, 185], [1170, 185], [1170, 236], [1135, 236]]), PV, PL, 3); pave(Q([[1142, 50], [1172, 50], [1172, 82], [1142, 82]]), PV, PL, 3)
    pave(Q([[1481, 280], [1512, 280], [1512, 700], [1475, 760]]), '#cfc6b4', '#b0a48f', 4); pave(Q([[912, 830], [1130, 838], [1330, 846], [1400, 830], [1420, 850], [1320, 862], [912, 862]]), '#cbbfa9', '#ab9f89', 4) }
  // SIPS forecourt
  pave([[545, 826], [582, 826], [582, 850], [545, 850]], '#d9cfbb', '#bdb19b', 3)
  // Convocation Ground: rolled earth, palms and a wall on the west, scrub on the bank to the east
  g.save(); g.filter = 'blur(4px)'; fill([[222, 536], [262, 545], [300, 575], [345, 640], [372, 690], [404, 738], [380, 758], [240, 762], [230, 690], [222, 620]], '#a98a5e'); g.filter = 'blur(2px)'; fill(convo, '#cdb088'); g.restore()
  g.save(); poly(convo); g.clip(); for (let i = 0; i < 900; i++) { g.fillStyle = ['rgba(236,214,176,.25)', 'rgba(150,116,76,.14)', 'rgba(172,164,140,.16)'][i % 3]; g.beginPath(); g.ellipse(250 + rnd() * 140, 550 + rnd() * 210, 1 + rnd() * 8, .7 + rnd() * 2.5, .2, 0, 7); g.fill() } g.strokeStyle = 'rgba(120,92,58,.13)'; g.lineWidth = 1.2; for (let y = 640; y < 752; y += 5) { g.beginPath(); g.moveTo(255, y); g.lineTo(390, y + 14); g.stroke() } g.restore()
  // paved bus bay off the west road
  pave([[148, 667], [178, 671], [197, 699], [226, 700], [227, 709], [148, 710]], '#b8aea0', '#a0968a', 6)
  // parking lots
  const park = (p, a, bays) => { fill(p, a); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .5; for (const [x0, y0, dx, dy, bx, by, n] of bays) for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(x0 + dx * i, y0 + dy * i); g.lineTo(x0 + dx * i + bx, y0 + dy * i + by); g.stroke() } }
  park([[238, 252], [290, 240], [306, 318], [262, 340], [246, 335]], '#bfa27a', []); pave([[232, 250], [240, 240], [300, 222], [304, 234], [284, 242], [244, 252]], '#d8c3ae', '#b89f88', 3)
  park([[350, 454], [398, 401], [424, 426], [382, 478], [352, 470]], '#a89f93', [[391, 404, -3.2, 3.7, 6, 5, 12], [408, 420, -3.2, 3.7, -6, -5, 12]])
  park([[884, 316], [890, 306], [920, 322], [908, 336]], '#a5a29a', [])
  park([[756, 392], [772, 392], [776, 442], [760, 442]], '#d3a58c', [])
  park([[790, 893], [818, 893], [812, 950], [792, 952]], '#cfc8b8', [])
  park([[172, 1012], [192, 1012], [186, 1085], [176, 1085]], '#cf9f86', [])
  fill([[60, 575], [180, 560], [200, 700], [70, 700]], '#c9b488')
  // SITRC amphitheatre lawn: open on the north-east, where the ring road and trees are
  // canteen garden: grass, red soil by the court, and the walled yard to the east
  g.save(); g.filter = 'blur(2px)'; fill([[566, 500], [580, 508], [590, 526], [612, 526], [632, 518], [640, 528], [612, 546], [584, 546], [566, 524]], '#7f9d47'); fill([[606, 524], [620, 512], [636, 518], [630, 530], [612, 534]], '#a9683f'); g.restore()
  // Central Canteen parking: the whole area inside the curved road
  fill(canteenPark, '#a9a59d'); poly(canteenPark); g.strokeStyle = '#d9d3c6'; g.lineWidth = 1.6; g.stroke(); g.save(); poly(canteenPark); g.clip(); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.06)' : 'rgba(60,60,60,.06)'; g.beginPath(); g.arc(630 + rnd() * 112, 498 + rnd() * 100, 1 + rnd() * 6, 0, 7); g.fill() }
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = .55; for (const [x0, x1, y] of [[678, 712, 507.5], [666, 724, 526.5], [664, 734, 545.5]]) { for (let x = x0; x <= x1; x += 4.1) { g.beginPath(); g.moveTo(x, y - 3.6); g.lineTo(x, y + 3.6); g.stroke() } g.beginPath(); g.moveTo(x0, y + (y > 540 ? 3.6 : -3.6)); g.lineTo(x1, y + (y > 540 ? 3.6 : -3.6)); g.stroke() } g.restore()
  { g.save(); g.filter = 'blur(3px)'; fill([[448, 536], [530, 536], [566, 548], [604, 584], [602, 606], [580, 634], [530, 645], [480, 632], [452, 596]], '#a98a62'); g.filter = 'blur(6px)'; fill([[540, 560], [566, 552], [596, 582], [580, 600], [556, 596]], '#86a04c'); fill([[452, 540], [500, 538], [470, 560]], '#8a9a52'); g.restore()
    fill(sector(529, 562, 74, 88, 40, 200, 40), '#8f897e'); fill([[412, 516], [526, 520], [526, 537], [438, 537], [438, 580], [412, 580]], '#a59d8f'); fill([[411, 480], [518, 482], [518, 493], [411, 491]], '#6f7d45') }
  { g.save(); g.filter = 'blur(4px)'; fill([[280, 400], [345, 372], [380, 350], [440, 350], [477, 380], [452, 398], [402, 400], [350, 446], [340, 470], [318, 470], [290, 442]], '#8a7a4c'); g.filter = 'blur(6px)'; fill([[296, 412], [320, 400], [336, 440], [316, 460]], '#a5794c'); fill([[380, 366], [440, 358], [456, 384], [410, 392]], '#6f7f40'); g.restore() }
  // front lawn, arrival court with grass fingers, flower beds
  fill([[472, 422], [486, 412], [500, 404], [506, 406], [518, 430], [529, 458], [535, 490], [537, 522], [519, 522], [520, 441], [503, 438], [482, 443], [474, 440]], '#78a845')
  fill([[424, 458], [440, 442], [447, 452], [446, 464], [432, 482], [410, 486], [402, 490]], '#8a9a50'); fill([[424, 466], [438, 456], [440, 462], [428, 472]], '#b07a50')
  pave([[424, 428], [456, 398], [469, 419], [441, 440]], '#d5c3ae', '#bfaa93', 5)
  for (let i = 0; i < 5; i++) { const x = 429 + i * 6, y = 424 - i * 5.4; fill([[x - 3, y - 1], [x + 2, y - 6], [x + 5, y + 5]], '#8fb04c') }
  extras()
  // roads
  const cols = { a: ['#d8d3c6', '#8d8f92'], c: ['#e9e1d3', '#cfc0b3'], d: ['#b99f70', '#ccb586'] }
  line(trunk); g.strokeStyle = '#cfc6af'; g.lineWidth = 34; g.stroke(); line(trunk); g.strokeStyle = '#8f9092'; g.lineWidth = 29; g.stroke()
  g.setLineDash([9, 9]); for (const o of [-7.2, 7.2]) { line(trunk.map(([x, y]) => [x + o * .32, y + o * .95])); g.strokeStyle = '#fff'; g.lineWidth = .9; g.stroke() } g.setLineDash([]); line(trunk); g.strokeStyle = '#d9d2be'; g.lineWidth = 3; g.stroke(); line(trunk); g.strokeStyle = '#6f9a45'; g.lineWidth = 1.7; g.stroke()
  for (const pass of [0, 1]) for (const p of paths) { line(p); g.strokeStyle = pass ? '#eadfca' : '#bfb193'; g.lineWidth = pass ? 3 : 4; g.stroke() }
  const byType = [...roads].sort((a, b) => 'dca'.indexOf(a[2]) - 'dca'.indexOf(b[2]))
  for (const pass of [0, 1]) for (const [p, w, t] of byType) { line(p); g.strokeStyle = cols[t][pass]; g.lineWidth = pass ? w : w + (t === 'd' ? 0 : 3.4); g.stroke() }
  g.setLineDash([4, 5]); for (const [p, w, t] of roads) if (t !== 'd' && w > 8) { line(p); g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = .55; g.stroke() } g.setLineDash([])
  for (const [p, w, t] of roads) for (const e of [p[0], p[p.length - 1]]) for (const [q, w2, t2] of roads) if (q !== p && t !== 'd' && nearLine(curve(q), e) < 3) { g.beginPath(); g.arc(e[0], e[1], Math.min(w, w2) * .45, 0, 7); g.fillStyle = cols[t === 'a' || t2 === 'a' ? 'a' : 'c'][1]; g.fill() }
  g.beginPath(); g.moveTo(966.5, 371.5); g.lineTo(976.5, 369.5); g.strokeStyle = '#f3ead6'; g.lineWidth = 1.5; g.stroke() // speed breaker by the stationery courtyard
  // zebra crossings
  for (const [x, y, a] of [[225, 809, 0], [245, 830.5, 90], [219, 847, 0], [201, 827.5, 90], [648, 758, 0], [752, 114, 4], [505, 868, 90]]) { g.save(); g.translate(x, y); g.rotate(a * Math.PI / 180); for (let i = -5; i <= 5; i += 2.1) rectIn(i, -3, 1.2, 6) ; g.restore() }
  function rectIn(x, y, w, h) { g.fillStyle = '#fff'; g.fillRect(x, y, w, h) }
  // Elephant roundabout
  // Y-Building Chowk: one wide concrete crossing with rounded corners and the faint red joint lines
  { const cc = '#a7a49e'; g.fillStyle = cc; g.beginPath(); g.moveTo(218, 806); g.quadraticCurveTo(217, 821, 198, 821.5); g.lineTo(198, 833); g.quadraticCurveTo(212, 834, 213, 850); g.lineTo(225, 850); g.quadraticCurveTo(227, 837, 248, 837.5); g.lineTo(248, 826); g.quadraticCurveTo(231, 825, 231, 806); g.closePath(); g.fill(); g.strokeStyle = 'rgba(176,96,74,.5)'; g.lineWidth = .7; for (const [a, b, c, d] of [[223, 806, 221, 850], [198, 827.4, 248, 831.4]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke() }
    // steps from the road up to Y Building
    for (let i = 0; i < 7; i++) rect(154.5, 833 + i * 2.6, 9, 1.5, i % 2 ? '#d9cfbc' : '#b9ab94') }
  // fountain roundabout: ringed paving
  g.beginPath(); g.arc(337, 358, 12.5, 0, 7); g.fillStyle = '#8d8f92'; g.fill(); for (const [r, c] of [[7.6, '#cfc7b8'], [7, '#a9a297'], [5.8, '#cfc7b8'], [5.2, '#b5aea2']]) { g.beginPath(); g.arc(337, 358, r, 0, 7); g.fillStyle = c; g.fill() }
  // Elephant roundabout, joined to the road, and its parking
  fill([[624, 692], [640, 680], [652, 676], [654, 724], [640, 722], [626, 716]], '#8d8f92'); g.beginPath(); g.arc(634, 701, 17, 0, 7); g.fillStyle = '#8d8f92'; g.fill(); g.beginPath(); g.arc(634, 701, 10.6, 0, 7); g.fillStyle = '#e6dfd0'; g.fill(); g.beginPath(); g.arc(634, 701, 9.6, 0, 7); g.fillStyle = '#6fb544'; g.fill()
  for (const p of elephantPark) pave(p, '#cf8f72', '#b3745a', 2.4)
  pave([[583, 681], [592, 677], [604, 690], [600, 702], [589, 696]], '#cbc4b6', '#a59d8e', 4)
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = .5; for (const [x, y, n] of [[592.5, 712.6, 7], [602, 723.4, 6]]) for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(x + i * 3.1, y - i * 1.75); g.lineTo(x + i * 3.1 + 3.4, y - i * 1.75 + 5.8); g.stroke() } for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(584 + i * 3.1, 731); g.lineTo(584.6 + i * 3.1, 737.6); g.stroke() }
  // Football ground
  fill([[648, 890], [776, 888], [780, 1034], [646, 1038]], '#c4a677'); g.save(); poly([[648, 890], [776, 888], [780, 1034], [646, 1038]]); g.clip(); for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#cfae7c' : '#c8a673'; g.fillRect(640, 888 + i * 15, 150, 15) } g.restore()
  g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(668, 903, 86, 122); g.beginPath(); g.moveTo(668, 964); g.lineTo(754, 964); g.stroke(); g.beginPath(); g.arc(711, 964, 13, 0, 7); g.stroke(); g.strokeRect(690, 903, 42, 18); g.strokeRect(690, 1007, 42, 18)
  // Cricket ground
  g.beginPath(); g.ellipse(894, 1005, 97, 101, 0, 0, 7); g.fillStyle = '#c4a873'; g.fill()
  g.save(); g.beginPath(); g.ellipse(894, 1005, 90, 94, 0, 0, 7); g.clip(); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#6fb94a' : '#62ac41'; g.fillRect(800 + i * 12, 900, 12, 210) } g.restore()
  g.beginPath(); g.ellipse(894, 1005, 84, 88, 0, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 1.1; g.stroke()
  g.save(); g.translate(888, 1008); g.rotate(.08); rect(-5, -19, 10, 38, '#d6c08c'); g.strokeStyle = '#fff'; g.lineWidth = .5; g.strokeRect(-3, -15, 6, 30); g.restore()
  // Sports complex courts
  rect(1032, 758, 76, 16, '#cdc6b6'); rect(1032, 776, 74, 50, '#3f7f68'); rect(1040, 784, 16, 34, '#3557c9'); rect(1062, 784, 16, 34, '#3557c9'); rect(1084, 784, 17, 34, '#d6cbb0')
  rect(1032, 832, 74, 42, '#e0dac9'); rect(1036, 834, 19, 38, '#3557c9'); rect(1060, 834, 19, 38, '#3557c9'); rect(1083, 834, 21, 38, '#55b13e')
  g.strokeStyle = '#fff'; g.lineWidth = .6; for (const x of [1040, 1062]) { g.strokeRect(x + 2, 787, 12, 28); g.beginPath(); g.moveTo(x + 2, 801); g.lineTo(x + 14, 801); g.stroke() }
  for (const x of [1036, 1060]) { for (const y of [837, 853, 869]) { g.fillStyle = '#f5c344'; g.beginPath(); g.arc(x + 9.5, y, 3.4, 0, 7); g.fill() } g.strokeRect(x + 2, 836, 15, 34) }
  marks()
  // lake banks
  for (const w of water) if (w.dry) { fill(w.pts, '#aaa59b'); poly(w.pts); g.strokeStyle = '#d8cdb6'; g.lineWidth = 2.4; g.stroke(); g.save(); g.filter = 'blur(3px)'; fill([[590, 1092], [606, 1092], [608, 1110], [592, 1110]], '#4c4d44'); g.restore() } else { poly(w.pts); g.strokeStyle = '#c3ad7c'; g.lineWidth = 9; g.stroke(); g.fillStyle = '#5d8a62'; g.fill() }
  fill([[244, 1185], [366, 1138], [374, 1150], [262, 1198]], '#bfae8c')
  // steep ground shows soil and rock
  { const q = 4; for (let y = 120; y < 1300; y += q) for (let x = -40; x < 1240; x += q) { const sl = Math.hypot(H(x + 5, y) - H(x - 5, y), H(x, y + 5) - H(x, y - 5)) / 10; if (sl < .22 || onRoad(x, y) || (x > 664 && x < 1030 && y > 440 && y < 716) || (x > 885 && x < 1045 && y > 312 && y < 450) || (x > 325 && x < 770 && y > 330 && (y < 610 || x > 480 && y < 775))) continue; const a = Math.min(.5, (sl - .22) * 1.1) * (.35 + rnd() * .8); g.fillStyle = `rgba(${rnd() > .4 ? '164,126,78' : '122,104,72'},${a})`; g.beginPath(); g.ellipse(x + rnd() * 4, y + rnd() * 4, 2.5 + rnd() * 3.5, 1.6 + rnd() * 2, rnd() * 3, 0, 7); g.fill() } }
  // fine grain
  const n = document.createElement('canvas'); n.width = n.height = 512; const ng = n.getContext('2d'); const d = ng.createImageData(512, 512); for (let i = 0; i < d.data.length; i += 4) { const v = rnd() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 20 } ng.putImageData(d, 0, 0)
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'overlay'; g.fillStyle = g.createPattern(n, 'repeat'); g.fillRect(0, 0, RES, RES)
  return c
  function onRoad(x, y) { return near.some(([a, b, r]) => Math.abs(a - x) < r && Math.abs(b - y) < r) }
  function extras() {
    // lawns and the direct walk between O Building and S Building
    const lawn = (p, a = '#7cc04c', b = '#6fb242') => { fill(p, a); g.save(); poly(p); g.clip(); const xs = p.map(q => q[0]), ys = p.map(q => q[1]); g.translate(Math.min(...xs), Math.min(...ys)); g.rotate(.55); for (let i = -40; i < 60; i += 2) { g.fillStyle = b; g.fillRect(-200, i * 5, 500, 5) } g.restore() }
    lawn([[830, 264], [896, 306], [884, 314], [868, 318], [832, 322], [823, 300]]); lawn([[868, 326], [886, 322], [908, 338], [900, 362], [882, 362], [872, 346]])
    pave([[760, 318], [776, 322], [800, 326], [820, 322], [836, 324], [840, 336], [822, 338], [800, 343], [774, 341], [760, 335]], '#e9ddc8', '#c4b495', 3)
    for (const [x, y] of [[778, 344], [790, 347], [802, 348], [782, 318], [796, 320]]) { g.beginPath(); g.ellipse(x, y, 5, 2.4, 0, 0, 7); g.fillStyle = '#5c9a3e'; g.fill(); for (let i = 0; i < 9; i++) { g.fillStyle = ['#e8588a', '#ffd34d', '#ffffff'][i % 3]; g.beginPath(); g.arc(x - 4 + rnd() * 8, y - 1.6 + rnd() * 3.2, .6, 0, 7); g.fill() } }
    // greenery behind O Building
    g.save(); g.filter = 'blur(4px)'; fill([[896, 360], [934, 340], [972, 362], [976, 442], [880, 442], [898, 410]], '#5b9340'); g.restore()
    // O Building: dry red soil and foot trail behind it, planted edge, garden court in front (from drone photos)
    const P = l => l.map(oT)
    g.save(); g.filter = 'blur(5px)'; fill(P([[1330, 330], [1450, 350], [1640, 400], [1720, 490], [1590, 570], [1400, 720], [1330, 640], [1335, 480]]), '#b5764c'); fill(P([[1400, 380], [1500, 420], [1640, 470], [1500, 600], [1420, 560]]), '#c27a48'); g.filter = 'blur(2px)'; g.strokeStyle = '#4f7d38'; g.lineWidth = 9; poly(O.outer); g.stroke(); g.restore()
    line(P([[840, 42], [960, 52], [1100, 112], [1230, 190], [1320, 272], [1395, 385], [1450, 460]])); g.strokeStyle = '#c9a981'; g.lineWidth = 1.5; g.stroke()
    pave(P([[350, 150], [420, 85], [500, 130], [545, 80], [590, 120], [560, 165], [615, 215], [560, 310], [470, 400], [400, 420], [540, 300], [340, 170]]), '#b9ada0', '#d8cfc2', 6)
    fill(P([[215, 170], [330, 190], [540, 310], [440, 415], [360, 400], [120, 215]]), '#639a3e'); for (let i = 0; i < 46; i++) { const [x, y] = oT([170 + rnd() * 330, 200 + rnd() * 200]); g.fillStyle = ['#a63a3a', '#c1504a', '#8db04a', '#4f7d32'][i % 4]; g.beginPath(); g.arc(x, y, .8 + rnd() * 1.6, 0, 7); g.fill() }
    { const a = P([[110, 180], [400, 415]]); g.beginPath(); g.moveTo(...a[0]); g.lineTo(...a[1]); g.strokeStyle = '#d9d2c4'; g.lineWidth = 1.2; g.stroke() }
    for (const [a, b] of [[[555, 262], [600, 200]], [[565, 268], [610, 206]], [[340, 160], [405, 92]]]) { const p = P([a, b]); g.beginPath(); g.moveTo(...p[0]); g.lineTo(...p[1]); g.strokeStyle = '#efe9dc'; g.lineWidth = .8; g.stroke() }
    // dry land between the girls' and boys' hostels
    for (const p of dry) { g.save(); g.filter = 'blur(5px)'; fill(p, '#c8ab7d'); g.restore(); g.save(); poly(p); g.clip(); const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0; for (let i = 0; i < w * h / 42; i++) { g.fillStyle = ['rgba(154,118,76,.2)', 'rgba(232,208,164,.26)', 'rgba(140,138,82,.2)', 'rgba(120,92,60,.13)'][rnd() * 4 | 0]; g.beginPath(); g.ellipse(x0 + rnd() * w, y0 + rnd() * h, 1.5 + rnd() * 7, 1 + rnd() * 4, rnd() * 3, 0, 7); g.fill() } g.restore() }
    g.save(); g.filter = 'blur(7px)'; fill([[676, 574], [734, 568], [764, 590], [790, 620], [798, 700], [740, 706], [676, 700]], '#bb9c6e'); fill([[910, 612], [944, 616], [940, 640], [912, 636]], '#c9c3b6'); fill([[884, 458], [914, 458], [914, 516], [884, 514]], '#aaa49a'); g.restore()
    g.lineWidth = 3; g.strokeStyle = '#dcc498'; line([[684, 632], [690, 660], [708, 678], [722, 694], [746, 700]]); g.stroke(); line([[833, 598], [832, 630], [838, 660], [860, 690], [872, 712]]); g.stroke()
    // berry farm: grass surround, raked soil, straight planting beds; stationery courtyard paving
    { const grow = (p, d) => { const cx = 938, cy = 390; return p.map(([x, y]) => { const l = Math.hypot(x - cx, y - cy); return [cx + (x - cx) * (l + d) / l, cy + (y - cy) * (l + d) / l] }) }
      fill([[898, 350], [926, 336], [946, 333], [960, 348], [967, 374], [974, 440], [898, 441]], '#79b048'); fill(grow(berry, 1), '#d8cdb6'); fill(berry, '#a8794e'); g.save(); poly(berry); g.clip(); for (let i = -4; i < 14; i++) { g.beginPath(); g.moveTo(902 + i * 5.4, 336); g.lineTo(913 + i * 5.4, 434); g.strokeStyle = '#8a5d3a'; g.lineWidth = 2.9; g.stroke(); g.strokeStyle = '#6fa544'; g.lineWidth = 1.5; g.stroke() } g.restore()
      fill([[973, 350], [1012, 346], [1022, 366], [1024, 396], [984, 400], [977, 380]], '#86b255'); pave([[974, 359], [986, 357], [987, 363], [994, 364], [1012.5, 361.4], [1016.5, 377.5], [981, 386], [976, 372]], '#d9c9ab', '#c2b08e', 4); g.beginPath(); g.moveTo(978, 377); g.lineTo(1014.4, 369); g.strokeStyle = '#cf9a84'; g.lineWidth = 2.2; g.stroke() }
    // crop beds south of the road: white mulch rows, then green rows
    g.save(); poly([[790, 465], [882, 467], [880, 512], [790, 508]]); g.clip(); fill([[790, 465], [882, 467], [880, 512], [790, 508]], '#8b6245'); for (let i = 0; i < 17; i++) { g.beginPath(); g.moveTo(786, 466 + i * 2.7); g.lineTo(886, 468.5 + i * 2.7); g.strokeStyle = i < 8 ? '#a87a57' : '#5f9440'; g.lineWidth = 1.5; g.stroke() } g.restore()
    lawn([[513, 826], [545, 828], [545, 851], [513, 850]]); fill([[606, 610], [620, 603], [638, 624], [643, 655], [634, 662], [620, 640]], '#7fae48'); fill([low(-10, -1), low(27, -1), low(27, 24), low(-10, 24)], '#86b04c')
    for (const fc of foodCourts) pave(fc.pts, '#e3cdae', '#bfa27c', 3)
    lawn([[582, 826], [624, 832], [626, 852], [583, 852]])
    // boys' hostels: dusty service yard, and the walled scrap yard to the west
    { g.save(); g.filter = 'blur(3px)'; fill([[833, 716], [928, 716], [928, 868], [833, 868]], '#bfa98a'); fill([[684, 724], [768, 724], [768, 834], [684, 834]], '#c2a986'); g.filter = 'blur(5px)'; fill([[840, 780], [922, 780], [918, 800], [842, 802]], '#a39d94'); fill([[640, 690], [760, 686], [770, 716], [660, 718]], '#a08a62'); g.restore()
      for (let i = 0; i < 420; i++) { const w = i % 3, x = w ? 686 + rnd() * 78 : 838 + rnd() * 86, y = w ? 728 + rnd() * 78 : 790 + rnd() * 70; g.fillStyle = ['#e2ddd3', '#a89c8a', '#8f8577', '#d2c3aa', '#b98a5e'][i % 5]; g.globalAlpha = .7; g.beginPath(); g.ellipse(x, y, .6 + rnd() * 2.4, .5 + rnd() * 1.4, rnd() * 3, 0, 7); g.fill() } g.globalAlpha = 1 }
    // land under construction
    for (const st of sites) { g.save(); g.filter = 'blur(3px)'; fill(st.pts, '#c49a6c'); g.restore(); g.save(); poly(st.pts); g.clip(); const xs = st.pts.map(q => q[0]), ys = st.pts.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0; for (let i = 0; i < w * h / 60; i++) { g.fillStyle = ['rgba(150,104,64,.22)', 'rgba(226,192,150,.25)', 'rgba(120,86,54,.16)', 'rgba(140,150,80,.14)'][rnd() * 4 | 0]; g.beginPath(); g.ellipse(x0 + rnd() * w, y0 + rnd() * h, 2 + rnd() * 9, 1 + rnd() * 4, rnd() * 3, 0, 7); g.fill() } g.strokeStyle = 'rgba(120,82,48,.35)'; g.lineWidth = 1.1; for (let i = 0; i < w * h / 9000 + 1; i++) { let x = x0 + rnd() * w, y = y0 + rnd() * h, a = rnd() * 6; for (const o of [0, 3]) { g.beginPath(); for (let t = 0; t < 14; t++) { const xx = x + Math.cos(a + t * .08) * t * 7, yy = y + Math.sin(a + t * .08) * t * 7 + o; t ? g.lineTo(xx, yy) : g.moveTo(xx, yy) } g.stroke() } } g.restore() }
    // second round ground taking shape in the south-east (seen in the December 2026 satellite pass)
    g.beginPath(); g.ellipse(1107, 1019, 87, 90, 0, 0, 7); g.fillStyle = '#b98f60'; g.fill(); g.beginPath(); g.ellipse(1107, 1019, 80, 83, 0, 0, 7); g.fillStyle = '#8fae58'; g.fill(); g.save(); g.clip(); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(170,135,85,.3)'; g.beginPath(); g.ellipse(1030 + rnd() * 154, 938 + rnd() * 162, 3 + rnd() * 10, 2 + rnd() * 5, 0, 0, 7); g.fill() } g.restore(); rect(1103, 1003, 9, 32, '#c9ab77')
    // clay and practice courts east of the main courts
    rect(1112, 796, 50, 32, '#a8967a'); rect(1118, 832, 42, 22, '#c8683c'); g.strokeStyle = '#fff'; g.lineWidth = .6; g.strokeRect(1123, 835, 32, 16); g.beginPath(); g.moveTo(1139, 835); g.lineTo(1139, 851); g.stroke()
    // stadium stand base
    fill(sector(894, 1005, 101, 118, 4, 36, 20), '#cfc7b6')
    // two-wheeler bays between the grounds
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = .4; for (let i = 0; i < 20; i++) { g.beginPath(); g.moveTo(791, 897 + i * 2.7); g.lineTo(798, 897 + i * 2.7); g.stroke() }
  }
  function marks() {
    pave([[425, 430], [456, 398], [468, 417], [441, 439]], '#d5c3ae', '#bfaa93', 5) // SITRC arrival court
    fill([[724, 38], [758, 26], [751, 42], [750, 54], [736, 54], [734, 44]], '#cfc0b3') // mouth of the entry road // painted "road ends here" marks where the old roads are closed
    for (const [x, y, a, n] of [[1010, 890, 1.45, 4], [18, 819, 3.1, 4]]) { g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = .7; g.fillStyle = '#b9a27c'; g.fillRect(0, -5, n * 9, 10); g.setLineDash([3, 3]); g.strokeStyle = '#fff'; g.lineWidth = .8; g.strokeRect(0, -4.5, n * 9, 9); g.setLineDash([]); g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(-3, -5.5, 1.6, 11); g.restore() }
    // zig-zag "slow" marks on the climb from Foundation Gate
    g.strokeStyle = '#ffe08a'; g.lineWidth = .8; for (let i = 0; i < 6; i++) { const y = 246 + i * 16, x = 310 + i * 3.6; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x, y - 3); g.lineTo(x + 4, y); g.stroke() }
  }
}
const near = [...roads.map(r => [r[0], r[1] / 2 + 3]), ...paths.map(p => [p, 3.4])].flatMap(([l, r]) => l.slice(1).flatMap((b, i) => { const a = l[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); return Array.from({ length: n + 1 }, (_, t) => [a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n, r]) }))
const nearLine = (l, [x, y]) => { let m = 1e9; for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [d, e] = l[i], n = (d - a) ** 2 + (e - b) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - a) * (d - a) + (y - b) * (e - b)) / n)); m = Math.min(m, Math.hypot(x - a - t * (d - a), y - b - t * (e - b))) } return m }
/** Is this spot on a road or path other than road number `skip`? */
export const onWay = (x, y, skip, extra = 1) => roads.some((r, i) => i !== skip && nearLine(curve(r[0]), [x, y]) < r[1] / 2 + extra) || paths.some(p => nearLine(p, [x, y]) < 2.2 + extra)
// Low-res mask of places where trees must not stand
export function paintMask(buildings) {
  const M = 1100, m = document.createElement('canvas'); m.width = m.height = M; const g = m.getContext('2d', { willReadFrequently: true }); const q = M / S
  g.scale(q, q); g.translate(-X0, -Y0); g.fillStyle = g.strokeStyle = '#f00'; g.lineCap = g.lineJoin = 'round'
  const poly = p => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath() }
  for (const b of buildings) { poly(b.pts); g.fill(); g.lineWidth = 8; g.stroke() }
  for (const w of water) { poly(w.pts); g.fill(); g.lineWidth = 9; g.stroke() }
  const ln = (p, w) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineWidth = w; g.stroke() }
  ln(trunk, 40); poly([[698, 40], [746, 20], [762, 132], [738, 134], [704, 100]]); g.fill(); poly([[618, 148], [645, 128], [700, 108], [740, 106], [740, 136], [700, 142], [664, 162], [642, 192], [618, 192]]); g.fill(); for (const [p, w] of roads) ln(p, w + 7); for (const p of paths) ln(p, 7)
  for (const [f] of fields) { poly(f); g.fill() }
  g.beginPath(); g.ellipse(894, 1005, 102, 106, 0, 0, 7); g.fill(); g.fillRect(645, 885, 136, 155); g.fillRect(1026, 752, 84, 126)
  poly(convo); g.fill(); g.lineWidth = 6; g.stroke(); for (const [x, y] of [[236, 590], [228, 604], [238, 676], [230, 690]]) { g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill() } poly([[494, 888], [556, 888], [552, 916], [488, 916]]); g.fill(); // keep the pit warning boards and the SIEM food court in view
  poly([[326, 752], [350, 752], [346, 782], [328, 782]]); g.fill(); g.fillRect(146, 664, 82, 48)
  poly(sector(529, 562, 0, 92, 20, 215, 40)); g.fill(); poly([[408, 440], [524, 436], [526, 540], [408, 540]]); g.fill(); poly([[420, 430], [456, 394], [500, 398], [540, 470], [540, 536], [500, 480], [420, 470]]); g.fill(); poly([[348, 452], [398, 398], [428, 426], [384, 482], [348, 474]]); g.fill(); g.beginPath(); g.arc(600, 507, 34, 0, 7); g.fill(); poly(canteenPark); g.fill(); g.lineWidth = 5; g.stroke(); poly([low(-7, -2), low(29, -2), low(29, 26), low(-7, 26)]); g.fill(); poly([[512, 824], [548, 826], [548, 854], [510, 852]]); g.fill(); poly([[902, 348], [926, 336], [947, 334], [962, 348], [974, 436], [902, 438]]); g.fill(); poly([[974, 346], [1016, 344], [1026, 398], [980, 402]]); g.fill(); for (const p of elephantPark) { poly(p); g.fill(); g.lineWidth = 5; g.stroke() } poly([[622, 732], [638, 730], [640, 746], [622, 748]]); g.fill(); g.beginPath(); g.arc(634, 701, 19, 0, 7); g.fill(); g.fillRect(682, 722, 86, 112); g.fillRect(832, 714, 98, 154); poly([[640, 506], [672, 498], [692, 516], [704, 550], [682, 556], [652, 546]]); g.fill(); for (const [x, y] of Object.values(statues)) { g.beginPath(); g.arc(x - 3, y + 7, 15, 0, 7); g.fill() } g.beginPath(); g.arc(333, 372, 21, 0, 7); g.fill(); poly(pit); g.fill(); g.lineWidth = 10; g.stroke(); for (const t of sites) { poly(t.pts); g.fill() } for (const t of foodCourts) { poly(t.pts); g.fill(); g.lineWidth = 5; g.stroke() } poly(sector(894, 1005, 100, 126, 2, 38, 20)); g.fill(); poly([[826, 258], [900, 306], [910, 340], [900, 366], [872, 366], [864, 330], [822, 326]]); g.fill(); poly([[758, 314], [840, 320], [842, 340], [758, 346]]); g.fill(); g.fillRect(1108, 752, 56, 124); poly([[232, 250], [300, 220], [312, 320], [262, 350], [240, 340]]); g.fill(); poly([[505, 824], [632, 826], [632, 856], [505, 858]]); g.fill(); g.beginPath(); g.arc(636, 702, 20, 0, 7); g.fill(); g.beginPath(); g.arc(735, 217, 38, 0, 7); g.fill(); g.beginPath(); g.arc(676, 336, 40, 0, 7); g.fill()
  poly([[238, 252], [290, 235], [308, 318], [262, 340], [246, 335]]); g.fill(); poly([[350, 445], [385, 398], [412, 418], [375, 472], [348, 465]]); g.fill(); g.fillRect(756, 390, 22, 55); poly([[760, 238], [800, 256], [828, 252], [832, 328], [806, 330], [802, 284], [774, 272], [778, 334], [782, 392], [762, 392]]); g.fill(); poly([[566, 366], [640, 340], [644, 372], [618, 418], [566, 416]]); g.fill(); poly([[618, 262], [636, 284], [668, 262], [712, 250], [712, 330], [680, 376], [672, 422], [650, 420], [646, 340]]); g.fill(); g.beginPath(); g.arc(735, 217, 44, 0, 7); g.fill()
  const d = g.getImageData(0, 0, M, M).data
  return (x, y) => { const i = ((y - Y0) * q | 0) * M + ((x - X0) * q | 0); return d[i * 4 + 3] > 40 }
}

// ---------- countryside around the detailed land, seen only near the edges of the picture ----------
export const FX = -760, FY = -1040, FS = 3060
const inner = (x, y, m = 0) => x > X0 - m && y > Y0 - m && x < X0 + S + m && y < Y0 + S + m
const rand = s => () => (s = (s * 16807) % 2147483647) / 2147483647
/** Field corners, laid out along the highway */
export const farFields = (() => {
  const r = rand(91), out = [], a = -.31, C = Math.cos(a), D = Math.sin(a), cols = ['#86a84f', '#79a648', '#5fa345', '#9aa35a', '#a89a62', '#6d9c4a', '#93b058', '#8d7a4c']
  for (let v = -1900; v < 2600; v += 178) for (let q = -1500; q < 3000; ) { const w = 130 + r() * 190, h = 128 + r() * 30, keep = r() < .62, c = cols[r() * cols.length | 0], j = () => (r() - .5) * 16
    const p = [[q, v], [q + w, v], [q + w, v + h], [q, v + h]].map(([s, t]) => [s * C - t * D + 400 + j(), s * D + t * C + j()]); q += w + 16
    if (keep && !p.some(([x, y]) => inner(x, y, 6)) && !p.some(([x, y]) => curve(trunk).some(([X, Y]) => Math.hypot(X - x, Y - y) < 62))) out.push([p, c]) }
  return out })()
export function paintFar() {
  const c = document.createElement('canvas'), R = 6144; c.width = c.height = R; const g = c.getContext('2d'), r = rand(37), q = R / FS; g.scale(q, q); g.translate(-FX, -FY)
  g.fillStyle = '#84a45a'; g.fillRect(FX, FY, FS, FS)
  const blot = (n, r0, r1, cols, a) => { for (let i = 0; i < n; i++) { const x = FX + r() * FS, y = FY + r() * FS, z = r0 + r() * (r1 - r0), G = g.createRadialGradient(x, y, 0, x, y, z), k = cols[r() * cols.length | 0]; G.addColorStop(0, k + a); G.addColorStop(1, k + '00'); g.fillStyle = G; g.fillRect(x - z, y - z, 2 * z, 2 * z) } }
  blot(960, 30, 130, ['#97ad62', '#719a4e', '#a6ad6c', '#6b9450', '#b8ab74'], '77'); blot(9600, 4, 18, ['#99b265', '#638f49', '#a9b270', '#5b8847'], '66')
  const poly = p => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath() }
  for (const [p, k] of farFields) { poly(p); g.fillStyle = k; g.fill(); g.save(); g.clip(); const [a, b] = r() < .5 ? [p[0], p[1]] : [p[0], p[3]], cx = (p[0][0] + p[2][0]) / 2, cy = (p[0][1] + p[2][1]) / 2; g.translate(cx, cy); g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); for (let y = -220; y < 220; y += 4.4) { g.fillStyle = 'rgba(40,60,10,.17)'; g.fillRect(-260, y, 520, 1.9); g.fillStyle = 'rgba(255,255,200,.10)'; g.fillRect(-260, y + 2.2, 520, 1.1) } g.restore(); poly(p); g.strokeStyle = 'rgba(120,95,50,.5)'; g.lineWidth = 1.6; g.stroke() }
  const line = (p, col, w) => { g.beginPath(); curve(p).forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = col; g.lineWidth = w; g.stroke() }
  g.lineJoin = 'round'; line(trunk, '#cfc6af', 34); line(trunk, '#8f9092', 29); g.setLineDash([9, 9]); for (const o of [-7.2, 7.2]) line(trunk.map(([x, y]) => [x + o * .32, y + o * .95]), '#fff', .9); g.setLineDash([]); line(trunk, '#d9d2be', 3); line(trunk, '#6f9a45', 1.7)
  return c
}
/** Trees beyond the detailed land: [x, y, size] */
export const farTrees = (() => { const r = rand(53), out = [], T = curve(trunk), inP = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c } return c }
  for (let i = 0; i < 15000 && out.length < 3000; i++) { const x = FX + r() * FS, y = FY + r() * FS; if (inner(x, y, 2) || T.some(([a, b]) => Math.hypot(a - x, b - y) < 26)) continue; const k = Math.sin(x / 61) * Math.cos(y / 53) + Math.sin(x / 23 + y / 31) * .5; if (!(k > .35 || r() < .1) || (farFields.some(([p]) => inP(p, x, y)) && r() < .97)) continue; out.push([x, y, .8 + r() * .8]) } return out })()
