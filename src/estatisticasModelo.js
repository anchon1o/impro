// ═══════════════════════════════════════════════════════════════════
// estatisticasModelo.js — tipos de métrica e cálculos derivados
// ═══════════════════════════════════════════════════════════════════
// Módulo puro: nin React, nin Supabase, nin DOM. Recibe eventos e
// devolve números. Todo o que se ve na pantalla de estatísticas sae de
// aquí, así que aquí é onde se pode probar de verdade.
//
// ⚠️ NADA DISTO SE GARDA. As medias, as porcentaxes e os ratios
// calcúlanse ao consultar, a partir dos eventos. Se se gardasen,
// corrixir un evento vello deixaría as estatísticas mentindo ata que
// alguén se acordase de recalcular. É o §26 do encargo, e é a razón de
// que este ficheiro sexa unha función pura e non unha táboa.

// ── OS TIPOS DE MÉTRICA ─────────────────────────────────────────────
// ⚠️ O `valor` dun evento vai en jsonb precisamente para que engadir un
// tipo aquí non toque a base de datos.
export const TIPOS = {
  contador: { id: 'contador', agregable: true, defecto: 1 },
  sinon: { id: 'sinon', agregable: true, defecto: true },
  categoria: { id: 'categoria', agregable: false, defecto: '' },
  escala: { id: 'escala', agregable: true, defecto: 3 },
  numero: { id: 'numero', agregable: true, defecto: 0 },
  duracion: { id: 'duracion', agregable: true, defecto: 0 },
  texto: { id: 'texto', agregable: false, defecto: '' },
};

export const AMBITOS = ['persoa', 'equipo', 'parella', 'impro', 'sesion', 'competicion'];

// Os tipos que a fase 1 sabe rexistrar. O resto xa cabe no modelo de
// datos, pero non ten botón: prefiro que falte interface a que haxa
// interface que garda mal.
export const TIPOS_FASE1 = ['contador', 'sinon'];

// ── EXEMPLOS DE MÉTRICAS ────────────────────────────────────────────
// ⚠️ SON EXEMPLOS, NON A LISTA. Ofrécense ao crear unha competición
// para non empezar cunha pantalla en branco, e a partir de aí son filas
// da base de datos coma calquera outra: edítanse, bórranse e engádense
// sen tocar código. O encargo insiste niso e ten razón: o día que
// alguén queira medir «reincorpora información» non pode depender de min.
export const SUXESTIONS = [
  { nome: 'Propón', emoji: '💡', tipo: 'contador', ambito: 'persoa', categoria: 'iniciativa' },
  { nome: 'Nega', emoji: '🚫', tipo: 'contador', ambito: 'persoa', categoria: 'aceptación' },
  { nome: 'Acepta', emoji: '🤝', tipo: 'contador', ambito: 'persoa', categoria: 'aceptación' },
  { nome: 'Primeira proposta', emoji: '⚡', tipo: 'sinon', ambito: 'persoa', categoria: 'iniciativa' },
  { nome: 'Protagonista', emoji: '👑', tipo: 'sinon', ambito: 'persoa', categoria: 'rol' },
  { nome: 'Secundario', emoji: '🎭', tipo: 'sinon', ambito: 'persoa', categoria: 'rol' },
  { nome: 'Reincorpora', emoji: '🔁', tipo: 'contador', ambito: 'persoa', categoria: 'narrativa' },
  { nome: 'Inicia escena', emoji: '🎬', tipo: 'sinon', ambito: 'persoa', categoria: 'iniciativa' },
];

// ── CÁLCULO ─────────────────────────────────────────────────────────

