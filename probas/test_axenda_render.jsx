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
// PROBAS · render de TabAxenda (I02)
// ═══════════════════════════════════════════════════════════════════
// ⚠️ Mesmo criterio ca en Universo: montar en galego non proba nada, a
// proba é que CAMBIE. E dous casos propios da axenda:
//
//   · Os nomes dos MESES e dos DÍAS non veñen de `textos.js`, veñen de
//     arrays en `eventos.js`. Estiveran en tres idiomas mentres a
//     interface xa ía por seis, e non fallaba nada: `meses()` cae ao
//     galego, que é o comportamento correcto, e por iso non se
//     distinguía dun idioma que falta.
//
//   · As cadeas de `axenda.*` xa existían en textos.js e o compoñente
//     NON as usaba: estaban escritas a fío. Unha clave sen usar non dá
//     erro nin sae no medidor como pendente — sae como feita.
// ═══════════════════════════════════════════════════════════════════

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { ThemeCtx, AuthCtx, LangCtx, TEMAS, completarTema } from '../src/core.jsx';
import { TabAxenda } from '../src/tabs/TabAxenda.jsx';
import { TIPOS_EVENTO, ESTADOS_EVENTO } from '../src/eventos.js';
import { TEXTOS } from '../src/textos.js';


let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };
const cadro = () => act(async () => { await new Promise((r) => setTimeout(r, 30)); });

const T = completarTema(TEMAS[0].escuro, 'escuro');
const marco = (hijo, lang, auth = {}) => (
  <ThemeCtx.Provider value={{ T, dark: true, toggle() {}, tema: TEMAS[0], setTema() {}, setDark() {} }}>
    <AuthCtx.Provider value={{ logueado: true, user: { id: 'u1' }, pedirLogin() {}, esAdmin: false, ...auth }}>
      <LangCtx.Provider value={{ lang, setLang() {} }}>{hijo}</LangCtx.Provider>
    </AuthCtx.Provider>
  </ThemeCtx.Provider>
);

const texto = (n) => {
  const o = [];
  (function w(x) {
    if (x == null) return;
    if (typeof x === 'string' || typeof x === 'number') { o.push(String(x)); return; }
    if (Array.isArray(x)) return x.forEach(w);
    if (x.props) ['placeholder', 'title', 'alt'].forEach((k) => {
      if (typeof x.props[k] === 'string') o.push(x.props[k]);
    });
    if (x.children) w(x.children);
  }(n));
  return o.join(' ');
};

const todos = (n, pred, out = []) => {
  if (!n || typeof n !== 'object') return out;
  if (Array.isArray(n)) { n.forEach((x) => todos(x, pred, out)); return out; }
  if (pred(n)) out.push(n);
  if (n.children) todos(n.children, pred, out);
  return out;
};

// `abrirEditor` importa: media Axenda —o formulario enteiro— só existe
// despois de premer o botón. Sen abrilo, unha cadea sen traducir aí
// dentro non a ve ningunha proba.
const montar = async (lang, { abrirEditor = false, ...auth } = {}) => {
  let r = null;
  await act(async () => { r = TestRenderer.create(marco(<TabAxenda entradas={[]} />, lang, auth)); });
  await cadro();
  if (abrirEditor) {
    const b = todos(r.toJSON(), (n) => n.type === 'button')
      .find((x) => JSON.stringify(x.children || '').includes('+ '));
    if (b) { await act(async () => { b.props.onClick(); }); await cadro(); }
  }
  const tx = texto(r.toJSON());
  await act(async () => { r.unmount(); });
  return tx;
};

const gl = await montar('gl');
const en = await montar('en');
const ca = await montar('ca');

// ── A interface ─────────────────────────────────────────────────────
ok('en galego vese en galego', gl.includes('Suxerir evento') && gl.includes('Calendario'));
ok('en inglés vese en inglés', en.includes('Suggest an event') && en.includes('Calendar'));
ok('e en catalán, en catalán', ca.includes('Suggereix un esdeveniment') && ca.includes('Calendari'));
ok('⚠️ e en inglés NON queda texto galego',
  !en.includes('Suxerir evento') && !en.includes('Amosar tamén'));

// ⚠️ Os tipos de evento veñen do array de eventos.js, non do JSX.
ok('⚠️ os tipos de evento tamén cambian',
  gl.includes('Obradoiro') && en.includes('Workshop') && !en.includes('Obradoiro'));

