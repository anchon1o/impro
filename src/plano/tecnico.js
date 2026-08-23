// ═══════════════════════════════════════════════════════════════════
// PLANO · capa técnica
// ═══════════════════════════════════════════════════════════════════
// Módulo puro. Nin React, nin DOM.
//
// ⚠️ UN PLANO TÉCNICO NON É UN DEBUXO BONITO: É UN DOCUMENTO QUE ALGUÉN
// VAI USAR PARA MONTAR.
//
// O que se manda a unha sala non é o debuxo, é a lista: que entra por
// que canle, que leva phantom, que pé fai falta. O debuxo serve para
// situar; a lista é a que se imprime e se pega na mesa.
//
// E de aí sae a decisión que ordena todo o módulo: os metadatos non son
// un campo de notas libre. Se o fosen, cada un escribiría «SM58» ou
// «sm 58» ou «dinámico Shure» e non habería forma de xerar unha lista
// ordenada por canle, que é o único que a sala quere ver.
//
// ⚠️ E POR ISO SE DETECTAN OS CANLES REPETIDOS.
//
// Dous micros no canle 4 é o erro clásico dun input list, e un rider
// con ese erro é PEOR que non mandar rider: o técnico monta segundo o
// papel, non segundo o que ti tiñas na cabeza. Detéctase e dise.
// ═══════════════════════════════════════════════════════════════════

import { elementosDaCapa, SUBCAPAS_TECNICAS } from './modelo.js';

export const NOMES_SUBCAPA = {
  audio: 'Son',
  iluminacion: 'Luz',
  video: 'Vídeo',
  escenografia: 'Escenografía',
  electricidade: 'Corrente',
};

export const SOPORTES = ['ningun', 'alto', 'baixo', 'mesa', 'colgado'];
export const NOMES_SOPORTE = {
  ningun: 'Sen pé', alto: 'Pé alto', baixo: 'Pé baixo', mesa: 'De mesa', colgado: 'Colgado',
};

// ⚠️ Campos POR SUBCAPA, non un saco común. Un foco non ten phantom e
// un micro non ten potencia en vatios; ofrecer os dous en todo enche o
// panel de campos que sempre quedan baleiros, e un formulario cheo de
// ocos deixa de encherse.
export const CAMPOS = {
  audio: [
    { clave: 'canle', etiqueta: 'Canle', tipo: 'numero' },
    { clave: 'modelo', etiqueta: 'Modelo', tipo: 'texto' },
    { clave: 'soporte', etiqueta: 'Pé', tipo: 'escolla', opcions: SOPORTES, nomes: NOMES_SOPORTE },
    { clave: 'alimentacion', etiqueta: '+48V', tipo: 'bool' },
  ],
  iluminacion: [
    { clave: 'circuito', etiqueta: 'Circuíto', tipo: 'numero' },
    { clave: 'modelo', etiqueta: 'Aparello', tipo: 'texto' },
    { clave: 'watios', etiqueta: 'W', tipo: 'numero' },
    { clave: 'gel', etiqueta: 'Filtro', tipo: 'texto' },
  ],
  video: [
    { clave: 'entrada', etiqueta: 'Entrada', tipo: 'texto' },
    { clave: 'modelo', etiqueta: 'Aparello', tipo: 'texto' },
  ],
  escenografia: [
    { clave: 'modelo', etiqueta: 'Que é', tipo: 'texto' },
  ],
  electricidade: [
    { clave: 'watios', etiqueta: 'W', tipo: 'numero' },
    { clave: 'modelo', etiqueta: 'Que alimenta', tipo: 'texto' },
  ],
};

// Notas libres, en todas. ⚠️ Existen, pero DESPOIS dos campos: se van
// primeiro, énchense elas e os campos quedan baleiros, e entón non hai
// lista que xerar.
export const CAMPO_NOTAS = { clave: 'notas', etiqueta: 'Notas', tipo: 'texto' };

export const camposDe = (subcapa) => [...(CAMPOS[subcapa] || []), CAMPO_NOTAS];

const num = (v) => {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
};

