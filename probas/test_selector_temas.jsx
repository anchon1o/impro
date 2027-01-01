// ═══════════════════════════════════════════════════════════════════
// PROBAS · render de SelectorTemas (I02)
// ═══════════════════════════════════════════════════════════════════
// ⚠️ ESTE FICHEIRO NON TIÑA NIN UN SÓ `t()` NIN `useLang()`.
//
// Nin a propia pantalla nin as táboas de datos das que tira —`TEMAS` e
// `TOKENS_EDITABLES` en core.jsx— estaban conectadas ao sistema de
// idiomas. Escollías inglés e o selector de temas, o editor de tema
// propio e os avisos de contraste seguían en galego enteiros.
//
// ⚠️ E hai unha decisión que hai que probar ao revés das demais: tres
// dos catro nomes de tema —"ImproApp", "FIT", "aescoladeimpro"— son
// MARCAS e NON se traducen. Só "Escenario" (palabra común, "stage") se
// traduce. Se algún día alguén traduce "ImproApp" por engano, iso
// tamén é un bug, e por iso hai un caso que esixe que quede igual.
// ═══════════════════════════════════════════════════════════════════

const { cargarTodosOsTextos } = await import('../src/textos.js');
const { activarIdioma } = await import('../src/core.jsx');
await cargarTodosOsTextos();
for (const l of ['es', 'en', 'pt', 'it', 'ca', 'eu']) await activarIdioma(l);

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { SelectorTemas } from '../src/tabs/SelectorTemas.jsx';
import { ThemeCtx, LangCtx, TEMAS, completarTema } from '../src/core.jsx';
import { TEXTOS } from '../src/textos.js';

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };
const cadro = () => act(async () => { await new Promise((r) => setTimeout(r, 30)); });

const texto = (n) => {
  const o = [];
  (function w(x) {
    if (x == null) return;
    if (typeof x === 'string' || typeof x === 'number') { o.push(String(x)); return; }
    if (Array.isArray(x)) return x.forEach(w);
    if (x.props && typeof x.props.title === 'string') o.push(x.props.title);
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

const T = completarTema(TEMAS[0].escuro, 'escuro');
const marco = (lang) => (
  <ThemeCtx.Provider value={{
    T, dark: true, temaId: 'impro', propio: null,
    escollerTema() {}, gardarPropio() {}, toggle() {}, tema: TEMAS[0], setDark() {},
  }}>
    <LangCtx.Provider value={{ lang, setLang() {} }}>
      <SelectorTemas />
    </LangCtx.Provider>
  </ThemeCtx.Provider>
);

// A vista de edición só existe despois de premer o botón: é onde vive
// a maior parte do texto, incluídas as etiquetas dos tokens.
const montar = async (lang, { editar = false } = {}) => {
  let r = null;
  await act(async () => { r = TestRenderer.create(marco(lang)); });
  await cadro();
  if (editar) {
    const b = todos(r.toJSON(), (n) => n.type === 'button')
      .find((x) => JSON.stringify(x.children || '').includes('🎨'));
    if (b) { await act(async () => { b.props.onClick(); }); await cadro(); }
  }
  const tx = texto(r.toJSON());
  await act(async () => { r.unmount(); });
  return tx;
};

// ── 1 · O selector, en repouso ──────────────────────────────────────
const gl = await montar('gl');
const en = await montar('en');
const it = await montar('it');

ok('en galego vese en galego', gl.includes('Tema') && gl.includes('Crear ou editar'));
ok('en inglés vese en inglés', en.includes('Create or edit'), en.slice(0, 100));
ok('e en italiano', it.includes('Crea o modifica'), it.slice(0, 100));
ok('⚠️ e en inglés non queda galego', !en.includes('Crear ou editar'));

[['gl', gl], ['en', en], ['it', it]].forEach(([id, tx]) => {
  ok(`⚠️ ningunha clave crúa á vista en ${id}`,
    !/\baxustes\.tema\.\w/.test(tx), (tx.match(/\baxustes\.tema\.\w+/g) || []).slice(0, 4).join(' '));
});

// ⚠️ O caso ao revés: os nomes propios NON se traducen.
ok('⚠️ "ImproApp" queda igual nos tres idiomas',
  gl.includes('ImproApp') && en.includes('ImproApp') && it.includes('ImproApp'));
ok('⚠️ e "FIT" tamén', gl.includes('FIT') && en.includes('FIT'));
ok('  pero "Escenario" SI cambia', gl.includes('Escenario') && en.includes('Stage') && !en.includes('Escenario'),
  `gl:${gl.includes('Escenario')} en:${en.includes('Stage')}`);

// ── 2 · O editor de tema propio, onde viven os tokens ───────────────
const eGl = await montar('gl', { editar: true });
const eEn = await montar('en', { editar: true });

ok('o editor ábrese e está traducido',
  eGl.includes('Partir de') && eEn.includes('Start from'), `gl:${eGl.includes('Partir de')} en:${eEn.includes('Start from')}`);

// ⚠️ O caso que xustifica todo isto: as etiquetas dos NOVE tokens
// veñen dun array de datos (`TOKENS_EDITABLES`), non do JSX directo.
ok('⚠️ as etiquetas dos tokens tamén cambian',
  eGl.includes('Fondo') && eEn.includes('Background') && !eEn.includes('Fondo'),
  `gl:${eGl.includes('Fondo')} en:${eEn.includes('Background')}`);
ok('  incluída a vista previa, que reutiliza as mesmas claves',
  eGl.includes('Éxito') && eEn.includes('Success') && !eEn.includes('Éxito'));

ok('⚠️ e o editor tampouco ten claves crúas',
  !/\baxustes\.tema\.\w/.test(eEn), (eEn.match(/\baxustes\.tema\.\w+/g) || []).slice(0, 4).join(' '));

// ── 3 · As claves existen nos seis, e non son copias ────────────────
const CLAVES = [
  'axustes.tema.preset.impro', 'axustes.tema.preset.fit', 'axustes.tema.preset.aescola',
  'axustes.tema.preset.escenario', 'axustes.tema.preset.escenarioNome',
  'axustes.tema.token.bg', 'axustes.tema.token.bg2', 'axustes.tema.token.text',
  'axustes.tema.token.text2', 'axustes.tema.token.accent', 'axustes.tema.token.ok',
  'axustes.tema.token.warn', 'axustes.tema.token.info', 'axustes.tema.token.danger',
];
const faltan = [];
CLAVES.forEach((k) => Object.keys(TEXTOS).forEach((l) => { if (!TEXTOS[l][k]) faltan.push(`${k}/${l}`); }));
ok('as claves das táboas de datos existen nos seis idiomas', faltan.length === 0, faltan.slice(0, 6).join(' '));

// "Info" e "Panel" son a mesma palabra en varios idiomas por
// casualidade lingüística, non por unha tradución esquecida.
const IGUAIS_A_PROPOSITO = ['axustes.tema.token.info', 'axustes.tema.token.bg2'];
const copiadas = CLAVES.filter((k) => !IGUAIS_A_PROPOSITO.includes(k) && TEXTOS.en[k] === TEXTOS.gl[k]);
ok('e case ningunha quedou copiada do galego en inglés', copiadas.length === 0, copiadas.join(' '));

console.log(f ? `\n${f} FALLOS` : '\n✓ Os casos do selector de temas pasan');
process.exit(f ? 1 : 0);
