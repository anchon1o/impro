// ═══════════════════════════════════════════════════════════════════
// PROBAS · carga de idiomas baixo demanda
// ═══════════════════════════════════════════════════════════════════
// ⚠️ ESTE FICHEIRO NON PODE CARGAR OS IDIOMAS AO PRINCIPIO, ao revés
// que os demais: o que se proba é precisamente que NON estean.
//
// `textos.js` eran 196 kB cos seis idiomas dentro, e ían enteiros no
// anaco de arranque. Nunha sesión úsase un: 164 kB baixábanse para non
// usarse nunca, nunha app que se abre en teatros con datos móbiles.
//
// O risco do cambio é o contrario do aforro: se `t()` deixa de atopar
// unha cadea mentres o idioma viaxa, o que se ve é o identificador cru
// no medio da pantalla. Por iso o galego vai estático, e por iso todo
// isto se proba.
// ═══════════════════════════════════════════════════════════════════

import { TEXTOS, cargarTextos, cargarTodosOsTextos, IDIOMAS_TEXTOS, bloques } from '../src/textos.js';
import { t, UI_STRINGS, activarIdioma, IDIOMA_RESERVA } from '../src/core.jsx';

let f = 0;
const ok = (tt, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + tt + (c ? '' : ' — ' + e)); if (!c) f++; };

// ── 1 · De serie só vén a reserva ───────────────────────────────────
ok('⚠️ de serie só está cargado o galego',
  Object.keys(TEXTOS).length === 1 && TEXTOS.gl, Object.keys(TEXTOS).join(' '));
ok('  e o galego é a reserva de t()', IDIOMA_RESERVA === 'gl');
ok('  os seis seguen anunciados', IDIOMAS_TEXTOS.length === 6, IDIOMAS_TEXTOS.join(' '));

// ⚠️ O caso que decide se o cambio é seguro: pedir unha cadea nun idioma
// que aínda non chegou NON pode devolver a clave crúa. Ten que caer ao
// galego, que é o que xa facía cunha clave que falta.
const senCargar = t('it', 'comun.cancelar');
ok('⚠️ pedir en italiano sen cargalo NON devolve a clave crúa',
  senCargar !== 'comun.cancelar' && senCargar === TEXTOS.gl['comun.cancelar'], senCargar);

// ── 2 · Cargar un idioma ────────────────────────────────────────────
const it = await cargarTextos('it');
ok('cárgase o italiano baixo demanda', it && Object.keys(it).length > 500, it && Object.keys(it).length);
ok('  e queda no rexistro', !!TEXTOS.it);

// ⚠️ Non abonda con que a táboa estea: `t()` le de `UI_STRINGS`, que é
// unha fusión aparte. Se se carga a táboa e non se funde, non cambia
// nada na pantalla e non hai erro ningún.
ok('⚠️ pero t() aínda non o usa ata activalo',
  t('it', 'comun.cancelar') === TEXTOS.gl['comun.cancelar'], t('it', 'comun.cancelar'));
await activarIdioma('it');
ok('⚠️ e despois de activarIdioma si', t('it', 'comun.cancelar') === TEXTOS.it['comun.cancelar']
  && t('it', 'comun.cancelar') !== TEXTOS.gl['comun.cancelar'], t('it', 'comun.cancelar'));

// As etiquetas das áreas, que non veñen de textos.js senón de
// UI_STRINGS, teñen que seguir aí despois da fusión.
ok('  e as etiquetas das áreas non se perden na fusión',
  UI_STRINGS.it.generar && UI_STRINGS.it.plano, JSON.stringify(UI_STRINGS.it.generar));

// ── 3 · Chamar de máis non custa nada ───────────────────────────────
const outra = await cargarTextos('it');
ok('cargar dúas veces devolve o mesmo obxecto', outra === TEXTOS.it);
ok('activar a reserva non fai traballo', (await activarIdioma('gl')) === true);

// ── 4 · Un idioma que non existe ────────────────────────────────────
// ⚠️ Cando engadamos o éuscaro, ata que exista o ficheiro isto é o que
// vai pasar. Ten que ser inofensivo.
ok('un idioma descoñecido devolve null e non lanza', (await cargarTextos('eu')) === null);
ok('  e activalo di que non, sen romper', (await activarIdioma('eu')) === false);
ok('  e t() nese idioma segue dando galego',
  t('eu', 'comun.cancelar') === TEXTOS.gl['comun.cancelar'], t('eu', 'comun.cancelar'));

// ── 5 · Todos xuntos, para as demais probas ─────────────────────────
await cargarTodosOsTextos();
ok('cargarTodosOsTextos trae os seis',
  IDIOMAS_TEXTOS.every((l) => TEXTOS[l]), IDIOMAS_TEXTOS.filter((l) => !TEXTOS[l]).join(' '));

// ⚠️ E que os seis teñan as MESMAS claves. Ao partir un ficheiro en seis
// é fácil que un quede curto, e iso non peta: sae o galego no medio.
const refe = Object.keys(TEXTOS.gl).sort();
const descadrados = IDIOMAS_TEXTOS.filter((l) => {
  const k = Object.keys(TEXTOS[l]).sort();
  return k.length !== refe.length || k.some((x, i) => x !== refe[i]);
});
ok('⚠️ e os seis ficheiros teñen exactamente as mesmas claves',
  descadrados.length === 0,
  descadrados.map((l) => `${l}: ${Object.keys(TEXTOS[l]).length} fronte a ${refe.length}`).join(' '));

ok('o medidor de bloques segue funcionando', Object.keys(bloques('gl')).length > 10);

console.log(f ? `\n${f} FALLOS` : '\n✓ A carga de idiomas baixo demanda pasa');
process.exit(f ? 1 : 0);
