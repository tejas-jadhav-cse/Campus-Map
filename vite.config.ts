import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'

const app = () => JSON.parse(readFileSync('src/data/app.json', 'utf8'))
const manifest = () => { const a = app(); return JSON.stringify({ id: './', name: a.name, short_name: a.shortName, description: a.description, start_url: './', scope: './', display: 'standalone', orientation: 'any', background_color: '#8FC4E4', theme_color: '#FFFFFF', icons: [192, 512].flatMap(s => ['any', 'maskable'].map(purpose => ({ src: `./icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose }))) }) }

// src/data/app.json is the single place for the app name: page title, install name and screens all read it.
function campusApp(): Plugin {
  return {
    name: 'campus-app',
    transformIndexHtml: h => { const a = app(); return h.replaceAll('%APP_NAME%', a.name).replaceAll('%APP_UNI%', a.university).replaceAll('%APP_CITY%', a.city).replaceAll('%APP_DESC%', a.description) },
    configureServer(s) { s.middlewares.use((q, r, n) => { if (q.url?.startsWith('/manifest.webmanifest')) { r.setHeader('Content-Type', 'application/manifest+json'); r.end(manifest()) } else n() }) },
    generateBundle(_, bundle) {
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: manifest() })
      const cart = readdirSync('public/cart').map(f => 'cart/' + f), files = Object.keys(bundle).filter(f => !f.endsWith('.map') && f !== 'index.html'), map = readdirSync('public/map').map(f => 'map/' + f), sky = readdirSync('public/sky').map(f => 'sky/' + f), pics = [...cart, ...readdirSync('public/plane').map(f => 'plane/' + f), ...readdirSync('public/places').map(f => 'places/' + f)], ads = readdirSync('public/ads').map(f => 'ads/' + f)
      const h = createHash('sha1'); files.forEach(f => h.update(f)); map.forEach(f => h.update(f).update(readFileSync('public/' + f))); for (const f of ['simba.gif', 'icon.svg', ...sky, ...pics, ...ads]) h.update(readFileSync('public/' + f)); h.update(readFileSync('index.html')).update(readFileSync('src/sw.js')).update(manifest())
      const fonts = files.filter(f => f.endsWith('.woff2'))
      const first = ['./', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'map/base.webp', 'simba.gif', ...sky, ...files.filter(f => /\.(js|css)$/.test(f))]
      const later = [...fonts.filter(f => !/vietnamese|latin-ext|cyrillic|greek/.test(f)), ...ads, ...pics, ...map.filter(f => !f.includes('base'))]
      this.emitFile({ type: 'asset', fileName: 'offline.json', source: JSON.stringify({ later }) })
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: readFileSync('src/sw.js', 'utf8').replace('__VERSION__', h.digest('hex').slice(0, 10)).replace('__FIRST__', JSON.stringify(first)) })
    },
  }
}
export default defineConfig({ base: './', plugins: [react(), campusApp()], build: { target: 'es2020', assetsInlineLimit: 0 } })
