// ============================================================
// db.js — Capa de datos Supabase para ImproApp
// Substitúe localStorage de forma transparente.
// Patrón: escribe en Supabase + localStorage (fallback offline)
// ============================================================

import { supabase } from './supabase.js';

const ls = {
  get: (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

// ─────────────────────────────────────────────
// HELPER: user_id actual
// ─────────────────────────────────────────────
async function uid() {
  try {
    const { data } = await supabase.auth.getUser();
    return data?.user?.id || null;
  } catch { return null; }
}


// ─────────────────────────────────────────────
// ESTÍMULOS DE USUARIO
// ─────────────────────────────────────────────
export async function getUserStimuli() {
  try {
    const { data, error } = await supabase.from('user_stimuli').select('*');
    if (error) throw error;
    // Reconstruír o formato que usa a app
    const result = {};
    for (const row of data) {
      if (row.tipo === 'add') {
        result[row.cat] = result[row.cat] || { simple: [], plus: [] };
        result[row.cat][row.nivel] = [...(result[row.cat][row.nivel] || []), row.texto];
      } else if (row.tipo === 'edit') {
        const key = `${row.cat}_edits`;
        result[key] = result[key] || {};
        result[key][row.nivel] = result[key][row.nivel] || {};
        result[key][row.nivel][row.orig_idx] = row.texto;
      } else if (row.tipo === 'delete') {
        const key = `${row.cat}_deleted`;
        result[key] = result[key] || {};
        result[key][row.nivel] = [...(result[key][row.nivel] || []), row.orig_idx];
      }
    }
    ls.set('impro_user_stimuli', result);
    return result;
  } catch {
    return ls.get('impro_user_stimuli', {});
  }
}

export async function addUserStimulus(cat, nivel, texto) {
  ls.set('impro_user_stimuli', (() => {
    const u = ls.get('impro_user_stimuli', {});
    u[cat] = u[cat] || { simple: [], plus: [] };
    u[cat][nivel] = [...(u[cat][nivel] || []), texto];
    return u;
  })());
  try {
    const u = await uid();
    await supabase.from('user_stimuli').insert({ cat, nivel, texto, tipo: 'add', user_id: u });
  } catch {}
}

export async function editUserStimulus(cat, nivel, orig_idx, texto, isBase) {
  try {
    if (isBase) {
      await supabase.from('user_stimuli').upsert({ cat, nivel, orig_idx, texto, tipo: 'edit' });
    } else {
      await supabase.from('user_stimuli')
        .update({ texto })
        .eq('cat', cat).eq('nivel', nivel).eq('orig_idx', orig_idx).eq('tipo', 'add');
    }
  } catch {}
}

export async function deleteUserStimulus(cat, nivel, orig_idx, isBase) {
  try {
    if (isBase) {
      await supabase.from('user_stimuli').insert({ cat, nivel, orig_idx, texto: '', tipo: 'delete' });
    } else {
      await supabase.from('user_stimuli')
        .delete()
        .eq('cat', cat).eq('nivel', nivel).eq('orig_idx', orig_idx).eq('tipo', 'add');
    }
  } catch {}
}

// ─────────────────────────────────────────────
// DINÁMICAS
// ─────────────────────────────────────────────
// As dinámicas viven na base de datos (supabase_dinamicas_seed.sql). Xa non
// hai catálogo no código: DINAMICAS_BASE desapareceu de datos.js (A04).
//
// A cadea de reserva é agora: Supabase → caché de localStorage → baleiro.
// Cando queda baleiro NON se disimula: `motivo` di por que, e a interface
// amosa un aviso.
//
// Devolve un array que ademais leva .dinamicas, .erro, .motivo e .desdeCache,
// para que non importe como o consuma quen chame (o patrón de sempre).
//
//   motivo: null | 'baleira' | 'sen-conexion'
function resultadoDin(lista, erro, motivo, desdeCache) {
  const out = Array.isArray(lista) ? lista.slice() : [];
  Object.defineProperty(out, 'dinamicas', { value: out, enumerable: false });
  Object.defineProperty(out, 'erro', { value: erro || null, enumerable: false });
  Object.defineProperty(out, 'motivo', { value: motivo || null, enumerable: false });
  Object.defineProperty(out, 'desdeCache', { value: !!desdeCache, enumerable: false });
  return out;
}

function normalizarDin(d) {
  return {
    ...d,
    id: String(d.id),
    pasos: Array.isArray(d.pasos) ? d.pasos : [],
    variantes: Array.isArray(d.variantes) ? d.variantes : [],
    duracion: Number(d.duracion) || 10,
  };
}

// O parámetro mantense aínda que non se use: se algún ficheiro quedase sen
// actualizar e seguise chamando getDinamicas(ALGO), a chamada segue sendo
// válida en vez de rebentar. Mesma razón pola que cargarCategorias devolve
// un array con propiedades.
const COLS_DIN = 'id,nombre,descripcion,tipo,duracion,objetivo,variantes,favorita,es_base,created_at,user_id,compartida,proposta_compartir,participantes,pasos,notas,autoria,licencia,fuente,orde';
const idiomaActivo = () => ls.get('impro_lang', 'gl') || 'gl';

export async function getDinamicas(_base, idioma) {
  const lang = /^[a-z]{2}$/.test(idioma || '') ? idioma : idiomaActivo();
  try {
    const { data, error } = await supabase
      .from('dinamicas').select(lang === 'es' ? COLS_DIN : `${COLS_DIN},trad:i18n->${lang}`).order('orde', { ascending: true });
    if (error) throw error;
    if (data && data.length) {
      const lista = data.map((d) => normalizarDin({ ...d, trad_lang: lang }));
      ls.set('impro_dinamicas_v2', lista);
      return resultadoDin(lista, null, null, false);
    }
    // A táboa respondeu pero está baleira: falta executar a sementeira.
    // Se hai caché dunha visita anterior úsase, pero avisando.
    const cache = ls.get('impro_dinamicas_v2', []);
    if (Array.isArray(cache) && cache.length) {
      return resultadoDin(cache.map(normalizarDin), null, 'baleira', true);
    }
    return resultadoDin([], null, 'baleira', false);
  } catch (e) {
    console.warn('[db] getDinamicas:', e?.message);
    const cache = ls.get('impro_dinamicas_v2', []);
    if (Array.isArray(cache) && cache.length) {
      return resultadoDin(cache.map(normalizarDin), e?.message || null, 'sen-conexion', true);
    }
    return resultadoDin([], e?.message || null, 'sen-conexion', false);
  }
}

// Recarga forzada: bota a caché antes de preguntar. É o que fan agora os
// botóns ↺ da Guía e de Admin, que antes «restauraban» ao catálogo do
// código. Sen ese catálogo, restaurar é volver preguntarlle á base.
export async function recargarDinamicas(idioma) {
  try { localStorage.removeItem('impro_dinamicas_v2'); } catch { /* modo privado */ }
  return getDinamicas(null, idioma);
}

export async function saveDinamica(d) {
  // `trad`/`trad_lang` son do navegador: na base van xuntos en `i18n`.
  const { trad, trad_lang: tradLang, ...fila } = d;
  ls.set('impro_dinamicas_v2', (() => {
    const all = ls.get('impro_dinamicas_v2', []);
    const idx = all.findIndex(x => x.id === d.id);
    return idx >= 0 ? all.map(x => x.id === d.id ? d : x) : [...all, d];
  })());
  try {
    const u = await uid();
    if (trad && tradLang && tradLang !== 'es') {
      // Lese antes de escribir: as outras linguas non se poden perder.
      const { data, error } = await supabase.from('dinamicas').select('i18n').eq('id', String(d.id)).maybeSingle();
      if (!error) fila.i18n = { ...(data?.i18n || {}), [tradLang]: trad };
    }
    await supabase.from('dinamicas').upsert({ ...fila, id: String(d.id), user_id: u });
  } catch {}
}

export async function deleteDinamica(id) {
  ls.set('impro_dinamicas_v2', ls.get('impro_dinamicas_v2', []).filter(d => d.id !== id));
  try {
    await supabase.from('dinamicas').delete().eq('id', String(id));
  } catch {}
}

// ─────────────────────────────────────────────
// SESIÓNS
// ─────────────────────────────────────────────
export async function getSesiones() {
  try {
    const { data, error } = await supabase.from('sesiones').select('*').order('created_at', { ascending: false }).limit(30);
    if (error) throw error;
    ls.set('impro_sesiones', data || []);
    return data || [];
  } catch {
    return ls.get('impro_sesiones', []);
  }
}

export async function saveSesion(entry) {
  ls.set('impro_sesiones', [entry, ...ls.get('impro_sesiones', [])].slice(0, 30));
  try {
    const u = await uid();
    await supabase.from('sesiones').insert({ ...entry, user_id: u });
  } catch {}
}

// ─────────────────────────────────────────────
// GRUPOS
// ─────────────────────────────────────────────
// ⚠️ Desde dec. 2026 un grupo ten MEMBROS con conta (grupo_membros) e
// pode ser público ou privado con contrasinal. «Os meus grupos» son
// aqueles nos que estou, non só os que creei: por iso vai por RPC.
// Se a RPC aínda non existe (migración sen aplicar), lese a táboa como
// antes, para non deixar a pestana baleira.
export async function getGrupos() {
  try {
    const { data, error } = await supabase.rpc('grupos_meus');
    if (!error) {
      ls.set('impro_grupos', data || []);
      return data || [];
    }
    const r = await supabase.from('grupos').select('*').order('created_at');
    if (r.error) throw r.error;
    ls.set('impro_grupos', r.data || []);
    return r.data || [];
  } catch {
    return ls.get('impro_grupos', []);
  }
}

export const novoIdGrupo = () => (crypto.randomUUID ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  }));

