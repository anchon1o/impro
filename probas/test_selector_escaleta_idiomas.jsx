// ═══════════════════════════════════════════════════════════════════
// PROBAS · idiomas de SelectorEscaleta (I02)
// ═══════════════════════════════════════════════════════════════════
// ⚠️ COMPARTE `TIPOS_ESCALETA` CON EditorEscaleta.jsx. É o mesmo tipo
// de proba que xa se fixo alí para Universo e a Axenda: unha táboa de
// datos con etiquetas fixas, usada en DOUS sitios distintos. Se un se
// arranxa e o outro non, a metade da app queda traducida e a outra
// metade non, sen que ningún erro o diga.
// ═══════════════════════════════════════════════════════════════════

const { cargarTodosOsTextos } = await import('../src/textos.js');
const { activarIdioma } = await import('../src/core.jsx');
await cargarTodosOsTextos();
for (const l of ['es', 'en', 'pt', 'it', 'ca', 'eu']) await activarIdioma(l);

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { SelectorEscaleta } from '../src/tabs/SelectorEscaleta.jsx';
import { ThemeCtx, AuthCtx, LangCtx, TEMAS, completarTema } from '../src/core.jsx';
import { TEXTOS } from '../src/textos.js';

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };
const T = completarTema(TEMAS[0].escuro, 'escuro');
const cadro = () => act(async () => { await new Promise((r) => setTimeout(r, 40)); });

const texto = (n) => {
  const o = [];
  (function w(x) {
    if (x == null) return;
    if (typeof x === 'string' || typeof x === 'number') { o.push(String(x)); return; }
    if (Array.isArray(x)) return x.forEach(w);
    if (x.props && typeof x.props['aria-label'] === 'string') o.push(x.props['aria-label']);
    if (x.children) w(x.children);
  }(n));
  return o.join(' ');
};

const marco = (lang, ch) => (
  <ThemeCtx.Provider value={{ T, dark: true, toggle() {}, tema: TEMAS[0], setTema() {}, setDark() {} }}>
    <AuthCtx.Provider value={{ perfil: null, logueado: false, esAdmin: false, session: null, pedirLogin() {}, migrando: false }}>
      <LangCtx.Provider value={{ lang, setLang() {} }}>{ch}</LangCtx.Provider>
    </AuthCtx.Provider>
  </ThemeCtx.Provider>
);

const montar = async (lang, { conEscaleta = false } = {}) => {
  localStorage.setItem('impro_escaletas_v1', conEscaleta
    ? JSON.stringify([{ id: 'x1', nome: 'Miña escaleta', tipo: 'espectaculo', bloques: [] }])
    : '[]');
  let r = null;
  await act(async () => { r = TestRenderer.create(marco(lang, <SelectorEscaleta onEscoller={() => {}} onPechar={() => {}} />)); });
  await cadro();
  const tx = texto(r.toJSON());
  await act(async () => { r.unmount(); });
  return tx;
};

// ── 1 · Sen escaletas ────────────────────────────────────────────────
const gl = await montar('gl');
const en = await montar('en');
const it = await montar('it');

ok('en galego vese en galego', gl.includes('Importar escaleta') && gl.includes('Non hai escaletas'));
ok('en inglés vese en inglés', en.includes('Import running order') && en.includes('No running orders'), en);
ok('e en italiano', it.includes('Importa scaletta'), it);
ok('⚠️ e en inglés non queda galego', !en.includes('Importar escaleta') && !en.includes('escaleta'), en);

[['gl', gl], ['en', en], ['it', it]].forEach(([id, tx]) => {
  ok(`⚠️ ningunha clave crúa á vista en ${id}`,
    !/\bsesions\.(selector|tipo)\.\w/.test(tx), (tx.match(/\bsesions\.(selector|tipo)\.\w+/g) || []).join(' '));
});

// ── 2 · Con escaletas: onde vive o tipo, que é a táboa compartida ────
const glCon = await montar('gl', { conEscaleta: true });
const enCon = await montar('en', { conEscaleta: true });

ok('⚠️ o tipo da escaleta (táboa compartida con EditorEscaleta) tamén cambia',
  glCon.includes('Espectáculo') && enCon.includes('Show') && !enCon.includes('Espectáculo'),
  `gl:${glCon.includes('Espectáculo')} en:${enCon.includes('Show')}`);
ok('e o resumo de minutos/dinámicas segue traducido', enCon.includes('steps'), enCon);
ok('⚠️ sen claves crúas tampouco aquí', !/\bsesions\.(selector|tipo)\.\w/.test(enCon));

// ── 3 · As claves existen nos seis, e non son copias soltas ─────────
const CLAVES = ['sesions.tipo.ensaio', 'sesions.tipo.espectaculo', 'sesions.tipo.clase', 'sesions.tipo.obradoiro'];
const faltan = [];
CLAVES.forEach((k) => Object.keys(TEXTOS).forEach((l) => { if (!TEXTOS[l][k]) faltan.push(`${k}/${l}`); }));
ok('os catro tipos de escaleta existen nos seis idiomas', faltan.length === 0, faltan.join(' '));
ok('  e polo menos «Espectáculo» cambia de gl a en (é a que se ve arriba)',
  TEXTOS.en['sesions.tipo.espectaculo'] !== TEXTOS.gl['sesions.tipo.espectaculo']);

console.log(f ? `\n${f} FALLOS` : '\n✓ Os idiomas do selector de escaletas pasan');
process.exit(f ? 1 : 0);
