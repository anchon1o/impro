// Ponte con Son do xou: que se manda ao entrar en cada paso.
import { lerLigazonSon, ordesSon, sonsDe, estaSoando } from '../src/pontes.js';
import { sanear, crearPaso } from '../src/escaleta.js';

let mal = 0;
const ok = (n, c, d = '') => { console.log(`${c ? '✓' : '✗'} ${n}${c ? '' : ` — ${d}`}`); if (!c) mal++; };
const S = 'ab'.repeat(16);
ok('le a ligazón', lerLigazonSon(`#son-${S}-XK7P2Q`)?.segredo === S && lerLigazonSon(`#son-${S}-XK7P2Q`).codigo === 'XK7P2Q');
ok('ligazón sen código', lerLigazonSon(`#son-${S}`)?.codigo === '');
ok('⚠️ calquera outra almofada non é unha ligazón', !lerLigazonSon('#sala-ABC123') && !lerLigazonSon('#son-curto') && !lerLigazonSon('') && !lerLigazonSon(`#son-${S}zz`));
const st = { e: [{ id: 'a', n: 'Tema', ok: 1 }, { id: 's1', sep: 'pagina' }, { id: 'b', n: 'Trono' }], v: [{ id: 'a' }] };
ok('lista só sons, sen separadores', sonsDe(st).map((x) => x.id).join() === 'a,b');
ok('sen estado, lista baleira', sonsDe(null).length === 0);
ok('sabe o que soa', estaSoando(st, 'a') && !estaSoando(st, 'b') && !estaSoando({ v: [{ id: 'a', st: true }] }, 'a'));
ok('pon un son novo', JSON.stringify(ordesSon(st, 'b', null)) === '[{"a":"tap","id":"b"}]');
ok('⚠️ se xa soa, non o toca: `tap` pararíao', ordesSon(st, 'a', null).length === 0);
ok('cala o do paso anterior antes do novo', JSON.stringify(ordesSon(st, 'b', 'a')) === '[{"a":"st","id":"a"},{"a":"tap","id":"b"}]');
ok('se o anterior xa rematou, só pon o novo', ordesSon({ e: st.e, v: [] }, 'b', 'a').length === 1);
ok('un paso sen son non manda nada', ordesSon(st, null, 'a').length === 0);
const p = crearPaso({ nome: 'x', sonId: 'a', sonNome: 'Tema' });
const e = sanear({ id: 'e1', nome: 'E', tipo: 'show', bloques: [{ id: 'b', nome: 'B', itens: [{ ...p, sonId: 'a', sonNome: 'Tema' }] }] });
ok('⚠️ o son escollido sobrevive a gardar', e.bloques[0].itens[0].sonId === 'a' && e.bloques[0].itens[0].sonNome === 'Tema');
process.exit(mal ? 1 : 0);