// Devolve unha clave de erro para t(): grupos.erro.*
const ERROS_UNIRSE = ['xa', 'non_existe', 'contrasinal', 'pechado', 'limite', 'sen_conta'];
export async function buscarGrupos(texto = '') {
  try {
    const { data, error } = await supabase.rpc('grupos_buscar', { p_texto: texto });
    if (error) throw error;
    return { grupos: data || [] };
  } catch (e) {
    return { grupos: [], erro: e?.message || String(e) };
  }
}

export async function unirseGrupo(id, contrasinal) {
  try {
    const { data, error } = await supabase.rpc('grupo_unirse', { p_grupo: id, p_contrasinal: contrasinal || null });
    if (error) throw error;
    return data === 'ok' ? { ok: true } : { ok: false, erro: ERROS_UNIRSE.includes(data) ? data : 'xenerico' };
  } catch {
    return { ok: false, erro: 'xenerico' };
  }
}

export async function sairGrupo(id) {
  try {
    const u = await uid();
    const { error } = await supabase.from('grupo_membros').delete().eq('grupo_id', id).eq('user_id', u);
    return !error;
  } catch { return false; }
}

export async function expulsarDoGrupo(id, userId) {
  try {
    const { error } = await supabase.from('grupo_membros').delete().eq('grupo_id', id).eq('user_id', userId);
    return !error;
  } catch { return false; }
}

