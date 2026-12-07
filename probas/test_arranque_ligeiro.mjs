// ═══════════════════════════════════════════════════════════════════
// PROBAS · anacos pesados fóra do arranque
// ═══════════════════════════════════════════════════════════════════
// ⚠️ ISTO NON SE VE MONTANDO COMPOÑENTES: VESE NO CÓDIGO FONTE.
//
// `lazy()` é un contrato co empaquetador, non un comportamento que se
// poida observar renderizando en Node — aquí non hai bundler a
// funcionar. O que se pode probar é que a IMPORTACIÓN estea escrita
// como `lazy(() => import(...))` e non como `import {...} from '...'`
// no cume do ficheiro, que é o que fai que algo vaia sempre no primeiro
// anaco aínda que case ninguén o abra.
// ═══════════════════════════════════════════════════════════════════

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };

const le = (r) => readFileSync(fileURLToPath(new URL(`../src/${r}`, import.meta.url)), 'utf8');
const app = le('ImproApp.jsx');

// ⚠️ ModoShow e PantallaPublica só se abren cando hai función ou
// proxección: quen entra a mirar unha dinámica no autobús non as
// necesita nunca, e antes baixaban igual (24 kB + 8 kB no anaco fixo).
// ⚠️ AS OITO PESTANAS RESTANTES. Ían con import estático mentres
// TabAdmin, TabPlano, TabSonido, TabManual e TabEstatisticas xa eran
// lazy(): a mesma clase de bug do turno anterior —ModoShow e
// PantallaPublica—, pero en oito ficheiros e 140 kB en vez de dous.
// `Inicio` queda FÓRA desta lista a propósito: é a pantalla de
// arranque, ten que estar sempre dispoñible.
['ModoShow', 'PantallaPublica', 'TabEstatisticas', 'TabManual', 'TabSonido', 'TabAdmin', 'TabPlano',
  'TabGenerar', 'TabSesiones', 'TabGuia', 'TabGrupos', 'TabQR', 'TabAjustes', 'TabUniverso', 'TabAxenda'].forEach((nome) => {
  ok(`⚠️ ${nome} está en lazy()`,
    new RegExp(`const ${nome}\\s*=\\s*lazy\\(`).test(app), 'non atopado en lazy()');
  ok(`  e non hai un import estático de ${nome} por riba`,
    !new RegExp(`^import\\s*\\{[^}]*\\b${nome}\\b`, 'm').test(app.split(`const ${nome} = lazy`)[0]),
    'atopado un import estático');
});

// ⚠️ Un `lazy()` sen `<Suspense>` arredor non peta ao escribilo: peta
// en produción, a primeira vez que alguén abra esa pantalla, coa
// pantalla en branco mentres non chega o anaco. `modoShow&&<ModoShow`
// solto sen envolver é exactamente ese erro.
ok('⚠️ ModoShow móntase dentro de Suspense',
  /modoShow&&<Suspense[\s\S]*?<ModoShow/.test(app), 'ModoShow sen Suspense arredor');
ok('⚠️ PantallaPublica móntase dentro de Suspense',
  /pubOpen&&<Suspense[\s\S]*?<PantallaPublica/.test(app), 'PantallaPublica sen Suspense arredor');

// E que cada Suspense estea pechado, non aberto para sempre: un
// `<Suspense>` sen `</Suspense>` rompe todo o que veña despois no JSX,
// e é un erro fácil de cometer envolvendo á présa.
const abertos = (app.match(/<Suspense/g) || []).length;
const pechados = (app.match(/<\/Suspense>/g) || []).length;
ok('cada Suspense aberto ten o seu peche', abertos === pechados, `${abertos} abertos, ${pechados} pechados`);

// ── O manual, que é o mesmo problema con datos en vez de código ────
// ⚠️ MANUAL_SECCIONES eran 12 kB de prosa dentro de `datos.js`, e
// `datos.js` impórtano `ModoShow` e `TabGenerar` — cárgase no arranque
// aínda que ninguén abra o Manual.
const datos = le('datos.js');
ok('⚠️ MANUAL_SECCIONES xa non está en datos.js',
  !/export const MANUAL_SECCIONES/.test(datos), 'segue en datos.js');

const manual = le('manual.js');
ok('e vive no seu propio ficheiro', /export const MANUAL_SECCIONES\s*=/.test(manual));

const tabManual = le('tabs/TabManual.jsx');
ok('  que é de onde o le TabManual, que xa é lazy',
  /from ['"]\.\.\/manual\.js['"]/.test(tabManual), 'TabManual non importa de manual.js');

// ⚠️ E que ninguén máis o importe directamente: se `ModoShow` —que NON
// é lazy respecto de si mesmo, é o que se carga baixo demanda— seguise
// tirando de `manual.js`, o aforro sería falso.
['ModoShow.jsx', 'core.jsx', 'Inicio.jsx'].forEach((f2) => {
  ok(`  e ${f2} non importa manual.js`, !/from ['"]\.?\.?\/?manual\.js['"]/.test(le(f2)));
});

// ⚠️ E AO REVÉS: `Inicio` TEN que seguir eager. É a primeira pantalla
// que ve calquera, e facela lazy engadiría un salto de rede xusto onde
// máis se nota —antes de que apareza nada—. O aforro está en todo o
// que vén DESPOIS de premer un botón, non na propia portada.
ok('⚠️ Inicio segue con import estático, non lazy',
  /^import\s*\{[^}]*\bInicio\b/m.test(app) && !/const Inicio\s*=\s*lazy\(/.test(app));

console.log(f ? `\n${f} FALLOS` : '\n✓ Os anacos pesados están fóra do arranque');
process.exit(f ? 1 : 0);
