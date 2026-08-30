// ═══════════════════════════════════════════════════════════════════
// PROBAS · cálculos de estatísticas
// ═══════════════════════════════════════════════════════════════════
// ⚠️ AQUÍ NON HAI NADA VISIBLE QUE FALLE.
//
// Unha estatística mal calculada non peta, non descoloca a pantalla e
// non se distingue dunha ben calculada: é un número. E o número vaino
// mirar alguén para decidir cousas sobre unha persoa.
//
// Por iso todos os casos de abaixo teñen a resposta ESCRITA A MAN. Se
// se calculase o esperado co mesmo código que se proba, non se probaría
// nada — que é o que me pasou coa táboa de meses da axenda.
// ═══════════════════════════════════════════════════════════════════

import { porPersoa, mediaGrupo, resumo, improsSenAliñacion, parellas, TIPOS, TIPOS_FASE1, SUXESTIONS }
  from '../src/estatisticasModelo.js';

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };
const preto = (a, b) => typeof a === 'number' && Math.abs(a - b) < 0.001;

// ── O escenario ─────────────────────────────────────────────────────
// Ana xoga 4 impros e fai 6 propostas.  Brais xoga 2 e fai 6.
// O mesmo total, e non din o mesmo: 1,5 por impro fronte a 3.
const PERSOAS = [{ id: 'ana', nome: 'Ana' }, { id: 'brais', nome: 'Brais' }, { id: 'carme', nome: 'Carme' }];
const METRICAS = [
  { id: 'prop', nome: 'Propón', tipo: 'contador' },
  { id: 'prota', nome: 'Protagonista', tipo: 'sinon' },
  { id: 'rol', nome: 'Rol', tipo: 'categoria' },
];
const IP = [
  { impro_id: 'i1', persoa_id: 'ana' }, { impro_id: 'i2', persoa_id: 'ana' },
  { impro_id: 'i3', persoa_id: 'ana' }, { impro_id: 'i4', persoa_id: 'ana' },
  { impro_id: 'i1', persoa_id: 'brais' }, { impro_id: 'i2', persoa_id: 'brais' },
  { impro_id: 'i1', persoa_id: 'carme' },
];
const ev = (persoa_id, metrica_id, impro_id, valor = 1) => ({ persoa_id, metrica_id, impro_id, valor });
const EVENTOS = [
  ev('ana', 'prop', 'i1'), ev('ana', 'prop', 'i1'), ev('ana', 'prop', 'i2'),
  ev('ana', 'prop', 'i3'), ev('ana', 'prop', 'i3'), ev('ana', 'prop', 'i4'),
  ev('brais', 'prop', 'i1'), ev('brais', 'prop', 'i1'), ev('brais', 'prop', 'i1'),
  ev('brais', 'prop', 'i2'), ev('brais', 'prop', 'i2'), ev('brais', 'prop', 'i2'),
  ev('ana', 'prota', 'i1', true), ev('ana', 'prota', 'i2', true),
  ev('ana', 'prota', 'i3', false), ev('ana', 'prota', 'i4', false),
  ev('brais', 'prota', 'i1', true),
  ev('ana', 'rol', 'i1', 'protagonista'), ev('ana', 'rol', 'i2', 'secundario'),
  ev('ana', 'rol', 'i3', 'secundario'),
];

const filas = porPersoa({ eventos: EVENTOS, metricas: METRICAS, persoas: PERSOAS, improPersoas: IP });
const de = (id) => filas.find((x) => x.persoa.id === id);

// ── 1 · Absoluto e relativo ─────────────────────────────────────────
ok('as impros xogadas saen da aliñación', de('ana').impros === 4 && de('brais').impros === 2,
  `${de('ana').impros} / ${de('brais').impros}`);
ok('o total de propostas conta ben',
  de('ana').metricas.prop.total === 6 && de('brais').metricas.prop.total === 6);

// ⚠️ O caso que xustifica a metade do encargo: o mesmo total, medias
// distintas. Se só se amosase o absoluto, Ana e Brais parecerían iguais.
ok('⚠️ e o mesmo total dá medias distintas',
  preto(de('ana').metricas.prop.porImpro, 1.5) && preto(de('brais').metricas.prop.porImpro, 3),
  `${de('ana').metricas.prop.porImpro} / ${de('brais').metricas.prop.porImpro}`);