export async function poñerContrasinalGrupo(id, contrasinal) {
  try {
    const { data, error } = await supabase.rpc('grupo_contrasinal', { p_grupo: id, p_contrasinal: contrasinal || '' });
    return !error && data === true;
  } catch { return false; }
}

export async function membrosGrupo(id) {
  try {
    const { data, error } = await supabase.rpc('grupo_membros_lista', { p_grupo: id });
    if (error) throw error;
    return data || [];
  } catch { return []; }
}

// Admin: todos os grupos de todos os usuarios, con datos do dono.
// Require a política grupos_select con "or public.is_admin()" (supabase_universo_patch.sql)
export async function listarTodosGrupos() {
  try {
    const { data, error } = await supabase
      .from('grupos')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    const filas = data || [];
    const ids = [...new Set(filas.map(f => f.user_id).filter(Boolean))];
    if (ids.length === 0) return filas;
    const { data: perfis } = await supabase.from('perfis').select('id,nome,email').in('id', ids);
    const mapa = Object.fromEntries((perfis || []).map(p => [p.id, p]));
    return filas.map(f => ({ ...f, perfis: f.user_id ? mapa[f.user_id] : null }));
  } catch (e) {
    console.warn('[db] listarTodosGrupos:', e?.message);
    return [];
  }
}

