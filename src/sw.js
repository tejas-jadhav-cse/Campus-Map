// Saves the app shell first. The page then asks for the map pieces one by one, so the first visit stays fast.
const CACHE = 'campus-__VERSION__', FIRST = __FIRST__
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FIRST)).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('campus-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('message', e => {
  if (e.data?.type !== 'save') return
  e.waitUntil((async () => {
  const c = await caches.open(CACHE), list = e.data.files, port = e.ports[0]; let done = 0, failed = 0
  const next = async () => { while (list.length) { const f = list.shift(); try { if (!await c.match(f, { ignoreVary: true })) await c.add(f) } catch { failed++ } done++; port.postMessage({ done, failed }) } }
  await Promise.all([next(), next(), next()])
  })())
})
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return
  if (e.request.mode === 'navigate') { // newest page when online, saved page when not
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(CACHE).then(c => c.put('./', k)) } return r }).catch(() => caches.match('./'))); return }
  e.respondWith(caches.match(e.request, { ignoreSearch: true, ignoreVary: true }).then(m => m || fetch(e.request).then(r => { if (r.ok && r.type === 'basic') { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)) } return r })))
})
