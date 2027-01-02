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

// ── Son do xou ──────────────────────────────────────────────────────
// Canle `sdx-sala-SEGREDO`. O segredo chega nunha ligazón que se abre
// desde Son do xou (⚙ → mando a distancia → Enlazar con ImproApp):
// o código de 6 letras non serve, porque alí é dun só uso.
// Ordes: `cmd {a:'tap'|'st'|'fade'}`; a pantalla que soa responde `state`.
// ⚠️ `tap` é un interruptor: se o son xa está soando, PÁRAO. Por iso se
// mira o estado antes de mandalo.
const CLAVE_SON = 'impro_sondoxou';
export const lerLigazonSon = (hash) => {
  const m = /#son-([0-9a-f]{32})(?:-([A-Z0-9]{6}))?$/i.exec(hash || '');
  return m ? { segredo: m[1].toLowerCase(), codigo: (m[2] || '').toUpperCase() } : null;
};
export const enlaceSon = () => { try { return JSON.parse(localStorage.getItem(CLAVE_SON)) || null; } catch { return null; } };
export const gardarEnlaceSon = (e) => { try { if (e) localStorage.setItem(CLAVE_SON, JSON.stringify(e)); else localStorage.removeItem(CLAVE_SON); } catch { /* ignórase */ } };
// Colle a ligazón do enderezo e límpaa: o segredo non pode quedar á vista
// nin saír nunha captura de pantalla.
export function recollerLigazonSon() {
  if (typeof window === 'undefined') return null;
  const e = lerLigazonSon(window.location.hash);
  if (!e) return null;
  gardarEnlaceSon(e);
  try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch { /* ignórase */ }
  return e;
}

export const sonsDe = (st) => (st?.e || []).filter((x) => !x.sep && x.id).map((x) => ({ id: x.id, nome: x.n || '', listo: !!x.ok }));
export const estaSoando = (st, id) => (st?.v || []).some((v) => v.id === id && !v.st);
// Que mandar ao entrar nun paso: cala o que puxo o paso anterior e pon o
// novo. Un paso sen son non toca nada: a música segue.
export function ordesSon(st, id, anterior) {
  if (!id) return [];
  const o = [];
  if (anterior && anterior !== id && estaSoando(st, anterior)) o.push({ a: 'st', id: anterior });
  if (!estaSoando(st, id)) o.push({ a: 'tap', id });
  return o;
}

export function conectarSon(segredo, aoCambiar) {
  if (!supabase?.channel || !segredo) return { poñer: () => false, estado: () => null, pechar() {} };
  const eu = `impro-${Math.random().toString(36).slice(2, 10)}`;
  let st = null; let ultima = 0; let listo = false; let anterior = null;
  const c = supabase.channel(`sdx-sala-${segredo}`, { config: { broadcast: { self: false } } });
  const mandar = (event, p = {}) => { try { c.send({ type: 'broadcast', event, payload: { ...p, dev: eu } })?.catch?.(() => {}); } catch { /* ignórase */ } };
  const vivo = () => Date.now() - ultima < 13000;
  c.on('broadcast', { event: 'state' }, ({ payload }) => { if (!payload) return; st = payload; ultima = Date.now(); aoCambiar?.(true, st); });
  c.subscribe((s) => { listo = s === 'SUBSCRIBED'; if (listo) mandar('hello'); });
  const lat = setInterval(() => { if (listo) mandar('hello'); aoCambiar?.(vivo(), st); }, 5000);
  return {
    estado: () => (vivo() ? st : null),
    poñer(id) {
      if (!listo || !vivo() || !id) return false;
      ordesSon(st, id, anterior).forEach((o) => mandar('cmd', o));
      anterior = id;
      return true;
    },
    pechar() { clearInterval(lat); try { supabase.removeChannel(c); } catch { /* ignórase */ } },
  };
}
