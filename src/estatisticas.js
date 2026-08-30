// ═══════════════════════════════════════════════════════════════════
// estatisticas.js — acceso a datos da observación
// ═══════════════════════════════════════════════════════════════════
// ⚠️ A PARTE QUE IMPORTA DESTE FICHEIRO É A CAIXA DE SAÍDA.
//
// Rexístrase EN DIRECTO, cunha persoa mirando unha escena. Se un
// evento depende de que a rede responda, pasa unha destas dúas:
//
//   · ou a interface espera, e quen observa perde a acción seguinte
//     mirando unha rodiña;
//   · ou o evento pérdese en silencio e a estatística queda mal sen
//     que ninguén o saiba.
//
// As dúas son inaceptables nunha sala con público. Así que cada evento
// gárdase PRIMEIRO no aparello e mándase despois. Se falla, queda na
// cola e reténtase. A pantalla non agarda nunca.
//
// É a mesma lección que a reserva local da Wikipedia: un xerador que
// depende da rede déixate tirado diante do público.

import { supabase } from './supabase.js';
import { ls } from './core.jsx';

const COLA = 'impro_obs_cola';

const erro = (e) => ({ ok: false, erro: e?.message || String(e) });

// ── COMPETICIÓNS ────────────────────────────────────────────────────
export async function listarCompeticions() {
  const { data, error } = await supabase
    .from('obs_competicions').select('*')
    .order('created_at', { ascending: false });
  if (error) { console.warn('[obs] competicions:', error.message); return { entradas: [], motivo: 'erro' }; }
  return { entradas: data || [], motivo: (data || []).length ? 'ok' : 'baleiro' };
}

export async function crearCompeticion(campos, userId) {
  const { data, error } = await supabase
    .from('obs_competicions').insert({ ...campos, dono: userId }).select().single();
  return error ? erro(error) : { ok: true, competicion: data };
}

export async function gardarCompeticion(id, campos) {
  const { error } = await supabase.from('obs_competicions').update(campos).eq('id', id);
  return error ? erro(error) : { ok: true };
}

export async function borrarCompeticion(id) {
  const { error } = await supabase.from('obs_competicions').delete().eq('id', id);
  return error ? erro(error) : { ok: true };
}

// ── CARGA COMPLETA DUNHA COMPETICIÓN ────────────────────────────────
// ⚠️ Todo dunha vez, e a propósito. Durante o rexistro non se pode
// depender de que unha consulta chegue a tempo: o que faga falta ten
// que estar xa no aparello antes de empezar a impro.
export async function cargarCompeticion(id) {
  const [comp, persoas, metricas, sesions] = await Promise.all([
    supabase.from('obs_competicions').select('*').eq('id', id).maybeSingle(),
    supabase.from('obs_persoas').select('*').eq('competicion_id', id).order('orde'),
    supabase.from('obs_metricas').select('*').eq('competicion_id', id).order('orde'),
    supabase.from('obs_sesions').select('*').eq('competicion_id', id).order('orde'),
  ]);
  const sesionIds = (sesions.data || []).map((s) => s.id);
  let impros = []; let improPersoas = []; let eventos = [];
  if (sesionIds.length) {
    const [i, e] = await Promise.all([
      supabase.from('obs_impros').select('*').in('sesion_id', sesionIds).order('orde'),
      supabase.from('obs_eventos').select('*').eq('competicion_id', id).order('ts'),
    ]);
    impros = i.data || [];
    eventos = e.data || [];
    if (impros.length) {
      const { data } = await supabase.from('obs_impro_persoas').select('*')
        .in('impro_id', impros.map((x) => x.id));
      improPersoas = data || [];
    }
  }
  return {
    competicion: comp.data || null,
    persoas: persoas.data || [],
    metricas: metricas.data || [],
    sesions: sesions.data || [],
    impros,
    improPersoas,
    eventos,
  };
}

// ── FILLOS ──────────────────────────────────────────────────────────
const crea = (taboa) => async (campos) => {
  const { data, error } = await supabase.from(taboa).insert(campos).select().single();
  return error ? erro(error) : { ok: true, fila: data };
};
const garda = (taboa) => async (id, campos) => {
  const { error } = await supabase.from(taboa).update(campos).eq('id', id);
  return error ? erro(error) : { ok: true };
};
const borra = (taboa) => async (id) => {
  const { error } = await supabase.from(taboa).delete().eq('id', id);
  return error ? erro(error) : { ok: true };
};

export const crearPersoa = crea('obs_persoas');
export const gardarPersoa = garda('obs_persoas');
export const borrarPersoa = borra('obs_persoas');

export const crearSesion = crea('obs_sesions');
export const gardarSesion = garda('obs_sesions');
export const borrarSesion = borra('obs_sesions');

export const crearImpro = crea('obs_impros');
export const gardarImpro = garda('obs_impros');
export const borrarImpro = borra('obs_impros');

