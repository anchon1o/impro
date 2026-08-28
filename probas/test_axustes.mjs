// Probas de src/axustesGlobais.js
//
// ⚠️ A regra que ordena todo: a orde gardada NUNCA pode facer
// desaparecer unha área. Se se garda unha orde e despois se engade unha
// área no código —como pasou con Plano—, non está na lista gardada.
// Filtrando, desaparecería da botonera, e ninguén relacionaría iso
// cunha orde gardada hai meses: parecería que a actualización rompeu
// algo.

import { aplicarOrde, mover, ordeGardada, CLAVE_ORDE } from '/home/claude/impro/impro/src/axustesGlobais.js';

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };

const AREAS = ['generar', 'plano', 'guia', 'sesiones', 'sonido'].map((id) => ({ id }));
const ids = (l) => l.map((a) => a.id).join(',');

ok('sen orde gardada, queda a do código', ids(aplicarOrde(AREAS, null)) === 'generar,plano,guia,sesiones,sonido');
ok('unha orde baleira tampouco cambia nada', ids(aplicarOrde(AREAS, [])) === ids(AREAS));
ok('aplicarOrde(null) non peta', Array.isArray(aplicarOrde(null, ['a'])));

const orde = ['sonido', 'guia', 'generar', 'plano', 'sesiones'];
ok('a orde gardada respéctase', ids(aplicarOrde(AREAS, orde)) === orde.join(','));

// ⚠️ O caso que importa: unha área nova que non está na orde gardada.
const conNova = [...AREAS, { id: 'novaArea' }];
const r = aplicarOrde(conNova, orde);
ok('⚠️ unha área nova NON desaparece', r.some((a) => a.id === 'novaArea'), ids(r));
ok('e vai ao final, non no medio', r[r.length - 1].id === 'novaArea', ids(r));
ok('sen tocar a orde das demais', ids(r).startsWith(orde.join(',')), ids(r));
ok('non se perde ningunha', r.length === conNova.length);

// ⚠️ E o revés: un id gardado que xa non existe.
const conFantasma = ['sonido', 'areaBorrada', 'guia', 'generar', 'plano', 'sesiones'];
const r2 = aplicarOrde(AREAS, conFantasma);
ok('⚠️ un id gardado que xa non existe ignórase', r2.length === AREAS.length, ids(r2));
ok('e non deixa un oco na orde', ids(r2) === 'sonido,guia,generar,plano,sesiones', ids(r2));

// Dúas áreas fóra da lista: a orde entre elas ten que ser estable.
const dousNovos = [...AREAS, { id: 'n1' }, { id: 'n2' }];
ok('⚠️ dúas áreas novas conservan a orde do código entre si',
  ids(aplicarOrde(dousNovos, orde)).endsWith('n1,n2'), ids(aplicarOrde(dousNovos, orde)));
// Estable: aplicalo dúas veces dá o mesmo.
ok('a operación é estable', ids(aplicarOrde(aplicarOrde(dousNovos, orde), orde))
  === ids(aplicarOrde(dousNovos, orde)));

// Repetidos na lista gardada non poden duplicar nada.
ok('⚠️ un id repetido na orde non duplica a área',
  aplicarOrde(AREAS, ['guia', 'guia', 'sonido']).length === AREAS.length);

// ── mover ─────────────────────────────────────────────────────────
ok('mover cara atrás', mover(orde, 'guia', -1).join(',') === 'guia,sonido,generar,plano,sesiones');
ok('mover cara adiante', mover(orde, 'sonido', 1).join(',') === 'guia,sonido,generar,plano,sesiones');
// ⚠️ Nos extremos devólvese a MESMA lista, non unha copia: así quen
// chama pode comparar por identidade e non gardar un cambio que non
// houbo.
ok('⚠️ no extremo non se move nin se crea lista nova', mover(orde, 'sonido', -1) === orde);
ok('nin no outro extremo', mover(orde, 'sesiones', 1) === orde);
ok('un id inexistente non fai nada', mover(orde, 'nada', 1) === orde);
ok('mover(null) non peta', Array.isArray(mover(null, 'a', 1)) || mover(null, 'a', 1) === null);

// ── caché ─────────────────────────────────────────────────────────
localStorage.clear();
ok('sen caché non hai orde gardada', ordeGardada() === null);
localStorage.setItem('impro_axustes_globais', JSON.stringify({ [CLAVE_ORDE]: ['guia', 'sonido'] }));
ok('lese da caché', (ordeGardada() || []).join(',') === 'guia,sonido');
localStorage.setItem('impro_axustes_globais', '{{{ lixo');
ok('⚠️ unha caché estragada non tira a botonera', ordeGardada() === null);
localStorage.setItem('impro_axustes_globais', JSON.stringify({ [CLAVE_ORDE]: 'non é unha lista' }));
ok('⚠️ nin un valor do tipo equivocado', ordeGardada() === null);
localStorage.clear();

console.log(f ? `\n${f} FALLOS` : '\n✓ Todos os casos de axustes globais pasan');
process.exit(f ? 1 : 0);
