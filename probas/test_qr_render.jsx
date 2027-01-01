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
// PROBAS · render de TabQR (I02)
// ═══════════════════════════════════════════════════════════════════
// ⚠️ AQUÍ HAI ALGO QUE NON PASA NAS OUTRAS ÁREAS: parte deste texto NON
// o le quen usa a app. Léeo o PÚBLICO, no seu propio móbil, durante un
// show.
//
// As seis preguntas de exemplo —«Dime una profesión insólita»— estaban
// escritas en CASTELÁN dentro dunha app galega. Non era unha etiqueta
// nun menú: era o que aparecía proxectado no teléfono de cada persoa da
// sala nun show galego.
//
// E hai unha segunda cousa, máis sutil, que estas probas fixan:
//
//   ⚠️ A pregunta gárdase na sala como TEXTO, non como clave.
//
// Parece o contrario do que se fixo en Universo e na Axenda, e é
// deliberado: o público pode ter o móbil noutro idioma que quen
// facilita. Se se gardase a clave, a mesma sala faríalle preguntas
// distintas a dúas persoas sentadas unha ao lado da outra. Quen escolle
// o idioma da pregunta é quen abre a sala, e queda fixado aí.
// ═══════════════════════════════════════════════════════════════════

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { ThemeCtx, AuthCtx, LangCtx, TEMAS, completarTema } from '../src/core.jsx';
import { TabQR } from '../src/tabs/TabQR.jsx';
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
    if (x.props) ['placeholder', 'title'].forEach((k) => {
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

// A vista de configuración só existe despois de premer o botón: sen
// abrila, as preguntas de exemplo non as ve ningunha proba.
const montar = async (lang, { configurar = false } = {}) => {
  let r = null;
  await act(async () => { r = TestRenderer.create(marco(<TabQR />, lang)); });
  await cadro();
  if (configurar) {
    const b = todos(r.toJSON(), (n) => n.type === 'button')
      .find((x) => JSON.stringify(x.children || '').includes('⚙️'));
    if (b) { await act(async () => { b.props.onClick(); }); await cadro(); }
  }
  const tx = texto(r.toJSON());
  await act(async () => { r.unmount(); });
  return tx;
};

const gl = await montar('gl');
const en = await montar('en');
const ca = await montar('ca');

ok('a portada en galego', gl.includes('Son o facilitador') && gl.includes('Historial'));
ok('en inglés', en.includes('I am in the audience') && en.includes('History'));
ok('e en catalán', ca.includes('Sóc del públic'));
ok('⚠️ e en inglés non queda galego',
  !en.includes('Son do público') && !en.includes('Sen sesións'));

[['gl', gl], ['en', en], ['ca', ca]].forEach(([id, tx]) => {
  ok(`⚠️ ningunha clave crúa á vista en ${id}`,
    !/\b(qr|comun)\.\w/.test(tx), (tx.match(/\b(qr|comun)\.\w+/g) || []).slice(0, 4).join(' '));
});

// ── As preguntas do público ─────────────────────────────────────────
const cGl = await montar('gl', { configurar: true });
const cEn = await montar('en', { configurar: true });
const cIt = await montar('it', { configurar: true });

// ⚠️ O caso que xustifica todo isto. Estaba «Dime una profesión
// insólita» a fío, en castelán, nunha app galega.
ok('⚠️ as preguntas de exemplo saen no idioma escollido',
  cGl.includes('Dime unha profesión insólita')
  && cEn.includes('Name an unusual job')
  && cIt.includes('Dimmi un mestiere insolito'),
  `gl:${cGl.includes('Dime unha profesión insólita')} en:${cEn.includes('Name an unusual job')}`);

// ⚠️ E sobre todo: que non quede o castelán de antes. Comprobar que sae
// a galega non abondaría, porque podería estar pintando as dúas.
const CASTELAN = ['Dime una profesión insólita', 'Dime un lugar extraño',
  'Dime un secreto inconfesable', 'Dime una emoción poco común'];
const coadas = CASTELAN.filter((q) => cGl.includes(q));
ok('⚠️ e o castelán de antes non queda en ningures', coadas.length === 0, coadas.join(' | '));

ok('a axuda da configuración tamén cambia',
  cGl.includes('O público verá estas preguntas') && cEn.includes('The audience will see'));
ok('⚠️ e a vista de configuración non ten claves crúas',
  !/\b(qr|comun)\.\w/.test(cEn), (cEn.match(/\b(qr|comun)\.\w+/g) || []).slice(0, 4).join(' '));

// ── As claves existen nos seis ──────────────────────────────────────
const PRESETS = ['qr.preset.profesion', 'qr.preset.lugar', 'qr.preset.secreto',
  'qr.preset.emocion', 'qr.preset.frase', 'qr.preset.superpoder'];
const faltan = [];
PRESETS.forEach((k) => Object.keys(TEXTOS).forEach((l) => { if (!TEXTOS[l][k]) faltan.push(`${k}/${l}`); }));
ok('as seis preguntas existen nos seis idiomas', faltan.length === 0, faltan.slice(0, 5).join(' '));

// ⚠️ E que digan cousas distintas. Unha tradución copiada do galego
// pasaría o caso de arriba sen traducir nada.
const distintas = PRESETS.filter((k) => TEXTOS.en[k] !== TEXTOS.gl[k]).length;
ok('  e ningunha quedou copiada do galego en inglés', distintas === PRESETS.length,
  `${distintas} de ${PRESETS.length}`);

console.log(f ? `\n${f} FALLOS` : '\n✓ Os casos de QR pasan');
process.exit(f ? 1 : 0);
