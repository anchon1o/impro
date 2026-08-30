// ═══════════════════════════════════════════════════════════════════
// estatisticasExportar.js — sacar os datos dunha competición
// ═══════════════════════════════════════════════════════════════════
// Módulo puro: constrúe cadeas de texto. A descarga faina quen chama.
//
// ⚠️ SAEN DÚAS TÁBOAS, NON UNHA, E ISO NON É UN DESCOIDO.
//
// O ficheiro de eventos por si só NON abonda para recalcular nada. Sen
// as aliñacións non se sabe cantas impros xogou cadaquén, e daquela «23
// propostas» non se pode dividir por nada: quedaría un total absoluto,
// que é xusto o número que engana.
//
// É a mesma razón pola que a aliñación é obrigatoria ao rexistrar. Se
// aquí se exportase só o log de eventos, estaríase desfacendo fóra o
// que dentro se protexe.
//
// ⚠️ E os nomes van resoltos, non os uuid. Un CSV que hai que cruzar con
// outros catro para saber quen é `9f3a…` non o abre ninguén nunha folla
// de cálculo, que é para o que se exporta.

const escapar = (v) => {
  const s = v === null || v === undefined ? '' : String(v);
  // Comiñas, comas e saltos de liña: as tres rompen un CSV.
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const csv = (cabeceiras, filas) =>
  [cabeceiras.join(','), ...filas.map((f) => f.map(escapar).join(','))].join('\n');

const dous = (n) => String(n).padStart(2, '0');
const reloxo = (s) => (s === null ? '' : `${dous(Math.floor(s / 60))}:${dous(Math.round(s % 60))}`);

/** Un evento por fila, cos nomes postos e o minuto dentro da impro. */
export function eventosCSV({ competicion, eventos = [], persoas = [], metricas = [], impros = [], sesions = [] }) {
  const nomeP = new Map(persoas.map((p) => [p.id, p.nome]));
  const met = new Map(metricas.map((m) => [m.id, m]));
  const imp = new Map(impros.map((i) => [i.id, i]));
  const ses = new Map(sesions.map((s) => [s.id, s]));
  const ordinal = new Map();
  sesions.forEach((s) => {
    impros.filter((i) => i.sesion_id === s.id)
      .sort((a, b) => a.orde - b.orde)
      .forEach((i, n) => ordinal.set(i.id, n + 1));
  });

  const filas = eventos.map((e) => {
    const i = imp.get(e.impro_id);
    const s = ses.get(e.sesion_id || i?.sesion_id);
    // ⚠️ O minuto vai baleiro se a impro non se empezou con ▶, non a
    // cero: cero é un dato e «non se sabe» é outro.
    const seg = i?.comezo && e.ts ? (new Date(e.ts).getTime() - new Date(i.comezo).getTime()) / 1000 : null;
    const m = met.get(e.metrica_id);
    return [
      competicion?.nome || '', s?.nome || '', s?.data || '',
      ordinal.get(e.impro_id) || '', i?.nome || '',
      nomeP.get(e.persoa_id) || '', m?.nome || '', m?.tipo || '',
      typeof e.valor === 'object' ? JSON.stringify(e.valor) : e.valor,
      reloxo(seg), e.ts || '',
    ];
  });

  return csv(
    ['competicion', 'sesion', 'data', 'impro_n', 'impro_nome', 'persoa',
      'metrica', 'tipo', 'valor', 'minuto', 'marca_de_tempo'],
    filas,
  );
}

/**
 * ⚠️ O FICHEIRO QUE NON SE PODE ESQUECER.
 *
 * Unha fila por persoa e impro. Sen isto non hai denominador, e sen
 * denominador só quedan totais absolutos.
 */
export function aliñacionsCSV({ competicion, improPersoas = [], persoas = [], impros = [], sesions = [] }) {
  const nomeP = new Map(persoas.map((p) => [p.id, p.nome]));
  const imp = new Map(impros.map((i) => [i.id, i]));
  const ses = new Map(sesions.map((s) => [s.id, s]));
  const ordinal = new Map();
  sesions.forEach((s) => {
    impros.filter((i) => i.sesion_id === s.id)
      .sort((a, b) => a.orde - b.orde)
      .forEach((i, n) => ordinal.set(i.id, n + 1));
  });

  const filas = improPersoas.map((x) => {
    const i = imp.get(x.impro_id);
    const s = ses.get(i?.sesion_id);
    return [competicion?.nome || '', s?.nome || '', s?.data || '',
      ordinal.get(x.impro_id) || '', nomeP.get(x.persoa_id) || ''];
  });

  return csv(['competicion', 'sesion', 'data', 'impro_n', 'persoa'], filas);
}

/**
 * Todo, cru. Serve para volver montar a competición enteira e para
 * mandarma se hai que mirar algo.
 *
 * ⚠️ Leva `aviso` dentro a propósito: un ficheiro solto acaba nun
 * cartafol seis meses despois sen que ninguén lembre que era. Que se
 * explique só custa dúas liñas.
 */
export function todoJSON(d) {
  return JSON.stringify({
    formato: 'improapp-observacion-1',
    exportado: new Date().toISOString(),
    aviso: 'Os eventos son o dato cru; as medias calcúlanse. `improPersoas` son as aliñacións: sen elas non hai denominador e só quedan totais absolutos.',
    competicion: d.competicion,
    persoas: d.persoas,
    metricas: d.metricas,
    sesions: d.sesions,
    impros: d.impros,
    improPersoas: d.improPersoas,
    eventos: d.eventos,
  }, null, 2);
}

/** Nome de ficheiro utilizable: sen acentos, sen espazos, con data. */
export function nomeFicheiro(competicion, sufixo, ext) {
  const base = String(competicion?.nome || 'competicion')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'competicion';
  return `${base}-${sufixo}-${new Date().toISOString().slice(0, 10)}.${ext}`;
}

/** Descarga no navegador. Sen dependencias: Blob e unha ligazón. */
export function baixar(nome, contido, tipo) {
  try {
    const url = URL.createObjectURL(new Blob([contido], { type: `${tipo};charset=utf-8` }));
    const a = document.createElement('a');
    a.href = url; a.download = nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch (e) {
    console.warn('[obs] non se puido descargar:', e?.message);
    return false;
  }
}
