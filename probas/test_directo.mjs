// ═══════════════════════════════════════════════════════════════════
// PROBAS · o reloxo do directo, a sala e as pontes
// ═══════════════════════════════════════════════════════════════════
import { RELOXO0, ordenar, restante, pasado, marcar, pasoDe, paquete, desempaquetar, rutaDirecto, novaSala } from '../src/directo.js';
import { mensaxeLuz, gardable, limparGoboteca } from '../src/pontes.js';
import { ESTRUTURAS, escaletaDesdeEstrutura, sanear, crearPaso, engadirSolto, escaletaBaleira, crearItem, paraDirecto, minutosTotais, gardarEscaleta } from '../src/escaleta.js';
import { aRundown } from '../src/tabs/SelectorEscaleta.jsx';
import { listaNivel } from '../src/estimulos.js';
import { TEXTOS } from '../src/textos.js';

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };
const R = [{ id: 'a', nombre: 'A', minutos: 2 }, { id: 'b', nombre: 'B', minutos: 1, son: 'Tema' }, { id: 'c', nombre: 'C' }];
const T0 = 1_000_000;

let r = ordenar(RELOXO0, R, { a: 'play' }, T0);
ok('comezar sen paso vai ao primeiro', r.id === 'a' && r.on && r.sh === T0);
ok('o tempo sae da hora, non de ir restando', restante(r, R[0], T0 + 30000) === 90);
ok('⚠️ e pasarse dá negativo, non se para en cero', restante(r, R[0], T0 + 130000) === -10);
r = ordenar(r, R, { a: 'mais', s: 60 }, T0 + 1000);
ok('+1 minuto suma', restante(r, R[0], T0 + 30000) === 150);
r = ordenar(r, R, { a: 'pausa' }, T0 + 30000);
ok('en pausa non corre', restante(r, R[0], T0 + 90000) === 150);
r = ordenar(r, R, { a: 'play' }, T0 + 90000);
ok('e retoma onde quedou', restante(r, R[0], T0 + 100000) === 140);
ok('⚠️ o reloxo do show non se reinicia ao pausar', r.sh === T0);
r = ordenar(r, R, { a: 'seg' }, T0 + 100000);
ok('seguinte: paso novo, sen o minuto de máis, e segue correndo', r.id === 'b' && r.extra === 0 && r.on && restante(r, R[1], T0 + 101000) === 59);
ok('queda anotado canto durou o anterior', r.log.a === 40000, r.log.a);
r = ordenar(r, R, { a: 'seg' }, T0 + 110000);
ok('un paso sen minutos conta cara adiante', restante(r, R[2], T0 + 115000) === null && pasado(r, T0 + 115000) === 5000);
ok('⚠️ «seguinte» no último non fai nada', ordenar(r, R, { a: 'seg' }, T0) === r);
ok('unha orde descoñecida ignórase', ordenar(r, R, { a: 'borrar' }, T0) === r && ordenar(r, R, null, T0) === r);
ok('ir a un paso que non existe, tampouco', ordenar(r, R, { a: 'ir', id: 'zz' }, T0) === r);
ok('sen escaleta é un temporizador', restante(ordenar(ordenar(RELOXO0, [], { a: 'libre', s: 60 }, T0), [], { a: 'play' }, T0), null, T0 + 10000) === 50);
const m = marcar(R, 'b');
ok('a Proxección sabe que vai e que xa foi', m[0].hecho && m[1].activa && !m[2].hecho);

// ⚠️ Dous aparellos con reloxos distintos: o segundo vai 5 min adiantado.
const q = ordenar(ordenar(RELOXO0, R, { a: 'play' }, T0), R, { a: 'seg' }, T0 + 1000);
const p = JSON.parse(JSON.stringify(paquete({ rundown: R, reloxo: q, nome: 'Show' }, T0 + 11000)));
const d = desempaquetar(p, T0 + 300000);
ok('⚠️ o outro móbil ve o mesmo tempo aínda que a súa hora estea mal', restante(d.reloxo, pasoDe(d.reloxo, d.pasos), T0 + 300000) === 50);
ok('e recibe os avisos do paso', d.pasos[1].son === 'Tema');

