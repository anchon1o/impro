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
// PROBAS · emojis de categoría
// ═══════════════════════════════════════════════════════════════════
// ⚠️ HABÍA DÚAS TÁBOAS E XA NON DICÍAN O MESMO.
//
// `CAT_ICONS` en `core.jsx` e `CAT_ICONS_FALLBACK` en `estimulos.js`
// eran dous obxectos escritos por separado coas mesmas claves. Xa
// discordaban —OBJETO era `📦` nun e `✦` no outro—, así que a mesma
// categoría saía cun emoji ou con outro segundo a pantalla. Non daba
// erro nin se notaba, porque case ninguén ten as dúas pantallas á vista
// á vez.
//
// Agora hai unha soa e `core.jsx` reexpórtaa. Isto esixe que siga
// habendo unha soa.
// ═══════════════════════════════════════════════════════════════════

import { CAT_ICONS, FALLBACK_ESTIMULOS } from '../src/core.jsx';
import { CAT_ICONS_FALLBACK } from '../src/estimulos.js';


let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };

// ⚠️ O MESMO obxecto, non un igual. Comparar o contido deixaría pasar
// que alguén volva escribir a táboa dúas veces mentres coincidan: o
// erro reaparecería no primeiro cambio que se faga nun só sitio.
ok('⚠️ as dúas exportacións son o MESMO obxecto', CAT_ICONS === CAT_ICONS_FALLBACK);

// Os que pediu o autor, escritos a man aquí.
const ESPERADOS = {
  'PROFESIÓN': '💼', 'OBJETO': '🎱', 'LUGAR': '📍', 'EMOCIÓN': '❤️', 'ACCIÓN': '🏃',
  'NOMBRE': '🪪', 'SUPERPODER': '🦸', 'ESTILO': '📺', 'DUDA': '❓', 'CONFESIÓN': '🤭',
  'SECRETO': '🤫', 'TÍTULO': '🎬', 'PRIMERA FRASE': '🗣️',
  'FRASE': '💬', 'RELACIÓN': '👥', 'OBJETIVO': '🎯', 'ÉPOCA': '⏳', 'WIKIPEDIA': '📚',
};
const malos = Object.entries(ESPERADOS).filter(([k, v]) => CAT_ICONS[k] !== v);
ok('cada categoría ten o emoji acordado', malos.length === 0,
  malos.map(([k, v]) => `${k}: ${CAT_ICONS[k]} ≠ ${v}`).join(' '));

ok('e non sobra ningunha clave',
  Object.keys(CAT_ICONS).length === Object.keys(ESPERADOS).length,
  Object.keys(CAT_ICONS).filter((k) => !ESPERADOS[k]).join(' '));

// ⚠️ Ningunha categoría pode quedar sen emoji: pintaríase o rombo de
// reserva `◆`, que non di nada e parece un fallo de fonte.
const senEmoji = Object.keys(FALLBACK_ESTIMULOS).filter((c) => !CAT_ICONS[c]);
ok('⚠️ toda categoría de estímulos ten emoji', senEmoji.length === 0, senEmoji.join(' '));

// ⚠️ E WIKIPEDIA tamén, que non é unha categoría de estímulos senón
// unha fonte, e estaba escrita a fío dentro de `TabGenerar`.
ok('⚠️ e WIKIPEDIA tamén, que antes ía escrita no compoñente',
  CAT_ICONS.WIKIPEDIA === '📚', CAT_ICONS.WIKIPEDIA);

const { readFileSync } = await import('node:fs');
const { fileURLToPath } = await import('node:url');
const xerar = readFileSync(fileURLToPath(new URL('../src/tabs/TabGenerar.jsx', import.meta.url)), 'utf8');
ok('  e xa non está a fío no compoñente', !/cat===WIKI\?"📚"/.test(xerar));

// Repetidos: dous emojis iguais en dúas categorías fan a botonera
// ilexible dun golpe de vista, que é para o que están.
const vals = Object.values(CAT_ICONS);
const repes = vals.filter((v, i) => vals.indexOf(v) !== i);
ok('ningún emoji se repite entre categorías', repes.length === 0, repes.join(' '));

console.log(f ? `\n${f} FALLOS` : '\n✓ Os emojis de categoría pasan');
process.exit(f ? 1 : 0);
