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
// PROBAS · idiomas
// ═══════════════════════════════════════════════════════════════════
// ⚠️ O galego e o castelán PARÉCENSE DEMASIADO, e ese é o problema.
//
// Unha cadea castelá metida na táboa galega non peta, non desencadra
// ningún erro e lese perfectamente. Só se nota cando alguén a le con
// atención, e ninguén le con atención unha etiqueta de botón que leva
// meses aí. Por iso hai que detectala a máquina.
//
// O método: palabras que só existen nun dos dous. «unha» non existe en
// castelán; «una» non existe en galego. Con corenta desas chega para
// pillar a inmensa maioría das mesturas, sen falsos positivos.
//
// ⚠️ E as excepcións van declaradas: hai cadeas que levan de verdade
// unha palabra do outro idioma (nomes propios, citas).
// ═══════════════════════════════════════════════════════════════════

import { UI_STRINGS } from '../src/core.jsx';
import { TEXTOS } from '../src/textos.js';
import { DESCS, AREAS } from '../src/Inicio.jsx';

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';


const RAIZ = fileURLToPath(new URL('../src', import.meta.url));
const fich = (dir, out = []) => {
  for (const n of readdirSync(dir)) {
    const q = join(dir, n);
    if (statSync(q).isDirectory()) fich(q, out);
    else if (/\.(js|jsx)$/.test(n)) out.push(q);
  }
  return out;
};

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };

// Palabras que só existen en CASTELÁN. Se aparecen nunha cadea galega,
// é que se coló.
const SO_CASTELAN = [
  'una', 'unas', 'uno', 'los', 'las', 'muy', 'también', 'hacia', 'hasta',
  'nuevo', 'nueva', 'nuevos', 'nuevas', 'ahora', 'siempre', 'año', 'años',
  'ejemplo', 'mejor', 'juego', 'juegos', 'trabajo', 'ellos', 'ellas',
  'hay', 'tiene', 'tienen', 'puede', 'pueden', 'hacer', 'haciendo',
  'dónde', 'cómo', 'allí', 'sólo', 'después', 'guardar', 'cerrar',
  'añadir', 'elegir', 'archivo', 'pulsa', 'del', 'al', 'ninguno',
];

// Palabras que só existen en GALEGO.
const SO_GALEGO = [
  'unha', 'unhas', 'ao', 'aos', 'máis', 'moi', 'tamén', 'agora', 'sempre',
  'xa', 'nin', 'coa', 'cos', 'dun', 'dunha', 'non', 'amosar', 'amosa',
  'ficheiro', 'aparello', 'engadir', 'escoller', 'atopar', 'pechar',
  'gardar', 'preme', 'onde', 'cando', 'pódese', 'só', 'ata', 'despois',
  'quen', 'porén', 'aínda', 'sen', 'até', 'ningunha',
];

// ⚠️ ESTAS QUITÁRONSE DA LISTA, e o motivo importa máis cás que quedan.
//
// A primeira versión marcaba tres cadeas que estaban perfectas:
//
//   «Aún no tienes ningún plano»   ← `ningún` TAMÉN é castelán
//   «Quitar este momento»          ← `este` TAMÉN é galego
//   «Usuarios, estímulos…»         ← `usuarios` TAMÉN é galego
//
// Un detector que marca o correcto acábase ignorando, e entón deixa de
// detectar tamén o incorrecto. Fóra van todas as que existen nos dous:
// os demostrativos (este, esta, ese, esa…), `ningún`, `algún`,
// `usuario`, `aquí`, `buscar`, `mostrar`, `dispositivo`, `antes de`,
// `pantalla completa`. Ante a dúbida, non se marca.

// Palabras que só existen en CATALÁN. Comparte moito co castelán e co
// galego, así que a lista é curta a propósito: só as que non poden
// aparecer en ningún dos outros dous.
const SO_CATALAN = [
  'amb', 'aquest', 'aquesta', 'però', 'també', 'què', 'això', 'seva',
  'teva', 'meva', 'nom√©s', 'només', 'cap a', 'fer', 'desa', 'tanca',
  'esborra', 'tria', 'afegeix',
];

// Sinais ibéricos que non deberían aparecer nunha cadea inglesa.
const NON_INGLES = ['ción', 'ñ', 'unha', 'máis', 'ao ', 'está', 'qué'];

