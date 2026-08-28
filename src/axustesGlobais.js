// ═══════════════════════════════════════════════════════════════════
// AXUSTES GLOBAIS
// ═══════════════════════════════════════════════════════════════════
// O que decide quen administra e ve todo o mundo. Hoxe: a orde da
// botonera de inicio.
//
// ⚠️ A ORDE NUNCA PODE FACER DESAPARECER UNHA ÁREA.
//
// É a regra que ordena todo o ficheiro. Se se garda unha orde e despois
// se engade unha área nova no código —como pasou con Plano—, esa área
// non está na lista gardada. Aplicando a orde tal cal, **desaparecería
// da botonera** e ninguén relacionaría iso cunha orde gardada hai
// meses: parecería que a actualización rompeu algo.
//
// Así que `aplicarOrde()` non filtra: **ordena**. O que está na lista
// vai primeiro, na súa orde; o que non está vai despois, na orde do
// código. E un id gardado que xa non existe ignórase.
// ═══════════════════════════════════════════════════════════════════

import { supabase } from './supabase.js';
import { ls } from './core.jsx';

export const CLAVE_ORDE = 'orde_areas';
const CACHE = 'impro_axustes_globais';

// ⚠️ Cachéase en local. A botonera é o PRIMEIRO que se pinta: se
// houbese que agardar por unha consulta, vería un oco ou un salto de
// orde en cada arranque. Cárgase da caché e refréscase por detrás.
export const lerCache = () => {
  const v = ls.get(CACHE, null);
  return v && typeof v === 'object' ? v : {};
};

export function ordeGardada() {
  const v = lerCache()[CLAVE_ORDE];
  return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : null;
}

// ⚠️ Ordena, non filtra. Ver a cabeceira.
export function aplicarOrde(areas, orde) {
  const lista = Array.isArray(areas) ? areas : [];
  if (!Array.isArray(orde) || orde.length === 0) return lista;
  const pos = new Map();
  orde.forEach((id, i) => { if (!pos.has(id)) pos.set(id, i); });
  // Índice orixinal como desempate: sen el, dúas áreas fóra da lista
  // gardada quedarían nunha orde que depende do motor.
  return lista
    .map((a, i) => ({ a, i, p: pos.has(a.id) ? pos.get(a.id) : orde.length + i }))
    .sort((x, y) => (x.p - y.p) || (x.i - y.i))
    .map((x) => x.a);
}

// Move un id un posto. Devolve unha lista nova; se xa está no extremo,
// devolve a mesma: non hai nada que gardar nun cambio que non pasa.
export function mover(orde, id, delta) {
  const l = Array.isArray(orde) ? orde.slice() : [];
  const i = l.indexOf(id);
  const j = i + (delta < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= l.length) return orde;
  l[i] = orde[j];
  l[j] = orde[i];
  return l;
}

// ═══════════════════════════════════════════════════════════════════

export async function cargar() {
  try {
    const { data, error } = await supabase.from('axustes_globais').select('clave,valor');
    if (error) return { ok: false, motivo: 'erro', detalle: error.message };
    const out = {};
    (data || []).forEach((f) => { if (f && f.clave) out[f.clave] = f.valor; });
    ls.set(CACHE, out);
    return { ok: true, axustes: out };
  } catch (e) {
    // ⚠️ Non lanza nunca: chámase ao arrancar, e un fallo aquí non pode
    // impedir que se pinte a pantalla de inicio. Queda a caché.
    return { ok: false, motivo: 'sen-rede', detalle: String(e && e.message) };
  }
}

export async function gardar(clave, valor, userId) {
  try {
    const { error } = await supabase.from('axustes_globais')
      .upsert({ clave, valor, updated_by: userId || null }, { onConflict: 'clave' });
    if (error) return { ok: false, detalle: error.message };
    const actual = lerCache();
    ls.set(CACHE, { ...actual, [clave]: valor });
    return { ok: true };
  } catch (e) {
    return { ok: false, detalle: String(e && e.message) };
  }
}

// Volver ao de serie é borrar a fila, non gardar a orde do código: se se
// gardase, quedaría conxelada e a seguinte área nova volvería ao final
// para sempre.
export async function restablecer(clave) {
  try {
    const { error } = await supabase.from('axustes_globais').delete().eq('clave', clave);
    if (error) return { ok: false, detalle: error.message };
    const actual = lerCache();
    delete actual[clave];
    ls.set(CACHE, actual);
    return { ok: true };
  } catch (e) {
    return { ok: false, detalle: String(e && e.message) };
  }
}
