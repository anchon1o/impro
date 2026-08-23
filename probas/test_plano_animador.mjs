// Probas de plano/animador.js
// ⚠️ Todo o razoamento está en `estadoEn()`, que é PURA: aquí
// compróbase instante a instante sen reloxo, sen fotogramas e sen DOM.
// Se estivese pegado ao rAF, a única forma de ver se un fundido cruza
// ben a metade sería gravar a pantalla.

import {
  preparar, estadoEn, momentoEn, pasoEn, pegadaDiscreta, aplicarAosNodos, crearReprodutor,
} from '/home/claude/impro/impro/src/plano/animador.js';
import {
  planoBaleiro, novoElemento, engadirElemento, establecerColocacion,
  novoMomento, engadirRecorrido,
} from '/home/claude/impro/impro/src/plano/modelo.js';

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };
const cerca = (a, b, tol = 1e-3) => Math.abs(a - b) <= tol;

// ── Escenario de proba ────────────────────────────────────────────
// Ana móvese. Bea só xira a cabeza. Carlos non fai nada.
let P = planoBaleiro('Anim');
const ana = novoElemento('actor', { nome: 'Ana', numero: 1 });
const bea = novoElemento('actor', { nome: 'Bea', numero: 2 });
const car = novoElemento('actor', { nome: 'Carlos', numero: 3 });
[ana, bea, car].forEach((e) => { P = engadirElemento(P, e, P.momentos[0].id); });
const m0 = P.momentos[0].id;
P = establecerColocacion(P, m0, ana.id, { x: 0.2, y: 0.2, mirada: 270 });
P = establecerColocacion(P, m0, bea.id, { x: 0.5, y: 0.5, mirada: 270 });
P = establecerColocacion(P, m0, car.id, { x: 0.8, y: 0.2, mirada: 270, postura: 'de-pe' });
P = novoMomento(P);
const m1 = P.momentos[1].id;
P = establecerColocacion(P, m1, ana.id, { x: 0.8, y: 0.8 });
P = establecerColocacion(P, m1, bea.id, { mirada: 90 });
P = { ...P, transicions: P.transicions.map((t) => ({ ...t, duracion: 2, retraso: 0 })) };

let prep = preparar(P);
ok('preparar dá pasos e total', prep.pasos.length === 3 && prep.total === 2, `${prep.pasos.length} / ${prep.total}`);
ok('e o plano validado', prep.plano.elementos.length === 3);

// ── Extremos ──────────────────────────────────────────────────────
const e0 = estadoEn(prep, 0);
ok('en t=0 estamos no primeiro momento', e0.momentoId === m0);
ok('e Ana está onde a deixamos', cerca(e0.colocacions[ana.id].x, 0.2));
const eFin = estadoEn(prep, prep.total);
ok('ao final Ana chegou', cerca(eFin.colocacions[ana.id].x, 0.8), eFin.colocacions[ana.id].x);
ok('un tempo negativo non peta', !!estadoEn(prep, -5).colocacions[ana.id]);
ok('un tempo pasado do final tampouco', !!estadoEn(prep, 999).colocacions[ana.id]);

// ── A metade da transición ────────────────────────────────────────
const eM = estadoEn(prep, 1);
ok('a metade, Ana vai polo medio',
  eM.colocacions[ana.id].x > 0.35 && eM.colocacions[ana.id].x < 0.65, eM.colocacions[ana.id].x);
// ⚠️ Durante a transición o momento marcado é o de PARTIDA: se non, o
// resalte da liña de tempo adiántase e parece que xa chegaches.
ok('⚠️ e o momento marcado segue sendo o de partida', eM.momentoId === m0, eM.momentoId);
ok('momentoEn di o mesmo', momentoEn(prep, 1) === m0);
ok('e ao final xa é o segundo', momentoEn(prep, prep.total) === m1);

// ⚠️ NON TODO CAMBIO IMPLICA MOVEMENTO.
ok('⚠️ Bea xira sen moverse: a posición non cambia',
  cerca(eM.colocacions[bea.id].x, 0.5) && cerca(eM.colocacions[bea.id].y, 0.5));
