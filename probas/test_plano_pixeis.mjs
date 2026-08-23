// Probas de plano/pixeis.js — módulo puro.
// ⚠️ O problema real destes símbolos non é debuxalos: é que caiban. Un
// icono de 32×32 son 1.024 celas, e un `<rect>` por cela son centos de
// nodos por símbolo.

import {
  LADO, PALETA_PIXEL, matrizBaleira, pintar, liña, encher, estaBaleira,
  codificar, descodificar, rectangulos, porCor, camiñoDe,
  novoSimbolo, normalizarSimbolo,
} from '/home/claude/impro/impro/src/plano/pixeis.js';

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };
const cheas = (m) => m.filter((v) => v !== 0).length;

// ── Matriz ────────────────────────────────────────────────────────
const B = matrizBaleira();
ok('a matriz é de 32×32', B.length === LADO * LADO && LADO === 32);
ok('e nace baleira', estaBaleira(B));
// ⚠️ A cor 1 é «a do elemento»: se todas fosen fixas, un símbolo negro
// desaparecería no tema escuro e un branco no claro.
ok('⚠️ a cor 1 é a do elemento, non un gris', PALETA_PIXEL[1] === 'auto');
ok('a 0 é baleiro', PALETA_PIXEL[0] === null);

// ⚠️ Devolve unha matriz NOVA: mutar a que está no historial faría que
// desfacer non desfixese nada, e non dá erro.
const P1 = pintar(B, 3, 4, 6);
ok('⚠️ pintar non muta a orixinal', estaBaleira(B) && !estaBaleira(P1));
ok('e pinta onde toca', P1[4 * LADO + 3] === 6);
ok('fóra da reixa non fai nada', pintar(B, -1, 0, 5) === B && pintar(B, 99, 0, 5) === B);
ok('unha cor fóra de rango tópase', pintar(B, 0, 0, 999)[0] === PALETA_PIXEL.length - 1);
ok('unha cor negativa vai a 0', pintar(B, 0, 0, -5)[0] === 0);
ok('unha cor que non é número vai a 0', pintar(B, 0, 0, 'lixo')[0] === 0);

// ── Liña ──────────────────────────────────────────────────────────
// ⚠️ Sen isto, mover o dedo rápido deixa ocos: chegan menos eventos que
// celas percorridas, e sae un punteado que ninguén pediu.
const L = liña(B, 0, 0, 10, 0, 4);
ok('unha liña horizontal enche todas as celas', cheas(L) === 11, cheas(L));
const LD = liña(B, 0, 0, 10, 10, 4);
ok('⚠️ e unha diagonal non deixa ocos', cheas(LD) === 11, cheas(LD));
ok('unha liña dun punto pinta un', cheas(liña(B, 5, 5, 5, 5, 4)) === 1);
const LF = liña(B, -50, -50, 80, 80, 4);
ok('⚠️ unha liña que sae fóra non peta nin bloquea', cheas(LF) > 0 && cheas(LF) <= LADO * LADO);

// ── Bote de pintura ───────────────────────────────────────────────
let M = matrizBaleira();
// Un marco pechado, para comprobar que a pintura non se escapa.
for (let i = 5; i <= 15; i++) {
  M = pintar(M, i, 5, 2); M = pintar(M, i, 15, 2);
  M = pintar(M, 5, i, 2); M = pintar(M, 15, i, 2);
}
const E = encher(M, 10, 10, 9);
ok('o bote enche o interior', E[10 * LADO + 10] === 9);
ok('⚠️ e non se escapa polo marco', E[0] === 0, E[0]);
ok('non toca o propio marco', E[5 * LADO + 5] === 2);
ok('encher da mesma cor non fai nada', encher(E, 10, 10, 9) === E);
ok('encher fóra da reixa non peta', encher(M, -3, 0, 9) === M);
// ⚠️ Recursivo desborda a pila cunha rexión grande.
let desbordou = false;
try { encher(matrizBaleira(), 0, 0, 3); } catch { desbordou = true; }
ok('⚠️ encher a reixa enteira non desborda a pila', !desbordou);
ok('e énchea toda', cheas(encher(matrizBaleira(), 0, 0, 3)) === LADO * LADO);

// ── Codificación ──────────────────────────────────────────────────
// ⚠️ 1.024 números nun JSON son uns 2 kB por símbolo, e o símbolo vai
// DENTRO do plano.
const cod = codificar(B);
ok('unha matriz baleira comprime moito', cod.length < 12, `${cod.length} bytes`);
ok('e recupérase igual', estaBaleira(descodificar(cod)));
const codE = codificar(E);
ok('⚠️ un símbolo típico baixa moi por debaixo de 2 kB', codE.length < 400, `${codE.length} bytes`);
const volta = descodificar(codE);
ok('⚠️ ida e volta non perde nin unha cela', volta.every((v, i) => v === E[i]));
ok('o tamaño mantense', volta.length === LADO * LADO);

