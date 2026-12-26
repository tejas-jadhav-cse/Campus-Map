// Draws the clouds of the opening: lit volumes, saved with transparency to public/sky/. Run: node scripts/render-clouds.mjs
import puppeteer from 'puppeteer-core'
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
mkdirSync('public/sky', { recursive: true })
const W = 1400, H = 760
const frag = `#version 300 es
precision highp float; out vec4 o; uniform float seed; uniform vec2 res; uniform vec4 blobs[9];
float h(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13)+seed*.0137);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p,int k){float a=.5,s=0.;for(int i=0;i<k;i++){s+=a*n(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.52;}return s;}
float dens(vec3 p,int k){float d=1e3;for(int i=0;i<9;i++){float q=(length((p-blobs[i].xyz)*vec3(1,1.12,1))-blobs[i].w);float m=clamp(.5+.5*(d-q)/.16,0.,1.);d=mix(d,q,m)-.16*m*(1.-m);}
 float base=smoothstep(-.62,-.34,p.y); float e=fbm(p*2.6+seed,k); float w=fbm(p*7.+seed*2.,max(k-2,2));
 return clamp((-d+(e-.47)*.95+(w-.45)*.34)*5.,0.,1.)*base;}
void main(){vec2 uv=(gl_FragCoord.xy-.5*res)/res.y*2.; vec3 ro=vec3(uv.x,uv.y,-1.5),rd=vec3(0,0,1); vec3 L=normalize(vec3(-.5,.86,-.16));
 float T=1.;vec3 C=vec3(0);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);
 for(int i=0;i<80;i++){vec3 p=ro+rd*(float(i)+j)*.0375;float d=dens(p,6);if(d>.01){float s=0.;for(int k=1;k<=7;k++)s+=dens(p+L*float(k)*.06,5);float li=(exp(-s*.55)*.75+exp(-s*.13)*.25),pow_=1.-exp(-d*3.);
  vec3 amb=mix(vec3(.70,.79,.88),vec3(.80,.87,.94),smoothstep(-.6,.7,p.y)); vec3 c=amb*.86+vec3(1.,.97,.93)*(li*.36+.03*pow_); float a=1.-exp(-d*.0375*26.);C+=T*a*c;T*=1.-a;if(T<.01)break;}}
 float A=1.-T; o=vec4(min(C,vec3(A)),A);}`
const r = s => () => (s = s * 16807 % 2147483647) / 2147483647
const kinds = [['a', 5, 1.25, .34], ['b', 21, 1.2, .3], ['c', 58, .8, .3]]
const b = await puppeteer.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu'] })
const pg = await b.newPage()
await pg.setContent(`<canvas id=c width=${W} height=${H}></canvas>`)
for (const [name, seed, wide, tall] of kinds) {
  const q = r(seed * 991), blobs = Array.from({ length: 9 }, (_, i) => { const u = (i / 8 * 2 - 1), R = (tall + .06) * (1 - .55 * Math.abs(u) ** 1.6) * (.8 + q() * .4); return [u * wide * .82 + (q() - .5) * .12, -.4 + R * .7 + (1 - Math.abs(u)) * q() * .3, (q() - .5) * .35, R] }).flat()
  const url = await pg.evaluate(({ frag, seed, blobs, W, H }) => {
    const c = document.getElementById('c'), g = window.g ??= c.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: true })
    const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x }
    if (!window.p) { const p = window.p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, frag)); g.linkProgram(p); g.useProgram(p); g.enable(g.SCISSOR_TEST) }
    const u = n => g.getUniformLocation(window.p, n); g.uniform1f(u('seed'), seed); g.uniform2f(u('res'), W, H); g.uniform4fv(u('blobs'), blobs)
    // small squares keep the graphics card responsive
    for (let y = 0; y < H; y += 190) for (let x = 0; x < W; x += 200) { g.scissor(x, y, 200, 190); g.drawArrays(g.TRIANGLES, 0, 3); g.finish() }
    return c.toDataURL('image/png')
  }, { frag, seed, blobs, W, H })
  const f = await sharp(Buffer.from(url.split(',')[1], 'base64')).trim({ background: '#00000000', threshold: 4 }).resize({ width: 900 }).webp({ quality: 74, alphaQuality: 80 }).toFile(`public/sky/${name}.webp`)
  console.log(name, f.width, f.height, f.size)
}
await b.close()
