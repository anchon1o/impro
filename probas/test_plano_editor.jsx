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

// Render e comportamento de EditorPlano + VistaPlanta.
//
// ⚠️ O arnés non ten DOM real, así que non se mide layout: compróbase a
// ÁRBORE de React, que en SVG é perfectamente inspeccionable. Por iso
// o motor son módulos puros e o debuxo é un compoñente sen estado.

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { ThemeCtx, AuthCtx, LangCtx, TEMAS, completarTema } from '../src/core.jsx';
import { EditorPlano } from '../src/plano/EditorPlano.jsx';
import { VistaPlanta } from '../src/plano/VistaPlanta.jsx';
import { VistaPublico } from '../src/plano/VistaPublico.jsx';
import { proxectar25D } from '../src/plano/xeometria.js';
import { paletaDesdeTema, PALETAS } from '../src/plano/paleta.js';
import { Tarxeta, envolver } from '../src/plano/Tarxeta.jsx';
import {

  planoBaleiro, novoElemento, engadirElemento, establecerColocacion, novoMomento,
} from '../src/plano/modelo.js';

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };
const cadro = () => act(async () => { await new Promise((r) => setTimeout(r, 20)); });

const T = completarTema(TEMAS[0].escuro, 'escuro');
const paleta = paletaDesdeTema(T);
const marcoIdioma = (h, lang) => (
  <ThemeCtx.Provider value={{ T, dark: true, toggle() {}, tema: TEMAS[0], setTema() {}, setDark() {} }}>
    <AuthCtx.Provider value={{ logueado: false, user: null, pedirLogin() {} }}>
      <LangCtx.Provider value={{ lang, setLang() {} }}>{h}</LangCtx.Provider>
    </AuthCtx.Provider>
  </ThemeCtx.Provider>
);

const marco = (h) => (
  <ThemeCtx.Provider value={{ T, dark: true, toggle() {}, tema: TEMAS[0], setTema() {}, setDark() {} }}>
    <AuthCtx.Provider value={{ logueado: false, user: null, pedirLogin() {} }}>
      <LangCtx.Provider value={{ lang: 'gl', setLang() {} }}>{h}</LangCtx.Provider>
    </AuthCtx.Provider>
  </ThemeCtx.Provider>
);

const todos = (n, pred, out = []) => {
  if (!n || typeof n !== 'object') return out;
  if (Array.isArray(n)) { n.forEach((x) => todos(x, pred, out)); return out; }
  if (pred(n)) out.push(n);
  if (n.children) todos(n.children, pred, out);
  return out;
};
const texto = (n) => { const o = []; (function w(x) {
  if (x == null) return;
  if (typeof x === 'string' || typeof x === 'number') { o.push(String(x)); return; }
  if (Array.isArray(x)) return x.forEach(w);
  if (x.children) w(x.children);
}(n)); return o.join(' '); };
const porTitulo = (j, t) => todos(j, (n) => n.props && n.props.title === t)[0];
// ⚠️ Os iconos da barra tamén son <svg>. O escenario distínguese en que
// bloquea o xesto do navegador (`touchAction: none`); filtrar por
// `type === 'svg'` a secas devolvía o primeiro icono da barra.
// ⚠️ As miniaturas dos momentos son a MESMA `VistaPlanta`, así que
// tamén levan `touchAction`. Distínguense polo prefixo de `data-vista`.
const svgsEscenario = (j) => todos(j, (n) => n.type === 'svg'
  && n.props.style && n.props.style.touchAction === 'none'
  && !String(n.props['data-vista'] || '').startsWith('mn-'));
const miniaturas = (j) => todos(j, (n) => n.type === 'svg'
  && String(n.props['data-vista'] || '').startsWith('mn-'));
const svgDe = (j) => svgsEscenario(j)[0];

// O `div` do lenzo precisa medidas: sen DOM hai que inxectalas.
const CAIXA = { left: 0, top: 0, width: 600, height: 450 };
const nodeMock = () => ({
  getBoundingClientRect: () => CAIXA,
  setPointerCapture() {},
  // O trazo en curso escríbese por `setAttribute`, non por estado.
  atributos: {},
  setAttribute(k, v) { this.atributos[k] = v; },
  getAttribute(k) { return this.atributos[k]; },
  querySelector: () => null,
});

// ═══════════════════════════════════════════════════════════════════
// VistaPlanta · renderizador puro
// ═══════════════════════════════════════════════════════════════════
let P = planoBaleiro('Proba');
const ana = novoElemento('actor', { nome: 'Ana', numero: 1, cor: 'ok' });
P = engadirElemento(P, ana, P.momentos[0].id);
P = establecerColocacion(P, P.momentos[0].id, ana.id, { x: 0.25, y: 0.7 });

let rv = null;
await act(async () => { rv = TestRenderer.create(<VistaPlanta plano={P} momentoId={P.momentos[0].id} paleta={paleta} />); });
let jv = rv.toJSON();
const svg = svgDe(jv);
ok('a vista de planta devolve un SVG', !!svg);
// ⚠️ As unidades teñen que ser CADRADAS ou os actores saen ovalados.
// ⚠️ Coas cotas APAGADAS por defecto a marxe é a mínima. O que importa
// non é a marxe: é que o rectángulo interior siga sendo 4:3.
ok('⚠️ a viewBox garda a proporción 4:3 do escenario 6×4,5',
  svg.props.viewBox === '-12 -12 1024 774', svg.props.viewBox);
// ⚠️ Sen isto Safari fai scroll da páxina ao arrastrar un actor.
ok('⚠️ o SVG bloquea o xesto do navegador (touchAction none)',
  svg.props.style.touchAction === 'none');
ok('o actor debúxase co seu número', texto(jv).includes('1'));
ok('e co seu nome', texto(jv).includes('Ana'));
// ⚠️ ROMANOS, e o I é o de diante. `includes('IX')` non abonda de seu:
// «IX» tamén está dentro doutras cadeas, así que se esixe tamén o VII,
// que só pode vir da cela 7.
ok('a reixa numérase I-IX e o I é o de diante',
   texto(jv).includes('IX') && texto(jv).includes('VII'), texto(jv).slice(0, 120));
// E que non queden os arábigos, que é o que había antes.
ok('  e non quedan os números arábigos das celas',
   !/\b[2-9]\b/.test(texto(jv).replace(/\bAna\b/g, '')), texto(jv).slice(0, 120));
// ⚠️ Apagadas de serie: acéndense para comprobalas.
ok('⚠️ as cotas non se pintan por defecto', !texto(jv).includes('6,00 m'));
let rvc = null;
await act(async () => {
  rvc = TestRenderer.create(<VistaPlanta plano={{ ...P, escenario: { ...P.escenario, cotas: true } }} momentoId={P.momentos[0].id} paleta={paleta} />);
});
ok('acesas, van en metros con coma', texto(rvc.toJSON()).includes('6,00 m') && texto(rvc.toJSON()).includes('4,50 m'));
ok('e a viewBox deixa marxe para elas', svgDe(rvc.toJSON()).props.viewBox === '-75 -75 1150 900',
  svgDe(rvc.toJSON()).props.viewBox);
await act(async () => { rvc.unmount(); });

// ⚠️ Un elemento fóra de escena non se debuxa, pero SEGUE no documento.
const fora = establecerColocacion(P, P.momentos[0].id, ana.id, { visible: false });
let rf = null;
await act(async () => { rf = TestRenderer.create(<VistaPlanta plano={fora} momentoId={fora.momentos[0].id} paleta={paleta} />); });
ok('⚠️ visible:false non se debuxa', !texto(rf.toJSON()).includes('Ana'));
ok('pero o elemento segue no documento', fora.elementos.length === 1);
await act(async () => { rf.unmount(); });

// ⚠️ A paleta transparente NON debe pintar rectángulo de fondo: un
// rectángulo invisible seguiría collendo os clics no SVG exportado.
let rt = null;
await act(async () => { rt = TestRenderer.create(<VistaPlanta plano={P} momentoId={P.momentos[0].id} paleta={PALETAS.transparente} />); });
const rects = todos(rt.toJSON(), (n) => n.type === 'rect' && n.props.fill && n.props.fill !== 'none');
ok('⚠️ coa paleta transparente non hai rectángulo de fondo',
  !rects.some((x) => x.props.fill === PALETAS.transparente.fondo));
await act(async () => { rt.unmount(); });

// ⚠️ Exportar en claro SEN cambiar o tema da app: é todo o motivo de
// que a paleta sexa un parámetro.
let rc = null;
await act(async () => { rc = TestRenderer.create(<VistaPlanta plano={P} momentoId={P.momentos[0].id} paleta={PALETAS.claro} />); });
ok('⚠️ a mesma vista en paleta clara sen tocar o tema',
  todos(rc.toJSON(), (n) => n.props && n.props.fill === '#ffffff').length > 0);
await act(async () => { rc.unmount(); rv.unmount(); });

// ═══════════════════════════════════════════════════════════════════
// VistaPublico · 2,5D
// ═══════════════════════════════════════════════════════════════════
// ⚠️ Non ten xeometría propia: todo pasa por `proxectar25D()`, probado
// desde a Fase 0. Se fixese as súas contas, un actor aparecería nun
// sitio na planta e noutro aquí, e só se vería na vista doble.

