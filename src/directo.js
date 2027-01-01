// ═══════════════════════════════════════════════════════════════════
// EN DIRECTO · reloxo do show e sala entre dispositivos
// ═══════════════════════════════════════════════════════════════════
// Dúas metades que non se coñecen:
//
//   1. O RELOXO: funcións puras. Un estado, unha orde e a hora → estado
//      novo. ⚠️ Gárdanse INSTANTES, non segundos que se van restando: un
//      `setInterval` pérdese co móbil bloqueado e ao volver o show iría
//      atrasado. Así o tempo sae ben aínda que a pantalla se apagase.
//
//   2. A SALA: Realtime de Supabase, só mensaxes, sen táboas. Quen leva
//      o show é o único que decide; o resto pinta o que lle chega.
//
// ⚠️ Hai DÚAS canles. Pola de ver (código curto, o do QR do elenco) vai
// o estado; as ordes van por outra que leva ademais un segredo longo.
// Quen ten o código pode mirar, pero non pasar de paso.
// ═══════════════════════════════════════════════════════════════════
import { supabase } from './supabase.js';

const CLAVE = 'impro_directo_v1';
const CADUCA = 18 * 3600 * 1000;

// ── 1. Reloxo ────────────────────────────────────────────────────
export const RELOXO0 = { id: null, on: false, at: 0, acc: 0, extra: 0, libre: 180, sh: 0, log: {} };

export const pasado = (r, agora) => Math.max(0, r.acc + (r.on ? agora - r.at : 0));
export const pasoDe = (r, rundown) => (rundown || []).find((p) => p.id === r.id) || null;
// Segundos previstos do paso. 0 = sen duración: conta cara adiante.
export const previsto = (r, paso) => {
  const base = paso ? (Number(paso.minutos) || 0) * 60 : r.libre;
  return base ? Math.max(0, base + r.extra) : 0;
};
// Negativo cando xa se pasou do tempo.
export const restante = (r, paso, agora) => {
  const p = previsto(r, paso);
  return p ? p - Math.floor(pasado(r, agora) / 1000) : null;
};

export function ordenar(r, rundown, orde, agora) {
  const l = rundown || [];
  const i = l.findIndex((p) => p.id === r.id);
  const ir = (j) => {
    const p = l[j];
    if (!p) return r;
    const log = r.id && r.id !== p.id ? { ...r.log, [r.id]: (r.log[r.id] || 0) + pasado(r, agora) } : r.log;
    return { ...r, id: p.id, acc: 0, at: agora, extra: 0, log };
  };
  switch (orde?.a) {
    case 'play': {
      const b = r.id || !l.length ? r : ir(0);
      return b.on ? b : { ...b, on: true, at: agora, sh: b.sh || agora };
    }
    case 'pausa': return r.on ? { ...r, on: false, acc: pasado(r, agora) } : r;
    case 'seg': return ir(i + 1);
    case 'ant': return ir(Math.max(0, i - 1));
    case 'ir': return ir(l.findIndex((p) => p.id === orde.id));
    case 'mais': return { ...r, extra: r.extra + (Number(orde.s) || 0) };
    case 'cero': return { ...r, acc: 0, at: agora, extra: 0 };
    case 'libre': return { ...r, id: null, libre: Number(orde.s) || 180, acc: 0, at: agora, extra: 0 };
    case 'todo': return { ...RELOXO0, libre: r.libre };
    default: return r;
  }
}

// O rundown leva marcado que vai e que xa foi: úsao a Proxección.
export const marcar = (rundown, id) => {
  const i = (rundown || []).findIndex((p) => p.id === id);
  return (rundown || []).map((p, k) => ({ ...p, activa: k === i, hecho: i >= 0 && k < i }));
};

export function lerDirecto(agora = Date.now()) {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    return d && Array.isArray(d.rundown) && agora - (d.ts || 0) < CADUCA ? d : null;
  } catch { return null; }
}
export function gardarDirecto(d) {
  try { localStorage.setItem(CLAVE, JSON.stringify({ ...d, ts: Date.now() })); } catch { /* sen espazo */ }
}

