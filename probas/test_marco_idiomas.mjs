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
// PROBAS · o texto que se ve en todas as pantallas
// ═══════════════════════════════════════════════════════════════════
// ⚠️ ESTAS CADEAS NON SON DUNHA ÁREA: SON O MARCO.
//
// A cabeceira, o menú, a pantalla de carga e os avisos da mesa de son
// vense desde calquera sitio da app. Estaban escritas a fío mentres o
// medidor de I02 dicía que Sonido e Grupos xa estaban «feitos», porque
// o medidor conta claves en `textos.js` e non sabe cales se usan.
//
// E dúas estaban directamente EN CASTELÁN dentro do galego:
// «Sin membros.» e «Nombre...», na pantalla de Grupos.
// ═══════════════════════════════════════════════════════════════════

import { TEXTOS } from '../src/textos.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';


let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };

const le = (r) => readFileSync(fileURLToPath(new URL(`../src/${r}`, import.meta.url)), 'utf8');
// Só código: os comentarios citan o que había e darían falsos positivos.
const codigo = (t) => t.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

// ── 1 · As claves existen nos seis ──────────────────────────────────
const CLAVES = [
  'comun.idioma', 'comun.mais', 'comun.temporizador', 'comun.temaClaro', 'comun.temaEscuro',
  'comun.pecharSesion', 'grupos.crear', 'grupos.primeiro', 'grupos.nome', 'grupos.membro',
  'grupos.membros', 'grupos.senMembros', 'grupos.activo', 'grupos.sesionsMes',
  'grupos.catsFavoritas', 'grupos.activaParaVer', 'son.preparar', 'son.senWebAudio',
  'son.fadeTodo', 'son.stopTodo', 'son.modoFuncion', 'son.nonBloquees', 'son.pantallaApagase',
];
const faltan = [];
CLAVES.forEach((k) => Object.keys(TEXTOS).forEach((l) => { if (!TEXTOS[l][k]) faltan.push(`${k}/${l}`); }));
ok(`as ${CLAVES.length} claves existen nos seis idiomas`, faltan.length === 0, faltan.slice(0, 6).join(' '));

// ⚠️ E que digan algo distinto: unha copia do galego pasaría o caso de
// arriba sen ter traducido nada.
const copiadas = CLAVES.filter((k) => TEXTOS.en[k] === TEXTOS.gl[k]
  && !['son.fadeTodo', 'son.stopTodo', 'grupos.activo'].includes(k));
ok('e ningunha quedou copiada do galego en inglés', copiadas.length === 0, copiadas.join(' '));

// ── 2 · Xa non están a fío ──────────────────────────────────────────
const grupos = codigo(le('tabs/TabGrupos.jsx'));
const son = codigo(le('sonido/Sonido.jsx'));
const app = codigo(le('ImproApp.jsx'));

// ⚠️ O caso que importa: castelán dentro dunha pantalla galega.
ok('⚠️ «Sin membros.» xa non está a fío', !grupos.includes('Sin membros'), 'segue aí');
ok('⚠️ nin «Nombre...» no campo de membro', !/placeholder="Nombre/.test(grupos), 'segue aí');

[['Crear grupo', grupos], ['Categorías favoritas', grupos],
  ['FADE TODO', son], ['STOP TODO', son], ['Modo función', son],
  ['Temporizador', app], ['Cargando', app]].forEach(([txt, fonte]) => {
  ok(`«${txt}» xa non se escribe a fío`, !new RegExp(`>\\s*${txt}|"${txt}`).test(fonte), 'segue aí');
});

// ── 3 · O aviso da mesa, que é o que máis importa ───────────────────
// ⚠️ Este texto sostén a decisión de P01: en iOS o audio non sobrevive
// nin ao segundo plano nin ao bloqueo de pantalla. Se sae nun idioma
// que quen está na mesa non le, non serve absolutamente para nada.
ok('⚠️ o aviso de non bloquear a pantalla vai nos seis',
  Object.keys(TEXTOS).every((l) => TEXTOS[l]['son.nonBloquees']?.length > 15),
  Object.keys(TEXTOS).filter((l) => !TEXTOS[l]['son.nonBloquees']).join(' '));
ok('  e non é o mesmo texto en galego e en italiano',
  TEXTOS.gl['son.nonBloquees'] !== TEXTOS.it['son.nonBloquees']);

console.log(f ? `\n${f} FALLOS` : '\n✓ O texto do marco pasa');
process.exit(f ? 1 : 0);