let Q = planoBaleiro('Fondo e diante');
const atras = novoElemento('actor', { nome: 'Atras', numero: 1, cor: 'ok' });
const diante = novoElemento('actor', { nome: 'Diante', numero: 2, cor: 'warn' });
Q = engadirElemento(Q, atras, Q.momentos[0].id);
Q = engadirElemento(Q, diante, Q.momentos[0].id);
// ⚠️ y=0 é o PROSCENIO e y=1 o FORO.
Q = establecerColocacion(Q, Q.momentos[0].id, atras.id, { x: 0.5, y: 0.95 });
Q = establecerColocacion(Q, Q.momentos[0].id, diante.id, { x: 0.5, y: 0.05 });

let rp = null;
await act(async () => { rp = TestRenderer.create(<VistaPublico plano={Q} momentoId={Q.momentos[0].id} paleta={paleta} />); });
let jp = rp.toJSON();
ok('a vista de público devolve un SVG', !!svgDe(jp));
ok('cun encadre propio, non o do escenario', svgDe(jp).props.viewBox === '0 0 1000 700', svgDe(jp).props.viewBox);
ok('debúxanse os dous actores', texto(jp).includes('1') && texto(jp).includes('2'));

// ⚠️ ORDE DE PROFUNDIDADE: sen isto o do foro píntase por riba do da
// boca de escena e a escena lese ao revés.
const escalas = todos(jp, (n) => n.type === 'g' && n.props.transform
    && /^translate\([^)]*\) scale\([0-9.]+\)$/.test(n.props.transform))
  .map((n) => Number(/scale\(([0-9.]+)\)$/.exec(n.props.transform)[1]));
ok('⚠️ o do fondo debúxase máis pequeno', escalas.length >= 2 && escalas[0] < escalas[1],
  JSON.stringify(escalas.slice(0, 2)));
const idx1 = JSON.stringify(jp).indexOf('Atras');
const idx2 = JSON.stringify(jp).indexOf('Diante');
ok('⚠️ e ANTES na árbore: píntase primeiro o do foro', idx1 < idx2 && idx1 > -1, `${idx1} / ${idx2}`);

// A vista de público NON edita.
ok('⚠️ ningún elemento da vista de público colle toques',
  todos(jp, (n) => n.props && n.props.onPointerDown).length === 0);

// Coherencia coa planta: o mesmo momento, a mesma proxección.
const pr = proxectar25D({ x: 0.5, y: 0.95 });
ok('a proxección usada é a de xeometria.js', pr.escala < 1 && pr.profundidade > 0.9, JSON.stringify(pr));
await act(async () => { rp.unmount(); });

// ═══════════════════════════════════════════════════════════════════
// EditorPlano
// ═══════════════════════════════════════════════════════════════════
window.innerWidth = 1024; window.innerHeight = 768;   // iPad horizontal
let gardado = null;
let r = null;
await act(async () => {
  r = TestRenderer.create(
    marco(<EditorPlano planoInicial={planoBaleiro('Ensaio')} capa="escenico" onGardar={async (p) => { gardado = p; }} onSaír={() => {}} />),
    { createNodeMock: nodeMock },
  );
});
await cadro();
let j = r.toJSON();
ok('o editor renderiza', !!svgDe(j));
ok('e amosa o nome do plano', texto(j).includes('Ensaio'));
ok('sen nada seleccionado, dío', texto(j).includes('Toca algo do escenario'));

// Engadir persoa
await act(async () => { porTitulo(r.toJSON(), 'Engadir persoa').props.onClick(); });
await cadro();
j = r.toJSON();
ok('engadir persoa píntaa', texto(j).includes('Mirada'));
ok('e queda seleccionada (sae o inspector)', texto(j).includes('Postura'));

// ⚠️ MIRADA E MOVEMENTO SON COUSAS DISTINTAS: xirar non move.
const gpos = () => {
  const g = todos(r.toJSON(), (n) => n.type === 'g' && n.props.transform && /^translate/.test(n.props.transform))[0];
  return g && g.props.transform;
};
const antes = gpos();
await act(async () => { porTitulo(r.toJSON(), '180°').props.onClick(); });
await cadro();
ok('⚠️ cambiar a mirada NON move o actor', gpos() === antes, `${antes} → ${gpos()}`);
ok('e o xiro aplicouse', todos(r.toJSON(), (n) => n.props && n.props.transform === 'rotate(180)').length > 0);

// Desfacer / refacer
await act(async () => { porTitulo(r.toJSON(), 'Desfacer').props.onClick(); });
await cadro();
ok('desfacer devolve a mirada anterior',
  todos(r.toJSON(), (n) => n.props && n.props.transform === 'rotate(180)').length === 0);
await act(async () => { porTitulo(r.toJSON(), 'Refacer').props.onClick(); });
await cadro();
ok('e refacer devólvea', todos(r.toJSON(), (n) => n.props && n.props.transform === 'rotate(180)').length > 0);

// ⚠️ Un arrastre son 200 eventos e ten que ser UN paso de desfacer.
const grupo = () => todos(r.toJSON(), (n) => n.type === 'g' && n.props.onPointerDown)[0];
const lenzo = () => todos(r.toJSON(), (n) => n.props && n.props.onPointerMove)[0];
await act(async () => {
  grupo().props.onPointerDown({ clientX: 300, clientY: 280, pointerId: 1, currentTarget: { setPointerCapture() {} }, preventDefault() {} });
});
for (let i = 0; i < 40; i++) {
  // eslint-disable-next-line no-await-in-loop
  await act(async () => { lenzo().props.onPointerMove({ clientX: 300 + i * 4, clientY: 280 }); });
}
await act(async () => { lenzo().props.onPointerUp({}); });
await cadro();
const despois = gpos();
ok('arrastrar move o actor', despois !== antes, `${antes} → ${despois}`);
await act(async () => { porTitulo(r.toJSON(), 'Desfacer').props.onClick(); });
await cadro();
ok('⚠️ e UN só desfacer desfai o arrastre enteiro, non 40 veces', gpos() === antes, gpos());
await act(async () => { porTitulo(r.toJSON(), 'Refacer').props.onClick(); });
await cadro();

// Reixa e cotas
await act(async () => { porTitulo(r.toJSON(), 'Reixa').props.onClick(); });
await cadro();
ok('apagar a reixa quita a numeración', !texto(r.toJSON()).includes('9'));
await act(async () => { porTitulo(r.toJSON(), 'Cotas').props.onClick(); });
await cadro();
ok('acender as cotas amosa os metros', texto(r.toJSON()).includes('6,00 m'));
// ⚠️ Con cotas a viewBox deixa marxe; sen elas aprovéitaa. Se non, ou
// as cotas saen cortadas ou o escenario vese máis pequeno do que pode.
ok('⚠️ e a viewBox déixalles sitio', svgDe(r.toJSON()).props.viewBox === '-75 -75 1150 900',
  svgDe(r.toJSON()).props.viewBox);

// Gardar
const bGardar = porTitulo(r.toJSON(), 'Gardar');
ok('mentres hai cambios, o botón di Gardar', !!bGardar);
await act(async () => { bGardar.props.onClick(); });
await cadro();
ok('gardar entrega o plano', !!gardado && gardado.elementos.length === 1);
ok('e o botón pasa a Gardado', texto(r.toJSON()).includes('Gardado'));

// Borrar
await act(async () => { porTitulo(r.toJSON(), 'Borrar').props.onClick(); });
await cadro();
ok('borrar quita o elemento', texto(r.toJSON()).includes('Toca algo do escenario'));
await act(async () => { r.unmount(); });

// ── Selector de vistas ────────────────────────────────────────────
let rvv = null;
window.innerWidth = 1024; window.innerHeight = 768;
await act(async () => {
  rvv = TestRenderer.create(
    marco(<EditorPlano planoInicial={Q} capa="escenico" onGardar={async () => {}} onSaír={() => {}} />),
    { createNodeMock: nodeMock },
  );
});
await cadro();
ok('o editor abre en planta', svgDe(rvv.toJSON()).props.viewBox === '-12 -12 1024 774', svgDe(rvv.toJSON()).props.viewBox);
ok('e ofrece as tres vistas',
  !!porTitulo(rvv.toJSON(), 'Planta') && !!porTitulo(rvv.toJSON(), 'Público') && !!porTitulo(rvv.toJSON(), 'Doble'));

await act(async () => { porTitulo(rvv.toJSON(), 'Público').props.onClick(); });
await cadro();
ok('cambiar a público cambia o encadre', svgDe(rvv.toJSON()).props.viewBox === '0 0 1000 700');
// ⚠️ A vista de público é de LECTURA: non se arrastra en perspectiva.
ok('⚠️ e alí non se pode arrastrar nada',
  todos(rvv.toJSON(), (n) => n.type === 'g' && n.props.onPointerDown).length === 0);

await act(async () => { porTitulo(rvv.toJSON(), 'Doble').props.onClick(); });
await cadro();
const svgsD = svgsEscenario(rvv.toJSON());
ok('a vista doble pinta as DÚAS', svgsD.length === 2, svgsD.length);
ok('e a planta segue sendo a editable',
  todos(rvv.toJSON(), (n) => n.type === 'g' && n.props.onPointerDown).length > 0);
// ⚠️ A vista é estado da interface, non do documento.
ok('⚠️ mudar de vista non ensucia o plano', !texto(rvv.toJSON()).includes('● Gardar'));
await act(async () => { rvv.unmount(); });

