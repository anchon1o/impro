// Probas de plano/tecnico.js — módulo puro.
// ⚠️ O que se manda a unha sala non é o debuxo, é a LISTA. Estas probas
// van sobre a lista.

import {
  NOMES_SUBCAPA, SOPORTES, CAMPOS, camposDe, normalizarMeta,
  tecnicosDe, listaDeCanles, seguinteCanle, resumoTecnico, listaComoTexto,
} from '/home/claude/impro/impro/src/plano/tecnico.js';
import {
  planoBaleiro, novoElemento, engadirElemento, SUBCAPAS_TECNICAS,
} from '/home/claude/impro/impro/src/plano/modelo.js';

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };

// ── Esquema ───────────────────────────────────────────────────────
ok('todas as subcapas teñen nome', SUBCAPAS_TECNICAS.every((s) => !!NOMES_SUBCAPA[s]));
// ⚠️ Campos POR SUBCAPA: un foco non ten phantom e un micro non ten
// vatios. Ofrecer os dous en todo enche o panel de ocos que nunca se
// completan, e un formulario cheo de ocos deixa de encherse.
ok('⚠️ cada subcapa ten os seus campos', SUBCAPAS_TECNICAS.every((s) => (CAMPOS[s] || []).length > 0));
ok('⚠️ e o micro non ofrece vatios', !CAMPOS.audio.some((c) => c.clave === 'watios'));
ok('⚠️ nin o foco phantom', !CAMPOS.iluminacion.some((c) => c.clave === 'alimentacion'));
// ⚠️ As notas van DESPOIS: se van primeiro, énchense elas e os campos
// quedan baleiros, e entón non hai lista que xerar.
ok('⚠️ as notas van sempre ao final', SUBCAPAS_TECNICAS.every((s) => {
  const cs = camposDe(s);
  return cs[cs.length - 1].clave === 'notas';
}));
ok('unha subcapa inventada dá só notas', camposDe('xyz').length === 1);

// ── Normalización ─────────────────────────────────────────────────
const m = normalizarMeta('audio', { canle: '4', modelo: '  SM58  ', alimentacion: 1, soporte: 'alto', notas: 'x'.repeat(400) });
ok('un canle en texto convértese', m.canle === 4);
ok('o modelo recórtase', m.modelo === 'SM58');
ok('o booleano normalízase', m.alimentacion === true);
ok('o soporte respéctase', m.soporte === 'alto');
ok('as notas tópanse', m.notas.length <= 120);
ok('un soporte inventado cae ao primeiro', normalizarMeta('audio', { soporte: 'globo' }).soporte === SOPORTES[0]);
ok('un canle que non é número non se garda', normalizarMeta('audio', { canle: 'catro' }).canle === undefined);
ok('⚠️ pero o canle 0 si se garda', normalizarMeta('audio', { canle: 0 }).canle === 0);
ok('normalizar null non peta', typeof normalizarMeta('audio', null) === 'object');
ok('unha subcapa inventada tampouco', typeof normalizarMeta('xyz', { notas: 'a' }).notas === 'string');

// ── Escenario ─────────────────────────────────────────────────────
let P = planoBaleiro('Rider');
const mic = (nome, meta) => novoElemento('tecnico', { nome, simbolo: 'micro', subcapa: 'audio', meta });
P = engadirElemento(P, mic('Voz 1', { canle: 1, modelo: 'SM58', soporte: 'alto' }));
P = engadirElemento(P, mic('Voz 2', { canle: 2, modelo: 'SM58', soporte: 'alto' }));
P = engadirElemento(P, mic('Teclado L', { canle: 5, modelo: 'DI', alimentacion: true }));
P = engadirElemento(P, mic('Sen asignar', {}));
P = engadirElemento(P, novoElemento('tecnico', { nome: 'Foco frontal', subcapa: 'iluminacion', meta: { circuito: 3, watios: 1000 } }));

ok('os técnicos filtran por subcapa', tecnicosDe(P, 'audio').length === 4, tecnicosDe(P, 'audio').length);
ok('e sen subcapa danse todos', tecnicosDe(P).length === 5);

