// Probas de src/lineaTempo.js
// ⚠️ As contas están separadas da interface porque é aquí onde están os
// casos raros, e ningún se ve pintando a barra: vense cando alguén abre
// a app cun ensaio real.

import { tramos, posicion, duracionLexible, MINIMO_PCT } from '/home/claude/impro/impro/src/lineaTempo.js';

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };
const cerca = (a, b, tol = 0.01) => Math.abs(a - b) <= tol;

const bs = [{ m: 10, tipo: 'quecemento' }, { m: 30, tipo: 'xogo' }, { m: 20, tipo: 'formato' }];
const r = tramos(bs);
ok('suma os minutos', r.totalMin === 60, r.totalMin);
ok('reparte proporcional', cerca(r.tramos[0].pct, 100 / 6) && cerca(r.tramos[1].pct, 50), r.tramos.map((t) => t.pct.toFixed(1)).join(' '));
ok('os tramos van encadeados', cerca(r.tramos[0].ata, r.tramos[1].desde));
// ⚠️ Sumando porcentaxes con coma flotante queda un oco de décimas ao
// final, e vese: un fío do fondo asomando baixo o último bloque.
ok('⚠️ o último chega a 100 exactos', r.tramos[2].ata === 100, r.tramos[2].ata);

// ⚠️ Un bloque sen duración non pode ocupar 0 %: desaparecería e
// ninguén entendería por que falta un paso da sesión.
const conOco = tramos([{ m: 10 }, { m: 0 }, { m: 10 }]);
ok('⚠️ un bloque sen duración segue véndose', conOco.tramos[1].pct >= MINIMO_PCT, conOco.tramos[1].pct);
ok('e márcase como tal', conOco.tramos[1].senTempo === true);
ok('os outros non', conOco.tramos[0].senTempo === false);
ok('⚠️ e a barra segue sumando 100', cerca(conOco.tramos[2].ata, 100), conOco.tramos[2].ata);

// ⚠️ Ningún con duración: partes iguais. Non pintar nada deixaría a
// barra baleira xusto cando se está montando a sesión.
const senNada = tramos([{ }, { }, { }, { }]);
ok('⚠️ sen ningunha duración, partes iguais', cerca(senNada.tramos[0].pct, 25), senNada.tramos[0].pct);
ok('e o total é 0, non un número inventado', senNada.totalMin === 0);
ok('cubrindo a barra enteira', cerca(senNada.tramos[3].ata, 100));

ok('unha lista baleira non peta', tramos([]).tramos.length === 0);
ok('null tampouco', tramos(null).tramos.length === 0);
ok('elementos nulos ignóranse', tramos([null, { m: 5 }, undefined]).tramos.length === 1);
ok('acepta duracións en texto', tramos([{ m: '15' }, { m: '45' }]).totalMin === 60);
ok('unha duración negativa conta como sen tempo', tramos([{ m: -5 }, { m: 10 }]).tramos[0].senTempo === true);
ok('e outro campo tamén vale', tramos([{ duracion: 20 }, { duracion: 20 }]).totalMin === 40);

// ── Posición ──────────────────────────────────────────────────────
ok('ao empezar, no cero', cerca(posicion(r, 0, 10 * 60).pct, 0), posicion(r, 0, 10 * 60).pct);
ok('a metade do primeiro bloque', cerca(posicion(r, 0, 5 * 60).pct, 100 / 12, 0.1));
ok('rematado o primeiro, no comezo do segundo',
  cerca(posicion(r, 0, 0).pct, r.tramos[1].desde, 0.1));
ok('no último, ao final', cerca(posicion(r, 2, 0).pct, 100, 0.1));
// ⚠️ Dividir por cero daría Infinity e a marca sairía fóra da barra.
ok('⚠️ nun bloque sen duración non se sae da barra',
  posicion(conOco, 1, 0).pct <= 100 && Number.isFinite(posicion(conOco, 1, 0).pct),
  posicion(conOco, 1, 0).pct);
ok('un índice fóra de rango recórtase', posicion(r, 99, 0).indice === 2);
ok('un negativo tamén', posicion(r, -3, 0).indice === 0);
ok('unha lista baleira devolve 0', posicion(tramos([]), 0, 0).pct === 0);
ok('máis segundos dos que dura non pasa de 100', posicion(r, 2, 99999).pct <= 100);

// ── Lexible ───────────────────────────────────────────────────────
ok('minutos soltos', duracionLexible(45) === '45 min');
ok('unha hora xusta', duracionLexible(60) === '1 h');
ok('unha hora e pico', duracionLexible(85) === '1 h 25 min');
ok('cero', duracionLexible(0) === '0 min');
ok('null non peta', duracionLexible(null) === '0 min');

console.log(f ? `\n${f} FALLOS` : '\n✓ Todos os casos da liña de tempo pasan');
process.exit(f ? 1 : 0);
