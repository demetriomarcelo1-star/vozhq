// VozHQ · Guarda tudo neste aparelho (IndexedDB).
const pronto = new Promise((ok, no) => { const r = indexedDB.open('vozhq-dublagem', 1); r.onupgradeneeded = () => ['obras', 'arquivos', 'capas', 'roteiros', 'geral'].forEach(s => r.result.createObjectStore(s)); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
async function op(loja, modo, f) { const db = await pronto; return new Promise((ok, no) => { const t = db.transaction(loja, modo), r = f(t.objectStore(loja)); t.oncomplete = () => ok(r?.result); t.onabort = t.onerror = () => no(t.error || Error('Falha ao salvar')) }) }
export const ler = (l, k) => op(l, 'readonly', s => s.get(k))
export const todos = l => op(l, 'readonly', s => s.getAll())
export const chaves = l => op(l, 'readonly', s => s.getAllKeys())
export const salvar = (l, k, v) => op(l, 'readwrite', s => s.put(v, k))
export const apagar = (l, k) => op(l, 'readwrite', s => s.delete(k))
export const apagarFaixa = (l, p) => op(l, 'readwrite', s => s.delete(IDBKeyRange.bound(p, p + '\uffff')))
export const persistir = () => navigator.storage?.persist?.().catch(() => {})