const L = listaDeCanles(P);
ok('a lista ordénase por canle', L.filas.slice(0, 3).map((x) => x.canle).join() === '1,2,5', L.filas.map((x) => x.canle).join());
// ⚠️ Os que non teñen canle van AO FINAL, non se descartan nin se lles
// inventa un número: descartalos agocharía traballo por facer;
// inventalo sería mentirlle á sala.
ok('⚠️ o que non ten canle vai ao final, non desaparece',
  L.filas[3].nome === 'Sen asignar' && L.filas[3].canle === null);
ok('e dise cantos son', L.senCanle === 1);
ok('a luz non entra na lista de canles', L.total === 4);

// ⚠️ CANLES REPETIDOS: un rider con dous micros no 4 é PEOR que non
// mandar rider — o técnico monta segundo o papel.
ok('sen conflitos, a lista non se queixa', L.repetidos.length === 0);
let Pd = engadirElemento(P, mic('Bombo', { canle: 2, modelo: 'B52' }));
const Ld = listaDeCanles(Pd);
ok('⚠️ un canle repetido detéctase', Ld.repetidos.join() === '2', Ld.repetidos.join());
ok('⚠️ e márcanse AS DÚAS filas, non só a segunda',
  Ld.filas.filter((x) => x.duplicado).length === 2, Ld.filas.filter((x) => x.duplicado).length);
ok('as demais non se marcan', Ld.filas.filter((x) => x.canle === 1)[0].duplicado === false);

// ── Seguinte canle ────────────────────────────────────────────────
ok('o seguinte canle libre é o 3', seguinteCanle(P) === 3, seguinteCanle(P));
// ⚠️ Enche os ocos en vez de ir sempre ao seguinte: se borras o 3 de
// cinco micros, o novo debe ser o 3.
let Pc = planoBaleiro();
[1, 2, 4, 5].forEach((c) => { Pc = engadirElemento(Pc, mic(`m${c}`, { canle: c })); });
ok('⚠️ e enche os ocos, non vai ao final', seguinteCanle(Pc) === 3, seguinteCanle(Pc));
ok('nun plano baleiro empeza no 1', seguinteCanle(planoBaleiro()) === 1);

// ── Resumo ────────────────────────────────────────────────────────
const R = resumoTecnico(P);
ok('o resumo agrupa por subcapa', R.porSubcapa.length === 2, R.porSubcapa.length);
// ⚠️ Só as subcapas con algo: unha lista con «Vídeo: 0» é ruído.
ok('⚠️ e non lista as subcapas baleiras', !R.porSubcapa.some((x) => x.n === 0));
ok('conta os canles', R.canles === 4);
ok('e os que faltan por asignar', R.senCanle === 1);
ok('suma os vatios', R.watios === 1000, R.watios);
// ⚠️ Un «0 W» nun rider lese como «non consome», que é falso.
ok('⚠️ pero non di 0 W se ninguén encheu vatios', resumoTecnico(planoBaleiro()).watios === null);
ok('un plano sen técnicos non peta', resumoTecnico(planoBaleiro()).canles === 0);
ok('resumo de null tampouco', resumoTecnico(null).canles === 0);

// ── Texto plano ───────────────────────────────────────────────────
// ⚠️ Non todo o mundo abre un PNG nun teatro: moitas salas piden o
// input list no corpo do correo.
const txt = listaComoTexto(P);
ok('a lista en texto ten unha liña por canle', txt.split('\n').length === 4, txt.split('\n').length);
ok('inclúe canle, nome e modelo', txt.includes('Voz 1') && txt.includes('SM58'));
ok('marca o phantom', txt.includes('+48V'));
ok('non marca «Sen pé» como se fose un dato', !txt.includes('Sen pé'));
ok('un plano sen audio dá texto baleiro', listaComoTexto(planoBaleiro()) === '');

console.log(f ? `\n${f} FALLOS` : '\n✓ Todos os casos da capa técnica pasan');
process.exit(f ? 1 : 0);