export const crearMetrica = crea('obs_metricas');
export const gardarMetrica = garda('obs_metricas');
// ⚠️ Sen `borrarMetrica` a propósito. Unha métrica con eventos non se
// borra: arquívase (`arquivada: true`). Borrala levaría por diante
// observacións que xa non se poden repetir, porque a impro rematou.
export const arquivarMetrica = (id) => garda('obs_metricas')(id, { arquivada: true, activa: false });

// ── ALIÑACIÓN ───────────────────────────────────────────────────────
// ⚠️ Substitúese enteira en vez de facer diferenzas. Son tres ou catro
// filas por impro: fusionar sería máis código e máis xeitos de que
// quede a metade.
export async function gardarAliñacion(improId, persoaIds) {
  await supabase.from('obs_impro_persoas').delete().eq('impro_id', improId);
  if (!persoaIds.length) return { ok: true };
  const { error } = await supabase.from('obs_impro_persoas')
    .insert(persoaIds.map((persoa_id) => ({ impro_id: improId, persoa_id })));
  return error ? erro(error) : { ok: true };
}

// ═══════════════════════════════════════════════════════════════════
// A CAIXA DE SAÍDA
// ═══════════════════════════════════════════════════════════════════

export const lerCola = () => {
  const c = ls.get(COLA, []);
  return Array.isArray(c) ? c : [];
};
const escribirCola = (c) => ls.set(COLA, c.slice(-500));

/**
 * Rexistra un evento. Devolve INMEDIATAMENTE, sempre.
 *
 * ⚠️ O `id` xérase aquí, no cliente, e non na base de datos. Fai falta
 * para dúas cousas que só se poden facer con el: desfacer un evento que
 * aínda non chegou ao servidor, e que un reintento non cree un
 * duplicado. Sen id local, «desfacer» tería que agardar a que a rede
 * respondese, que é xusto o que non se pode facer aquí.
 */
export function rexistrar(evento) {
  const fila = {
    id: (globalThis.crypto?.randomUUID?.() || `loc-${Date.now()}-${Math.random().toString(36).slice(2)}`),
    ts: new Date().toISOString(),
    ...evento,
  };
  escribirCola([...lerCola(), fila]);
  enviarCola();
  return fila;
}

/** Desfacer. Se aínda está na cola, quítase; se xa se enviou, bórrase. */
export async function desfacer(id) {
  const cola = lerCola();
  const quedaba = cola.some((e) => e.id === id);
  if (quedaba) escribirCola(cola.filter((e) => e.id !== id));
  const { error } = await supabase.from('obs_eventos').delete().eq('id', id);
  // Que non estivese no servidor non é un erro: pode que nunca chegase.
  if (error && !quedaba) return erro(error);
  return { ok: true };
}

// ⚠️ UN SÓ ENVÍO Á VEZ, E `await` SIGNIFICA «XA ESTÁ ENVIADO».
//
// A primeira versión, se xa había un envío en marcha, devolvía ao
// instante. Parecía razoable e non o era: `rexistrar()` chama a
// `enviarCola()` sen agardar, así que dous toques seguidos —o normal
// nunha impro— caen xusto aí, e quen despois fixese `await enviarCola()`
// recibía un «feito» co evento aínda sen saír. O contador de pendentes
// daría cero coa cola chea, que é a peor mentira posible xusto antes de
// pechar a tablet.
//
// Agora quen chama mentres hai un envío en marcha recibe ESE mesmo
// envío, e o bucle segue mentres quede algo. Detectouno unha proba.
let actual = null;

export function enviarCola() {
  if (actual) return actual;
  actual = correrCola();
  return actual;
}

async function correrCola() {
  let enviados = 0;
  try {
    // Tope de voltas: se alguén segue rexistrando sen parar, mellor
    // devolver e deixar que o temporizador siga que quedar aquí dentro.
    for (let volta = 0; volta < 5; volta++) {
      const cola = lerCola();
      if (!cola.length) return { enviados, quedan: 0 };
      // ⚠️ `upsert` e non `insert`: se un envío chegou pero a resposta
      // se perdeu, o reintento atoparía o id xa posto. Con `insert`
      // sería erro de clave duplicada e o evento quedaría atascado para
      // sempre, bloqueando todos os de detrás.
      const { error } = await supabase.from('obs_eventos')
        .upsert(cola, { onConflict: 'id', ignoreDuplicates: false });
      if (error) {
        console.warn('[obs] a cola queda para despois:', error.message);
        // Sen rede non se reintenta en bucle: non arranxa nada e queima
        // a batería dunha tablet que ten que durar todo o show. Diso
        // encárgase o temporizador da pantalla.
        return { enviados, quedan: lerCola().length, erro: error.message };
      }
      // ⚠️ Só se quita o que se enviou. Se durante o envío entraron
      // eventos novos, quedan: baleirar a cola enteira perderíaos.
      const ids = new Set(cola.map((e) => e.id));
      escribirCola(lerCola().filter((e) => !ids.has(e.id)));
      enviados += cola.length;
    }
    return { enviados, quedan: lerCola().length };
  } finally {
    actual = null;
  }
}
