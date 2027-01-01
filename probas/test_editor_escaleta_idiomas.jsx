// ═══════════════════════════════════════════════════════════════════
// PROBAS · idiomas de EditorEscaleta (I02)
// ═══════════════════════════════════════════════════════════════════
// ⚠️ ESTE FICHEIRO NON TIÑA NIN UN SÓ `t()`. É o ÚNICO sitio onde se
// edita unha escaleta (o propio ficheiro llo lembra na cabeceira), e
// aínda así estaba completamente pechado en galego.
//
// A funcionalidade xa ten a súa proba en `test_editor_escaleta.jsx`;
// esta cobre só o idioma, co mesmo criterio de sempre: que cambie de
// verdade, non que "conteña" a cadea agardada.
// ═══════════════════════════════════════════════════════════════════

const { cargarTodosOsTextos } = await import('../src/textos.js');
const { activarIdioma } = await import('../src/core.jsx');
await cargarTodosOsTextos();
for (const l of ['es', 'en', 'pt', 'it', 'ca', 'eu']) await activarIdioma(l);

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { EditorEscaleta } from '../src/tabs/EditorEscaleta.jsx';
import { ThemeCtx, AuthCtx, LangCtx, TEMAS, completarTema } from '../src/core.jsx';
import { escenario } from './supabase_stub_son.js';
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
    if (x.props) ['placeholder', 'aria-label', 'title'].forEach((k) => {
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
const bots = (n) => todos(n, (x) => x.type === 'button');
const porTx = (r, tx) => bots(r.toJSON()).find((b) => texto(b).includes(tx));

const TIPOS = [{ id: 'calentamiento', nome: 'Quecemento', emoji: '🔥', activo: true, orde: 10 }];
const DINS = [{ id: 'd1', nombre: 'Círculo de nomes', tipo: 'calentamiento', duracion: 8, descripcion: '', pasos: [] }];

const marco = (lang, ch) => (
  <ThemeCtx.Provider value={{ T, dark: true, toggle() {}, tema: TEMAS[0], setTema() {}, setDark() {} }}>
    <AuthCtx.Provider value={{ perfil: null, logueado: false, esAdmin: false, session: null, pedirLogin() {}, migrando: false }}>
      <LangCtx.Provider value={{ lang, setLang() {} }}>{ch}</LangCtx.Provider>
    </AuthCtx.Provider>
  </ThemeCtx.Provider>
);

escenario.set({ dinamicas_tipos: TIPOS, dinamicas: DINS });

const montar = async (lang, { abrirEditor = false } = {}) => {
  localStorage.removeItem('impro_escaletas_local');
  let r = null;
  await act(async () => { r = TestRenderer.create(marco(lang, <EditorEscaleta />)); });
  await cadro();
  if (abrirEditor) {
    const b = porTx(r, texto(r.toJSON()).match(/\+.{1,20}/)?.[0] || '+');
    const nova = bots(r.toJSON()).find((x) => x.props.onClick);
    await act(async () => { (nova || {}).props?.onClick?.(); }); await cadro();
  }
  const tx = texto(r.toJSON());
  await act(async () => { r.unmount(); });
  return { r, tx };
};

// ── 1 · A lista, en repouso ──────────────────────────────────────────
const gl = (await montar('gl')).tx;
const en = (await montar('en')).tx;
const it = (await montar('it')).tx;

ok('a lista en galego vese en galego', gl.includes('Aínda non hai escaletas'), gl);
ok('en inglés vese en inglés', en.includes('No running orders yet'), en);
ok('e en italiano', it.includes('Ancora nessuna scaletta'), it);
ok('⚠️ e en inglés non queda galego', !en.includes('Aínda non hai escaletas') && !en.includes('escaleta'), en);

[['gl', gl], ['en', en], ['it', it]].forEach(([id, tx]) => {
  ok(`⚠️ ningunha clave crúa á vista en ${id}`,
    !/\bsesions\.editor\.\w/.test(tx), (tx.match(/\bsesions\.editor\.\w+/g) || []).slice(0, 4).join(' '));
});

// ── 2 · O editor, que é onde vive a maior parte do texto ─────────────
let r = null;
await act(async () => { r = TestRenderer.create(marco('en', <EditorEscaleta />)); });
await cadro();
await act(async () => {
  const b = bots(r.toJSON()).find((x) => texto(x).includes('New running order'));
  b.props.onClick();
});
await cadro();
// «Nova escaleta» abre primeiro o selector de estruturas: tamén en inglés.
ok('⚠️ o selector de estruturas sae en inglés',
  texto(r.toJSON()).includes('Blank') && texto(r.toJSON()).includes('Rehearsal'), texto(r.toJSON()).slice(0, 300));
await act(async () => { bots(r.toJSON()).find((x) => texto(x).includes('Blank')).props.onClick(); });
await cadro();
const editorEn = texto(r.toJSON());
await act(async () => { r.unmount(); });

ok('⚠️ o editor ábrese e está en inglés', editorEn.includes('Running order name'), editorEn.slice(0, 200));
// ⚠️ «Personal» só aparece se hai grupos cargados —o selector de grupo
// nin se pinta sen eles—, así que aquí só se comproba o que SI está
// presente sempre: o campo de datos e o tipo de escaleta.
ok('  cos campos traducidos',
  editorEn.includes('Date, venue, show') && editorEn.includes('Running order type'),
  editorEn.slice(0, 300));
ok('⚠️ e sen claves crúas dentro do editor',
  !/\bsesions\.editor\.\w/.test(editorEn), (editorEn.match(/\bsesions\.editor\.\w+/g) || []).join(' '));
ok('⚠️ sen galego colado', !editorEn.includes('Nome da escaleta') && !editorEn.includes('Gardar'), editorEn.slice(0, 200));

// ── 3 · As claves reutilizadas seguen valendo para os dous sitios ────
// ⚠️ '← Escaletas' e '+ Engadir bloque' xa existían en `sesions.*` para
// TabSesiones; aquí reutilízanse en vez de duplicar. Se algún día se
// borrasen de aí sen mirar quen máis as usa, isto ten que notalo.
ok('as claves reutilizadas (← Escaletas / + Engadir bloque) existen nos seis',
  Object.keys(TEXTOS).every((l) => TEXTOS[l]['sesions.volverEscaletas'] && TEXTOS[l]['sesions.engadirBloque']));

console.log(f ? `\n${f} FALLOS` : '\n✓ Os idiomas do editor de escaletas pasan');
process.exit(f ? 1 : 0);