// ── 2. Sala ──────────────────────────────────────────────────────
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const azar = (n) => {
  const u = new Uint32Array(n);
  globalThis.crypto.getRandomValues(u);
  return Array.from(u, (x) => LETRAS[x % LETRAS.length]).join('');
};
export const novaSala = () => ({ code: azar(5), segredo: azar(16) });
export const limparCodigo = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export function rutaDirecto(busca) {
  try {
    const q = new URLSearchParams(busca ?? window.location.search);
    const m = (q.get('mando') || '').split('-').map(limparCodigo);
    if (m[0] && m[1]) return { code: m[0], segredo: m[1] };
    const c = limparCodigo(q.get('directo'));
    return c ? { code: c, segredo: null } : null;
  } catch { return null; }
}

const canle = (nome, ao) => {
  if (!supabase?.channel) return { enviar() {}, pechar() {} };
  const c = supabase.channel(nome, { config: { broadcast: { self: false } } });
  let listo = false;
  Object.entries(ao.eventos || {}).forEach(([e, f]) => c.on('broadcast', { event: e }, ({ payload }) => f(payload || {})));
  c.subscribe((s) => { listo = s === 'SUBSCRIBED'; ao.estado?.(listo); });
  return {
    enviar(event, payload) {
      if (!listo) return;
      try { c.send({ type: 'broadcast', event, payload })?.catch?.(() => {}); } catch { /* ignórase */ }
    },
    pechar() { try { supabase.removeChannel(c); } catch { /* ignórase */ } },
  };
};

// O que viaxa. ⚠️ Mándase canto PASOU e non a hora de inicio: os reloxos
// de dous móbiles poden levar medio minuto de diferenza.
export function paquete({ rundown, reloxo, nome, estimulo, aviso }, agora) {
  return {
    nome: nome || '', pasado: pasado(reloxo, agora), on: reloxo.on, id: reloxo.id, extra: reloxo.extra, libre: reloxo.libre,
    show: reloxo.sh ? agora - reloxo.sh : 0, estimulo: estimulo || null, aviso: aviso || null,
    pasos: (rundown || []).map(({ id, nombre, minutos, notas, elenco, son, luz, acordes, estimulo: e, bloqueNome }) => ({
      id, nombre, minutos, notas, elenco, son, luz, acordes, estimulo: e, bloqueNome,
    })),
  };
}
// E á chegada vólvese un reloxo coa hora DESTE aparello.
export const desempaquetar = (p, agora) => ({
  ...p, reloxo: { ...RELOXO0, id: p.id, on: p.on, acc: p.on ? 0 : p.pasado, at: p.on ? agora - p.pasado : 0, extra: p.extra, libre: p.libre, sh: p.show ? agora - p.show : 0 },
});

export function abrirAnfitrion({ code, segredo, ler, aoMandar, aoEquipo, aoEstado }) {
  const equipo = new Map();
  let ver = null;
  const emitir = () => ver?.enviar('estado', ler());
  const contar = () => {
    const agora = Date.now();
    equipo.forEach((x, id) => { if (agora - x.t > 25000) equipo.delete(id); });
    aoEquipo?.([...equipo.values()].map((x) => x.rol));
  };
  ver = canle(`improapp-directo-${code}`, {
    eventos: { ola: (m) => { if (m.id) equipo.set(String(m.id).slice(0, 20), { t: Date.now(), rol: String(m.rol || '').slice(0, 12) }); contar(); emitir(); } },
    estado: (ok) => { aoEstado?.(ok); if (ok) emitir(); },
  });
  const mando = canle(`improapp-mando-${code}-${segredo}`, { eventos: { orde: (m) => aoMandar?.(m) } });
  const lat = setInterval(() => { emitir(); contar(); }, 5000);
  return { emitir, pechar() { clearInterval(lat); ver.pechar(); mando.pechar(); } };
}

export function abrirOuvinte({ code, segredo, rol, aoEstado, aoConectar }) {
  const id = azar(8);
  let meuRol = rol;
  const ver = canle(`improapp-directo-${code}`, {
    eventos: { estado: (p) => aoEstado(desempaquetar(p, Date.now())) },
    estado: (ok) => { aoConectar?.(ok); if (ok) ver.enviar('ola', { id, rol: meuRol }); },
  });
  const mando = segredo ? canle(`improapp-mando-${code}-${segredo}`, {}) : null;
  const lat = setInterval(() => ver.enviar('ola', { id, rol: meuRol }), 10000);
  return {
    mandar: (orde) => mando?.enviar('orde', orde),
    cambiarRol(r) { meuRol = r; ver.enviar('ola', { id, rol: r }); },
    pechar() { clearInterval(lat); ver.pechar(); mando?.pechar(); },
  };
}
