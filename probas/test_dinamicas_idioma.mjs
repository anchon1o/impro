// Dinámicas por idioma: amosar non é gardar.
import { localizar, orixinal, aplicarEdicion, clavePersoas, nomeDoTipo } from '../src/dinamicasIdioma.js';
import { coincide } from '../src/dinamicasBusca.js';

let pass = 0, fail = 0;
const ok = (n, c, d) => { if (c) { pass++; console.log('✓ ' + n); } else { fail++; console.log(`  ✗ ${n}`, d ?? ''); } };

const D = { id: '1', nombre: 'La máquina', descripcion: 'es', objetivo: 'o', pasos: ['uno', 'dos'], variantes: ['v'], tipo: 'juego', duracion: 5,
  trad_lang: 'gl', trad: { n: 'A máquina', d: 'gl', o: 'O', p: ['un', 'dous'], v: ['w'] } };
const g = localizar(D, 'gl');
ok('sae en galego', g.nombre === 'A máquina' && g.pasos[1] === 'dous');
ok('⚠️ o orixinal non se toca', D.nombre === 'La máquina' && orixinal(g) === D);
ok('⚠️ `_orix` non viaxa ao copiar', !('_orix' in { ...g }) && !Object.keys(g).includes('_orix'));
ok('localizar dúas veces é o mesmo', localizar(g, 'gl').nombre === 'A máquina' && orixinal(localizar(g, 'gl')) === D);
ok('se a tradución é doutro idioma, sae o orixinal', localizar(D, 'pt').nombre === 'La máquina');
ok('sen tradución, sae o orixinal', localizar({ id: '2', nombre: 'X' }, 'gl').nombre === 'X');
ok('tradución a medias: o que falta vén do orixinal', localizar({ ...D, trad: { n: 'N', p: [] } }, 'gl').pasos[0] === 'uno');

const e = aplicarEdicion({ ...g, nombre: 'A máquina nova', pasos: ['un'], duracion: 9 }, g, 'gl');
ok('⚠️ editar en galego non pisa o castelán', e.nombre === 'La máquina' && e.pasos.length === 2);
ok('e o cambio vai á tradución', e.trad.n === 'A máquina nova' && e.trad.p.length === 1);
ok('os campos sen idioma si cambian', e.duracion === 9);
ok('e vese ao volver', localizar(e, 'gl').nombre === 'A máquina nova');
const s = aplicarEdicion({ id: '3', nombre: 'Nova' }, { id: '3', nombre: 'Vella' }, 'gl');
ok('sen tradución, edítase o orixinal', s.nombre === 'Nova' && !s.trad);

ok('búscase tamén polo título orixinal', coincide(localizar({ ...D, nombre: 'Estatuas' }, 'gl'), 'estatuas'));
ok('persoas coñecidas teñen clave', clavePersoas('parejas') === 'guia.pers.parellas' && clavePersoas('trío') === null);
ok('tipo descoñecido: sae o id', nomeDoTipo([{ id: 'a', nome: 'A' }], 'b') === 'b');
console.log(`\n${pass} ok, ${fail} fallos`);
process.exit(fail ? 1 : 0);
