// ⚠️ ARRIBA DO TODO, ANTES DOS IMPORTS. Os idiomas cárganse baixo
// demanda e só o galego vén de serie; sen isto, unha comparación
// entre idiomas estaría comparando o galego consigo mesmo e pasaría
// sen probar nada. Vai aquí porque os `import` estáticos avalíanse
// igual —están izados—, pero as SENTENZAS execútanse en orde, e esta
// ten que ser a primeira.
const { cargarTodosOsTextos } = await import('../src/textos.js');
const { activarIdioma } = await import('../src/core.jsx');
await cargarTodosOsTextos();
for (const l of ['es', 'en', 'pt', 'it', 'ca', 'eu']) await activarIdioma(l);

// ═══════════════════════════════════════════════════════════════════
// PROBAS · importación de Universo
// ═══════════════════════════════════════════════════════════════════
// ⚠️ O QUE HAI QUE PROBAR NUNHA CARGA MASIVA NON É QUE ENTRE: É QUE NON
// ENTRE O QUE NON DEBE.
//
// Unha importación que mete vinte fichas correctas e ademais unha
// duplicada, ou unha cunha categoría que non existe, é peor que unha que
// falla enteira: o estrago queda na base de datos e hai que atopalo á
// man, ficha por ficha, sen que nada avisase.
//
// Por iso todos os casos de abaixo son negativos menos os dous
// primeiros.
// ═══════════════════════════════════════════════════════════════════

import { analizar, revisar, clave } from '../src/universoImportar.js';
import { PLANTILLAS } from '../src/universoModelo.js';
import { TEXTOS } from '../src/textos.js';


let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };

// As categorías tal e como veñen da base de datos.
const CATS = [
  { id: 'persoa', plantilla: 'entidade', activa: true },
  { id: 'compañía', plantilla: 'entidade', activa: true },
  { id: 'escola', plantilla: 'entidade', activa: true },
  { id: 'festival', plantilla: 'evento', activa: true },
  { id: 'proxecto', plantilla: 'proxecto', activa: true },
  { id: 'espectáculo', plantilla: 'proxecto', activa: true },
  { id: 'espazo', plantilla: 'lugar', activa: true },
  { id: 'vella', plantilla: 'entidade', activa: false },
];
const EXISTENTES = [{ nome: 'Improversados' }, { nome: 'Antón Coucheiro' }];
const an = (x) => analizar(JSON.stringify(x), { categorias: CATS, existentes: EXISTENTES });

// ── 1 · O caso bo ───────────────────────────────────────────────────
const bo = an([
  { nome: 'As Teimas', tipo: 'compañía', desc: 'Compañía galega.', tags: ['colectivo'] },
  {
    nome: 'Café Camalea', tipo: 'espazo', desc: 'Café con impro.',
    tags: ['café', 'bar'], datos: { aforo: '60' }, ligazons: { instagram: '@camalea' },
  },
]);
ok('entran as fichas boas', bo.novas.length === 2, JSON.stringify(bo.erros));
ok('  co tipo e o nome intactos',
  bo.novas[0].nome === 'As Teimas' && bo.novas[0].tipo === 'compañía');
ok('  e cos campos de plantilla no sitio',
  bo.novas[1].datos.aforo === '60' && bo.novas[1].ligazons.instagram === '@camalea',
  JSON.stringify(bo.novas[1].datos));
ok('  e entran como publicadas', bo.novas.every((x) => x.estado === 'publicada'));
ok('  cos valores por defecto postos',
  bo.novas[0].pais === '🌍' && bo.novas[0].logo === '🎭' && bo.novas[0].activo === true);

// ── 2 · O que xa existe ─────────────────────────────────────────────
// ⚠️ Improversados e Antón Coucheiro xa están entre as 26 sementadas.
const rep = an([
  { nome: 'Improversados', tipo: 'compañía', desc: 'outra cousa' },
  { nome: '  improversados  ', tipo: 'compañía', desc: 'con espazos e minúsculas' },
  { nome: 'Nova de todo', tipo: 'compañía', desc: 'x' },
]);
ok('⚠️ o que xa existe non entra', rep.novas.length === 1 && rep.novas[0].nome === 'Nova de todo',
  rep.novas.map((x) => x.nome).join(','));
ok('  nin cambiando maiúsculas e espazos', rep.repetidas.length === 2, rep.repetidas.join(','));
ok('  e NON se actualiza a existente: só se informa',
  !rep.novas.some((x) => x.nome === 'Improversados'));

// ⚠️ Tamén dentro do propio ficheiro: un JSON co mesmo nome dúas veces
// creaba dúas fichas iguais e daba o lote por bo.
const dobre = an([
  { nome: 'Repetida', tipo: 'compañía', desc: 'a' },
  { nome: 'repetida', tipo: 'compañía', desc: 'b' },
]);
ok('⚠️ nin un duplicado dentro do mesmo ficheiro',
  dobre.novas.length === 1 && dobre.repetidas.length === 1, JSON.stringify(dobre.repetidas));

// ── 3 · As categorías ───────────────────────────────────────────────
// ⚠️ Este é o erro que máis probable é que che devolva unha IA. Sen
// comprobalo, «compañia» crea unha ficha que non aparece en NINGÚN
// filtro, porque a categoría non existe.
const til = an([{ nome: 'X', tipo: 'compañia', desc: 'sen til' }]);
ok('⚠️ «compañia» sen til RECHÁZASE', til.novas.length === 0 && til.erros.length === 1,
  JSON.stringify(til.novas));
