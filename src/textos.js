// ═══════════════════════════════════════════════════════════════════
// textos.js — as cadeas de interface, un ficheiro por idioma
// ═══════════════════════════════════════════════════════════════════
// ⚠️ ANTES ISTO ERA UN SÓ FICHEIRO DE 196 kB CON SEIS IDIOMAS DENTRO,
// e ía enteiro no anaco de arranque. Nunha sesión úsase UN idioma, así
// que 164 kB dos 196 baixábanse para non usarse nunca. Nun arranque de
// ~673 kB iso é case o 25 % do que se descarga a primeira vez — e esta
// app ábrese en teatros, con datos móbiles e présa.
//
// Agora cada idioma é un módulo e cárgase o que faga falta.
//
// ⚠️ O GALEGO VAI ESTÁTICO, e non é por preferencia: é a reserva de
// `t()`. Se non estivese sempre en memoria, calquera clave que falte
// —ou calquera render antes de que chegue o idioma escollido— caería ao
// identificador cru na pantalla. É o único que ten que estar sempre.
//
// Custo real: 32 kB sempre + 32 kB do idioma activo. Antes, 196 kB.

import gl from './textos/gl.js';

// ⚠️ Mutable a propósito. `t()` le de aquí en cada chamada, así que
// engadir un idioma é poñelo neste obxecto: non hai que avisar a
// ninguén nin volver montar nada.
export const TEXTOS = { gl };

// ⚠️ As rutas van escritas enteiras, unha por idioma, e non
// `import('./textos/' + l + '.js')`. Cunha ruta armada así o
// empaquetador non sabe que ficheiros existen: ou mete os seis no mesmo
// anaco —e non aforramos nada— ou non atopa ningún.
const CARGADORES = {
  es: () => import('./textos/es.js'),
  en: () => import('./textos/en.js'),
  pt: () => import('./textos/pt.js'),
  it: () => import('./textos/it.js'),
  ca: () => import('./textos/ca.js'),
  eu: () => import('./textos/eu.js'),
};

export const IDIOMAS_TEXTOS = ['gl', ...Object.keys(CARGADORES)];

// Trae a táboa dun idioma. Idempotente e seguro de chamar de máis.
//
// ⚠️ Devolve `null` se non se puido, e NON lanza. Quedar sen rede a
// medio cargar un idioma non pode tirar a app: o que pasa é que se
// segue vendo o galego, que é exactamente o que xa facía `t()` cando
// faltaba unha clave.
export async function cargarTextos(lang) {
  if (TEXTOS[lang]) return TEXTOS[lang];
  const cargador = CARGADORES[lang];
  if (!cargador) return null;
  try {
    const m = await cargador();
    TEXTOS[lang] = m.default;
    return TEXTOS[lang];
  } catch (e) {
    console.warn(`[textos] non se puido cargar ${lang}:`, e?.message);
    return null;
  }
}

// Para as probas: todos á vez, para poder comparalos entre si.
export async function cargarTodosOsTextos() {
  await Promise.all(IDIOMAS_TEXTOS.map((l) => cargarTextos(l)));
  return TEXTOS;
}

// Cantas cadeas leva cada bloque de nomes (`plano`, `qr`, `obs`…). Só o
// usa o medidor de progreso de I02 nas probas, pero vive aquí porque é
// unha pregunta sobre esta táboa e non sobre a proba.
export function bloques(lang = 'gl') {
  const tab = TEXTOS[lang] || {};
  const conta = {};
  Object.keys(tab).forEach((k) => {
    const b = k.includes('.') ? k.slice(0, k.indexOf('.')) : '(sen bloque)';
    conta[b] = (conta[b] || 0) + 1;
  });
  return conta;
}