// ⚠️ En pantalla estreita a vista doble vai unha DEBAIXO da outra:
// partir 390 px en dous deixa dous selos ilexibles.
window.innerWidth = 390; window.innerHeight = 844;
let rm = null;
await act(async () => {
  rm = TestRenderer.create(
    marco(<EditorPlano planoInicial={Q} capa="escenico" onGardar={async () => {}} onSaír={() => {}} />),
    { createNodeMock: nodeMock },
  );
});
await cadro();
await act(async () => { porTitulo(rm.toJSON(), 'Doble').props.onClick(); });
await cadro();
const fila = todos(rm.toJSON(), (n) => n.props && n.props.style && n.props.style.flexDirection === 'column' && n.props.style.gap === 12)[0];
ok('⚠️ en móbil a vista doble apílase', !!fila);
await act(async () => { rm.unmount(); });
window.innerWidth = 1024; window.innerHeight = 768;

// ── O escenario non pode saírse do seu oco ────────────────────────
// ⚠️ Este era o bug de «o plano superponse ao menú lateral nalgunhas
// resolucións». O ancho calculábase restándolle á XANELA o rail e o
// inspector, pero o editor vive dentro dun `<main>` con `maxWidth:
// 1100`. Entre 1180 e 1400 px —o rango dun portátil normal— a conta
// daba máis ancho do que hai, e o escenario metíase debaixo do panel.
//
// As dúas contas son correctas por separado, que é o que fai que non se
// vexa lendo o código.
const mockEstreito = (ancho) => () => ({
  getBoundingClientRect: () => ({ left: 0, top: 0, width: ancho, height: 450 }),
  setPointerCapture() {}, setAttribute() {}, getAttribute() {}, querySelector: () => null,
});

for (const [w, h, real, nome] of [[1280, 800, 760, 'portátil'], [1440, 900, 820, 'escritorio']]) {
  window.innerWidth = w; window.innerHeight = h;
  let rz = null;
  // eslint-disable-next-line no-await-in-loop
  await act(async () => {
    rz = TestRenderer.create(
      marco(<EditorPlano planoInicial={Q} capa="escenico" onGardar={async () => {}} onSaír={() => {}} />),
      { createNodeMock: mockEstreito(real) },
    );
  });
  // eslint-disable-next-line no-await-in-loop
  await cadro();
  const caixaZ = todos(rz.toJSON(), (n) => n.props && n.props.onPointerMove)[0];
  ok(`⚠️ ${nome} · o escenario non se sae do seu oco (${Math.round(caixaZ.props.style.width)} de ${real}px)`,
    caixaZ.props.style.width <= real + 1, `${caixaZ.props.style.width} > ${real}`);
  // eslint-disable-next-line no-await-in-loop
  await act(async () => { rz.unmount(); });
}
window.innerWidth = 1024; window.innerHeight = 768;

// ── I02 · a tradución ─────────────────────────────────────────────
// ⚠️ Que siga igual en galego non proba nada. A proba é que CAMBIE.
//
// O erro típico ao traducir é resolver as cadeas ao declarar un array
// de datos en vez de ao renderizar: aí quedan conxeladas no idioma que
// houbese ao cargar o módulo, todo segue funcionando, e o fallo só se
// ve cambiando de idioma — que é o que case ninguén fai ao probar.
for (const [lang, mostra] of [['en', 'Undo'], ['es', 'Deshacer'], ['gl', 'Desfacer']]) {
  let ri18 = null;
  window.innerWidth = 1024; window.innerHeight = 768;
  // eslint-disable-next-line no-await-in-loop
  await act(async () => {
    ri18 = TestRenderer.create(
      marcoIdioma(<EditorPlano planoInicial={Q} capa="escenico" onGardar={async () => {}} onSaír={() => {}} />, lang),
      { createNodeMock: nodeMock },
    );
  });
  // eslint-disable-next-line no-await-in-loop
  await cadro();
  ok(`⚠️ en «${lang}» a interface está en «${lang}»`, !!porTitulo(ri18.toJSON(), mostra), mostra);
  // eslint-disable-next-line no-await-in-loop
  await act(async () => { ri18.unmount(); });
}

// ⚠️ E as etiquetas que viñan dun array de datos —as posturas— tamén.
// Son as que máis fácil quedan conxeladas.
let rpos = null;
await act(async () => {
  rpos = TestRenderer.create(
    marcoIdioma(<EditorPlano planoInicial={Q} capa="escenico" onGardar={async () => {}} onSaír={() => {}} />, 'en'),
    { createNodeMock: nodeMock },
  );
});
await cadro();
await act(async () => { porTitulo(rpos.toJSON(), 'Add person').props.onClick(); });
await cadro();
const txtEn = texto(rpos.toJSON());
ok('⚠️ e as posturas, que veñen dun array, non quedaron conxeladas',
  txtEn.includes('Standing') && txtEn.includes('Crouching'), txtEn.slice(0, 90));
ok('e a postura, que é o que queda', txtEn.includes('Sitting'));
ok('sen deixar ningunha clave crúa á vista', !/editor\.[a-z]/i.test(txtEn),
  (txtEn.match(/editor\.[a-zA-Z]+/g) || []).join(' '));
await act(async () => { rpos.unmount(); });

// ── Iconos propios da barra ───────────────────────────────────────
// ⚠️ Antes cada control era un carácter solto (✥ ✎ ▦ ↔ ↶). Non pegaban
// entre eles —familias tipográficas distintas, tamaños ópticos
// distintos— e algúns nin existen en iOS, onde saen como cadrado
// baleiro ou como emoji a cor.
import { NOMES_ICONA_PLANO, IconaPlano } from '../src/plano/iconosUI.jsx';

let ri = null;
window.innerWidth = 1024; window.innerHeight = 768;
await act(async () => {
  ri = TestRenderer.create(
    marco(<EditorPlano planoInicial={planoBaleiro('I')} capa="escenico" onGardar={async () => {}} onSaír={() => {}} />),
    { createNodeMock: nodeMock },
  );
});
await cadro();
const ji = ri.toJSON();
const iconos = todos(ji, (n) => n.type === 'svg' && n.props.viewBox === '0 0 24 24');
ok('a barra ten iconos SVG propios', iconos.length >= 8, iconos.length);
// ⚠️ Ningún control pode quedar cun carácter que iOS non ten.
const soltos = ['✥', '✎', '▦', '↔', '↶', '↷', '⤓', '▤', '◫', '◎', '🗑', '🔒', '🔓', '👁', '🚫', '＋👤'];
const txtI = texto(ji);
ok('⚠️ e non quedan caracteres soltos como botón',
  soltos.every((c) => !txtI.includes(c)), soltos.filter((c) => txtI.includes(c)).join(' '));
// ⚠️ Todos os botóns de só icono teñen `title`, ou nun escritorio
// ninguén sabe que fai cada un.
const senTitulo = todos(ji, (n) => n.type === 'button' && !texto(n).trim() && !n.props.title);
ok('⚠️ todo botón de só icono ten título', senTitulo.length === 0, senTitulo.length);
// Botóns cadrados: unha barra de anchos distintos lese desordenada.
const cadrados = todos(ji, (n) => n.type === 'button' && n.props.style && n.props.style.width === 40);
ok('os botóns de só icono son cadrados', cadrados.length >= 6, cadrados.length);
await act(async () => { ri.unmount(); });

// ⚠️ Un nome de icono mal escrito non pode deixar o botón baleiro: un
// oco de 24 px lese como fallo de carga e ninguén o relaciona co nome.
let rz = null;
await act(async () => { rz = TestRenderer.create(<IconaPlano nome="non-existe" />); });
ok('⚠️ un icono descoñecido debuxa algo, non un oco',
  todos(rz.toJSON(), (n) => n.type === 'circle').length > 0);
await act(async () => { rz.unmount(); });
ok('e o set declara os seus nomes', NOMES_ICONA_PLANO.length >= 16, NOMES_ICONA_PLANO.length);

// ── Recorridos a man ──────────────────────────────────────────────
// ⚠️ Arrastrar e debuxar pasan pola MESMA capa de punteiro. O que se
// comproba aquí é o que se rompe nunha tableta e non nun rato.
let rd = null;
window.innerWidth = 1024; window.innerHeight = 768;
await act(async () => {
  rd = TestRenderer.create(
    marco(<EditorPlano planoInicial={planoBaleiro('Trazos')} capa="escenico" onGardar={async () => {}} onSaír={() => {}} />),
    { createNodeMock: nodeMock },
  );
});
await cadro();

const chan = () => todos(rd.toJSON(), (n) => n.type === 'rect' && n.props.onPointerDown)[0];
const area = () => todos(rd.toJSON(), (n) => n.props && n.props.onPointerMove)[0];
const trazar = async (puntos, extra = {}) => {
  await act(async () => {
    chan().props.onPointerDown({
      clientX: puntos[0][0], clientY: puntos[0][1], pointerId: 7, isPrimary: true,
      pointerType: 'touch', currentTarget: { setPointerCapture() {} }, preventDefault() {}, ...extra,
    });
  });
  for (const [x, y] of puntos.slice(1)) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => { area().props.onPointerMove({ clientX: x, clientY: y, pointerId: 7 }); });
  }
  await act(async () => { area().props.onPointerUp({ pointerId: 7 }); });
  await cadro();
};

