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
// PROBAS · render de PantallaPublica (I02)
// ═══════════════════════════════════════════════════════════════════
// ⚠️ ESTA É A PANTALLA QUE VE A SALA ENTEIRA.
//
// Aquí había «⏹ Tiempo agotado» escrito en castelán. Non nun menú de
// axustes: no aviso grande que aparece cando se acaba o tempo, diante
// de todo o público, nun show galego.
//
// E é a única pantalla da app onde os grises van a man a propósito
// —proxéctase nunha sala a escuras—, así que o texto é o ÚNICO que hai
// que revisar aquí. Máis razón para telo probado.
// ═══════════════════════════════════════════════════════════════════

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { ThemeCtx, LangCtx, TEMAS, completarTema } from '../src/core.jsx';
import { PantallaPublica } from '../src/PantallaPublica.jsx';
import { TEXTOS } from '../src/textos.js';


let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };
const cadro = () => act(async () => { await new Promise((r) => setTimeout(r, 20)); });

const T = completarTema(TEMAS[0].escuro, 'escuro');
const texto = (n) => {
  const o = [];
  (function w(x) {
    if (x == null) return;
    if (typeof x === 'string' || typeof x === 'number') { o.push(String(x)); return; }
    if (Array.isArray(x)) return x.forEach(w);
    if (x.children) w(x.children);
  }(n));
  return o.join(' ');
};

const montar = async (lang, props = {}) => {
  let r = null;
  await act(async () => {
    r = TestRenderer.create(
      <ThemeCtx.Provider value={{ T, dark: true, toggle() {}, tema: TEMAS[0], setTema() {}, setDark() {} }}>
        <LangCtx.Provider value={{ lang, setLang() {} }}>
          <PantallaPublica onClose={() => {}} {...props} />
        </LangCtx.Provider>
      </ThemeCtx.Provider>,
    );
  });
  await cadro();
  return { r, tx: texto(r.toJSON()) };
};

// ── En repouso ──────────────────────────────────────────────────────
const gl = (await montar('gl')).tx;
const en = (await montar('en')).tx;
const it = (await montar('it')).tx;

ok('a proxección en galego', gl.includes('Proxección') && gl.includes('Pechar'));
// Os dous, non «un ou o outro»: un `||` aquí pasaría con media
// pantalla sen traducir.
ok('en inglés', en.includes('Projection') && en.includes('Close'), en);
ok('e en italiano', it.includes('Proiezione') && it.includes('Chiudi'), it);
ok('⚠️ en inglés non queda galego', !en.includes('Proxección'), en);

[['gl', gl], ['en', en], ['it', it]].forEach(([id, tx]) => {
  ok(`⚠️ ningunha clave crúa en ${id}`, !/\bproxeccion\.\w/.test(tx),
    (tx.match(/\bproxeccion\.\w+/g) || []).join(' '));
});

// ── Cun estímulo e unha actuación en escena ─────────────────────────
const conActo = await montar('en', {
  stimulus: { category: 'JOB', word: 'plumber' },
  rundown: [{ id: 'a1', nombre: 'Apertura', activa: true }],
});
ok('o rótulo de «en escena» cambia',
  conActo.tx.includes('ON STAGE') && !conActo.tx.includes('EN ESCENA'),
  conActo.tx.slice(0, 120));
ok('  e o estímulo pásase tal cal, sen tocalo',
  conActo.tx.includes('plumber') && conActo.tx.includes('JOB'));

// ── Os avisos do tempo ──────────────────────────────────────────────
// ⚠️ Non se poden ver montando a pantalla: só aparecen cando o
// temporizador CRUZA os 30, os 10 e o 0. Compróbanse as cadeas, que é
// onde estaba o castelán.
const AVISOS = ['proxeccion.trintaSegundos', 'proxeccion.dezSegundos', 'proxeccion.tempoEsgotado'];
const faltan = [];
AVISOS.forEach((k) => Object.keys(TEXTOS).forEach((l) => { if (!TEXTOS[l][k]) faltan.push(`${k}/${l}`); }));
ok('os tres avisos do tempo existen nos seis idiomas', faltan.length === 0, faltan.join(' '));

// ⚠️ O que había: «Tiempo agotado», en castelán, no galego.
ok('⚠️ e o galego xa non di «Tiempo agotado»',
  TEXTOS.gl['proxeccion.tempoEsgotado'].includes('Tempo esgotado'),
  TEXTOS.gl['proxeccion.tempoEsgotado']);
ok('  nin o inglés', !/segundo|Tiempo/.test(TEXTOS.en['proxeccion.tempoEsgotado']),
  TEXTOS.en['proxeccion.tempoEsgotado']);

// Un aviso longo de máis rompe a caixa flotante, que leva `nowrap`.
const longos = [];
AVISOS.forEach((k) => Object.keys(TEXTOS).forEach((l) => {
  if (TEXTOS[l][k].length > 26) longos.push(`${k}/${l}=${TEXTOS[l][k].length}`);
}));
ok('⚠️ e ningún é longo de máis para a caixa, que non parte liña',
  longos.length === 0, longos.join(' '));

console.log(f ? `\n${f} FALLOS` : '\n✓ Os casos da proxección pasan');
process.exit(f ? 1 : 0);