const num = (v) => {
  if (v === true) return 1;
  if (v === false) return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/**
 * Estatísticas por persoa.
 *
 * ⚠️ O DENOMINADOR VEN DE `improPersoas`, NON DOS EVENTOS. Contar en
 * cantas impros aparece unha persoa nos eventos daría a volta ao que
 * se quere medir: quen non fai nada nunha impro non xera eventos, e
 * quedaría cunha media perfecta por ter xogado «menos» impros. Quen
 * xoga e non propón ten que contar como impro xogada con cero
 * propostas, que é precisamente o dato interesante.
 *
 * @param eventos      [{persoa_id, metrica_id, impro_id, valor}]
 * @param metricas     [{id, nome, tipo}]
 * @param persoas      [{id, nome}]
 * @param improPersoas [{impro_id, persoa_id}]   ← as aliñacións
 */
export function porPersoa({ eventos = [], metricas = [], persoas = [], improPersoas = [] } = {}) {
  const porMetrica = new Map(metricas.map((m) => [m.id, m]));

  const improsDe = new Map();
  improPersoas.forEach(({ impro_id, persoa_id }) => {
    if (!improsDe.has(persoa_id)) improsDe.set(persoa_id, new Set());
    improsDe.get(persoa_id).add(impro_id);
  });

  return persoas.map((p) => {
    const impros = improsDe.get(p.id)?.size || 0;
    const seus = eventos.filter((e) => e.persoa_id === p.id);
    const metricasOut = {};

    metricas.forEach((m) => {
      const deles = seus.filter((e) => e.metrica_id === m.id);
      const tipo = TIPOS[m.tipo] || TIPOS.contador;

      if (!tipo.agregable) {
        // Categorías e textos non se suman: cóntase cantas veces sae
        // cada valor. Facer a media dunha categoría non significa nada.
        const reparto = {};
        deles.forEach((e) => {
          const k = String(e.valor ?? '');
          reparto[k] = (reparto[k] || 0) + 1;
        });
        metricasOut[m.id] = { n: deles.length, reparto };
        return;
      }

      // ⚠️ Un «si/non» conta as veces que foi SI, non as veces que se
      // rexistrou. Un evento con valor `false` é unha resposta, non un
      // acerto: se se contase igual, «protagonista» sumaría tamén cando
      // se marcou que non o era.
      const total = m.tipo === 'sinon'
        ? deles.filter((e) => e.valor === true || e.valor === 1).length
        : deles.reduce((s, e) => s + num(e.valor), 0);

      metricasOut[m.id] = {
        total,
        // ⚠️ SEMPRE ABSOLUTO E RELATIVO. É a metade do encargo: «23
        // propostas» e «17 propostas» contan historias distintas se
        // unha xogou 10 impros e a outra 6.
        porImpro: impros > 0 ? total / impros : null,
        // Nun si/non por impro, a porcentaxe é o dato que se le.
        pct: m.tipo === 'sinon' && impros > 0 ? (total / impros) * 100 : null,
        n: deles.length,
      };
    });

    return { persoa: p, impros, eventos: seus.length, metricas: metricasOut };
  }).sort((a, b) => b.impros - a.impros || a.persoa.nome.localeCompare(b.persoa.nome));
}

/** Media do grupo para unha métrica, para poder comparar contra ela. */
export function mediaGrupo(filas, metricaId, campo = 'porImpro') {
  const vals = filas
    .map((f) => f.metricas[metricaId]?.[campo])
    .filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (!vals.length) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

/** Resumo de portada: os cinco números do §25. */
export function resumo({ sesions = [], impros = [], persoas = [], eventos = [] } = {}) {
  return {
    sesions: sesions.length,
    impros: impros.length,
    persoas: persoas.filter((p) => p.activa !== false).length,
    eventos: eventos.length,
    ultima: sesions.map((s) => s.data).filter(Boolean).sort().pop() || null,
  };
}

/**
 * ⚠️ AS IMPROS SEN ALIÑACIÓN, que é o aviso que hai que dar A TEMPO.
 *
 * Unha impro con eventos e sen ninguén anotado como participante non dá
 * erro: simplemente non entra en ningunha media, e as medias de todo o
 * mundo quedan mal sen que nada o diga. E non se pode arranxar despois,
 * porque ninguén se acorda de quen xogaba a impro 7 de hai un mes.
 */
export function improsSenAliñacion({ impros = [], improPersoas = [], eventos = [] } = {}) {
  const con = new Set(improPersoas.map((x) => x.impro_id));
  const conEventos = new Set(eventos.map((e) => e.impro_id).filter(Boolean));
  return impros.filter((i) => !con.has(i.id) && conEventos.has(i.id)).map((i) => i.id);
}

/**
 * Quen xogou con quen.
 *
 * ⚠️ ISTO NON PRECISA NINGUNHA MÉTRICA. Sae enteiro da aliñación, que
 * xa se anota por obriga antes de rexistrar nada. É a análise máis
 * barata que hai neste modelo e das poucas que son directamente
 * accionables: ao facer equipos, o que interesa non é quen coincide
 * moito, senón **quen non coincidiu nunca**.
 *
 * Devolve a matriz completa e simétrica. Na diagonal vai o número de
 * impros que xogou cadaquén, que é o contexto sen o cal os números de
 * fóra non se poden ler: coincidir dúas veces non significa o mesmo se
 * un xogou tres impros que se xogou trinta.
 */
export function parellas({ persoas = [], improPersoas = [] } = {}) {
  const porImpro = new Map();
  improPersoas.forEach(({ impro_id, persoa_id }) => {
    if (!porImpro.has(impro_id)) porImpro.set(impro_id, []);
    porImpro.get(impro_id).push(persoa_id);
  });

  const idx = new Map(persoas.map((p, i) => [p.id, i]));
  const n = persoas.length;
  const matriz = Array.from({ length: n }, () => new Array(n).fill(0));

  porImpro.forEach((ids) => {
    // Só os que están na lista de persoas: unha aliñación pode
    // mencionar a alguén que se borrou despois.
    const dentro = ids.filter((id) => idx.has(id));
    dentro.forEach((a) => { matriz[idx.get(a)][idx.get(a)] += 1; });
    for (let i = 0; i < dentro.length; i++) {
      for (let j = i + 1; j < dentro.length; j++) {
        const a = idx.get(dentro[i]); const b = idx.get(dentro[j]);
        matriz[a][b] += 1;
        matriz[b][a] += 1;
      }
    }
  });

  let maximo = 0;
  const nunca = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (matriz[i][j] > maximo) maximo = matriz[i][j];
      // ⚠️ Só conta como «nunca xuntos» se OS DOUS xogaron algunha
      // impro. Quen aínda non xogou ningunha non coincidiu con
      // ninguén, e sinalalo sería ruído: o dato interesante é que dúas
      // persoas que xogan non se crucen.
      if (matriz[i][j] === 0 && matriz[i][i] > 0 && matriz[j][j] > 0) {
        nunca.push([persoas[i], persoas[j]]);
      }
    }
  }
  return { persoas, matriz, maximo, nunca };
}