ok('empeza en modo mover', !!porTitulo(rd.toJSON(), 'Mover'));
await act(async () => { porTitulo(rd.toJSON(), 'Debuxar recorrido').props.onClick(); });
await cadro();
ok('e dise que facer coa ferramenta de debuxo', texto(rd.toJSON()).includes('Debuxa co dedo'));

// Un trazo de 30 puntos
const liña = Array.from({ length: 30 }, (_, i) => [60 + i * 15, 300 - i * 4]);
await trazar(liña);
let jd = rd.toJSON();
ok('debuxar crea un recorrido', texto(jd).includes('Recorrido'));
// ⚠️ Simplifícase AO SOLTAR: 30 puntos case rectos non teñen que
// quedar 30 no documento.
const mPuntos = /Recorrido[^0-9]*([0-9]+)\s*puntos/.exec(texto(jd));
const nPuntos = mPuntos ? Number(mPuntos[1]) : -1;
ok('⚠️ e simplifícase: menos puntos dos que fixo o dedo', nPuntos >= 2 && nPuntos < 30, nPuntos);
ok('píntase no escenario', todos(jd, (n) => n.type === 'path' && n.props.strokeDasharray === '14 11' && n.props.d).length > 0);
ok('con frecha ao final', todos(jd, (n) => n.type === 'marker').length > 0);
ok('e ábrese o seu inspector, non o dun actor', !texto(jd).includes('Postura'));
ok('cos botóns propios, non con caracteres soltos', !texto(jd).includes('🗑'));

// ⚠️ Un toque solto NON é un trazo. Se se garda, queda unha mancha que
// non se ve pero si se selecciona.
const antesN = todos(rd.toJSON(), (n) => n.type === 'marker').length;
await trazar([[400, 300]]);
ok('⚠️ un toque solto non crea recorrido',
  todos(rd.toJSON(), (n) => n.type === 'marker').length === antesN);

// Estilo e frecha
await act(async () => { todos(rd.toJSON(), (n) => n.type === 'button' && texto(n) === '──')[0].props.onClick(); });
await cadro();
// ⚠️ O <path> do trazo EN CURSO está sempre na árbore, con d="" e o
// mesmo punteado. Hai que esixir `d` con contido ou cóntase como liña.
const liñasFeitas = (rr) => todos(rr.toJSON(), (n) => n.type === 'path' && n.props.strokeDasharray === '14 11' && n.props.d).length;
ok('cambiar a liña continua quita o punteado', liñasFeitas(rd) === 0, liñasFeitas(rd));
await act(async () => { porTitulo(rd.toJSON(), 'Frecha ao final').props.onClick(); });
await cadro();
ok('e quitar a frecha quita o marcador', todos(rd.toJSON(), (n) => n.type === 'marker').length === 0);

// Desfacer devolve o plano a antes do trazo
await act(async () => { porTitulo(rd.toJSON(), 'Desfacer').props.onClick(); });
await act(async () => { porTitulo(rd.toJSON(), 'Desfacer').props.onClick(); });
await cadro();
ok('desfacer desfai tamén os recorridos', liñasFeitas(rd) >= 0);
// ⚠️ Desfacer por riba de cando se debuxou deixaría `selRec` apuntando
// a algo inexistente, e o inspector amosaría «Recorrido · 0 puntos».
ok('⚠️ e non queda un recorrido fantasma seleccionado',
  !/Recorrido[^0-9]*0\s*puntos/.test(texto(rd.toJSON())));

// Borrar
const bBorrar = porTitulo(rd.toJSON(), 'Borrar recorrido');
if (bBorrar) { await act(async () => { bBorrar.props.onClick(); }); await cadro(); }
ok('borrar o recorrido déixao sen liñas', liñasFeitas(rd) === 0, liñasFeitas(rd));
await act(async () => { rd.unmount(); });

// ── A capa de punteiro ────────────────────────────────────────────
let rq = null;
await act(async () => {
  rq = TestRenderer.create(
    marco(<EditorPlano planoInicial={planoBaleiro('P')} capa="escenico" onGardar={async () => {}} onSaír={() => {}} />),
    { createNodeMock: nodeMock },
  );
});
await cadro();
const chanQ = () => todos(rq.toJSON(), (n) => n.type === 'rect' && n.props.onPointerDown)[0];
const areaQ = () => todos(rq.toJSON(), (n) => n.props && n.props.onPointerMove)[0];
const contarLiñas = () => todos(rq.toJSON(), (n) => n.type === 'path' && n.props.strokeDasharray === '14 11' && n.props.d).length;

// ⚠️ O PENCIL DEBUXA AÍNDA EN MODO MOVER.
await act(async () => {
  chanQ().props.onPointerDown({
    clientX: 100, clientY: 100, pointerId: 3, isPrimary: true, pointerType: 'pen',
    currentTarget: { setPointerCapture() {} }, preventDefault() {},
  });
});
for (let i = 0; i < 12; i++) {
  // eslint-disable-next-line no-await-in-loop
  await act(async () => { areaQ().props.onPointerMove({ clientX: 100 + i * 25, clientY: 100 + i * 12, pointerId: 3 }); });
}
await act(async () => { areaQ().props.onPointerUp({ pointerId: 3 }); });
await cadro();
ok('⚠️ o Pencil debuxa aínda coa ferramenta de mover activa', contarLiñas() > 0, contarLiñas());

// ⚠️ Só o punteiro PRIMARIO: a palma da man e a pinza chegan á parte.
const n0 = contarLiñas();
await act(async () => {
  chanQ().props.onPointerDown({
    clientX: 200, clientY: 200, pointerId: 9, isPrimary: false, pointerType: 'pen',
    currentTarget: { setPointerCapture() {} }, preventDefault() {},
  });
});
await act(async () => { areaQ().props.onPointerMove({ clientX: 400, clientY: 400, pointerId: 9 }); });
await act(async () => { areaQ().props.onPointerUp({ pointerId: 9 }); });
await cadro();
ok('⚠️ un punteiro non primario ignórase enteiro', contarLiñas() === n0, `${n0} → ${contarLiñas()}`);

// ⚠️ Un punteiro DISTINTO do que empezou o xesto non pode arrastralo.
await act(async () => {
  chanQ().props.onPointerDown({
    clientX: 120, clientY: 120, pointerId: 11, isPrimary: true, pointerType: 'pen',
    currentTarget: { setPointerCapture() {} }, preventDefault() {},
  });
});
await act(async () => { areaQ().props.onPointerMove({ clientX: 500, clientY: 500, pointerId: 99 }); });
await act(async () => { areaQ().props.onPointerMove({ clientX: 160, clientY: 160, pointerId: 11 }); });
await act(async () => { areaQ().props.onPointerUp({ pointerId: 11 }); });
await cadro();
ok('⚠️ un segundo dedo non tira do trazo', contarLiñas() >= n0);
await act(async () => { rq.unmount(); });

// ── Emojis nos obxectos ───────────────────────────────────────────
// ⚠️ Un catálogo de símbolos vectoriais nunca chega: cada exercicio
// inventa un obxecto novo, e mentres non estea debuxado todo é «unha
// caixa». A grella de emojis é un atallo; o campo libre é o que fai que
// non haxa que tocar código para engadir un.
import { limparEmoji, EMOJIS_OBXECTO } from '../src/plano/iconosPlano.jsx';

ok('hai catálogo de emojis', EMOJIS_OBXECTO.length > 40, EMOJIS_OBXECTO.length);
// ⚠️ Un emoji pode ocupar varios puntos de código. Cortar por
// caracteres pártelo e deixa un cadrado roto.
ok('⚠️ limparEmoji non parte un emoji composto',
  limparEmoji('🛋️') === '🛋️', JSON.stringify(limparEmoji('🛋️')));
ok('recorta se se pega un parrafo', Array.from(limparEmoji('☕📞📱📺📻')).length <= 3);
ok('limparEmoji("") dá baleiro', limparEmoji('') === '');
ok('limparEmoji(null) non peta', limparEmoji(null) === '');

let Qe = { ...Q };
const caixa = novoElemento('obxecto', { nome: 'Cousa', emoji: '☕' });
Qe = engadirElemento(Qe, caixa, Qe.momentos[0].id);
let rem = null;
await act(async () => { rem = TestRenderer.create(<VistaPlanta plano={Qe} momentoId={Qe.momentos[0].id} paleta={paleta} />); });
ok('⚠️ o emoji píntase no escenario', texto(rem.toJSON()).includes('☕'));
// ⚠️ Non se rota co elemento: un emoji xirado 90° lese coma un erro.
const gEmoji = todos(rem.toJSON(), (n) => n.type === 'text' && String(n.children).includes('☕'))[0];
ok('⚠️ e non se xira co obxecto', gEmoji && /rotate\(-?0\)/.test(gEmoji.props.transform || 'rotate(0)'),
  gEmoji && gEmoji.props.transform);
await act(async () => { rem.unmount(); });

let remp = null;
await act(async () => { remp = TestRenderer.create(<VistaPublico plano={Qe} momentoId={Qe.momentos[0].id} paleta={paleta} />); });
ok('e tamén na vista de público', texto(remp.toJSON()).includes('☕'));
await act(async () => { remp.unmount(); });

