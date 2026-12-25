// VozHQ · Acabamento da voz em segundo plano, para a tela não engasgar.
import { acabar } from './som.js'
onmessage = ({ data: { id, a, r } }) => { try { const s = acabar(a, ...r); postMessage({ id, s }, [s.buffer]) } catch (e) { postMessage({ id, erro: e.message }) } }
