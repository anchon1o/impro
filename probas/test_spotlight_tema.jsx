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
// PROBAS · o estímulo a pantalla completa segue o tema
// ═══════════════════════════════════════════════════════════════════
// ⚠️ NON ABONDA CON QUE NON HAXA HEXADECIMAIS NO FICHEIRO.
//
// A regra de «non escribir cores a man» mira o CÓDIGO. Isto mira o
// RESULTADO: monta o Spotlight con catro temas distintos e esixe que a
// cor que sae sexa a do tema escollido, e que en ningún deles apareza o
// morado do tema orixinal.
//
// Faino así porque a mesma cor pode chegar por camiños que a regra non
// ve: un `rgba(224,64,251,…)` non é un hexadecimal, unha cor gardada en
// localStorage tampouco, e un tema propio ao que lle falte `accent`
// deixaría `undefined` no gradiente sen que nada avisase.
// ═══════════════════════════════════════════════════════════════════

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { ThemeCtx, LangCtx, TEMAS, completarTema, Spotlight } from '../src/core.jsx';


let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };

// O acento do primeiro tema, escrito a man aquí. Se o collese de
// `TEMAS[0]` a proba seguiría o cambio e non detectaría nada.
const MORADO = ['#e040fb', '#9c27b0', '224,64,251', '224, 64, 251'];

const montar = (tema, modo) => {
  const T = completarTema(tema[modo], modo);
  let r = null;
  act(() => {
    r = TestRenderer.create(
      <ThemeCtx.Provider value={{ T, dark: modo === 'escuro', toggle() {}, tema, setTema() {}, setDark() {} }}>
        <LangCtx.Provider value={{ lang: 'gl', setLang() {} }}>
          <Spotlight word="fontaneiro" category="PROFESIÓN" onClose={() => {}} />
        </LangCtx.Provider>
      </ThemeCtx.Provider>,
    );
  });
  return { T, css: JSON.stringify(r.toJSON()) };
};

TEMAS.forEach((tema) => {
  ['escuro', 'claro'].forEach((modo) => {
    const { T, css } = montar(tema, modo);

    // ⚠️ O caso que importa: nada de morado nun tema que non é morado.
    if (tema.id !== 'impro') {
      const atopados = MORADO.filter((c) => css.includes(c));
      ok(`${tema.nome} · ${modo}: sen rastro do tema orixinal`,
        atopados.length === 0, atopados.join(' '));
    }

    // E o positivo: a cor que sae É a do tema.
    ok(`${tema.nome} · ${modo}: o halo leva o acento do tema`,
      css.includes(T.accent), T.accent);
  });
});

// ⚠️ Un tema propio ao que lle falte `accent` daría `undefined` metido
// no gradiente —«undefined2e»— e vese como un fondo sen halo, non como
// un erro. Compróbase que completarTema sempre deixa un acento.
const propio = completarTema({ bg: '#123456' }, 'escuro');
ok('un tema incompleto non deixa o acento sen definir',
  typeof propio.accent === 'string' && propio.accent.startsWith('#'), String(propio.accent));

const { css: cssPropio } = (() => {
  let r = null;
  act(() => {
    r = TestRenderer.create(
      <ThemeCtx.Provider value={{ T: propio, dark: true, toggle() {}, tema: TEMAS[0], setTema() {}, setDark() {} }}>
        <LangCtx.Provider value={{ lang: 'gl', setLang() {} }}>
          <Spotlight word="x" category="Y" onClose={() => {}} />
        </LangCtx.Provider>
      </ThemeCtx.Provider>,
    );
  });
  return { css: JSON.stringify(r.toJSON()) };
})();
ok('  e non se cola un «undefined» no gradiente', !cssPropio.includes('undefined'));

console.log(f ? `\n${f} FALLOS` : '\n✓ O estímulo a pantalla completa segue o tema');
process.exit(f ? 1 : 0);