// ⚠️ Só se envían as columnas da táboa: a lista de «os meus grupos»
// trae ademais `rol` e `n_membros`, que non existen en `grupos`.
// O dono non se reescribe ao editar: se un admin edita un grupo alleo,
// seguiría sendo de quen o creou.
export async function saveGrupo(g) {
  ls.set('impro_grupos', (() => {
    const all = ls.get('impro_grupos', []);
    const idx = all.findIndex(x => x.id === g.id);
    return idx >= 0 ? all.map(x => x.id === g.id ? g : x) : [...all, g];
  })());
  const fila = {
    id: g.id, nombre: g.nombre, color: g.color || null,
    miembros: g.miembros || [], publico: !!g.publico,
    descricion: g.descricion || null,
  };
  try {
    const u = await uid();
    const existe = await supabase.from('grupos').select('id').eq('id', g.id).maybeSingle();
    const { error } = existe.data
      ? await supabase.from('grupos').update(fila).eq('id', g.id)
      : await supabase.from('grupos').insert({ ...fila, user_id: u });
    if (error) return { ok: false, erro: /limite_grupos_creados/.test(error.message) ? 'limiteCrear' : 'xenerico' };
    return { ok: true };
  } catch { return { ok: false, erro: 'xenerico' }; }
}

// A compañía do Universo á que corresponde o grupo. Lese á parte porque
// `grupos_meus` non a devolve, e cambiar o que devolve unha función SQL
// obriga a borrala e refacela.
export async function companiasDosGrupos(ids) {
  if (!ids?.length) return {};
  try {
    const { data, error } = await supabase.from('grupos').select('id,universo_id').in('id', ids);
    if (error) throw error;
    return Object.fromEntries((data || []).filter((g) => g.universo_id).map((g) => [g.id, g.universo_id]));
  } catch { return {}; }
}
export async function poñerCompania(grupoId, universoId) {
  try {
    const { error } = await supabase.from('grupos').update({ universo_id: universoId || null }).eq('id', grupoId);
    return !error;
  } catch { return false; }
}

export async function deleteGrupo(id) {
  ls.set('impro_grupos', ls.get('impro_grupos', []).filter(g => g.id !== id));
  try {
    await supabase.from('grupos').delete().eq('id', id);
  } catch {}
}

// ─────────────────────────────────────────────
// ESTATÍSTICAS
// ─────────────────────────────────────────────
export async function trackGenSupa(cat, grupoId) {
  // localStorage (síncrono, inmediato)
  const s = ls.get('impro_stats', { cats: {}, total: 0, mins: 0 });
  s.cats[cat] = (s.cats[cat] || 0) + 1;
  s.total = (s.total || 0) + 1;
  ls.set('impro_stats', s);
  if (grupoId) {
    const gs = ls.get('impro_stats_grupos', {});
    gs[grupoId] = gs[grupoId] || { cats: {} };
    gs[grupoId].cats[cat] = (gs[grupoId].cats[cat] || 0) + 1;
    ls.set('impro_stats_grupos', gs);
  }
  // ⚠️ Antes: `supabase.rpc(...).catch(...)`. supabase-js NON rexeita
  // a promesa cando a RPC falla: resolve con `{error}`. A función non
  // existía, o `.catch` nunca saltaba e o contador global quedou en 0
  // desde sempre. Agora a táboa só se escribe por estas dúas funcións
  // (RLS), así que tampouco hai reserva con update directo.
  try {
    const { error } = await supabase.rpc('increment_stat_cat', { p_cat: cat });
    if (error) console.warn('[db] increment_stat_cat:', error.message);
  } catch {}
}

export async function trackMinsSupa(mins) {
  const s = ls.get('impro_stats', { cats: {}, total: 0, mins: 0 });
  s.mins = (s.mins || 0) + mins;
  ls.set('impro_stats', s);
  try {
    const { error } = await supabase.rpc('increment_stat_mins', { p_mins: Math.round(mins) });
    if (error) console.warn('[db] increment_stat_mins:', error.message);
  } catch {}
}

// ─────────────────────────────────────────────
// ─────────────────────────────────────────────
// SALAS QR (substitúe window.storage)
// ─────────────────────────────────────────────
// Alfabeto sen O/0/I/1: o código dítase en voz alta nun show.
const ALFABETO_SALA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function xerarCodigo() {
  const r = new Uint32Array(4);
  crypto.getRandomValues(r);
  let c = '';
  for (let i = 0; i < 4; i++) c += ALFABETO_SALA[r[i] % ALFABETO_SALA.length];
  return c;
}