// A sala
const s = novaSala();
ok('código curto e segredo longo', s.code.length === 5 && s.segredo.length === 16);
ok('a ligazón de ver non leva o segredo', rutaDirecto(`?directo=${s.code}`).segredo === null);
ok('a de mando si', rutaDirecto(`?mando=${s.code}-${s.segredo}`).segredo === s.segredo);
ok('⚠️ un mando sen segredo non vale', rutaDirecto('?mando=ABCDE') === null);
ok('e unha dirección normal non abre nada', rutaDirecto('?sala=AB12') === null && rutaDirecto('') === null);

// Goboteca
const luz = mensaxeLuz({ mode: 'gobo', v: 3, n: 2, bo: true }, 41);
ok('⚠️ a luz vai cun número maior có do proxector, ou ignoraríaa', luz.st.n === 42 && luz.st.v === 3 && luz.st.bo === false);
ok('e gárdase sen número', gardable({ n: 9, v: 1 }).n === undefined);
ok('código limpo', limparGoboteca(' ab-c2 ') === 'ABC2');

// Pasos libres e avisos
let e = engadirSolto(escaletaBaleira('X'), crearPaso({ nome: 'Benvida', minutos: 3, son: 'Tema' }));
e = engadirSolto(e, crearItem({ id: 1, nombre: 'Freeze', tipo: 'juego', duracion: 10 }));
e = engadirSolto(e, crearItem({ id: 2, nombre: 'Zip', tipo: 'juego', duracion: 5 }));
ok('un xogo da Guía vai ao bloque do seu tipo', e.bloques.length === 2 && e.bloques[1].itens.length === 2 && e.bloques[1].tipoId === 'juego');
const lido = sanear(JSON.parse(JSON.stringify({ ...e, bloques: e.bloques.map((b) => ({ ...b, itens: b.itens.map((i) => ({ ...i, luzSt: { v: 1 }, raro: 1 })) })) })));
ok('⚠️ os avisos sobreviven a gardar e ler', lido.bloques[0].itens[0].son === 'Tema' && lido.bloques[0].itens[0].luzSt.v === 1);
ok('e o que non se coñece, non', lido.bloques[0].itens[0].raro === undefined);
ok('chegan ao directo', aRundown(paraDirecto(lido))[0].son === 'Tema');

const gl = TEXTOS.gl;
ESTRUTURAS.forEach((x) => {
  const n = escaletaDesdeEstrutura(x, 'N', null, (k) => gl[k]);
  const suma = x.bloques.reduce((a, b) => a + b[1], 0);
  ok(`«${x.id}»: os minutos dos pasos cadran co bloque`, minutosTotais(n) === suma, `${minutosTotais(n)} ≠ ${suma}`);
  ok(`  e ningún paso queda sen nome`, n.bloques.every((b) => b.itens.every((i) => i.nome && !i.nome.startsWith('escaleta.') && i.nome !== 'Sen nome')));
});

// ⚠️ O fallo que tiña: con conta, as novas quedaban só no aparello.
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
const nova = { ...escaletaBaleira('Show'), bloques: e.bloques };
await gardarEscaleta(nova, null);
ok('sen conta queda no aparello', JSON.parse(localStorage.d.impro_escaletas_v1).length === 1);
const g = await gardarEscaleta(nova, 'u1');
ok('⚠️ con conta sobe á nube', g.ok && g.escaleta.local === false && g.escaleta.id !== nova.id, JSON.stringify(g));
ok('e non queda repetida no aparello', JSON.parse(localStorage.d.impro_escaletas_v1).length === 0);

// Enrevesado
const moitas = Array.from({ length: 20 }, (_, i) => `r${i}`);
ok('enrevesado dá só as rebuscadas', listaNivel({ simple: ['a'], plus: ['a', ...moitas], enrev: moitas }, 'plus').length === 20);
ok('⚠️ pero con poucas dá todas, ou repetiría sempre a mesma', listaNivel({ simple: ['a'], plus: ['a', 'b'], enrev: ['b'] }, 'plus').length === 2);

console.log(f ? `\n${f} FALLOS` : '\n✓ Os casos do directo pasan');
process.exit(f ? 1 : 0);
