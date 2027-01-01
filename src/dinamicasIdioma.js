// ═══════════════════════════════════════════════════════════════════
// DINÁMICAS · idioma
// ═══════════════════════════════════════════════════════════════════
// O orixinal (castelán) vive nas columnas de sempre; as traducións, en
// `dinamicas.i18n`, unha por idioma: { gl: { n, d, o, p:[], v:[] } }.
// Da base só se pide a do idioma activo (`trad`): as sete xuntas
// encherían o localStorage.
//
// ⚠️ Amosar non é gardar. `localizar` devolve un obxecto NOVO e leva o
// orixinal en `_orix`, NON enumerable: así `{...d}` nunca o arrastra á
// base, e quen teña que gardar colle sempre o texto de verdade.
// Se falta unha tradución, sae o orixinal: unha dinámica en castelán é
// mellor ca unha dinámica que non está.
// ═══════════════════════════════════════════════════════════════════

const lista = (x) => (Array.isArray(x) ? x : []);

export const orixinal = (d) => (d && d._orix) || d;

export function localizar(d, lang) {
  if (!d) return d;
  const o = orixinal(d);
  const tr = o.trad && o.trad_lang === lang ? o.trad : null;
  const out = { ...o };
  if (tr) {
    if (tr.n) out.nombre = tr.n;
    if (tr.d) out.descripcion = tr.d;
    if (tr.o) out.objetivo = tr.o;
    if (lista(tr.p).length) out.pasos = tr.p;
    if (lista(tr.v).length) out.variantes = tr.v;
  }
  Object.defineProperty(out, '_orix', { value: o, enumerable: false });
  return out;
}

// O que se escribe no formulario vai ao idioma no que se está a ler: se
// a ficha tiña tradución, cámbiase a tradución; se non, o orixinal.
export function aplicarEdicion(editada, orix, lang) {
  const o = orixinal(orix);
  if (!o || !(o.trad && o.trad_lang === lang)) return editada;
  return {
    ...editada,
    nombre: o.nombre, descripcion: o.descripcion, objetivo: o.objetivo,
    pasos: o.pasos, variantes: o.variantes,
    trad_lang: lang,
    trad: {
      n: editada.nombre, d: editada.descripcion, o: editada.objetivo,
      p: lista(editada.pasos), v: lista(editada.variantes),
    },
  };
}

// As persoas da dinámica gárdanse en castelán («grupo», «parejas»,
// «solo»); amósanse cunha clave de texto. Se alguén escribiu outra
// cousa, respéctase tal cal.
const PERSOAS = { grupo: 'guia.pers.grupo', parejas: 'guia.pers.parellas', solo: 'guia.pers.solo' };
export const clavePersoas = (p) => PERSOAS[String(p || '').toLowerCase()] || null;

export const nomeDoTipo = (tipos, id) => (lista(tipos).find((x) => x.id === id) || {}).nome || id;
