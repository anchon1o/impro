// Días da semana e meses por idioma. A versión vella tiña dous «X»
// para mércores e xoves: nin en galego se distinguían.
import { diasSemana, meses, mesesCurtos, formatarData,
         DIAS_SEMANA_LANG, MESES_LANG } from '../src/eventos.js';

// ⚠️ Todos os idiomas, non tres. As táboas de datas quedaran en gl/es/en
// cando a interface xa ía por seis: un calendario en catalán amosaba
// «Xaneiro» e non fallaba nada, porque caer ao galego é o comportamento
// correcto de `meses()` e aquí non se distinguía dun idioma que falta.
const IDIOMAS = ['gl', 'es', 'en', 'pt', 'it', 'ca', 'eu'];
let f=0; const ok=(t,c,e='')=>{console.log((c?'✓ ':'✗ ')+t+(c?'':' — '+e)); if(!c)f++;};

for (const l of IDIOMAS) {
  const d = diasSemana(l), m = meses(l);
  ok(`${l}: 7 días`, d.length===7, d.length);
  ok(`  ⚠️ e os 7 son DISTINTOS entre si`, new Set(d).size===7, d.join(' '));
  ok(`  todos de 2 letras`, d.every(x=>x.length===2), d.join(' '));
  ok(`${l}: 12 meses distintos`, m.length===12 && new Set(m).size===12);
  const c = mesesCurtos(l);
  ok(`  e 12 abreviaturas distintas`, c.length===12 && new Set(c).size===12, c.join(' '));
}
ok('galego correcto', diasSemana('gl').join(' ')==='Lu Ma Mé Xo Ve Sá Do', diasSemana('gl').join(' '));
ok('castelán correcto', diasSemana('es').join(' ')==='Lu Ma Mi Ju Vi Sá Do', diasSemana('es').join(' '));
ok('inglés correcto', diasSemana('en').join(' ')==='Mo Tu We Th Fr Sa Su', diasSemana('en').join(' '));
ok('todos empezan en luns', IDIOMAS.every(l=>['Lu','Mo','2ª','Dl','Al'].includes(diasSemana(l)[0])),
   IDIOMAS.map(l=>diasSemana(l)[0]).join(' '));
ok('portugués correcto', diasSemana('pt').join(' ')==='2ª 3ª 4ª 5ª 6ª Sá Do', diasSemana('pt').join(' '));
ok('italiano correcto', diasSemana('it').join(' ')==='Lu Ma Me Gi Ve Sa Do', diasSemana('it').join(' '));
ok('catalán correcto', diasSemana('ca').join(' ')==='Dl Dt Dc Dj Dv Ds Dg', diasSemana('ca').join(' '));
// ⚠️ Segue habendo reserva, pero probada cun código que non existe: coa
// vella —'pt'— este caso pasaba a marcar o correcto en canto se
// engadise o portugués, que é xusto o que non pode facer un detector.
ok('un idioma descoñecido cae a galego', diasSemana('zz')[0]==='Lu' && meses('zz')[0]==='Xaneiro');
ok('e as abreviaturas tamén', mesesCurtos('zz')[0]==='xan');
ok('sen argumento tamén', diasSemana().length===7 && meses().length===12);
ok('os sete teñen agosto no índice 7',
   IDIOMAS.every(l=>/^(Agosto|August|Agost|Abuztua)$/.test(meses(l)[7])), IDIOMAS.map(l=>meses(l)[7]).join('/'));

// ⚠️ ESTE CASO ESCRIBE A RESPOSTA A MAN, E ESE É O PUNTO.
//
// A primeira versión comprobaba «que os meses cataláns estean en
// catalán» collendo a lista de `meses('ca')`. Quitei a táboa catalá
// para ver se o pillaba e NON o pillou: `meses('ca')` caía ao galego, o
// esperado caía con ela, e o caso seguía en verde comparando o galego
// consigo mesmo. Unha proba que colle o esperado do que está a probar
// non pode fallar nunca.
const ESPERADO = {
  gl: 'Xaneiro', es: 'Enero', en: 'January',
  pt: 'Janeiro', it: 'Gennaio', ca: 'Gener', eu: 'Urtarrila',
};
const malos = IDIOMAS.filter(l => meses(l)[0] !== ESPERADO[l]);
ok('⚠️ e cada idioma ten o SEU xaneiro, escrito a man aquí',
   malos.length === 0, malos.map(l => `${l}=${meses(l)[0]}`).join(' '));

// ⚠️ A DATA FORMATADA. As abreviaturas estaban a fío en galego dentro de
// `formatarData`, así que unha ficha de evento nunha interface italiana
// dicía «12 xuñ 2026». Aquí esíxese que cambie.
const dGl = formatarData('2026-06-12', null, 'gl');
const dIt = formatarData('2026-06-12', null, 'it');
ok('⚠️ a data formatada cambia de idioma', dGl!==dIt, `${dGl} / ${dIt}`);
ok('  e non queda galego no italiano', !/xuñ/.test(dIt), dIt);
ok('  o día e o ano seguen aí', /12/.test(dIt) && /2026/.test(dIt), dIt);
ok('  un rango dentro do mesmo mes non repite o mes',
   (formatarData('2026-06-12','2026-06-14','ca').match(/juny/g)||[]).length===1,
   formatarData('2026-06-12','2026-06-14','ca'));
ok('  e sen data devolve cadea baleira', formatarData('', null, 'en')==='');

// Filtro de próximos, que é o que causou o reporte
const hoxe = new Date().toISOString().slice(0,10);
const onte = new Date(Date.now()-86400000).toISOString().slice(0,10);
const mana = new Date(Date.now()+86400000).toISOString().slice(0,10);
const evs = [{dataInicio:onte,t:'pasado'},{dataInicio:hoxe,t:'hoxe'},{dataInicio:mana,t:'futuro'}];
const dataDe = e=>e.dataInicio||e.data_inicio||e.data||e.fecha||'';
const proximos = evs.filter(e=>dataDe(e)>=hoxe);
ok('⚠️ o filtro de próximos deixa fóra o de onte', proximos.length===2, proximos.map(e=>e.t).join(','));
ok('  pero SI inclúe o de hoxe', proximos.some(e=>e.t==='hoxe'));
ok('  e sen filtro están os tres', evs.length===3);

console.log(f?`\n${f} FALLOS`:'\n✓ Os casos de datas da axenda pasan');
process.exit(f?1:0);