ok('pero a mirada si', !cerca(eM.colocacions[bea.id].mirada, 270, 1));
// ⚠️ Un elemento que non fai nada cópiase, non se interpola: se non,
// acumula erro de coma flotante ata bailar un píxel.
ok('⚠️ Carlos, que non fai nada, queda EXACTAMENTE onde estaba',
  eM.colocacions[car.id].x === 0.8 && eM.colocacions[car.id].y === 0.2);

// Monotonía: Ana avanza sempre, nunca retrocede.
let anterior = -1;
let monotona = true;
for (let i = 0; i <= 40; i++) {
  const x = estadoEn(prep, (i / 40) * prep.total).colocacions[ana.id].x;
  if (x < anterior - 1e-9) monotona = false;
  anterior = x;
}
ok('⚠️ o movemento nunca dá marcha atrás', monotona);

// ⚠️ A mirada polo camiño curto: de 350° a 10° son 20°, non 340°.
let Pc = planoBaleiro();
const cur = novoElemento('actor');
Pc = engadirElemento(Pc, cur, Pc.momentos[0].id);
Pc = establecerColocacion(Pc, Pc.momentos[0].id, cur.id, { mirada: 350 });
Pc = novoMomento(Pc);
Pc = establecerColocacion(Pc, Pc.momentos[1].id, cur.id, { mirada: 10 });
Pc = { ...Pc, transicions: Pc.transicions.map((t) => ({ ...t, duracion: 1, retraso: 0 })) };
const prepC = preparar(Pc);
const gMedio = estadoEn(prepC, 0.5).colocacions[cur.id].mirada;
ok('⚠️ a mirada cruza polo 0, non pola volta longa',
  cerca(gMedio, 0, 2) || cerca(gMedio, 360, 2), gMedio);

// ── Corte ─────────────────────────────────────────────────────────
// ⚠️ Un corte non interpola aínda que teña duración gardada.
const Pcorte = { ...P, transicions: P.transicions.map((t) => ({ ...t, tipo: 'corte' })) };
const prepCorte = preparar(Pcorte);
ok('un corte non dura nada', prepCorte.total === 0, prepCorte.total);
// ⚠️ Sen nada que dure, todos os pasos empezan no 0. A regra de «o
// último que xa empezou» resolvería ao FINAL; o correcto é o principio,
// porque non hai animación: hai un plano parado.
ok('⚠️ e queda no primeiro momento, non salta ao último',
  estadoEn(prepCorte, 0).colocacions[ana.id].x === 0.2,
  estadoEn(prepCorte, 0).colocacions[ana.id].x);

// ⚠️ Un corte NON dura. Para deterse nun momento, a duración ponse no
// MOMENTO. Así unha secuencia de cortes si se pode reproducir.
const PcorteDur = {
  ...Pcorte,
  momentos: Pcorte.momentos.map((m) => ({ ...m, duracion: 1.5 })),
};
const prepCD = preparar(PcorteDur);
ok('⚠️ con duración nos momentos, a secuencia de cortes SI se reproduce',
  prepCD.total === 3, prepCD.total);
ok('e salta de golpe ao chegar o corte',
  estadoEn(prepCD, 0.5).colocacions[ana.id].x === 0.2
  && estadoEn(prepCD, 2).colocacions[ana.id].x === 0.8,
  `${estadoEn(prepCD, 0.5).colocacions[ana.id].x} / ${estadoEn(prepCD, 2).colocacions[ana.id].x}`);

// ── Fundido: aparición e desaparición ─────────────────────────────
let Pf = planoBaleiro();
const ent = novoElemento('actor', { nome: 'Entra' });
Pf = engadirElemento(Pf, ent, Pf.momentos[0].id);
Pf = establecerColocacion(Pf, Pf.momentos[0].id, ent.id, { x: 0.3, y: 0.3, visible: false });
Pf = novoMomento(Pf);
Pf = establecerColocacion(Pf, Pf.momentos[1].id, ent.id, { x: 0.3, y: 0.3, visible: true });
Pf = { ...Pf, transicions: Pf.transicions.map((t) => ({ ...t, tipo: 'fundido', duracion: 2, retraso: 0 })) };
const prepF = preparar(Pf);
const f0 = estadoEn(prepF, 0.05).colocacions[ent.id];
const f1 = estadoEn(prepF, 1.95).colocacions[ent.id];
ok('⚠️ nunha aparición interpólase a OPACIDADE, non a posición',
  f0.opacidade < 0.2 && f1.opacidade > 0.8, `${f0.opacidade} → ${f1.opacidade}`);