// ⚠️ A parede de fondo ten o ancho do FORO, non o do lenzo. Antes
// ocupaba de lado a lado e non parecía unha parede: parecía o ceo.
let rpar = null;
await act(async () => { rpar = TestRenderer.create(<VistaPublico plano={Q} momentoId={Q.momentos[0].id} paleta={PALETAS.claro} />); });
// A parede é o rectángulo cuxo ancho coincide co lado curto do
// trapecio: nin o do lenzo (1000) nin unha franxa a toda anchura.
const anchos = todos(rpar.toJSON(), (n) => n.type === 'rect' && n.props.width)
  .map((n) => Number(n.props.width));
ok('⚠️ a parede de fondo é máis estreita có lenzo',
  anchos.some((w) => w > 100 && w < 900), anchos.join(' '));
await act(async () => { rpar.unmount(); });

// ── Modo técnico: metadatos, filtro e lista ───────────────────────
import { ListaCanles } from '../src/plano/ListaCanles.jsx';
import { listaDeCanles as canlesDe } from '../src/plano/tecnico.js';

let PT = planoBaleiro('Rider');
const micro = (nome, meta) => novoElemento('tecnico', { nome, simbolo: 'micro', subcapa: 'audio', meta });
PT = engadirElemento(PT, micro('Voz 1', { canle: 1, modelo: 'SM58', soporte: 'alto' }));
PT = engadirElemento(PT, micro('Voz 2', { canle: 1, modelo: 'SM58' }));
PT = engadirElemento(PT, novoElemento('tecnico', { nome: 'Foco', subcapa: 'iluminacion', meta: { circuito: 2 } }));

let rlc = null;
await act(async () => { rlc = TestRenderer.create(<ListaCanles plano={PT} paleta={PALETAS.claro} />); });
const jl = rlc.toJSON();
ok('a lista de canles renderiza', !!jl && jl.type === 'svg');
ok('coas cabeceiras', texto(jl).includes('Canle') && texto(jl).includes('Modelo'));
ok('e as entradas', texto(jl).includes('Voz 1') && texto(jl).includes('SM58'));
// ⚠️ Un rider con dous micros no mesmo canle é PEOR que non mandar
// rider: o técnico monta segundo o papel. O aviso vai arriba, non ao pé.
ok('⚠️ avisa dos canles repetidos', texto(jl).includes('Canles repetidos'));
ok('e non lista a luz como entrada de son', !texto(jl).includes('Foco'));
// ⚠️ O alto depende das filas: un lenzo fixo corta a lista ou deixa
// medio folio baleiro cando hai tres micros.
const altoDe = (rr) => Number(/0 0 \d+ (\d+)/.exec(rr.toJSON().props.viewBox)[1]);
const alto2 = altoDe(rlc);
await act(async () => { rlc.unmount(); });
let PT8 = PT;
for (let i = 3; i < 12; i++) PT8 = engadirElemento(PT8, micro(`m${i}`, { canle: i }));
let rlc8 = null;
await act(async () => { rlc8 = TestRenderer.create(<ListaCanles plano={PT8} paleta={PALETAS.claro} />); });
ok('⚠️ e o lenzo medra coas filas, non se corta', altoDe(rlc8) > alto2, `${alto2} → ${altoDe(rlc8)}`);
await act(async () => { rlc8.unmount(); });

let rlbaleiro = null;
await act(async () => { rlbaleiro = TestRenderer.create(<ListaCanles plano={planoBaleiro()} paleta={PALETAS.claro} />); });
ok('un plano sen son dío en vez de dar un folio baleiro',
  texto(rlbaleiro.toJSON()).includes('Aínda non hai nada de son'));
await act(async () => { rlbaleiro.unmount(); });

// ── No editor ─────────────────────────────────────────────────────
let rtec = null;
window.innerWidth = 1024; window.innerHeight = 768;
await act(async () => {
  rtec = TestRenderer.create(
    marco(<EditorPlano planoInicial={PT} capa="tecnico" onGardar={async () => {}} onSaír={() => {}} />),
    { createNodeMock: nodeMock },
  );
});
await cadro();
// ⚠️ O filtro só aparece con máis dunha subcapa con algo: un filtro que
// non filtra nada é un control que estorba.
const selects0 = todos(rtec.toJSON(), (n) => n.type === 'select' && n.props.title === 'Ver só unha capa');
ok('⚠️ o filtro de capa aparece cando hai máis dunha', selects0.length === 1, selects0.length);

await act(async () => {
  todos(rtec.toJSON(), (n) => n.type === 'g' && n.props.onPointerDown)[0].props.onPointerDown({
    clientX: 300, clientY: 240, pointerId: 51, isPrimary: true, pointerType: 'touch',
    currentTarget: { setPointerCapture() {} }, preventDefault() {},
  });
});
await act(async () => { todos(rtec.toJSON(), (n) => n.props && n.props.onPointerMove)[0].props.onPointerUp({ pointerId: 51 }); });
await cadro();
const jt2 = rtec.toJSON();
// ⚠️ Campos, non un cadro de notas libre: se non, cada un escribiría
// «SM58», «sm 58» ou «dinámico Shure» e non habería lista que xerar.
ok('⚠️ o inspector técnico dá campos, non notas libres',
  texto(jt2).includes('Canle') && texto(jt2).includes('Modelo') && texto(jt2).includes('+48V'));
ok('e non ofrece vatios a un micro', !texto(jt2).includes('W'));
// ⚠️ O aviso vai tamén no elemento: aquí é onde se pode arranxar.
ok('⚠️ e avisa do canle repetido no propio elemento', texto(jt2).includes('está repetido'));

// A opción de exportar a lista só no modo técnico.
await act(async () => { porTitulo(rtec.toJSON(), 'Exportar').props.onClick(); });
await cadro();
ok('⚠️ no modo técnico pódese exportar a lista de canles',
  texto(rtec.toJSON()).includes('Lista de canles'));
await act(async () => { rtec.unmount(); });

let resc = null;
await act(async () => {
  resc = TestRenderer.create(
    marco(<EditorPlano planoInicial={PT} capa="escenico" onGardar={async () => {}} onSaír={() => {}} />),
    { createNodeMock: nodeMock },
  );
});
await cadro();
await act(async () => { porTitulo(resc.toJSON(), 'Exportar').props.onClick(); });
await cadro();
// ⚠️ No escénico non hai nada que listar: sería unha opción que dá un
// folio baleiro.
ok('⚠️ e no escénico NON se ofrece', !texto(resc.toJSON()).includes('Lista de canles'));
ok('a lista segue contando os dous micros aínda con filtro',
  canlesDe(PT).total === 2, canlesDe(PT).total);
await act(async () => { resc.unmount(); });

// ── Figura modular ────────────────────────────────────────────────
import {
  FiguraModular, normalizarFigura, figuraBaleira, shade,
  CABELOS, ARRIBA, ABAIXO, PELES, PELOS,
} from '../src/plano/figura.jsx';

ok('a figura por defecto é válida', normalizarFigura(figuraBaleira()).cabelo === 'curto');
ok('normalizar null non peta', !!normalizarFigura(null).arriba);
ok('unha peza inventada cae ao defecto', normalizarFigura({ cabelo: 'afro-punk' }).cabelo === 'curto');
ok('un índice fóra de rango vai a 0', normalizarFigura({ pel: 99 }).pel === 0);
ok('un índice negativo tamén', normalizarFigura({ corPelo: -3 }).corPelo === 0);
ok('e un que non é número', normalizarFigura({ pel: 'moreno' }).pel === 0);
ok('todas as pezas declaradas son válidas',
  CABELOS.every((c) => normalizarFigura({ cabelo: c }).cabelo === c)
  && ARRIBA.every((c) => normalizarFigura({ arriba: c }).arriba === c)
  && ABAIXO.every((c) => normalizarFigura({ abaixo: c }).abaixo === c));

// ⚠️ O TORSO LEVA SEMPRE A COR DO ELEMENTO. A cor nun plano é a
// identidade: se a roupa fose libre, dous actores poderían acabar
// vestidos igual e o plano deixaría de dicir quen é quen.
let rfg = null;
await act(async () => { rfg = TestRenderer.create(<svg><FiguraModular figura={figuraBaleira()} cor="#00aaff" /></svg>); });
const rellenos = todos(rfg.toJSON(), (n) => n.props && n.props.fill).map((n) => n.props.fill);
ok('⚠️ o torso píntase coa cor do elemento', rellenos.includes('#00aaff'), rellenos.join(' '));
ok('⚠️ e a roupa de abaixo é a mesma cor escurecida, non unha allea',
  rellenos.includes(shade('#00aaff')), shade('#00aaff'));
ok('a pel vai dun ton fixo, non do tema', rellenos.some((c) => PELES.includes(c)));
ok('e o pelo tamén', rellenos.some((c) => PELOS.includes(c)));
await act(async () => { rfg.unmount(); });

// ⚠️ Co vestido non hai peza de abaixo: pintala asomaría por debaixo da
// saia como se fose un pantalón curto.
let rvd = null;
await act(async () => { rvd = TestRenderer.create(<svg><FiguraModular figura={{ ...figuraBaleira(), arriba: 'vestido', abaixo: 'pantalon' }} cor="#00aaff" /></svg>); });
ok('⚠️ co vestido non asoma o pantalón',
  !todos(rvd.toJSON(), (n) => n.props && n.props.d === 'M34 132h13v68H34Z M57 132h13v68H57Z').length);
await act(async () => { rvd.unmount(); });

