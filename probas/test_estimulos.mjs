// Probas de src/estimulos.js — a caché por idioma.
//
// ⚠️ O bug que arranxan: había unha soa caché para todos os idiomas, e
// se a carga fallaba devolvíase tal cal, fose do idioma que fose. Tiñas
// o castelán escollido, a frase construíase en castelán —vén de `t()`—
// e os estímulos saían en portugués.

import { cargarEstimulos, invalidarCache, estadoCache } from '/home/claude/impro/impro/src/estimulos.js';
import { escenario } from './supabase_stub_son.js';

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };

const filas = (texto) => ([
  { cat: 'PROFESIÓN', nivel: 'simple', texto_es: `es:${texto}`, texto_pt: `pt:${texto}`, texto_gl: `gl:${texto}` },
]);

localStorage.clear();
escenario.set({ estimulos: filas('un') });

const pt = await cargarEstimulos('pt', { forzar: true });
ok('cárgase o portugués', pt['PROFESIÓN'] && pt['PROFESIÓN'].plus[0] === 'pt:un', JSON.stringify(pt).slice(0, 60));

const es = await cargarEstimulos('es', { forzar: true });
ok('e o castelán', es['PROFESIÓN'].plus[0] === 'es:un');

// ⚠️ As dúas caches conviven: non se pisan.
const est = estadoCache();
ok('⚠️ cada idioma ten a súa caché', est.pt > 0 && est.es > 0, JSON.stringify(est));

// ⚠️ O CASO DO BUG: escóllese castelán, a rede falla, e non hai caché
// de castelán. Antes devolvíase a portuguesa.
localStorage.clear();
await cargarEstimulos('pt', { forzar: true });
escenario.set({ estimulos: filas('un'), erro: 'sen rede' });
const roto = await cargarEstimulos('es', { forzar: true });
const textos = JSON.stringify(roto);
ok('⚠️ sen rede e sen caché propia, NON se serve outro idioma',
  !textos.includes('pt:'), textos.slice(0, 80));
ok('e devólvese baleiro, que a pantalla xa sabe explicar',
  Object.keys(roto).length === 0, Object.keys(roto).join(','));

// Con caché propia si se serve.
escenario.set({ estimulos: filas('dous') });
await cargarEstimulos('es', { forzar: true });
escenario.set({ estimulos: filas('un'), erro: 'sen rede' });
const conCache = await cargarEstimulos('es', { forzar: true });
ok('⚠️ pero coa caché propia si segue funcionando sen rede',
  conCache['PROFESIÓN'] && conCache['PROFESIÓN'].plus[0] === 'es:dous',
  JSON.stringify(conCache).slice(0, 60));

// ⚠️ Invalidar bórraas TODAS: se non, unha corrección reaparece vella
// ao cambiar de idioma.
escenario.set({ estimulos: filas('tres') });
await cargarEstimulos('pt', { forzar: true });
ok('antes de invalidar hai varias', Object.values(estadoCache()).filter(Boolean).length >= 2);
invalidarCache();
ok('⚠️ invalidar borra as de todos os idiomas',
  Object.values(estadoCache()).every((n) => n === 0), JSON.stringify(estadoCache()));

localStorage.clear();
console.log(f ? `\n${f} FALLOS` : '\n✓ Todos os casos de estímulos pasan');
process.exit(f ? 1 : 0);