ok('  e dise cal era o tipo malo', til.erros[0].vals.tipo === 'compañia');

ok('unha categoría inventada tampouco entra',
  an([{ nome: 'X', tipo: 'garito', desc: 'x' }]).novas.length === 0);
ok('⚠️ nin unha categoría desactivada',
  an([{ nome: 'X', tipo: 'vella', desc: 'x' }]).novas.length === 0);

// ── 4 · Os campos que non corresponden ──────────────────────────────
// ⚠️ «aforo» nunha persoa gardaríase no jsonb e non o amosaría nunca
// ningunha pantalla. Ignórase, e dise.
const mesturado = an([{
  nome: 'Alguén', tipo: 'persoa', desc: 'x',
  datos: { fundadores: ['A'], aforo: '300', inventado: 'z' },
}]);
ok('os campos de outra plantilla ignóranse',
  mesturado.novas[0].datos.aforo === undefined && mesturado.novas[0].datos.inventado === undefined,
  JSON.stringify(mesturado.novas[0].datos));
ok('  pero os que si corresponden quedan',
  JSON.stringify(mesturado.novas[0].datos.fundadores) === '["A"]');
ok('⚠️ e avísase, non se cala', mesturado.avisos.some((a) => a.clave === 'importar.avisoCampos'),
  JSON.stringify(mesturado.avisos));

// ── 5 · As coordenadas ──────────────────────────────────────────────
// ⚠️ Hai unha restrición na base de datos: as dúas ou ningunha. Sen
// isto o insert falla xa dentro de Supabase, cando media carga entrou.
ok('⚠️ só latitude rexéitase antes de escribir',
  an([{ nome: 'X', tipo: 'espazo', desc: 'x', lat: 42.8 }]).erros.length === 1);
ok('  as dúas xuntas entran',
  an([{ nome: 'X', tipo: 'espazo', desc: 'x', lat: 42.8, lon: -8.5 }]).novas.length === 1);
ok('  e unhas coordenadas que non son números tampouco',
  an([{ nome: 'X', tipo: 'espazo', desc: 'x', lat: 'norte', lon: 'sur' }]).erros.length === 1);

// ── 6 · Sen descrición ──────────────────────────────────────────────
// ⚠️ NON é un erro: mellor a ficha có nome solto. Pero dise, porque é o
// que hai que completar despois na táboa.
const senDesc = an([{ nome: 'Feña Ortalli', tipo: 'persoa' }]);
ok('unha ficha sen descrición entra igual', senDesc.novas.length === 1);
ok('⚠️ pero avísase de cal é', senDesc.avisos.some((a) => a.clave === 'importar.avisoSenDesc'));

// ── 7 · O texto de entrada ──────────────────────────────────────────
ok('un JSON roto dise, non peta',
  analizar('{ isto non', { categorias: CATS }).erroGlobal === 'importar.erroJson');
ok('un array baleiro dise',
  analizar('[]', { categorias: CATS }).erroGlobal === 'importar.erroBaleiro');
ok('un obxecto solto dise',
  analizar('{"nome":"x"}', { categorias: CATS }).erroGlobal === 'importar.erroArray');
ok('⚠️ pero {fichas:[…]} admítese: as IAs devolven as dúas formas',
  analizar('{"fichas":[{"nome":"X","tipo":"persoa","desc":"a"}]}', { categorias: CATS }).novas.length === 1);

// ── 8 · Nada se escribe aquí ────────────────────────────────────────
// ⚠️ `analizar` é puro a propósito: devolve o plan e non toca nada. A
// escritura é un segundo paso que fai a pantalla, despois de que mires
// o reconto.
ok('⚠️ analizar non ten forma de escribir',
  !/supabase/.test(String(analizar)) && typeof analizar === 'function');

// ── 9 · As claves de erro existen ───────────────────────────────────
const usadas = new Set();
[til, mesturado, senDesc].forEach((r) => {
  (r.erros || []).forEach((e) => usadas.add(e.clave));
  (r.avisos || []).forEach((a) => usadas.add(a.clave));
});
['importar.erroJson', 'importar.erroArray', 'importar.erroBaleiro', 'importar.erroCoords',
  'importar.erroCoordsNum', 'importar.erroSenNome', 'importar.erroObxecto'].forEach((k) => usadas.add(k));
const faltan = [];
usadas.forEach((k) => Object.keys(TEXTOS).forEach((l) => { if (!TEXTOS[l][k]) faltan.push(`${k}/${l}`); }));
ok(`as ${usadas.size} claves de erro existen nos seis idiomas`, faltan.length === 0, faltan.slice(0, 5).join(' '));

// ── 10 · Detalles ───────────────────────────────────────────────────
ok('a clave de comparación normaliza espazos e maiúsculas',
  clave('  As   TEIMAS ') === 'as teimas', clave('  As   TEIMAS '));
ok('espectáculo usa a plantilla de proxecto, que existe',
  PLANTILLAS.proxecto && revisar({ nome: 'Un show', tipo: 'espectáculo', datos: { autoria: 'A' } },
    new Map([['espectáculo', 'proxecto']])).ficha.datos.autoria === 'A');

console.log(f ? `\n${f} FALLOS` : '\n✓ Os casos de importación pasan');
process.exit(f ? 1 : 0);