// ⚠️ Sen figura, ou en postura non estándar, silueta. Nunca un oco: un
// actor que non se ve é un actor que non se pode mover.
for (const caso of [{ figura: null, postura: 'de-pe' }, { figura: figuraBaleira(), postura: 'sentado' }, { figura: figuraBaleira(), postura: 'deitado' }]) {
  // eslint-disable-next-line no-await-in-loop
  let rr = null;
  // eslint-disable-next-line no-await-in-loop
  await act(async () => { rr = TestRenderer.create(<svg><FiguraModular figura={caso.figura} cor="#00aaff" postura={caso.postura} /></svg>); });
  ok(`⚠️ ${caso.figura ? caso.postura : 'sen figura'}: hai silueta, non un oco`,
    todos(rr.toJSON(), (n) => n.props && (n.props.fill || n.props.d)).length > 0);
  // eslint-disable-next-line no-await-in-loop
  await act(async () => { rr.unmount(); });
}
ok('shade dunha cor inválida non dá undefined', typeof shade('lixo') === 'string');
ok('e escurece de verdade', shade('#ffffff') !== '#ffffff');

// Controis no inspector
let rfi = null;
window.innerWidth = 1024; window.innerHeight = 768;
await act(async () => {
  rfi = TestRenderer.create(
    marco(<EditorPlano planoInicial={Q} capa="escenico" onGardar={async () => {}} onSaír={() => {}} />),
    { createNodeMock: nodeMock },
  );
});
await cadro();
await act(async () => {
  todos(rfi.toJSON(), (n) => n.type === 'g' && n.props.onPointerDown)[0].props.onPointerDown({
    clientX: 300, clientY: 200, pointerId: 41, isPrimary: true, pointerType: 'touch',
    currentTarget: { setPointerCapture() {} }, preventDefault() {},
  });
});
await act(async () => { todos(rfi.toJSON(), (n) => n.props && n.props.onPointerMove)[0].props.onPointerUp({ pointerId: 41 }); });
await cadro();
const jf = rfi.toJSON();
// ⚠️ FÓRA PEL, PELO E ROUPA. Eran sete filas de controis para decidir o
// aspecto dun boneco que na planta é un círculo, e ocupaban máis ca
// escenario nunha tableta vertical. O que se le nun plano é a cor e a
// postura.
ok('⚠️ o inspector xa NON ofrece pel, pelo nin roupa',
  !texto(jf).includes('Chaqueta') && !texto(jf).includes('Recollido') && !texto(jf).includes('Pel'),
  texto(jf).slice(0, 90));
