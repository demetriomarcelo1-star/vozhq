// Guarda o app e os modelos para funcionar sem internet. Se o armazenamento do navegador falhar, o app continua pela rede.
const V = 'vozhq-' + (new URL(location).searchParams.get('v') || '0'), M = 'vozhq-modelos-1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil((async () => { try { for (const k of await caches.keys()) if (k.startsWith('vozhq-') && k !== V && k !== M) await caches.delete(k) } catch {} await clients.claim() })()))
const isolar = r => { if (r.status === 0) return r; const h = new Headers(r.headers); h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Embedder-Policy', 'credentialless'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h }) }
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /^\/(api|voz)\//.test(u.pathname) || /\/versao\.json$/.test(u.pathname) || /\/biblia\//.test(u.pathname)) return
  e.respondWith((async () => {
    const modelo = /\/(modelos|vendor|fontes)\//.test(u.pathname), c = await caches.open(modelo ? M : V).catch(() => null), achar = async (q, o) => { try { return await c?.match(q, o) } catch { return undefined } }
    if (modelo) { const g = await achar(e.request); if (g) return isolar(g) }
    try {
      const r = await fetch(e.request); if (r.ok && r.status === 200 && c) { const copia = r.clone(); e.waitUntil(c.put(e.request, copia).catch(() => {})) } return isolar(r)
    } catch (x) { const g = await achar(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await achar('./')); if (g) return isolar(g); throw x }
  })())
})
