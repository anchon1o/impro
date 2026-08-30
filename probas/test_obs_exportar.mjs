// ═══════════════════════════════════════════════════════════════════
// PROBAS · exportación dunha competición
// ═══════════════════════════════════════════════════════════════════
// ⚠️ UN CSV MAL FORMADO NON PETA: ÁBRESE.
//
// Unha coma sen escapar non dá erro en ningures. A folla de cálculo
// abre o ficheiro, corre unha columna e queda unha táboa que parece
// correcta cos datos desprazados. E o orixinal quizais xa non estea.
//
// Así que aquí próbase o escapado, e sobre todo que saian AS DÚAS
// táboas: sen as aliñacións non hai denominador, e o ficheiro de
// eventos por si só só dá totais absolutos.
// ═══════════════════════════════════════════════════════════════════

import { eventosCSV, aliñacionsCSV, todoJSON, nomeFicheiro } from '../src/estatisticasExportar.js';

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };

const T0 = '2026-08-30T20:00:00.000Z';
const en = (s) => new Date(new Date(T0).getTime() + s * 1000).toISOString();

const D = {
  competicion: { id: 'c1', nome: 'Copa Impro 2026' },
  persoas: [
    { id: 'p1', nome: 'Ana' },
    // ⚠️ Un nome con coma. É o caso que rompe un CSV sen escapado, e
    // pasa en canto alguén escribe «Apelido, Nome».
    { id: 'p2', nome: 'Souto, Brais' },
    { id: 'p3', nome: 'Quen dixo "isto"' },
  ],
  metricas: [{ id: 'm1', nome: 'Propón', tipo: 'contador' }, { id: 'm2', nome: 'Nega', tipo: 'sinon' }],
  sesions: [{ id: 's1', nome: 'Sesión 1', data: '2026-08-30' }],
  impros: [
    { id: 'i1', sesion_id: 's1', orde: 10, nome: '', comezo: T0 },
    { id: 'i2', sesion_id: 's1', orde: 20, nome: 'A do banco', comezo: null },
  ],
  improPersoas: [
    { impro_id: 'i1', persoa_id: 'p1' }, { impro_id: 'i1', persoa_id: 'p2' },
    { impro_id: 'i2', persoa_id: 'p1' },
  ],
  eventos: [
    { id: 'e1', sesion_id: 's1', impro_id: 'i1', persoa_id: 'p1', metrica_id: 'm1', valor: 1, ts: en(90) },
    { id: 'e2', sesion_id: 's1', impro_id: 'i1', persoa_id: 'p2', metrica_id: 'm2', valor: true, ts: en(30) },
    { id: 'e3', sesion_id: 's1', impro_id: 'i2', persoa_id: 'p1', metrica_id: 'm1', valor: 1, ts: en(500) },
  ],
};

// ── 1 · Eventos ─────────────────────────────────────────────────────
const ev = eventosCSV(D);
const liñas = ev.split('\n');
ok('unha cabeceira e unha fila por evento', liñas.length === 4, liñas.length);
ok('a cabeceira leva as columnas que fan falta',
  liñas[0].includes('persoa') && liñas[0].includes('metrica') && liñas[0].includes('minuto'),
  liñas[0]);

// ⚠️ Os nomes van resoltos: un CSV cheo de uuid non o abre ninguén.
ok('⚠️ van os nomes, non os uuid',
  ev.includes('Ana') && ev.includes('Propón') && !ev.includes('p1,') && !ev.includes('m1,'),
  liñas[1]);

// ⚠️ O caso que rompe un CSV en silencio.
ok('⚠️ un nome con coma vai entre comiñas', ev.includes('"Souto, Brais"'), liñas[2]);
ok('  e as comiñas dobres duplícanse',
  eventosCSV({ ...D, eventos: [{ ...D.eventos[0], persoa_id: 'p3' }] }).includes('"Quen dixo ""isto"""'),
  eventosCSV({ ...D, eventos: [{ ...D.eventos[0], persoa_id: 'p3' }] }).split('\n')[1]);

// ⚠️ Ningunha fila pode ter máis campos ca a cabeceira: se algunha os
// ten, é que se coou un separador sen escapar.
const cols = (l) => (l.match(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/g) || []).length;
const malas = liñas.slice(1).filter((l) => cols(l) !== cols(liñas[0]));
ok('⚠️ e ningunha fila corre de columna', malas.length === 0, malas.join(' | '));

// ── 2 · O minuto ────────────────────────────────────────────────────
ok('o minuto conta desde o comezo da impro', ev.includes('01:30'), liñas[1]);
// ⚠️ Se a impro non se empezou con ▶ o minuto queda BALEIRO, non a
// cero: cero é un dato e «non se sabe» é outro.
const senComezo = liñas.find((l) => l.includes('A do banco'));
ok('⚠️ e queda baleiro se a impro non se empezou, non a cero',
  senComezo && !/,00:00,/.test(senComezo), senComezo);

// ── 3 · As aliñacións ───────────────────────────────────────────────
// ⚠️ Este é o ficheiro que fai que o outro sirva para algo.
const al = aliñacionsCSV(D);
ok('as aliñacións saen nun ficheiro propio', al.split('\n').length === 4, al.split('\n').length);
ok('  cunha fila por persoa e impro',
  al.includes('Ana') && al.includes('"Souto, Brais"'), al);
ok('⚠️ e inclúen a impro sen eventos, que é a que dá o denominador',
  (al.match(/Ana/g) || []).length === 2, al);

// ── 4 · O JSON ──────────────────────────────────────────────────────
const j = JSON.parse(todoJSON(D));
ok('o JSON leva todo o cru', j.eventos.length === 3 && j.improPersoas.length === 3 && j.persoas.length === 3);
// ⚠️ Un ficheiro solto acaba nun cartafol seis meses despois sen que
// ninguén lembre que era.
ok('⚠️ e explícase só', typeof j.aviso === 'string' && j.aviso.includes('denominador'));
ok('  e di de que formato é', j.formato === 'improapp-observacion-1');

// ── 5 · O nome do ficheiro ──────────────────────────────────────────
const n = nomeFicheiro(D.competicion, 'eventos', 'csv');
ok('o nome do ficheiro é utilizable',
  /^copa-impro-2026-eventos-\d{4}-\d{2}-\d{2}\.csv$/.test(n), n);
ok('  e sen nome tampouco peta',
  /^competicion-todo-/.test(nomeFicheiro(null, 'todo', 'json')), nomeFicheiro(null, 'todo', 'json'));
ok('  nin cun nome que só ten acentos e signos',
  nomeFicheiro({ nome: '¿¡— —!?' }, 'x', 'csv').startsWith('competicion-'),
  nomeFicheiro({ nome: '¿¡— —!?' }, 'x', 'csv'));

// ── 6 · Sen datos ───────────────────────────────────────────────────
ok('unha competición baleira exporta só a cabeceira',
  eventosCSV({ competicion: D.competicion }).split('\n').length === 1);

console.log(f ? `\n${f} FALLOS` : '\n✓ Os casos da exportación pasan');
process.exit(f ? 1 : 0);