// ⚠️ UN SÓ SITIO PARA ABRIR SALAS. QR xa o facía ben, pero o Modo Show
// tiña a súa propia versión: código con `Math.random().toString(36)`
// (podía saír de menos de 4 letras, inaccesible para o público), sen
// mirar colisións e sen comprobar o erro do insert. Era o mesmo fallo
// das salas fantasma (B18) noutra porta.
//
// Devolve `{ code }` ou `{ erro }`, cunha clave de texto para `t()`.
export async function abrirSalaNova(config = null) {
  const u = await uid();
  if (!u) return { erro: 'qr.erroLogin' };
  for (let i = 0; i < 8; i++) {
    const code = xerarCodigo();
    const { error } = await supabase.from('salas')
      .insert({ code, open: true, config, user_id: u });
    if (!error) return { code };
    // 23505: o código xa está nunha sala viva. Próbase outro.
    if (error.code !== '23505') {
      console.error('abrirSala:', error);
      return { erro: 'qr.erroAbrir' };
    }
  }
  return { erro: 'qr.erroCodigo' };
}

// Mantense polo nome antigo: devolve true/false.
export async function abrirSala(code) {
  try {
    const u = await uid();
    const { error } = await supabase.from('salas').insert({ code, open: true, user_id: u });
    return !error;
  } catch (e) {
    console.error('abrirSala:', e);
    return false;
  }
}

// Quen abriu a sala pode retirar unha proposta (RLS `propostas_delete`).
export async function descartarProposta(id) {
  try {
    const { error } = await supabase.from('propostas').delete().eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

export const LONX_MAX_PROPOSTA = 200;

export async function cerrarSala(code, propuestas) {
  try {
    await supabase.from('salas').update({ open: false, closed_at: new Date().toISOString() }).eq('code', code);
    // Gardar historial
    const entry = {
      sala_code: code,
      fecha: new Date().toLocaleDateString('es-ES'),
      propostas: propuestas,
    };
    const u = await uid();
    await supabase.from('historial_salas').insert({ ...entry, user_id: u });
    return true;
  } catch {
    return false;
  }
}

export async function getSalaStatus(code) {
  try {
    const { data, error } = await supabase.from('salas').select('open').eq('code', code).single();
    if (error) return null;
    return data;
  } catch {
    return null;
  }
}

export async function enviarProposta(salaCode, texto, cat, nivel) {
  try {
    const { error } = await supabase.from('propostas').insert({
      sala_code: salaCode,
      texto: String(texto).slice(0, LONX_MAX_PROPOSTA),
      cat,
      nivel,
    });
    return !error;
  } catch {
    return false;
  }
}

export async function getPropostas(salaCode) {
  try {
    const { data, error } = await supabase
      .from('propostas')
      .select('*')
      .eq('sala_code', salaCode)
      .order('created_at');
    if (error) return [];
    return data || [];
  } catch {
    return [];
  }
}

export function subscribeToPropostas(salaCode, callback) {
  const channel = supabase
    .channel(`propostas:${salaCode}`)
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'propostas',
      filter: `sala_code=eq.${salaCode}`,
    }, payload => {
      callback(payload.new);
    })
    .subscribe();
  return () => supabase.removeChannel(channel);
}

export async function getHistorialSalas() {
  try {
    const { data, error } = await supabase
      .from('historial_salas')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throw error;
    return data || [];
  } catch {
    return ls.get('impro_historial', []);
  }
}

// ─────────────────────────────────────────────
// FAVORITOS (localStorage + conta)
// ─────────────────────────────────────────────
// localStorage segue sendo a fonte inmediata: a pantalla non espera á
// rede. Con conta, ademais, gárdanse nunha fila por persoa en
// `favoritos`, para non perdelos ao cambiar de móbil ou borrar datos.
//
// ⚠️ Ao entrar FÚNDENSE, non se substitúen: se a nube gañase sempre,
// os favoritos gardados sen conta neste móbil desaparecerían; se gañase
// o local, os doutro dispositivo. Os estímulos identifícanse pola
// palabra e a categoría, non polo id, porque o mesmo favorito creado en
// dous móbiles ten dous ids distintos.
export const getFavoritos = () => ls.get('impro_favoritos', []);
export const saveFavoritos = (f) => { ls.set('impro_favoritos', f); gardarFavoritosNube(); };
export const getFavDins = () => ls.get('impro_fav_dins', []);
export const saveFavDins = (f) => { ls.set('impro_fav_dins', f); gardarFavoritosNube(); };

