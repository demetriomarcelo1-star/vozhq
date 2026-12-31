// VozHQ · Lê ZIP direto do disco: só o índice vai para a memória, e cada arquivo é aberto quando chega a vez dele.
const DOS = 'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜø£Ø×ƒáíóúñÑªº¿®¬½¼¡«»░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐└┴┬├─┼ãÃ╚╔╩╦╠═╬¤ðÐÊËÈıÍÎÏ┘┌█▄¦Ì▀ÓßÔÒõÕµþÞÚÛÙýÝ¯´­±‗¾¶§÷¸°¨·¹³²■ '
const nomeDe = b => { try { return new TextDecoder('utf-8', { fatal: true }).decode(b) } catch { return [...b].map(c => c < 128 ? String.fromCharCode(c) : DOS[c - 128]).join('') } }
const ver = async (f, a, b) => new DataView(await f.slice(a, b).arrayBuffer())
const grande = (v, p) => Number(v.getBigUint64(p, true))

/** Devolve [{ nome, tamanho, ler() → Blob }] sem carregar o pacote. */
export async function abrirZip(f) {
  const ini = Math.max(0, f.size - 65558), fim = await ver(f, ini, f.size); let p = fim.byteLength - 22; while (p >= 0 && fim.getUint32(p, true) !== 0x06054b50) p--
  if (p < 0) throw Error('Pacote ZIP incompleto ou corrompido')
  let n = fim.getUint16(p + 10, true), tam = fim.getUint32(p + 12, true), pos = fim.getUint32(p + 16, true)
  if (n === 0xffff || tam === 0xffffffff || pos === 0xffffffff) { const l = await ver(f, ini + p - 20, ini + p); if (l.byteLength === 20 && l.getUint32(0, true) === 0x07064b50) { const o = grande(l, 8), z = await ver(f, o, o + 56); n = grande(z, 32); tam = grande(z, 40); pos = grande(z, 48) } }
  const v = await ver(f, pos, pos + tam), out = []; let i = 0
  for (let k = 0; k < n && i + 46 <= v.byteLength && v.getUint32(i, true) === 0x02014b50; k++) {
    const marca = v.getUint16(i + 8, true), modo = v.getUint16(i + 10, true), ln = v.getUint16(i + 28, true), lx = v.getUint16(i + 30, true), lc = v.getUint16(i + 32, true), nome = nomeDe(new Uint8Array(v.buffer, i + 46, ln)); let c = v.getUint32(i + 20, true), t = v.getUint32(i + 24, true), o = v.getUint32(i + 42, true)
    for (let x = i + 46 + ln, e = x + lx; x + 4 <= e;) { const id = v.getUint16(x, true), l = v.getUint16(x + 2, true); if (id === 1) { let y = x + 4; if (t === 0xffffffff) { t = grande(v, y); y += 8 } if (c === 0xffffffff) { c = grande(v, y); y += 8 } if (o === 0xffffffff) o = grande(v, y) } x += 4 + l }
    i += 46 + ln + lx + lc; if (nome.endsWith('/')) continue
    out.push({ nome: nome.replace(/\\/g, '/'), tamanho: t, async ler() {
      if (marca & 1) throw Error('Pacote com senha')
      const h = await ver(f, o, o + 30); if (h.getUint32(0, true) !== 0x04034b50) throw Error('Pacote ZIP corrompido')
      const a = o + 30 + h.getUint16(26, true) + h.getUint16(28, true), d = f.slice(a, a + c)
      if (modo === 0) return d // guardado sem compressão: continua no disco
      if (modo !== 8) throw Error('Compressão ZIP não suportada')
      const b = await new Response(d.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob(); if (b.size !== t) throw Error('Pacote ZIP corrompido'); return b
    } })
  }
  if (!out.length && n) throw Error('Pacote ZIP corrompido'); return out
}