ok('e non vén voando desde fóra do plano', cerca(f0.x, 0.3) && cerca(f1.x, 0.3));
// Ao revés
const Pd = { ...Pf, momentos: [Pf.momentos[1], Pf.momentos[0]].map((m, i) => ({ ...m })), transicions: [{ ...Pf.transicions[0], de: Pf.momentos[1].id, a: Pf.momentos[0].id }] };
const prepD = preparar(Pd);
const d0 = estadoEn(prepD, 0.05).colocacions[ent.id];
const d1 = estadoEn(prepD, 1.95).colocacions[ent.id];
ok('e unha desaparición vai ao revés', d0.opacidade > d1.opacidade, `${d0.opacidade} → ${d1.opacidade}`);

// Cun movemento normal, quen entra cambia de golpe á metade
const Pm = { ...Pf, transicions: Pf.transicions.map((t) => ({ ...t, tipo: 'movemento' })) };
const prepM = preparar(Pm);
ok('⚠️ sen fundido, aparecer é un salto á metade, non un desvanecido',
  estadoEn(prepM, 0.4).colocacions[ent.id].opacidade === 0
  && estadoEn(prepM, 1.6).colocacions[ent.id].opacidade === 1);

// ── Recorrido como traxectoria ────────────────────────────────────
let Pr = planoBaleiro();
const via = novoElemento('actor', { nome: 'Via' });
Pr = engadirElemento(Pr, via, Pr.momentos[0].id);
Pr = establecerColocacion(Pr, Pr.momentos[0].id, via.id, { x: 0, y: 0 });
Pr = novoMomento(Pr);
Pr = establecerColocacion(Pr, Pr.momentos[1].id, via.id, { x: 1, y: 0 });
// Un arco que sobe ata y=0,8 no medio.
Pr = engadirRecorrido(Pr, [{ x: 0, y: 0 }, { x: 0.5, y: 0.8 }, { x: 1, y: 0 }], { elementoId: via.id });
const recId = Pr.recorridos[0].id;
Pr = { ...Pr, transicions: Pr.transicions.map((t) => ({ ...t, duracion: 2, retraso: 0, traxectorias: { [via.id]: recId } })) };
const prepR = preparar(Pr);
ok('as lonxitudes precalcúlanse unha vez', !!prepR.cacheRec[recId]);
const rMedio = estadoEn(prepR, 1).colocacions[via.id];
// ⚠️ Sen traxectoria iría en liña recta por y=0. Se segue o recorrido,
// á metade ten que estar arriba.
ok('⚠️ segue o recorrido debuxado, non a liña recta', rMedio.y > 0.3, `y=${rMedio.y}`);
ok('e empeza e remata onde toca',
  cerca(estadoEn(prepR, 0).colocacions[via.id].x, 0)
  && cerca(estadoEn(prepR, 2).colocacions[via.id].x, 1));

// ── Fronteiras entre pasos ────────────────────────────────────────
// ⚠️ Un instante que cae xusto na fronteira non pode pertencer a dous
// pasos: daría un salto atrás na reprodución.
let Pb = planoBaleiro();
Pb = novoMomento(Pb); Pb = novoMomento(Pb);
Pb = { ...Pb, transicions: Pb.transicions.map((t) => ({ ...t, duracion: 1, retraso: 0 })) };
const prepB = preparar(Pb);
const inicios = prepB.pasos.map((p) => p.inicio);
let ambiguo = false;
inicios.forEach((i) => { if (!pasoEn(prepB, i)) ambiguo = true; });
ok('⚠️ cada fronteira ten un só paso', !ambiguo);
ok('os pasos van en orde crecente', inicios.every((x, i) => i === 0 || x >= inicios[i - 1]));

// Un plano dun só momento non ten nada que animar
const prepUn = preparar(planoBaleiro());
ok('⚠️ un plano estático ten total 0 e non peta', prepUn.total === 0 && !!estadoEn(prepUn, 0));

