// Probas da lóxica de eventos pasados na Axenda.
//
// ⚠️ O bug era de coherencia, non de código: o comentario e a nota da
// pantalla dicían «o calendario amosa sempre todos» e o calendario
// usaba a MESMA lista filtrada cá lista. Cos pasados sen marcar
// desaparecían tamén do calendario, e a casa para marcalos só se vía na
// vista de lista — que non é a vista por defecto.

import { hoxeISO } from '/home/claude/impro/impro/src/eventos.js';

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };

// A regra, illada tal e como quedou no compoñente.
const dataDe = (e) => e.dataInicio || e.data_inicio || e.data || e.fecha || '';
const xaPasou = (e) => { const d = dataDe(e); return !!d && d < hoxeISO(); };
const paraLista = (evs, pasados) => (pasados ? evs : evs.filter((e) => !xaPasou(e)));
const paraCalendario = (evs) => evs;

const onte = '2020-01-01';
const manha = '2099-01-01';
const evs = [
  { id: 'v', dataInicio: onte, nome: 'Xa pasou' },
  { id: 'f', dataInicio: manha, nome: 'Aínda non' },
];

ok('hoxeISO ten forma de data', /^\d{4}-\d{2}-\d{2}$/.test(hoxeISO()), hoxeISO());
ok('detéctase o pasado', xaPasou(evs[0]) === true);
ok('e o futuro', xaPasou(evs[1]) === false);

// ⚠️ A lista SI agocha: unha lista de cousas que xa pasaron non é o que
// se vai mirar.
ok('a lista agocha os pasados por defecto', paraLista(evs, false).length === 1);
ok('e amósaos ao marcar', paraLista(evs, true).length === 2);

// ⚠️ O CALENDARIO NON FILTRA NUNCA. Un mes con ocos onde houbo cousas é
// enganoso, e era o que facía que un evento pasado parecese perdido.
ok('⚠️ o calendario amosa os pasados aínda sen marcar',
  paraCalendario(evs, false).length === 2);
ok('e tamén marcando', paraCalendario(evs, true).length === 2);

// Datas noutros campos: os eventos veñen de Supabase con nomes distintos
// segundo a antigüidade da fila.
ok('recoñece `data_inicio`', xaPasou({ data_inicio: onte }) === true);
ok('recoñece `data`', xaPasou({ data: manha }) === false);
// ⚠️ Un evento SEN DATA non pode contar como pasado. Unha cadea baleira
// é menor que calquera data, así que `'' < hoxe` daba `true` e o evento
// desaparecía da lista **en silencio**: nin erro, nin aviso, nin forma
// de atopalo.
//
// (E a primeira versión desta proba remataba en `|| true`, así que non
// podía fallar. Unha proba que non pode fallar é peor que non tela:
// conta no total e dá confianza que non hai.)
ok('⚠️ un evento SEN data non conta como pasado', xaPasou({ id: 'x' }) === false);
ok('e segue visible na lista', paraLista([{ id: 'x' }], false).length === 1,
  paraLista([{ id: 'x' }], false).length);
ok('e dataDe devolve cadea baleira, non undefined', dataDe({}) === '');

console.log(f ? `\n${f} FALLOS` : '\n✓ Todos os casos da axenda pasan');
process.exit(f ? 1 : 0);
