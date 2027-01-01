// ═══════════════════════════════════════════════════════════════════
// PONTES · as apps irmás que se manexan desde aquí
// ═══════════════════════════════════════════════════════════════════
// Goboteca, Son do xou e Acordarche seguen sendo apps soltas, para quen
// as queira usar noutros proxectos. ImproApp fálalles desde fóra.
//
// Goboteca: canle `goboteca-CODIGO`, evento `g`. Un estado aplícase se
// trae un `n` maior có actual; por iso hai que escoitar antes de mandar.
// ⚠️ Se se cambia o protocolo alí (`send`/`recv`), hai que cambialo aquí.
// ═══════════════════════════════════════════════════════════════════
import { supabase } from './supabase.js';

export const APPS = {
  goboteca: 'https://goboteca.vercel.app',
  son: 'https://sondoxou.vercel.app',
  acordes: 'https://acordarche.vercel.app',
};
const CLAVE = 'impro_goboteca';
export const codigoGoboteca = () => { try { return localStorage.getItem(CLAVE) || ''; } catch { return ''; } };
export const gardarCodigoGoboteca = (c) => { try { if (c) localStorage.setItem(CLAVE, c); else localStorage.removeItem(CLAVE); } catch { /* ignórase */ } };
export const limparGoboteca = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);

// `n` é a versión e `bo` o apagamento momentáneo: nin un nin outro son
// «a luz», así que non se gardan.
export const gardable = (st) => { const s = { ...st }; delete s.n; delete s.bo; return s; };
export const mensaxeLuz = (luz, n) => ({ st: { ...gardable(luz), bo: false, n: n + 1 } });

export function conectarGoboteca(code, aoCambiar) {
  if (!supabase?.channel || !code) return { enviar: () => false, estado: () => null, pechar() {} };
  const eu = `impro${Math.random().toString(36).slice(2, 8)}`;
  let seq = 0; let st = null; let ultima = 0; let n = 0; let listo = false;
  const c = supabase.channel(`goboteca-${code}`, { config: { broadcast: { self: false } } });
  const mandar = (m) => {
    try { c.send({ type: 'broadcast', event: 'g', payload: { ...m, from: eu, mid: `${eu}-${++seq}` } })?.catch?.(() => {}); } catch { /* ignórase */ }
  };
  c.on('broadcast', { event: 'g' }, ({ payload: m }) => {
    if (!m?.st) return;
    ultima = Date.now();
    if ((m.st.n || 0) >= n) { st = m.st; n = m.st.n || 0; }
    aoCambiar?.(true);
  });
  c.subscribe((s) => { listo = s === 'SUBSCRIBED'; if (listo) mandar({ hello: 1 }); });
  // O proxector fala cada 4 s: se cala, é que se pechou.
  const lat = setInterval(() => aoCambiar?.(Date.now() - ultima < 12000), 4000);
  return {
    estado: () => (st && Date.now() - ultima < 12000 ? gardable(st) : null),
    enviar(luz) {
      if (!listo || !luz) return false;
      const m = mensaxeLuz(luz, n); n = m.st.n; st = m.st; mandar(m);
      return true;
    },
    pechar() { clearInterval(lat); try { supabase.removeChannel(c); } catch { /* ignórase */ } },
  };
}
