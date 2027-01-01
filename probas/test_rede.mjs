// PROBAS · situar no mapa, conexións e .ics
import { coordsDeCidade, situar, agrupar, conexions, eventosDe, ics } from '../src/rede.js';
let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };
const lat = (x) => coordsDeCidade(x)?.[0];
ok('cidade con país detrás', lat('Santiago de Compostela, Galicia') === 42.8782);
ok('⚠️ Santiago de Chile non é Compostela', lat('Santiago de Chile') < 0);
ok('varias: a primeira', lat('Chicago/Toronto') === 41.8781 && lat('Nueva York/LA, EUA') === 40.7128);
ok('con maiúsculas e tiles', lat('A CORUÑA') === 43.3623 && lat('Bogotá, Colombia') === 4.711);
ok('⚠️ Valencia dentro doutra palabra non conta', coordsDeCidade('Valenciana') === null);
ok('sen cidade, sen punto', situar({ cidade: '' }) === null && situar({}) === null);
ok('as coordenadas propias mandan', situar({ lat: 1, lon: 2, cidade: 'Madrid' }).lat === 1);
const g = agrupar([situar({ cidade: 'Madrid' }), situar({ cidade: 'Madrid, España' }), situar({ cidade: 'Vigo' })]);
ok('o mesmo sitio é un punto só', g.length === 2 && g[0].itens.length === 2);

const T = [
  { id: 1, nome: 'Improversados', datos: {} },
  { id: 2, nome: 'Epica Vulgaris', datos: { elenco: ['Pedro Placer', 'Antía Vidal'], produccion: 'Improversados' } },
  { id: 3, nome: 'Colectivo do Flow', datos: { membros: ['Pedro Placer', 'Ana'] } },
  { id: 4, nome: 'Gala Martínez', datos: {} },
  { id: 5, nome: 'Imprómicas', datos: { direccion: 'Gala Martínez-Romero', elenco: ['Ana Pérez'] } },
  { id: 6, nome: 'Global Impro', datos: { autoria: 'Feña Ortalli e Marcelo Martín' } },
  { id: 7, nome: 'Feña Ortalli', datos: {} },
];
const c = (i) => conexions(T.find((x) => x.id === i), T);
ok('quen produce sae coa súa función', c(1).length === 1 && c(1)[0].como[0] === 'produccion');
ok('e ao revés tamén', c(2).some((x) => x.entrada.id === 1));
ok('comparten persoa aínda que non teña ficha', c(3)[0].entrada.id === 2 && c(3)[0].persoas[0] === 'Pedro Placer');
ok('apelido composto', c(4)[0]?.entrada.id === 5);
ok('⚠️ «Ana» e «Ana Pérez» non son a mesma', !c(3).some((x) => x.entrada.id === 5));
ok('«X e Y» son dúas persoas', c(7)[0]?.entrada.id === 6);

const ev = { id: 'e', titulo: 'Show, o grande', desc: 'por Improversados', dataInicio: '2027-01-31', hora: '22:30', cidade: 'Vigo' };
ok('as datas dunha compañía', eventosDe(T[0], [ev], '2027-01-01').length === 1 && eventosDe(T[0], [ev], '2027-02-02').length === 0);
const i = ics(ev);
ok('hora local e remate pasada a medianoite', i.includes('DTSTART:20270131T223000') && i.includes('DTEND:20270201T003000'), i);
ok('a coma vai escapada', i.includes('SUMMARY:Show\\, o grande'));
ok('⚠️ sen hora é de día enteiro e o fin é o día seguinte', ics({ ...ev, hora: '' }).includes('DTEND;VALUE=DATE:20270201'));
console.log(f ? `\n${f} FALLOS` : '\n✓ Os casos da rede pasan');
process.exit(f ? 1 : 0);