// ── O calendario ────────────────────────────────────────────────────
// ⚠️ Este é o caso que estivo roto sen dar erro: as táboas de datas só
// tiñan gl/es/en, e as outras tres caían ao galego.
// ⚠️ OS MESES ESPERADOS VAN ESCRITOS A MAN AQUÍ, non collidos de
// `meses()`. Quitei a táboa catalá para comprobar que esta parte
// fallaba, e con `meses('ca')` NON fallaba: a lista esperada caía ao
// galego coa lista probada, e o caso comparaba o galego consigo mesmo.
const MES = new Date().getMonth();
const MESES_CA = ['Gener', 'Febrer', 'Març', 'Abril', 'Maig', 'Juny',
  'Juliol', 'Agost', 'Setembre', 'Octubre', 'Novembre', 'Desembre'];
const MESES_GL = ['Xaneiro', 'Febreiro', 'Marzo', 'Abril', 'Maio', 'Xuño',
  'Xullo', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Decembro'];

ok('a cabeceira do mes está no idioma de cada un',
  gl.includes(MESES_GL[MES]) && ca.includes(MESES_CA[MES]),
  `${MESES_GL[MES]} / ${MESES_CA[MES]}`);

// ⚠️ E que apareza o nome catalán tampouco abonda de seu: «Agost» está
// DENTRO de «Agosto», así que en agosto ese caso pasaría co bug posto.
// Esíxese ademais que non quede NINGÚN mes só galego.
const soGalegos = MESES_GL.filter((m) => !MESES_CA.includes(m));
const coados = soGalegos.filter((m) => ca.includes(m));
ok('⚠️ e en catalán non queda NINGÚN mes galego', coados.length === 0, coados.join(' '));
ok('  os días da semana en catalán son cataláns',
  ca.includes('Dl') && ca.includes('Dg') && !ca.includes('Mé'));
ok('  e en inglés, ingleses', en.includes('Mo') && en.includes('Su'));

// ── O editor, que só existe despois de premer o botón ───────────────
const eGl = await montar('gl', { abrirEditor: true });
const eEn = await montar('en', { abrirEditor: true });

ok('o editor ábrese e está no seu idioma',
  eGl.includes('Suxerir un evento') && eEn.includes('Suggest an event'));
ok('  os campos do formulario tamén',
  eGl.includes('Comeza') && eEn.includes('Starts'), `${eGl.includes('Comeza')} ${eEn.includes('Starts')}`);
// ⚠️ O desplegable de tipos vive DENTRO do editor: sen abrilo, unha
// etiqueta sen resolver aí non a ve ninguén.
ok('⚠️ e o desplegable de tipos non ten claves crúas',
  !/\b(axenda|comun)\.\w/.test(eEn),
  (eEn.match(/\b(axenda|comun)\.\w+/g) || []).slice(0, 4).join(' '));
ok('  nin queda galego no editor inglés',
  !eEn.includes('Obradoiro') && !eEn.includes('Comeza'));

// ── Claves crúas ────────────────────────────────────────────────────
[['gl', gl], ['en', en], ['ca', ca]].forEach(([id, tx]) => {
  ok(`⚠️ ningunha clave crúa á vista en ${id}`,
    !/\b(axenda|comun)\.\w/.test(tx),
    (tx.match(/\b(axenda|comun)\.\w+/g) || []).slice(0, 4).join(' '));
});

// ── Os arrays de datos non gardan texto ─────────────────────────────
const claves = [...TIPOS_EVENTO, ...ESTADOS_EVENTO].map((x) => x.etiqueta);
ok(`as ${claves.length} etiquetas de eventos.js son claves`,
  claves.every((k) => k && k.startsWith('axenda.')), claves.join(' '));
const faltan = [];
claves.forEach((k) => Object.keys(TEXTOS).forEach((l) => { if (!TEXTOS[l][k]) faltan.push(`${k}/${l}`); }));
ok('e existen nos seis idiomas', faltan.length === 0, faltan.slice(0, 6).join(' '));
// ⚠️ E que ningún consumidor quedase co nome vello: `label` xa non
// existe nestes arrays, así que se alguén o le, pinta `undefined`.
ok('⚠️ e ningún deles conserva `label`',
  [...TIPOS_EVENTO, ...ESTADOS_EVENTO].every((x) => x.label === undefined));

console.log(f ? `\n${f} FALLOS` : '\n✓ Os casos de render da axenda pasan');
process.exit(f ? 1 : 0);