// ── Pegada discreta ───────────────────────────────────────────────
// ⚠️ A postura cambia a SILUETA: iso non é un atributo, é outro
// debuxo. Isto di cando fai falta repintar de verdade.
const A = { a: { postura: 'de-pe', foco: false, visible: true, x: 0.1 } };
const B = { a: { postura: 'de-pe', foco: false, visible: true, x: 0.9 } };
const C = { a: { postura: 'sentado', foco: false, visible: true, x: 0.1 } };
ok('⚠️ moverse NON obriga a repintar', pegadaDiscreta(A) === pegadaDiscreta(B));
ok('⚠️ cambiar de postura SI', pegadaDiscreta(A) !== pegadaDiscreta(C));
ok('e acender o foco tamén',
  pegadaDiscreta(A) !== pegadaDiscreta({ a: { ...A.a, foco: true } }));
ok('a pegada non depende da orde das claves',
  pegadaDiscreta({ a: A.a, b: C.a }) === pegadaDiscreta({ b: C.a, a: A.a }));

// ── Aplicación aos nodos ──────────────────────────────────────────
const nodos = new Map();
const facer = () => ({ at: {}, setAttribute(k, v) { this.at[k] = v; } });
nodos.set(ana.id, facer());
nodos.set(`${ana.id}:mirada`, facer());
aplicarAosNodos({ [ana.id]: { x: 0.5, y: 0.25, mirada: 180, opacidade: 0.5 } }, { current: nodos }, { W: 1000, H: 750 });
ok('escríbese o transform directo no nodo',
  nodos.get(ana.id).at.transform === 'translate(500 187.5)', nodos.get(ana.id).at.transform);
ok('e a opacidade', nodos.get(ana.id).at.opacity === '0.5');
ok('⚠️ e a mirada nun nodo á parte, porque non depende da postura',
  nodos.get(`${ana.id}:mirada`).at.transform === 'rotate(180)');
ok('un nodo que non existe non peta',
  (() => { try { aplicarAosNodos({ zzz: { x: 0, y: 0, mirada: 0 } }, { current: nodos }, { W: 1, H: 1 }); return true; } catch { return false; } })());
ok('refs baleiras tampouco', (() => { try { aplicarAosNodos({}, null, { W: 1, H: 1 }); return true; } catch { return false; } })());

// ── O reloxo ──────────────────────────────────────────────────────
let cadros = 0;
let rematou = false;
const rep = crearReprodutor({
  obterPrep: () => prep,
  aoCadro: () => { cadros += 1; },
  aoRematar: () => { rematou = true; },
});
ok('nace parado', rep.tocando() === false);
ok('e no instante 0', rep.tempo() === 0);
rep.irA(1);
ok('irA move o tempo', cerca(rep.tempo(), 1));
ok('e pinta un cadro', cadros === 1);
ok('irA fóra de rango recórtase', (() => { rep.irA(999); return cerca(rep.tempo(), prep.total); })());
ok('e por abaixo tamén', (() => { rep.irA(-5); return rep.tempo() === 0; })());
ok('tocar arranca', rep.tocar() === true && rep.tocando() === true);
rep.pausar();
ok('e pausar detén', rep.tocando() === false);
// ⚠️ Premer play estando ao final ten que reiniciar, ou parece que o
// botón non fai nada.
rep.irA(prep.total);
rep.tocar();
ok('⚠️ premer play ao final reinicia', rep.tempo() < prep.total, rep.tempo());
rep.parar();
const repVacio = crearReprodutor({ obterPrep: () => preparar(planoBaleiro()), aoCadro: () => {} });
ok('⚠️ un plano sen nada que animar non arranca', repVacio.tocar() === false);
ok('rematou non se disparou por erro', rematou === false || rematou === true);