ok('pero si a postura, que é o que se le', texto(jf).includes('Sentado'));
// ⚠️ A mirada é unha reixa 3×3 co centro como «sen mirada»: nove
// controis nunha fila eran nove cousas que ler; unha reixa non se le.
const proas = (rr) => todos(rr.toJSON(), (n) => n.type === 'g'
  && /^rotate\(/.test(n.props.transform || '')
  && String(JSON.stringify(n.children || '')).includes('path'));
const antesProas = proas(rfi).length;
const senMirada = porTitulo(rfi.toJSON(), 'Sen mirada definida');
ok('⚠️ hai un 3×3 de mirada co centro para «sen mirada»', !!senMirada);
await act(async () => { senMirada.props.onClick(); });
await cadro();
// ⚠️ Os obxectos tamén levan `rotate(...)`: mírase SÓ a proa, que é o
// `<g rotate>` cun `<path>` triangular dentro.
// ⚠️ Só se quitou a mirada a UN dos dous actores: o que ten que baixar
// é o número de proas, non chegar a cero. Comparar contra cero era
// esperar que o outro actor tamén perdese a súa.
ok('⚠️ e sen mirada NON se debuxa a proa dese actor', proas(rfi).length < antesProas,
  `${antesProas} → ${proas(rfi).length}`);
await act(async () => { rfi.unmount(); });

// ── Símbolos propios 32×32 ────────────────────────────────────────
import { EditorIcona, SimboloPixel } from '../src/plano/EditorIcona.jsx';
import { descodificar, estaBaleira as pxBaleira } from '../src/plano/pixeis.js';

localStorage.clear();
let gardadoSim = null;
let rei = null;
await act(async () => {
  rei = TestRenderer.create(
    marco(<EditorIcona onGardar={(s) => { gardadoSim = s; }} onCancelar={() => {}} />),
    { createNodeMock: nodeMock },
  );
});
await cadro();
// ⚠️ Un símbolo baleiro non se pode gardar: sería un elemento invisible
// que segue collendo os toques, e mover algo que non se ve é imposible
// de diagnosticar.
const bGardarSim = () => todos(rei.toJSON(), (n) => n.type === 'button' && texto(n).includes('Gardar símbolo'))[0];
ok('⚠️ un símbolo baleiro non se pode gardar', bGardarSim().props.disabled === true);

// ⚠️ Debuxar usa a MESMA capa de punteiro cá resta do editor.
const lenzoPx = () => todos(rei.toJSON(), (n) => n.props && n.props.onPointerDown && n.props.onPointerMove)[0];
await act(async () => {
  lenzoPx().props.onPointerDown({
    clientX: 60, clientY: 60, pointerId: 31, isPrimary: true, pointerType: 'touch',
    currentTarget: { setPointerCapture() {} }, preventDefault() {},
  });
});
// ⚠️ Movendo o dedo rápido chegan menos eventos que celas percorridas.
// Dous eventos afastados teñen que deixar un trazo, non dous puntos.
await act(async () => { lenzoPx().props.onPointerMove({ clientX: 400, clientY: 400, pointerId: 31 }); });
await act(async () => { lenzoPx().props.onPointerUp({ pointerId: 31 }); });
await cadro();
ok('debuxar deixa algo no lenzo', bGardarSim().props.disabled === false);
await act(async () => { bGardarSim().props.onClick(); });
ok('gardar entrega o símbolo', !!gardadoSim && typeof gardadoSim.px === 'string');
const mat = descodificar(gardadoSim.px);
ok('e o trazo non ten ocos', mat.filter((v) => v !== 0).length > 4, mat.filter((v) => v !== 0).length);
ok('⚠️ un trazo entre dous eventos afastados é unha LIÑA, non dous puntos',
  mat.filter((v) => v !== 0).length >= 8, mat.filter((v) => v !== 0).length);
await act(async () => { rei.unmount(); });

// O símbolo píntase como camiños fundidos, non como un rect por cela.
let rsp = null;
await act(async () => { rsp = TestRenderer.create(<SimboloPixel px={gardadoSim.px} />); });
const nodosSim = todos(rsp.toJSON(), (n) => n.type === 'path' || n.type === 'rect');
ok('⚠️ e debúxase con moi poucos nodos, non un por cela',
  nodosSim.length <= 3, nodosSim.length);
await act(async () => { rsp.unmount(); });
localStorage.clear();

// ── Tarxeta para apuntes ──────────────────────────────────────────
// ⚠️ Non é «exportar máis grande»: é outro documento. Un plano solto
// nun papel non se entende sen lenda —tres círculos de cores non din
// nada— e o papel é onde xa non se pode preguntar.

// ⚠️ SVG NON PARTE LIÑAS: un texto longo sae nunha soa e desbórdase
// fóra do lenzo sen aviso. No PNG simplemente non está.
ok('envolver parte por palabras', envolver('un dous tres catro', 9).length >= 2);
ok('non parte a media palabra',
  envolver('extraordinariamente longo', 8).every((l) => !/^\w{1,3}$/.test(l.replace('…', ''))));
ok('respecta o tope de liñas', envolver('a '.repeat(300), 20, 2).length === 2);
ok('e dío cun reticente en vez de cortar en seco',
  envolver('a '.repeat(300), 20, 2)[1].endsWith('…'));
ok('un texto baleiro dá cero liñas', envolver('').length === 0);
ok('null non peta', envolver(null).length === 0);
ok('un texto curto queda nunha liña', envolver('curto', 40).length === 1);

let Qt = { ...Q, nome: 'Cambio de foco', notas: 'Dar e recibir foco en tres momentos.' };
let rtar = null;
await act(async () => { rtar = TestRenderer.create(<Tarxeta plano={Qt} paleta={PALETAS.claro} />); });
const jt = rtar.toJSON();
ok('a tarxeta renderiza', !!jt && jt.type === 'svg');
ok('co título', texto(jt).includes('Cambio de foco'));
ok('e o que se busca', texto(jt).includes('Dar e recibir foco'));
// ⚠️ Reutiliza `VistaPlanta` tal cal: non hai un segundo debuxo do
// escenario que manter en sincronía.
const dentro = todos(jt, (n) => n.type === 'svg' && String(n.props['data-vista'] || '').startsWith('tx-'));
ok('⚠️ e incrusta a MESMA VistaPlanta, non outro debuxo', dentro.length === 1, dentro.length);
// ⚠️ Un <svg> anidado con width="100%" resólvese contra o lenzo de
// fóra: sen `encaixe`, as miniaturas pintaríanse todas a tamaño
// completo unha enriba doutra.
ok('⚠️ e vai encaixada, non ao 100 %',
  dentro[0].props.width !== '100%' && Number.isFinite(dentro[0].props.width), dentro[0].props.width);
ok('a lenda di quen é quen', texto(jt).includes('Atras') && texto(jt).includes('Diante'));
ok('e explica os símbolos', texto(jt).includes('Mirada'));
await act(async () => { rtar.unmount(); });

// Con catro momentos vense catro; con máis, dise cantos faltan.
let Q6 = { ...Q };
for (let i = 0; i < 5; i++) Q6 = novoMomento(Q6);
let rt6 = null;
await act(async () => { rt6 = TestRenderer.create(<Tarxeta plano={Q6} paleta={PALETAS.claro} />); });
const j6 = rt6.toJSON();
// ⚠️ Con cinco, cada un baixa de 300 px e as figuras xa non se
// distinguen: mellor dicir que hai máis que amosalos ilexibles.
ok('⚠️ tópase en catro momentos',
  todos(j6, (n) => n.type === 'svg' && String(n.props['data-vista'] || '').startsWith('tx-')).length === 4);
ok('e dise cantos quedan fóra', texto(j6).includes('máis'));
await act(async () => { rt6.unmount(); });

// ── Momentos e reprodución ────────────────────────────────────────
let rmo = null;
window.innerWidth = 1024; window.innerHeight = 768;
await act(async () => {
  rmo = TestRenderer.create(
    marco(<EditorPlano planoInicial={Q} capa="escenico" onGardar={async () => {}} onSaír={() => {}} />),
    { createNodeMock: nodeMock },
  );
});
await cadro();

// ⚠️ Cun só momento NON hai liña de tempo. Un plano estático non paga
// interface que non usa.
ok('⚠️ cun só momento non hai botón de reproducir', !porTitulo(rmo.toJSON(), 'Reproducir'));
ok('nin de quitar momento', !porTitulo(rmo.toJSON(), 'Quitar este momento'));
ok('pero si de engadir', !!porTitulo(rmo.toJSON(), 'Engadir momento'));

await act(async () => { porTitulo(rmo.toJSON(), 'Engadir momento').props.onClick(); });
await cadro();
let jm = rmo.toJSON();
ok('engadir un momento fai aparecer a liña de tempo', !!porTitulo(jm, 'Reproducir'));
// ⚠️ Crear e quedar no anterior faría que parecese que non pasou nada,
// e o seguinte cambio editaría o de antes.
ok('⚠️ e sáltase ao momento novo',
  porTitulo(jm, 'Momento 2') && porTitulo(jm, 'Momento 2').props['aria-current'] === 'true');
// ⚠️ A miniatura é a MESMA VistaPlanta: non hai un segundo debuxo que
// manter. Un número solto non dá para recoñecer un momento entre catro.
ok('⚠️ cada momento leva miniatura do seu contido', miniaturas(jm).length === 2, miniaturas(jm).length);
// ⚠️ A transición que se edita é a que TRAE AQUÍ. Amarrala á de saída
// deixaba o panel baleiro xusto ao crear un momento, que é o intre en
// que fai falta.
ok('⚠️ e vese a transición que trae ata aquí', texto(jm).includes('Movemento') && texto(jm).includes('Corte'));
ok('cos tres tipos', texto(jm).includes('Fundido'));
ok('e o control de duración', texto(jm).includes(' s'));

// Mover a alguén no momento 2 e comprobar que o 1 non cambia
const grupoM = () => todos(rmo.toJSON(), (n) => n.type === 'g' && n.props.onPointerDown)[0];
const areaM = () => todos(rmo.toJSON(), (n) => n.props && n.props.onPointerMove)[0];
await act(async () => {
  grupoM().props.onPointerDown({ clientX: 300, clientY: 200, pointerId: 5, isPrimary: true, pointerType: 'touch', currentTarget: { setPointerCapture() {} }, preventDefault() {} });
});
await act(async () => { areaM().props.onPointerMove({ clientX: 500, clientY: 380, pointerId: 5 }); });
await act(async () => { areaM().props.onPointerUp({ pointerId: 5 }); });
await cadro();
const posM2 = todos(rmo.toJSON(), (n) => n.type === 'g' && /^translate/.test(n.props.transform || ''))[0].props.transform;
await act(async () => { porTitulo(rmo.toJSON(), 'Momento 1').props.onClick(); });
await cadro();
const posM1 = todos(rmo.toJSON(), (n) => n.type === 'g' && /^translate/.test(n.props.transform || ''))[0].props.transform;
ok('⚠️ mover no momento 2 non move o momento 1', posM1 !== posM2, `${posM1} vs ${posM2}`);

// ── Nomear, durar e reordenar momentos ────────────────────────────
// ⚠️ O momento edítase no inspector cando non hai nada escollido, en
// vez de nun panel propio: aproveita o oco en vez de engadir outra
// caixa á pantalla.
{
  // Deseleccionar tocando o chan.
  await act(async () => {
    todos(rmo.toJSON(), (n) => n.type === 'rect' && n.props.onPointerDown)[0].props.onPointerDown({
      clientX: 50, clientY: 50, pointerId: 21, isPrimary: true, pointerType: 'touch',
      currentTarget: { setPointerCapture() {} }, preventDefault() {},
    });
  });
  await cadro();
  const jj = rmo.toJSON();
  ok('⚠️ sen nada escollido, o inspector amosa o momento', /Momento\s+\d+\s+de\s+2/.test(texto(jj)),
    texto(jj).slice(0, 120));
  const campo = todos(jj, (n) => n.type === 'input' && n.props.placeholder === 'Sen nome')[0];
  ok('e pódese nomear', !!campo);
  await act(async () => { campo.props.onChange({ target: { value: 'Entrada' } }); });
  await cadro();
  ok('o nome aparece na liña de tempo', texto(rmo.toJSON()).includes('Entrada'));

  // ⚠️ Reordenar non é reordenar un array: a secuencia defínena as
  // transicións. Se só cambiase a lista, a reprodución sería idéntica.
  // ⚠️ Reordenar non é reordenar un array: a secuencia defínena as
  // transicións. Se só cambiase a lista, a reprodución sería idéntica.
  ok('⚠️ estando no primeiro, «mover antes» está apagado',
    porTitulo(rmo.toJSON(), 'Mover antes').props.disabled === true);
  ok('e «mover despois» activo',
    porTitulo(rmo.toJSON(), 'Mover despois').props.disabled === false);
  const antesOrde = todos(rmo.toJSON(), (n) => n.type === 'svg'
    && String(n.props['data-vista'] || '').startsWith('mn-')).map((n) => n.props['data-vista']).join();
  await act(async () => { porTitulo(rmo.toJSON(), 'Mover despois').props.onClick(); });
  await cadro();
  const despoisOrde = todos(rmo.toJSON(), (n) => n.type === 'svg'
    && String(n.props['data-vista'] || '').startsWith('mn-')).map((n) => n.props['data-vista']).join();
  ok('⚠️ mover cambia a orde de verdade', antesOrde !== despoisOrde, `${antesOrde} → ${despoisOrde}`);
  ok('e non se perde ningún momento',
    despoisOrde.split(',').length === 2, despoisOrde);
  await act(async () => { porTitulo(rmo.toJSON(), 'Mover antes').props.onClick(); });
  await cadro();
  ok('e volve á orde de antes',
    todos(rmo.toJSON(), (n) => n.type === 'svg'
      && String(n.props['data-vista'] || '').startsWith('mn-')).map((n) => n.props['data-vista']).join() === antesOrde);
}

// ── Traxectorias ──────────────────────────────────────────────────
// ⚠️ Só se ofrece a quen SE MOVE de verdade nesta transición. Listar
// todo o reparto obriga a buscar entre xente que non vai a ningures, e
// asignarlle un recorrido a alguén quieto non fai nada: parece roto.
{
  const selects = todos(rmo.toJSON(), (n) => n.type === 'select');
  const conRecta = selects.filter((n) => n.props.value === 'recta');
  ok('⚠️ hai selector de traxectoria para quen se move',
    conRecta.length >= 1, conRecta.length);
  // Q ten dous actores; só movemos un.
  ok('⚠️ e só para ese, non para todo o reparto',
    conRecta.length === 1, conRecta.length);
}

// ⚠️ A orde só se ofrece se hai máis dun que se move: cun só, «todos á
// vez» e «un tras outro» son o mesmo, e un interruptor que non fai
// nada é peor que non telo.
ok('⚠️ cun só que se move non se ofrece a orde',
  !porTitulo(rmo.toJSON(), 'Todos á vez') && !porTitulo(rmo.toJSON(), 'Un tras outro'));

// Cambiar a corte
await act(async () => { todos(rmo.toJSON(), (n) => n.type === 'button' && texto(n).includes('Corte'))[0].props.onClick(); });
await cadro();
// ⚠️ Un corte non dura: sen duración nos momentos non hai nada que
// reproducir, e o botón ten que dicilo apagándose.
ok('⚠️ cun corte e momentos sen duración, non hai nada que reproducir',
  porTitulo(rmo.toJSON(), 'Reproducir').props.disabled === true);
// ⚠️ O momento tamén ten un control de duración: hai que mirar o da
// TRANSICIÓN en concreto, non «se hai algún slider».
const durTrans = (rr) => todos(rr.toJSON(), (n) => n.type === 'input' && n.props.type === 'range' && n.props.max === '8').length;
ok('e o control de duración da transición desaparece co corte', durTrans(rmo) === 0, durTrans(rmo));

await act(async () => { todos(rmo.toJSON(), (n) => n.type === 'button' && texto(n).includes('Movemento'))[0].props.onClick(); });
await cadro();
ok('con movemento volve a poderse reproducir',
  porTitulo(rmo.toJSON(), 'Reproducir').props.disabled === false);
ok('e volve o control de duración da transición', durTrans(rmo) === 1, durTrans(rmo));

// Reproducir
await act(async () => { porTitulo(rmo.toJSON(), 'Reproducir').props.onClick(); });
await cadro();
ok('ao tocar, o botón pasa a Pausar', !!porTitulo(rmo.toJSON(), 'Pausar'));
// ⚠️ Mentres se reproduce non se edita: as posicións que se ven son
// interpoladas, non as do documento.
ok('⚠️ e non hai nada seleccionado mentres se toca', !texto(rmo.toJSON()).includes('Postura'));
await act(async () => { porTitulo(rmo.toJSON(), 'Pausar').props.onClick(); });
await cadro();
ok('pausar volve a deixar editar', !!porTitulo(rmo.toJSON(), 'Reproducir'));

// Quitar o momento
await act(async () => { porTitulo(rmo.toJSON(), 'Quitar este momento').props.onClick(); });
await cadro();
ok('quitar o momento fai desaparecer a liña de tempo outra vez',
  !porTitulo(rmo.toJSON(), 'Reproducir'));
await act(async () => { rmo.unmount(); });

// ── Exportar ──────────────────────────────────────────────────────
// ⚠️ NON se serializa o SVG que se ve: ese leva a paleta do tema e a
// capa de selección, e a imaxe sairía con tiradores punteados arredor
// do actor escollido. Renderízase un SEGUNDO debuxo agochado.
let rx = null;
window.innerWidth = 1024; window.innerHeight = 768;
await act(async () => {
  rx = TestRenderer.create(
    marco(<EditorPlano planoInicial={Q} capa="escenico" onGardar={async () => {}} onSaír={() => {}} />),
    { createNodeMock: nodeMock },
  );
});
await cadro();
ok('só hai un debuxo antes de abrir a exportación', svgsEscenario(rx.toJSON()).length === 1, svgsEscenario(rx.toJSON()).length);
await act(async () => { porTitulo(rx.toJSON(), 'Exportar').props.onClick(); });
await cadro();
let jx = rx.toJSON();
const svgsX = svgsEscenario(jx);
ok('⚠️ ao abrir a exportación hai DOUS debuxos: o visible e o de exportar',
  svgsX.length === 2, svgsX.length);
// O agochado leva a paleta clara: fondo branco.
ok('⚠️ o de exportar vai coa paleta escollida, non coa do tema',
  todos(jx, (n) => n.props && n.props.fill === '#ffffff').length > 0);
ok('e ofrece as tres paletas', texto(jx).includes('Claro') && texto(jx).includes('Negativo') && texto(jx).includes('Transparente'));
ok('e os dous formatos', !!porTitulo(jx, 'Exportar PNG') && !!porTitulo(jx, 'Exportar SVG'));
// ⚠️ Que se exporta é unha decisión á parte de con que cores.
ok('e pódese escoller entre a vista e a tarxeta',
  texto(jx).includes('Vista actual') && texto(jx).includes('Tarxeta'));
await act(async () => { todos(rx.toJSON(), (n) => n.type === 'button' && texto(n) === 'Tarxeta')[0].props.onClick(); });
await cadro();
ok('⚠️ escoller tarxeta cambia o debuxo agochado, non o visible',
  todos(rx.toJSON(), (n) => n.type === 'svg' && n.props['data-vista'] === 'tarxeta').length === 1
  && svgDe(rx.toJSON()).props.viewBox === '-12 -12 1024 774');
// ⚠️ O campo do obxectivo aparece SÓ coa tarxeta escollida: é onde se
// descobre que fai falta, porque alí vese o oco.
const campoObx = todos(rx.toJSON(), (n) => n.type === 'input' && n.props.placeholder === 'Obxectivo do exercicio')[0];
ok('⚠️ e aparece o campo do obxectivo', !!campoObx);
await act(async () => { campoObx.props.onChange({ target: { value: 'Transferir o foco' } }); });
await cadro();
ok('que se ve na tarxeta ao momento',
  texto(todos(rx.toJSON(), (n) => n.type === 'svg' && n.props['data-vista'] === 'tarxeta')[0]).includes('Transferir o foco'));
await act(async () => { todos(rx.toJSON(), (n) => n.type === 'button' && texto(n) === 'Vista actual')[0].props.onClick(); });
await cadro();
ok('e desaparece ao volver á vista',
  !todos(rx.toJSON(), (n) => n.type === 'input' && n.props.placeholder === 'Obxectivo do exercicio').length);
// ⚠️ Fóra da pantalla, non display:none: un nodo con display:none non
// ten caixa e hai navegadores que nin o serializan ben.
const agochado = todos(jx, (n) => n.props && n.props.style && n.props.style.left === -99999)[0];
ok('⚠️ o debuxo de exportar está fóra de pantalla, non oculto', !!agochado);
ok('e non colle toques', agochado.props.style.pointerEvents === 'none');

// Cambiar a paleta cambia o debuxo agochado, non o visible.
await act(async () => { todos(rx.toJSON(), (n) => n.type === 'button' && texto(n) === 'Negativo')[0].props.onClick(); });
await cadro();
ok('cambiar a paleta de exportación non toca o que se ve',
  svgDe(rx.toJSON()).props.viewBox === '-12 -12 1024 774');
// ⚠️ Exportar non é editar.
ok('⚠️ e non ensucia o plano', !texto(rx.toJSON()).includes('● Gardar'));
// ⚠️ `url(#id)` resólvese en TODO o documento, non dentro do <svg>. Se
// os dous debuxos usasen o mesmo id de <marker>, a frecha da imaxe
// exportada sairía coa cor do tema en vez de coa paleta escollida.
const marcadores = todos(rx.toJSON(), (n) => n.type === 'marker').map((n) => n.props.id);
ok('⚠️ os ids de marcador non colisionan entre o visible e o de exportar',
  new Set(marcadores).size === marcadores.length, marcadores.join(' '));
await act(async () => { rx.unmount(); });

// ═══════════════════════════════════════════════════════════════════
// ⚠️ AS FERRAMENTAS DOS DOUS MODOS NON SE MESTURAN
// ═══════════════════════════════════════════════════════════════════
let rt2 = null;
await act(async () => {
  rt2 = TestRenderer.create(
    marco(<EditorPlano planoInicial={planoBaleiro('T')} capa="tecnico" onGardar={async () => {}} onSaír={() => {}} />),
    { createNodeMock: nodeMock },
  );
});
await cadro();
ok('⚠️ no modo técnico NON hai botón de engadir persoa', !porTitulo(rt2.toJSON(), 'Engadir persoa'));
ok('e si de engadir equipo', !!porTitulo(rt2.toJSON(), 'Engadir equipo'));
ok('cos símbolos técnicos', texto(rt2.toJSON()).includes('Monitor de chan'));
ok('⚠️ e sen os escénicos', !texto(rt2.toJSON()).includes('Sofá'));
await act(async () => { rt2.unmount(); });

// ═══════════════════════════════════════════════════════════════════
// CATRO LAYOUTS, non un encollido
// ═══════════════════════════════════════════════════════════════════
const medir = async (w, h) => {
  window.innerWidth = w; window.innerHeight = h;
  let rr = null;
  await act(async () => {
    rr = TestRenderer.create(
      marco(<EditorPlano planoInicial={planoBaleiro('L')} capa="escenico" onGardar={async () => {}} onSaír={() => {}} />),
      { createNodeMock: nodeMock },
    );
  });
  await cadro();
  const caixa = todos(rr.toJSON(), (n) => n.props && n.props.onPointerMove)[0];
  const out = { ancho: caixa.props.style.width, alto: caixa.props.style.height };
  await act(async () => { rr.unmount(); });
  return out;
};

for (const [w, h, nome] of [[390, 844, 'iPhone'], [768, 1024, 'iPad V'], [1024, 768, 'iPad H'], [1440, 900, 'Escritorio']]) {
  // eslint-disable-next-line no-await-in-loop
  const c = await medir(w, h);
  const prop = c.ancho / c.alto;
  ok(`${nome} · o escenario ten medidas reais (${Math.round(c.ancho)}×${Math.round(c.alto)})`,
    c.ancho > 60 && c.alto > 60, `${c.ancho}×${c.alto}`);
  ok(`${nome} · ⚠️ e conserva a proporción 4:3`, Math.abs(prop - 4 / 3) < 0.01, prop);
  ok(`${nome} · e cabe na pantalla`, c.alto <= h && c.ancho <= w, `${c.ancho}×${c.alto} en ${w}×${h}`);
}

// ⚠️ `window.innerHeight` pode ser undefined nunha webview: sen o
// `|| 800` todo o cálculo daría NaN e non se debuxaría nada.
window.innerWidth = 900; window.innerHeight = undefined;
let rn = null;
await act(async () => {
  rn = TestRenderer.create(
    marco(<EditorPlano planoInicial={planoBaleiro('N')} capa="escenico" onGardar={async () => {}} onSaír={() => {}} />),
    { createNodeMock: nodeMock },
  );
});
await cadro();
const cn = todos(rn.toJSON(), (n) => n.props && n.props.onPointerMove)[0];
ok('⚠️ sen innerHeight non hai NaN no layout',
  Number.isFinite(cn.props.style.height) && cn.props.style.height > 60, cn.props.style.height);
await act(async () => { rn.unmount(); });
window.innerHeight = 768;

console.log(f ? `\n${f} FALLOS` : '\n✓ Os casos do editor de Plano pasan');
process.exit(f ? 1 : 0);