const chaveFav = (f) => `${f.cat || ''}|${f.word || f.texto || ''}`.toLowerCase();

export function fundirFavoritos(a = [], b = []) {
  const vistos = new Set();
  const out = [];
  for (const f of [...a, ...b]) {
    const k = chaveFav(f);
    if (vistos.has(k)) continue;
    vistos.add(k);
    out.push(f);
  }
  return out.sort((x, y) => (y.ts || 0) - (x.ts || 0));
}

let temporizadorFav = null;
function gardarFavoritosNube() {
  clearTimeout(temporizadorFav);
  temporizadorFav = setTimeout(async () => {
    try {
      const u = await uid();
      if (!u) return;
      const { error } = await supabase.from('favoritos').upsert({
        user_id: u,
        estimulos: getFavoritos(),
        dinamicas: getFavDins(),
        actualizado: new Date().toISOString(),
      });
      if (error) console.warn('[db] favoritos:', error.message);
    } catch { /* sen rede: queda en local */ }
  }, 800);
}

// Chámase ao entrar na conta. Devolve as dúas listas xa fundidas.
export async function sincronizarFavoritos() {
  const local = { estimulos: getFavoritos(), dinamicas: getFavDins() };
  try {
    const u = await uid();
    if (!u) return local;
    const { data, error } = await supabase.from('favoritos')
      .select('estimulos,dinamicas').eq('user_id', u).maybeSingle();
    if (error) { console.warn('[db] favoritos:', error.message); return local; }
    const out = {
      estimulos: fundirFavoritos(local.estimulos, data?.estimulos || []),
      dinamicas: [...new Set([...local.dinamicas, ...(data?.dinamicas || [])])],
    };
    ls.set('impro_favoritos', out.estimulos);
    ls.set('impro_fav_dins', out.dinamicas);
    gardarFavoritosNube();
    return out;
  } catch {
    return local;
  }
}

// ─────────────────────────────────────────────
// TIPOS DE DINÁMICA (configurables desde Admin)
// ─────────────────────────────────────────────
// Antes eran unha constante no código. `Object.keys(colorTipo)` devolvía
// unha lista baleira porque colorTipo é unha función, non un obxecto, e o
// desplegable de tipos quedaba sen opcións: non se podía asignar tipo a
// ningunha dinámica.
const TIPOS_FALLBACK = [
  {id:'calentamiento',nome:'Quecemento',  emoji:'🔥',cor:'warn',  orde:10,activo:true},
  {id:'entrenamiento',nome:'Adestramento',emoji:'💪',cor:'info',  orde:20,activo:true},
  {id:'juego',        nome:'Xogo',        emoji:'🎲',cor:'ok',    orde:30,activo:true},
  {id:'formato',      nome:'Formato',     emoji:'🎬',cor:'accent',orde:40,activo:true},
  {id:'musical',      nome:'Musical',     emoji:'🎵',cor:'alt',   orde:50,activo:true},
  {id:'pausa',        nome:'Pausa',       emoji:'☕',cor:'muted', orde:60,activo:true},
  {id:'cierre',       nome:'Peche',       emoji:'🌙',cor:'danger',orde:70,activo:true},
];

function resultadoTipos(lista, erro) {
  const out = (Array.isArray(lista) && lista.length) ? lista.slice() : TIPOS_FALLBACK.slice();
  Object.defineProperty(out, 'tipos', { value: out, enumerable: false });
  Object.defineProperty(out, 'erro', { value: erro || null, enumerable: false });
  return out;
}

// Os nomes dos tipos saen no idioma activo. `orixinal` é para Admin, que
// edita o nome base e non pode gardar enriba unha tradución.
const tiposNoIdioma = (l, orix) => (orix ? l : (l || []).map((x) => (
  x?.nomes?.[idiomaActivo()] ? { ...x, nome: x.nomes[idiomaActivo()] } : x)));