// ⚠️ Isto pode vir dun documento gardado por unha versión anterior ou
// editado a man: sempre ten que saír unha matriz utilizable.
ok('descodificar lixo dá matriz baleira', descodificar('non son datos').length === LADO * LADO);
ok('descodificar null tampouco peta', estaBaleira(descodificar(null)));
ok('descodificar unha cadea baleira', estaBaleira(descodificar('')));
ok('⚠️ unha cadea curta de máis énchese ata o final', descodificar('3.5').length === LADO * LADO);
ok('⚠️ e unha longa de máis recórtase', descodificar('3.99999').length === LADO * LADO);
ok('unha cor inventada tópase', descodificar('99.4').every((v) => v <= PALETA_PIXEL.length - 1));

// ── Rectángulos ───────────────────────────────────────────────────
// ⚠️ Isto é o que fai que caiba.
const cheo = matrizBaleira().map(() => 7);
ok('⚠️ unha reixa enteira dunha cor é UN só rectángulo', rectangulos(cheo).length === 1, rectangulos(cheo).length);
ok('e cobre todo', rectangulos(cheo)[0].w === LADO && rectangulos(cheo)[0].h === LADO);
ok('unha matriz baleira non dá rectángulos', rectangulos(B).length === 0);

const rE = rectangulos(E);
ok(`⚠️ o símbolo do marco baixa de ${cheas(E)} celas a ${rE.length} rectángulos`,
  rE.length < cheas(E) / 5, `${cheas(E)} → ${rE.length}`);

// A cobertura ten que ser exacta: nin unha cela de menos nin repetida.
const reconstruida = matrizBaleira();
let solapa = false;
rE.forEach((r) => {
  for (let y = r.y; y < r.y + r.h; y++) {
    for (let x = r.x; x < r.x + r.w; x++) {
      if (reconstruida[y * LADO + x] !== 0) solapa = true;
      reconstruida[y * LADO + x] = r.cor;
    }
  }
});
ok('⚠️ os rectángulos non se solapan', !solapa);
ok('⚠️ e reconstrúen o símbolo exacto', reconstruida.every((v, i) => v === E[i]));

// O peor caso: taboleiro de xadrez, onde non se pode fundir nada.
let xadrez = matrizBaleira();
for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) if ((x + y) % 2 === 0) xadrez = pintar(xadrez, x, y, 3);
const rX = rectangulos(xadrez);
ok('⚠️ no peor caso (xadrez) non se rompe: un por cela', rX.length === cheas(xadrez), `${rX.length} vs ${cheas(xadrez)}`);
ok('e segue reconstruíndose ben', rX.every((r) => r.w === 1 && r.h === 1));

const grupos = porCor(E);
ok('agrúpanse por cor', grupos.length === 2, grupos.length);
ok('e cada grupo ten a súa cor', grupos.every((g) => g.cor !== 0));
const d = camiñoDe(grupos[0].rects);
ok('o camiño non ten NaN', !d.includes('NaN') && d.startsWith('M'));
ok('e ten un tramo por rectángulo', (d.match(/M/g) || []).length === grupos[0].rects.length);

// ── O símbolo como dato ───────────────────────────────────────────
// ⚠️ Vai DENTRO do plano: se só gardase un id da biblioteca, un plano
// aberto noutro aparello amosaría un oco onde estaba a cafeteira.
const S = novoSimbolo('Cafeteira', E);
ok('o símbolo garda nome e píxeles', S.nome === 'Cafeteira' && typeof S.px === 'string');
ok('e o nome tópase', novoSimbolo('x'.repeat(90), E).nome.length <= 24);
ok('sen nome ponse un por defecto', novoSimbolo('', E).nome === 'Símbolo');
ok('sen nome válido tampouco peta', novoSimbolo(null, E).nome === 'Símbolo');
ok('normalizar un símbolo estragado dá algo utilizable',
  normalizarSimbolo({ nome: 5, px: 9 }).px.length > 0);
ok('normalizar null tampouco peta', !!normalizarSimbolo(null).nome);
ok('⚠️ e o resultado segue descodificándose',
  descodificar(normalizarSimbolo(S).px).every((v, i) => v === E[i]));

console.log(f ? `\n${f} FALLOS` : '\n✓ Todos os casos de píxeles pasan');
process.exit(f ? 1 : 0);