// ── 2 · Quen xoga e non fai nada ────────────────────────────────────
// ⚠️ Carme xogou unha impro e non xerou nin un evento. TEN que aparecer,
// e con 1 impro xogada. Se o denominador saíse dos eventos, Carme non
// existiría — e o interesante dela é precisamente iso.
ok('⚠️ quen xoga e non rexistra nada segue contando',
  de('carme') && de('carme').impros === 1 && de('carme').metricas.prop.total === 0,
  JSON.stringify(de('carme')?.metricas?.prop));
ok('  e a súa media é 0, non «sen datos»', de('carme').metricas.prop.porImpro === 0);

// ── 3 · Os si/non ───────────────────────────────────────────────────
// ⚠️ Ana ten CATRO eventos de «protagonista», pero só dous din que si.
// Contar os eventos daría 4 e sería falso: os outros dous son a
// resposta «non foi protagonista».
ok('⚠️ un si/non conta os SI, non os eventos rexistrados',
  de('ana').metricas.prota.total === 2, de('ana').metricas.prota.total);
ok('  e o número de eventos gárdase aparte', de('ana').metricas.prota.n === 4);
ok('  a porcentaxe é sobre impros xogadas, non sobre respostas',
  preto(de('ana').metricas.prota.pct, 50), de('ana').metricas.prota.pct);

// ── 4 · O que non se pode sumar ─────────────────────────────────────
// ⚠️ Facer a media dunha categoría non significa nada. Repártese.
ok('unha categoría non se suma: repártese',
  de('ana').metricas.rol.reparto.secundario === 2 && de('ana').metricas.rol.reparto.protagonista === 1,
  JSON.stringify(de('ana').metricas.rol.reparto));
ok('  e non trae total nin media', de('ana').metricas.rol.total === undefined
  && de('ana').metricas.rol.porImpro === undefined);

// ── 5 · Sen impros xogadas ──────────────────────────────────────────
const soas = porPersoa({
  eventos: [ev('x', 'prop', null)], metricas: METRICAS,
  persoas: [{ id: 'x', nome: 'X' }], improPersoas: [],
});
ok('⚠️ sen impros xogadas a media é null, non infinito nin cero',
  soas[0].metricas.prop.porImpro === null && soas[0].metricas.prop.total === 1,
  String(soas[0].metricas.prop.porImpro));

// ── 6 · A media do grupo ────────────────────────────────────────────
// (1,5 + 3 + 0) / 3 = 1,5
ok('a media do grupo ignora os nulos e sae de todos',
  preto(mediaGrupo(filas, 'prop'), 1.5), mediaGrupo(filas, 'prop'));

// ── 7 · O aviso que ten que chegar a tempo ──────────────────────────
// ⚠️ Unha impro con eventos e sen aliñación non dá erro: queda fóra de
// todas as medias en silencio. E non se pode arranxar despois, porque
// dentro dun mes ninguén lembra quen xogaba a impro 7.
const orfas = improsSenAliñacion({
  impros: [{ id: 'i1' }, { id: 'i9' }, { id: 'i10' }],
  improPersoas: IP,
  eventos: [...EVENTOS, ev('ana', 'prop', 'i9')],
});
ok('⚠️ detéctanse as impros con eventos e sen aliñación',
  orfas.length === 1 && orfas[0] === 'i9', orfas.join(' '));
ok('  e unha impro baleira de todo non se marca', !orfas.includes('i10'));

// ── 8 · O resumo ────────────────────────────────────────────────────
const r = resumo({
  sesions: [{ data: '2026-08-01' }, { data: '2026-08-23' }, { data: null }],
  impros: [{}, {}, {}], persoas: [{ activa: true }, { activa: false }], eventos: EVENTOS,
});
ok('o resumo conta o que hai', r.sesions === 3 && r.impros === 3 && r.eventos === EVENTOS.length);
ok('  as persoas desactivadas non contan', r.persoas === 1);
ok('  e a última data é a máis recente', r.ultima === '2026-08-23', r.ultima);

// ── 9 · O modelo non se pecha arredor de cinco métricas ─────────────
// ⚠️ É a petición central do encargo: dentro de seis meses ten que
// poder inventarse unha métrica sen tocar a estrutura.
const inventada = porPersoa({
  eventos: [{ persoa_id: 'ana', metrica_id: 'nova', impro_id: 'i1', valor: 4 }],
  metricas: [{ id: 'nova', nome: 'Algo que aínda non existe', tipo: 'numero' }],
  persoas: [{ id: 'ana', nome: 'Ana' }],
  improPersoas: [{ impro_id: 'i1', persoa_id: 'ana' }],
});
ok('⚠️ unha métrica inventada hoxe calcúlase sen tocar nada',
  inventada[0].metricas.nova.total === 4 && preto(inventada[0].metricas.nova.porImpro, 4));