// ⚠️ Excepcións declaradas cunha razón. Se alguén engade unha, ten que
// escribir por que.
const PERMITIDO = {
  'gl:comun.cancelar': 'idéntica nos dous idiomas',
  'es:comun.cancelar': 'idéntica nos dous idiomas',
  'gl:comun.reintentar': 'idéntica nos dous idiomas',
  'es:comun.reintentar': 'idéntica nos dous idiomas',
  // ⚠️ "Formación Específica en Improvisación Teatral" é o nome REAL
  // dunha organización (o F!T da USC, xa citado en Universo Impro): non
  // se traduce, coma "ImproApp" ou "aescoladeimpro" no mesmo tema. O
  // detector marca "ción" como sinal de castelán colado no inglés, e
  // aquí é correcto que apareza.
  'en:axustes.tema.preset.fit': 'nome propio dunha organización, non se traduce',
};

const pal = (txt) => String(txt).toLowerCase()
  .replace(/[.,;:!?¿¡«»""'()–—]/g, ' ')
  .split(/\s+/).filter(Boolean);

const contén = (txt, lista) => {
  const ps = pal(txt);
  const t = String(txt).toLowerCase();
  return lista.filter((w) => (w.includes(' ') ? t.includes(w) : ps.includes(w)));
};

function revisar(nome, taboa) {
  const mesturas = [];
  const idiomas = Object.keys(taboa);
  idiomas.forEach((i) => {
    Object.entries(taboa[i] || {}).forEach(([k, v]) => {
      if (typeof v !== 'string' || PERMITIDO[`${i}:${k}`]) return;
      if (i === 'gl') {
        const m = contén(v, SO_CASTELAN);
        if (m.length) mesturas.push(`${nome}.gl.${k} → castelán: ${m.join(',')}`);
      }
      if (i === 'es') {
        const m = contén(v, SO_GALEGO);
        if (m.length) mesturas.push(`${nome}.es.${k} → galego: ${m.join(',')}`);
      }
      if (i === 'ca') {
        // ⚠️ Só se comproba o revés: que non se coase galego. Buscar
        // castelán no catalán daría falsos positivos a esgalla, porque
        // comparten centos de palabras.
        const m = contén(v, ['unha', 'ao', 'aos', 'máis', 'moi', 'xa', 'nin', 'non', 'ficheiro', 'aparello', 'gardar', 'pechar', 'engadir', 'escoller']);
        if (m.length) mesturas.push(`${nome}.ca.${k} → galego: ${m.join(',')}`);
      }
      if (i === 'en') {
        const m = NON_INGLES.filter((w) => String(v).toLowerCase().includes(w));
        if (m.length) mesturas.push(`${nome}.en.${k} → ibérico: ${m.join(',')}`);
      }
    });
  });
  return mesturas;
}

const t1 = revisar('UI_STRINGS', UI_STRINGS);
ok('⚠️ ningunha mestura en UI_STRINGS', t1.length === 0, t1.slice(0, 12).join(' | '));

const t2 = revisar('TEXTOS', TEXTOS);
ok('⚠️ ningunha mestura en textos.js', t2.length === 0, t2.slice(0, 12).join(' | '));

const t3 = revisar('DESCS', DESCS);
ok('⚠️ ningunha mestura nas descricións das áreas', t3.length === 0, t3.slice(0, 12).join(' | '));

ok('as excepcións teñen razón escrita',
  Object.values(PERMITIDO).every((r) => r.length > 10));

// ── Cobertura ─────────────────────────────────────────────────────
// ⚠️ Un idioma marcado como completo que non o está é peor que un
// marcado como incompleto: quen o escolle non entende por que a metade
// da app segue noutra lingua.
const { LANGS } = await import('../src/core.jsx');
const completos = LANGS.filter((l) => l.uiCompleta).map((l) => l.id);
const clavesGl = Object.keys(TEXTOS.gl);
const faltas = [];
completos.forEach((i) => {
  if (!TEXTOS[i]) { faltas.push(`${i}: sen táboa`); return; }
  const n = clavesGl.filter((k) => !TEXTOS[i][k]).length;
  if (n) faltas.push(`${i}: faltan ${n}`);
  AREAS.forEach((a) => {
    if (!UI_STRINGS[i] || !UI_STRINGS[i][a.id]) faltas.push(`${i}: área ${a.id}`);
    if (!DESCS[i] || !DESCS[i][a.id]) faltas.push(`${i}: desc ${a.id}`);
  });
});
ok(`⚠️ os idiomas marcados como completos (${completos.join(', ')}) éno de verdade`,
  faltas.length === 0, faltas.slice(0, 8).join(' | '));

// ⚠️ E que as cadeas CHEGUEN de verdade a `t()`. Non abonda con que
// estean en `textos.js`: hai un paso de fusión no medio, e cando se
// engadiron o portugués e o italiano quedou nunha lista de tres escrita
// a man. As cadeas estaban, `t()` non as vía, e non avisaba nada porque
// cae a castelán en silencio.
const { t: trad } = await import('../src/core.jsx');
const nonChegan = [];
LANGS.filter((l) => l.uiCompleta).forEach((l) => {
  clavesGl.slice(0, 40).forEach((k) => {
    if (TEXTOS[l.id][k] && trad(l.id, k) !== TEXTOS[l.id][k]) nonChegan.push(`${l.id}:${k}`);
  });
});
ok('⚠️ e as cadeas de cada idioma chegan a t() de verdade',
  nonChegan.length === 0, nonChegan.slice(0, 6).join(' '));

// ⚠️ E que ningunha CLAVE quede á vista. `t()` remata en `|| key`, así
// que unha clave mal escrita non peta: píntase `sesions.escaletas` en
// minúscula no medio da pantalla. Búscanse nos ficheiros os `t(lang,
// "...")` e compróbase que a clave exista de verdade.
const usadas = [];
fich(RAIZ).forEach((q) => {
  const txt = readFileSync(q, 'utf8');
  [...txt.matchAll(/\bt\(\s*lang\s*,\s*['"]([\w.]+)['"]/g)].forEach((m) => usadas.push({
    k: m[1], ruta: q.replace(`${RAIZ}/`, ''),
  }));
  [...txt.matchAll(/\btt\(\s*['"]([\w.]+)['"]/g)].forEach((m) => usadas.push({
    k: m[1], ruta: q.replace(`${RAIZ}/`, ''),
  }));
});
const inventadas = usadas.filter((u) => !UI_STRINGS.gl[u.k]);
ok(`⚠️ as ${usadas.length} claves usadas no código existen todas`,
  inventadas.length === 0, [...new Set(inventadas.map((u) => `${u.ruta}:${u.k}`))].slice(0, 8).join(' '));

// Informe de cobertura de todos, completos ou non.
console.log(`   Cobertura · ${LANGS.map((l) => {
  const n = TEXTOS[l.id] ? clavesGl.filter((k) => TEXTOS[l.id][k]).length : 0;
  return `${l.id} ${Math.round((n / clavesGl.length) * 100)}%`;
}).join(' · ')}`);

// ═══════════════════════════════════════════════════════════════════
// ONDE ESTÁ A MESTURA DE VERDADE
// ═══════════════════════════════════════════════════════════════════
// ⚠️ Nas táboas non hai mestura, pero a app SI se ve mesturada. O
// motivo é que aínda quedan ~35 ficheiros coas cadeas a fío, e boa
// parte delas escribíronse en castelán cando a interface era castelá.
// Como a interface é galega, o que se ve é unha mestura.
//
// Isto NON é un fallo novo: é o pendente de I02, medido. Pero ponse un
// tope que só pode BAIXAR: así ningún ficheiro novo pode engadir máis
// castelán a fío mentres se vai traducindo o vello.
// Só cadeas entre comiñas ou texto de JSX; nin claves, nin css, nin
// comentarios.
const SO_ES_FORTE = ['una', 'los', 'las', 'muy', 'también', 'nuevo', 'nueva',
  'ahora', 'siempre', 'ejemplo', 'mejor', 'juego', 'ellos', 'hay', 'tiene',
  'puede', 'hacer', 'dónde', 'cómo', 'sólo', 'después', 'guardar', 'cerrar',
  'añadir', 'elegir', 'archivo', 'pulsa', 'generador', 'nueva', 'aleatorio'];

const porFicheiro = [];
fich(RAIZ).forEach((q) => {
  const ruta = q.replace(`${RAIZ}/`, '');
  // ⚠️ Estes SON as táboas de idiomas: o castelán que hai neles é o
  // castelán, non unha mestura. Contalos era medir mal.
  // ⚠️ E o cartafol , que agora ten un ficheiro por idioma: o
  // de castelán é castelán enteiro por definición, non unha mestura.
  if (ruta.startsWith('textos/')) return;
  if (['textos.js', 'datos.js', 'estimulos.js', 'Inicio.jsx', 'core.jsx'].includes(ruta)) return;
  const liñas = readFileSync(q, 'utf8').split('\n')
    .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l));
  let n = 0;
  liñas.forEach((l) => {
    // Texto visible: entre comiñas simples/dobres ou entre > e <.
    const trozos = [...l.matchAll(/'([^']{4,})'|"([^"]{4,})"|>([^<>{}]{4,})</g)]
      .map((m) => m[1] || m[2] || m[3]).filter(Boolean);
    trozos.forEach((tx) => {
      // ⚠️ Fóra o que non é texto visible: as claves de tradución
      // (`comun.aleatorio`) e os identificadores dunha soa palabra
      // (`"nuevo"` como valor de estado). Contalos daba cinco falsos
      // positivos e facía o medidor inútil.
      if (/^[a-z]+\.[a-zA-Z.]+$/.test(tx)) return;
      if (!/\s/.test(tx)) return;
      const ps = tx.toLowerCase().replace(/[.,;:!?¿¡«»()]/g, ' ').split(/\s+/);
      if (SO_ES_FORTE.some((w) => ps.includes(w))) n += 1;
    });
  });
  if (n > 0) porFicheiro.push({ ruta, n });
});

porFicheiro.sort((a, b) => b.n - a.n);
const totalES = porFicheiro.reduce((s2, x) => s2 + x.n, 0);

// ⚠️ TOPE QUE SÓ PODE BAIXAR. Se sobe, é que alguén escribiu castelán
// novo a fío nun ficheiro; se baixa, hai que baixar tamén este número,
// e iso deixa constancia do avance.
const TOPE_CASTELAN = 2;
ok(`⚠️ o castelán a fío non medra (${totalES} de tope ${TOPE_CASTELAN})`,
  totalES <= TOPE_CASTELAN, totalES);

console.log(`   I02 · pendente por ficheiro: ${porFicheiro.slice(0, 10).map((x) => `${x.ruta} ${x.n}`).join(' · ')}`);

// ── O idioma de reserva ───────────────────────────────────────────
// ⚠️ Era o CASTELÁN, e ese era o motivo real de boa parte da mestura:
// calquera compoñente que renderice fóra do contexto de idioma —ou
// calquera clave que falte nun idioma— saía en castelán no medio dunha
// app galega, sen dar erro ningún.
const { IDIOMA_RESERVA } = await import('../src/core.jsx');
ok('⚠️ o idioma de reserva é o galego, non o castelán', IDIOMA_RESERVA === 'gl', IDIOMA_RESERVA);
ok('⚠️ sen idioma, `t()` responde en galego',
  trad(undefined, 'son.prepararMesa') === TEXTOS.gl['son.prepararMesa'],
  trad(undefined, 'son.prepararMesa'));
ok('e cun idioma inventado tamén',
  trad('zz', 'comun.gardar') === TEXTOS.gl['comun.gardar'], trad('zz', 'comun.gardar'));
ok('unha clave inexistente devolve a propia clave', trad('gl', 'non.existe') === 'non.existe');

// ── Bandeiras ─────────────────────────────────────────────────────
// ⚠️ A bandeira galega NON existe en Unicode: os emojis de bandeira só
// cobren países con código ISO propio. Se se usasen emojis, o galego
// —que é o idioma principal desta app— sería o único da lista sen
// bandeira. Por iso se debuxan.
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Bandeira, NOMES_BANDEIRA } from '../src/bandeiras.jsx';

const nodos = (n, out = []) => {
  if (!n || typeof n !== 'object') return out;
  if (Array.isArray(n)) { n.forEach((x) => nodos(x, out)); return out; }
  out.push(n);
  if (n.children) nodos(n.children, out);
  return out;
};

ok('⚠️ hai bandeira debuxada para os cinco idiomas',
  LANGS.every((l) => NOMES_BANDEIRA.includes(l.id)),
  LANGS.filter((l) => !NOMES_BANDEIRA.includes(l.id)).map((l) => l.id).join(' '));

for (const l of LANGS) {
  let rb = null;
  // eslint-disable-next-line no-await-in-loop
  await act(async () => { rb = TestRenderer.create(React.createElement(Bandeira, { id: l.id })); });
  const ns = nodos(rb.toJSON());
  // ⚠️ Non vale contar só `fill`: a Union Jack debúxase con TRAZOS, non
  // con recheos, e daba un só nodo pintado. O que importa é que teña
  // cor, non con que atributo se pinta.
  const pintados = ns.filter((n) => n.props
    && ((n.props.fill && n.props.fill !== 'none') || (n.props.stroke && n.props.stroke !== 'none')));
  ok(`a bandeira de «${l.id}» ten cores`, pintados.length >= 3, pintados.length);
  // eslint-disable-next-line no-await-in-loop
  await act(async () => { rb.unmount(); });
}

// ⚠️ Un id sen debuxo non pode devolver un oco: quedaría unha fila da
// lista desaliñada e ninguén relacionaría iso cun idioma novo sen
// bandeira. Cae ao código de dúas letras, que segue dicindo cal é.
let rbx = null;
await act(async () => { rbx = TestRenderer.create(React.createElement(Bandeira, { id: 'zz' })); });
const txtB = nodos(rbx.toJSON()).map((n) => (typeof n.children === 'object' && n.children ? n.children.join('') : '')).join('');
ok('⚠️ un idioma sen bandeira cae ao código, non a un oco', txtB.includes('ZZ'), txtB);
await act(async () => { rbx.unmount(); });

console.log(f ? `\n${f} FALLOS` : '\n✓ Todos os casos de idiomas pasan');
process.exit(f ? 1 : 0);
