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
// PROBAS · render de ModoShow (I02)
// ═══════════════════════════════════════════════════════════════════
// ⚠️ ESTA É A PANTALLA DA MESA, E ISO CAMBIA O QUE HAI QUE PROBAR.
//
// Aquí non se pode saír a arranxar nada: hai público diante. Unha
// cadea sen traducir noutras áreas é un detalle feo; aquí é unha
// palabra que non entendes na única pantalla que estás a mirar mentres
// dirixes.
//
// Dous casos propios:
//
//   · O panel dereito ten DÚAS pestanas —escaleta e público— e a
//     segunda só se pinta ao premela. Xa me pasou coa Axenda e co QR:
//     media pantalla que ningunha proba ve.
//
//   · `show.catPublico` non é unha etiqueta: é a categoría que se lle
//     pon a un estímulo que veu do público, e sae en maiúsculas ao
//     lado da palabra na pantalla grande.
// ═══════════════════════════════════════════════════════════════════

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { ThemeCtx, AuthCtx, LangCtx, TEMAS, completarTema, EstimulosProvider } from '../src/core.jsx';
import { ModoShow } from '../src/ModoShow.jsx';


let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };
const cadro = () => act(async () => { await new Promise((r) => setTimeout(r, 30)); });

const T = completarTema(TEMAS[0].escuro, 'escuro');
const marco = (lang) => (
  <ThemeCtx.Provider value={{ T, dark: true, toggle() {}, tema: TEMAS[0], setTema() {}, setDark() {} }}>
    <AuthCtx.Provider value={{ logueado: true, user: { id: 'u1' }, pedirLogin() {}, esAdmin: false }}>
      <LangCtx.Provider value={{ lang, setLang() {} }}>
        <EstimulosProvider lang={lang}>
          <ModoShow onClose={() => {}} />
        </EstimulosProvider>
      </LangCtx.Provider>
    </AuthCtx.Provider>
  </ThemeCtx.Provider>
);

const texto = (n) => {
  const o = [];
  (function w(x) {
    if (x == null) return;
    if (typeof x === 'string' || typeof x === 'number') { o.push(String(x)); return; }
    if (Array.isArray(x)) return x.forEach(w);
    if (x.props) ['placeholder', 'title', 'aria-label'].forEach((k) => {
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

const montar = async (lang, { publico = false, equipo = false } = {}) => {
  let r = null;
  await act(async () => { r = TestRenderer.create(marco(lang)); });
  await cadro();
  const premer = async (marca) => {
    const b = todos(r.toJSON(), (n) => n.type === 'button')
      .find((x) => JSON.stringify(x.children || '').includes(marca));
    if (b) { await act(async () => { b.props.onClick(); }); await cadro(); }
    return !!b;
  };
  // ⚠️ A pestana do público só existe despois de premela.
  if (publico) await premer(lang === 'en' ? 'Audience' : 'Público');
  if (equipo) await premer(lang === 'en' ? 'Crew' : 'Equipo');
  const tx = texto(r.toJSON());
  await act(async () => { r.unmount(); });
  return tx;
};

const gl = await montar('gl');
const en = await montar('en');
const ca = await montar('ca');

ok('a mesa en galego', gl.includes('En directo') && gl.includes('Escaleta'));
ok('en inglés', en.includes('Free clock') && en.includes('Running order'), en.slice(0, 120));
ok('e en catalán', ca.includes('Rellotge lliure'), ca.slice(0, 120));

ok('⚠️ e en inglés non queda galego',
  !en.includes('Saír') && !en.includes('Estímulos') && !en.includes('Reloxo'),
  en.slice(0, 150));

[['gl', gl], ['en', en], ['ca', ca]].forEach(([id, tx]) => {
  ok(`⚠️ ningunha clave crúa á vista en ${id}`,
    !/\b(show|comun)\.\w/.test(tx), (tx.match(/\b(show|comun)\.\w+/g) || []).slice(0, 4).join(' '));
});

// ── A segunda pestana, que non se ve sen premer ─────────────────────
const pGl = await montar('gl', { publico: true });
const pEn = await montar('en', { publico: true });
ok('⚠️ a pestana do público ábrese e está traducida',
  pGl.includes('Abrir sala') && pEn.includes('Open a room'),
  `gl:${pGl.includes('Abrir sala')} en:${pEn.includes('Open a room')}`);
ok('  e non ten claves crúas', !/\b(show|comun)\.\w/.test(pEn),
  (pEn.match(/\b(show|comun)\.\w+/g) || []).join(' '));
ok('  nin galego dentro do inglés', !pEn.includes('Abre unha sala'));

// ── O equipo: dispositivos e pontes ────────────────────────────────────────────
const eGl = await montar('gl', { equipo: true });
const eEn = await montar('en', { equipo: true });
ok('o panel do equipo tamén cambia',
  eGl.includes('Conectar dispositivos') && eEn.includes('Connect devices'),
  `${eGl.slice(-200)} | ${eEn.slice(-200)}`);

console.log(f ? `\n${f} FALLOS` : '\n✓ Os casos da mesa pasan');
process.exit(f ? 1 : 0);