ok('os tipos da fase 1 existen todos en TIPOS', TIPOS_FASE1.every((t) => TIPOS[t]));
ok('e as suxestións usan só tipos que existen',
  SUXESTIONS.every((s) => TIPOS[s.tipo]), SUXESTIONS.filter((s) => !TIPOS[s.tipo]).map((s) => s.tipo).join(' '));
// As suxestións son exemplos, non a lista: o que importa é que non se
// convertan en requisito. Se algún día hai cero, tampouco pasa nada.
ok('as suxestións son exemplos, non a única posibilidade',
  Array.isArray(SUXESTIONS) && SUXESTIONS.length > 0);

// ═══════════════════════════════════════════════════════════════════
// 10 · QUEN XOGA CON QUEN
// ═══════════════════════════════════════════════════════════════════
// ⚠️ Sae SÓ da aliñación, sen métrica ningunha. E o dato que interesa
// non é a cela máis escura: é a baleira.
//
// Escenario, escrito a man:
//   i1 → Ana, Brais, Carme      i2 → Ana, Brais      i3 → Ana, Dani
// Logo: Ana-Brais 2 · Ana-Carme 1 · Ana-Dani 1 · Brais-Carme 1
//       Brais-Dani 0 · Carme-Dani 0
const P4 = [{ id: 'a', nome: 'Ana' }, { id: 'b', nome: 'Brais' },
  { id: 'c', nome: 'Carme' }, { id: 'd', nome: 'Dani' }];
const AL = [
  { impro_id: 'i1', persoa_id: 'a' }, { impro_id: 'i1', persoa_id: 'b' }, { impro_id: 'i1', persoa_id: 'c' },
  { impro_id: 'i2', persoa_id: 'a' }, { impro_id: 'i2', persoa_id: 'b' },
  { impro_id: 'i3', persoa_id: 'a' }, { impro_id: 'i3', persoa_id: 'd' },
];
const pa = parellas({ persoas: P4, improPersoas: AL });
const par = (x, y) => pa.matriz[P4.findIndex((p) => p.id === x)][P4.findIndex((p) => p.id === y)];

ok('as parellas cóntanse ben', par('a', 'b') === 2 && par('a', 'c') === 1 && par('b', 'c') === 1,
  `${par('a', 'b')} ${par('a', 'c')} ${par('b', 'c')}`);
ok('  e a matriz é simétrica', par('a', 'b') === par('b', 'a') && par('c', 'd') === par('d', 'c'));
// ⚠️ A diagonal non é unha parella consigo mesmo: son as impros
// xogadas. Sen ese contexto, un 2 de fóra non se pode ler.
ok('⚠️ na diagonal van as impros xogadas',
  par('a', 'a') === 3 && par('b', 'b') === 2 && par('d', 'd') === 1,
  `${par('a', 'a')} ${par('b', 'b')} ${par('d', 'd')}`);
ok('o máximo é o da parella máis repetida', pa.maximo === 2, pa.maximo);

// ⚠️ O dato accionable: Brais-Dani e Carme-Dani non coincidiron nunca,
// e os catro xogaron. Iso é o que serve para facer equipos.
const nomes = pa.nunca.map(([x, y]) => `${x.nome}-${y.nome}`).sort().join(' ');
ok('⚠️ detéctanse as parellas que nunca coincidiron',
  pa.nunca.length === 2 && nomes === 'Brais-Dani Carme-Dani', nomes);

// ⚠️ Quen aínda non xogou ningunha impro non «deixou de coincidir» con
// ninguén: sinalalo sería ruído que tapa o dato bo.
const conNovo = parellas({ persoas: [...P4, { id: 'e', nome: 'Novo' }], improPersoas: AL });
ok('⚠️ quen non xogou aínda non conta como parella perdida',
  conNovo.nunca.length === 2, conNovo.nunca.map(([x, y]) => `${x.nome}-${y.nome}`).join(' '));

// Unha aliñación que menciona a alguén que xa non está na lista non
// pode rebentar nin contar.
const borrada = parellas({ persoas: [P4[0]], improPersoas: AL });
ok('unha aliñación con alguén borrado non peta', borrada.matriz[0][0] === 3, borrada.matriz[0][0]);

console.log(f ? `\n${f} FALLOS` : '\n✓ Os cálculos de estatísticas pasan');
process.exit(f ? 1 : 0);