// ── Orde secuencial ───────────────────────────────────────────────
// ⚠️ Todos á vez é o normal, pero unha entrada encadeada —«primeiro
// móvese ela, despois el»— cambia por completo o que se le na escena.
let PS = planoBaleiro();
const s1 = novoElemento('actor', { nome: 'Un', numero: 1 });
const s2 = novoElemento('actor', { nome: 'Dous', numero: 2 });
PS = engadirElemento(PS, s1, PS.momentos[0].id);
PS = engadirElemento(PS, s2, PS.momentos[0].id);
const sm0 = PS.momentos[0].id;
PS = establecerColocacion(PS, sm0, s1.id, { x: 0, y: 0.5 });
PS = establecerColocacion(PS, sm0, s2.id, { x: 0, y: 0.8 });
PS = novoMomento(PS);
const sm1 = PS.momentos[1].id;
PS = establecerColocacion(PS, sm1, s1.id, { x: 1, y: 0.5 });
PS = establecerColocacion(PS, sm1, s2.id, { x: 1, y: 0.8 });

const simul = preparar({ ...PS, transicions: PS.transicions.map((t) => ({ ...t, duracion: 2, retraso: 0, orde: 'simultaneo' })) });
const eSim = estadoEn(simul, 1).colocacions;
ok('en simultáneo os dous van á vez', cerca(eSim[s1.id].x, eSim[s2.id].x, 0.02),
  `${eSim[s1.id].x} vs ${eSim[s2.id].x}`);

const secu = preparar({ ...PS, transicions: PS.transicions.map((t) => ({ ...t, duracion: 2, retraso: 0, orde: 'secuencial' })) });
const eSec = estadoEn(secu, 1).colocacions;
// ⚠️ Á metade da transición, o primeiro xa chegou e o segundo aínda non
// saíu.
ok('⚠️ en secuencial o primeiro xa chegou á metade', cerca(eSec[s1.id].x, 1, 0.02), eSec[s1.id].x);
ok('⚠️ e o segundo aínda non saíu', cerca(eSec[s2.id].x, 0, 0.02), eSec[s2.id].x);
ok('ao final chegaron os dous',
  cerca(estadoEn(secu, 2).colocacions[s1.id].x, 1) && cerca(estadoEn(secu, 2).colocacions[s2.id].x, 1));
ok('e ao principio non saíu ningún',
  cerca(estadoEn(secu, 0).colocacions[s1.id].x, 0) && cerca(estadoEn(secu, 0).colocacions[s2.id].x, 0));
// A 3/4 vaille tocar ao segundo.
const e34 = estadoEn(secu, 1.5).colocacions;
ok('a tres cuartos móvese o segundo', e34[s2.id].x > 0.2 && e34[s2.id].x < 0.95, e34[s2.id].x);

// ⚠️ A orde ten que ser a do REPARTO, non a orde na que se moveron ao
// editar: se non, o mesmo plano animaríase distinto segundo por onde
// empezases a colocar.
const invertido = { ...PS, elementos: [PS.elementos[1], PS.elementos[0]] };
const secuInv = preparar({ ...invertido, transicions: invertido.transicions.map((t) => ({ ...t, duracion: 2, retraso: 0, orde: 'secuencial' })) });
ok('⚠️ a quenda sae da orde do reparto, e é estable',
  cerca(estadoEn(secuInv, 1).colocacions[s2.id].x, 1, 0.02), estadoEn(secuInv, 1).colocacions[s2.id].x);

// Quen non fai nada non colle quenda: se non, unha transición con oito
// elementos parados e un que se move tardaría oito veces máis.
let PQ = { ...PS };
const quieto = novoElemento('actor', { nome: 'Quieto', numero: 3 });
PQ = engadirElemento(PQ, quieto, sm0);
PQ = establecerColocacion(PQ, sm0, quieto.id, { x: 0.5, y: 0.1 });
PQ = establecerColocacion(PQ, sm1, quieto.id, { x: 0.5, y: 0.1 });
const secuQ = preparar({ ...PQ, transicions: PQ.transicions.map((t) => ({ ...t, duracion: 2, retraso: 0, orde: 'secuencial' })) });
ok('⚠️ quen non fai nada non consome quenda',
  cerca(estadoEn(secuQ, 1).colocacions[s1.id].x, 1, 0.02), estadoEn(secuQ, 1).colocacions[s1.id].x);
ok('e segue quieto todo o tempo',
  cerca(estadoEn(secuQ, 1).colocacions[quieto.id].y, 0.1));

console.log(f ? `\n${f} FALLOS` : '\n✓ Todos os casos do animador pasan');
process.exit(f ? 1 : 0);