export async function cargarTiposDinamica({ orixinal = false } = {}) {
  try {
    const { data, error } = await supabase.from('dinamicas_tipos').select('*').order('orde');
    if (error) throw error;
    if (data && data.length) { ls.set('impro_tipos_din', data); return resultadoTipos(tiposNoIdioma(data, orixinal), null); }
    return resultadoTipos(tiposNoIdioma(ls.get('impro_tipos_din', []), orixinal), null);
  } catch (e) {
    console.warn('[db] cargarTiposDinamica:', e?.message);
    return resultadoTipos(tiposNoIdioma(ls.get('impro_tipos_din', []), orixinal), e?.message || 'Erro descoñecido');
  }
}

// ⚠️ Cando cambian os tipos hai que avisar a quen os teña cargados.
// Guía, Sesións e as dúas táboas de Admin cárganos ao montarse; crear
// un tipo novo non lles chegaba, e o desplegable quedaba coa lista
// vella. Non se puido reproducir a causa exacta —  caché local ou
// compoñente que non remonta—  así que se cobren as dúas: bótase a
// caché e avísase por evento.
function avisarTiposCambiados() {
  try { ls.del ? ls.del('impro_tipos_din') : localStorage.removeItem('impro_tipos_din'); }
  catch (e) { /* modo privado */ }
  try { window.dispatchEvent(new CustomEvent('impro:tiposDinamica')); }
  catch (e) { /* fóra do navegador */ }
}

export function aoCambiarTipos(f) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('impro:tiposDinamica', f);
  return () => window.removeEventListener('impro:tiposDinamica', f);
}

export async function gardarTipoDinamica(t) {
  const fila = {
    id: t.id, nome: t.nome, emoji: t.emoji || '🎯',
    descricion: t.descricion || '', cor: t.cor || 'accent',
    orde: Number(t.orde) || 100, activo: t.activo !== false,
  };
  const { error } = await supabase.from('dinamicas_tipos').upsert(fila);
  if (error) console.error('[db] gardarTipoDinamica:', error.message);
  else avisarTiposCambiados();
  return !error;
}

// Non se pode borrar un tipo en uso: deixaría dinámicas orfas.
export async function borrarTipoDinamica(id) {
  const { count } = await supabase
    .from('dinamicas').select('id', { count: 'exact', head: true }).eq('tipo', id);
  if (count > 0) return { ok: false, motivo: `Hai ${count} dinámicas deste tipo.` };
  const { error } = await supabase.from('dinamicas_tipos').delete().eq('id', id);
  if (!error) avisarTiposCambiados();
  return { ok: !error, motivo: error?.message };
}


// Gardado en lote de dinámicas, para a táboa masiva. Fila a fila: se unha
// falla, as demais aplícanse igual e devólvese o detalle.
export async function gardarLoteDinamicas(filas) {
  const r = { gardadas: 0, creadas: 0, erros: [] };
  for (const f of filas) {
    const fila = {
      nombre: f.nombre, tipo: f.tipo,
      duracion: Number(f.duracion) || 10,
      participantes: f.participantes || 'grupo',
      descripcion: f.descripcion || '',
      pasos: Array.isArray(f.pasos) ? f.pasos : [],
      objetivo: f.objetivo || null,
      variantes: Array.isArray(f.variantes) ? f.variantes : [],
      notas: f.notas || null, autoria: f.autoria || null,
      licencia: f.licencia || null, fuente: f.fuente || null,
    };
    if (f.id && !String(f.id).startsWith('nova-')) {
      const { error } = await supabase.from('dinamicas').update(fila).eq('id', f.id);
      if (error) r.erros.push({ nome: f.nombre, msg: error.message }); else r.gardadas++;
    } else {
      const { data: { user } = {} } = await supabase.auth.getUser();
      const { error } = await supabase.from('dinamicas')
        .insert({ ...fila, id: String(Date.now()) + Math.random().toString(36).slice(2, 6), user_id: user?.id || null });
      if (error) r.erros.push({ nome: f.nombre, msg: error.message }); else r.creadas++;
    }
  }
  return r;
}