// ⚠️ Defensiva: os metadatos poden vir dun plano gardado por unha
// versión anterior, ou dun campo que aínda non existía.
export function normalizarMeta(subcapa, meta) {
  const o = meta && typeof meta === 'object' ? meta : {};
  const out = {};
  camposDe(subcapa).forEach((c) => {
    if (c.tipo === 'numero') { const n = num(o[c.clave]); if (n !== null) out[c.clave] = n; }
    else if (c.tipo === 'bool') out[c.clave] = !!o[c.clave];
    else if (c.tipo === 'escolla') out[c.clave] = c.opcions.includes(o[c.clave]) ? o[c.clave] : c.opcions[0];
    else if (typeof o[c.clave] === 'string' && o[c.clave].trim()) out[c.clave] = o[c.clave].trim().slice(0, 120);
  });
  return out;
}

export const tecnicosDe = (plano, subcapa) => elementosDaCapa(plano, 'tecnico')
  .filter((e) => !subcapa || e.subcapa === subcapa);

// ═══════════════════════════════════════════════════════════════════
// A LISTA DE CANLES
// ═══════════════════════════════════════════════════════════════════
// O documento que se manda á sala.

export function listaDeCanles(plano) {
  const audio = tecnicosDe(plano, 'audio').map((el) => ({
    id: el.id,
    canle: num(el.meta && el.meta.canle),
    nome: el.nome || 'Sen nome',
    modelo: (el.meta && el.meta.modelo) || '',
    soporte: (el.meta && el.meta.soporte) || 'ningun',
    alimentacion: !!(el.meta && el.meta.alimentacion),
    notas: (el.meta && el.meta.notas) || '',
  }));

  // ⚠️ Os que aínda non teñen canle van AO FINAL, non se descartan nin
  // se lles inventa un número. Descartalos agocharía traballo por
  // facer; inventarllo sería mentirlle á sala.
  const conCanle = audio.filter((x) => x.canle !== null).sort((a, b) => a.canle - b.canle);
  const senCanle = audio.filter((x) => x.canle === null);

  // Canles repetidos: o erro clásico. Un rider con dous micros no 4 é
  // peor que non mandar rider.
  const conta = new Map();
  conCanle.forEach((x) => conta.set(x.canle, (conta.get(x.canle) || 0) + 1));
  const repetidos = [...conta.entries()].filter(([, n]) => n > 1).map(([c]) => c);

  return {
    filas: [...conCanle, ...senCanle].map((x) => ({
      ...x, duplicado: x.canle !== null && repetidos.includes(x.canle),
    })),
    repetidos,
    senCanle: senCanle.length,
    total: audio.length,
  };
}

// O primeiro canle libre. ⚠️ Enche os ocos en vez de ir sempre ao
// seguinte: se borras o 3 de cinco micros, o novo debe ser o 3.
export function seguinteCanle(plano) {
  const usados = new Set(listaDeCanles(plano).filas.map((x) => x.canle).filter((c) => c !== null));
  let n = 1;
  while (usados.has(n)) n += 1;
  return n;
}

// Resumo por subcapa, para dicir de golpe que hai. ⚠️ Só conta as
// subcapas con algo: unha lista con «Vídeo: 0» é ruído.
export function resumoTecnico(plano) {
  const out = [];
  SUBCAPAS_TECNICAS.forEach((sc) => {
    const n = tecnicosDe(plano, sc).length;
    if (n > 0) out.push({ subcapa: sc, nome: NOMES_SUBCAPA[sc], n });
  });
  const lista = listaDeCanles(plano);
  const watios = elementosDaCapa(plano, 'tecnico')
    .reduce((s, el) => s + (num(el.meta && el.meta.watios) || 0), 0);
  return {
    porSubcapa: out,
    canles: lista.filas.length,
    repetidos: lista.repetidos,
    senCanle: lista.senCanle,
    // A potencia total só se dá se alguén a foi enchendo: un «0 W» nun
    // rider lese como «non consome», que é falso.
    watios: watios > 0 ? watios : null,
  };
}

// Texto plano da lista, para copiar nun correo. ⚠️ Non todo o mundo
// abre un PNG nun teatro; moitas salas piden o input list no corpo da
// mensaxe.
export function listaComoTexto(plano) {
  const l = listaDeCanles(plano);
  if (l.filas.length === 0) return '';
  return l.filas.map((x) => {
    const partes = [
      x.canle !== null ? String(x.canle).padStart(2, ' ') : ' —',
      x.nome,
      x.modelo,
      NOMES_SOPORTE[x.soporte] !== 'Sen pé' ? NOMES_SOPORTE[x.soporte] : '',
      x.alimentacion ? '+48V' : '',
      x.notas,
    ].filter(Boolean);
    return partes.join(' · ');
  }).join('\n');
}
