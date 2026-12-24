// Guarda o app e os modelos para funcionar sem internet.
const V = 'vozhq-' + (new URL(location).searchParams.get('v') || '0'), M = 'vozhq-modelos-1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('vozhq-') && k !== V && k !== M) await caches.delete(k); await clients.claim() })()))
const isolar = r => { if (r.status === 0) return r; const h = new Headers(r.headers); h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Embedder-Policy', 'credentialless'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h }) }
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /^\/(api|voz)\//.test(u.pathname)) return
  e.respondWith((async () => {
    const modelo = /\/(modelos|vendor|fontes)\//.test(u.pathname), c = await caches.open(modelo ? M : V)
    if (modelo) { const g = await c.match(e.request); if (g) return isolar(g) }
    try { const r = await fetch(e.request); if (r.ok && r.status === 200) e.waitUntil(c.put(e.request, r.clone())); return isolar(r) } catch (x) { const g = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await c.match('./')); if (g) return isolar(g); throw x }
  })())
})
