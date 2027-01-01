// Probas de src/wiki.js
// ⚠️ O interesante aquí non é a chamada: é o FILTRO e a reserva. Un
// artigo ao chou da Wikipedia non é un bo estímulo de impro na maioría
// dos casos, e diante do público non se pode descartar á man.

import {
  url, wikiDe, paxinaDe, serve, limpar,
  gardar, seguinte, cantos, baleirar, repoñer, tomar, LIMIARES,
} from '../src/wiki.js';

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };

// ── O enderezo ────────────────────────────────────────────────────
// ⚠️ `Especial:Aleatoria` devolve HTML e as páxinas de artigo NON levan
// cabeceiras CORS: o navegador bloquea a resposta antes de que a app a
// poida ler. A API si as leva, engadindo `origin=*`.
ok('⚠️ non se usa Especial:Aleatoria', !url('gl').includes('Aleatoria'));
ok('⚠️ úsase a API', url('gl').includes('/w/api.php') && url('gl').includes('generator=random'));
ok('⚠️ e con origin=*, que é o que permite CORS', url('gl').includes('origin=*'));
ok('só artigos, sen redireccións',
  url('gl').includes('grnnamespace=0') && url('gl').includes('grnfilterredir=nonredirects'));
// ⚠️ Vinte nun tiro: é o que fai posible a reserva.
ok('⚠️ pídense varios de cada vez, non un', url('gl').includes(`grnlimit=${LIMIARES.POR_TIRO}`));
// ⚠️ E de paso a descrición curta de Wikidata, que é o que salva o
// filtro. Custa o mesmo: unha soa petición.
ok('⚠️ e pídese a descrición na mesma chamada', url('gl').includes('prop=description'));
ok('formato json', url('gl').includes('format=json'));

// ⚠️ Non ten sentido dar estímulos en castelán a alguén coa app en
// galego: o estímulo dise en voz alta nun escenario.
ok('a wiki segue o idioma activo', url('es').includes('es.wikipedia') && url('en').includes('en.wikipedia'));
ok('e o galego é o de serie', wikiDe('xx') === 'gl' && url().includes('gl.wikipedia'));
ok('o enlace á páxina escápase ben', paxinaDe('gl', 'Bico de ouro').includes('Bico%20de%20ouro'));

// ── O filtro ──────────────────────────────────────────────────────
// Isto é o que decide se a categoría serve ou non.
const bos = ['Muíño de vento', 'Faro de Fisterra', 'Mercurio', 'Submarino', 'Xoguete', 'Traxedia grega'];
ok('deixa pasar os que evocan algo', bos.every(serve), bos.filter((x) => !serve(x)).join(' '));

const malos = [
  ['Anexo:Lista de futbolistas do Celta', 'anexo'],
  ['Lista de países por poboación', 'lista'],
  ['List of fictional monkeys', 'list of'],
  ['Mercurio (desambiguación)', 'desambiguación'],
  ['Portal:Bioloxía', 'portal'],
  ['1987', 'ano solto'],
  ['12 de marzo', 'data'],
  ['476 a. C.', 'ano con era'],
  ['Temporada 1998-99 do Real Madrid', 'tempada'],
  ['Eleccións xerais de 1982', 'eleccións'],
  ['Wikiproxecto:Galicia', 'wikiproxecto'],
  ['AB', 'demasiado curto'],
  ['Batalla naval de Santiago de Cuba durante a guerra', 'demasiado longo'],
];
malos.forEach(([t, por]) => ok(`⚠️ descarta «${t}» (${por})`, !serve(t)));

// ⚠️ AQUÍ ESTABA O ERRO QUE MÁIS IMPORTABA.
// A primeira versión detectaba as especies pola FORMA do título —dous
// termos, o segundo en minúscula, sen acentos— e botaba estes tres,
// que son exactamente os bos. Un filtro que quita o ruído e tamén o bo
// é peor que non filtrar.
['Traxedia grega', 'Casa branca', 'Illa deserta', 'Faro'].forEach((t) => {
  ok(`⚠️ NON descarta «${t}», que ten a forma dun nome científico`, serve(t));
});

// A forma dun título non di o que é. A descrición si.
ok('⚠️ e descarta a especie pola súa DESCRICIÓN', !serve('Aphis gossypii', 'especie de insecto'));
ok('e o mesmo en castelán', !serve('Aphis gossypii', 'especie de insecto hemíptero'));
ok('unha desambiguación pola descrición', !serve('Mercurio', 'páxina de desambiguación'));
ok('un ano pola descrición', !serve('Nadal', 'ano do calendario'));
ok('un cráter pola descrición', !serve('Kepler', 'cráter lunar'));
// ⚠️ Na Wikipedia galega faltan moitas descricións. Ante a dúbida,
// pasa: un estímulo raro de cando en vez é moito menos malo que quedar
// sen categoría.
ok('⚠️ e SEN descrición non se descarta nada', serve('Aphis gossypii', ''));
ok('nin con descrición inocente', serve('Muíño de vento', 'construción'));

ok('serve(null) non peta', serve(null) === false);
ok('serve("") tampouco', serve('') === false);

// ⚠️ O paréntese quítase: o estímulo é a palabra, non a ficha.
ok('⚠️ «Mercurio (planeta)» dise «Mercurio»', limpar('Mercurio (planeta)') === 'Mercurio');
ok('e un título sen paréntese non se toca', limpar('Submarino') === 'Submarino');
ok('limpar(null) non peta', limpar(null) === '');

// ── A reserva ─────────────────────────────────────────────────────
localStorage.clear();
ok('empeza baleira', cantos('gl') === 0);
gardar('gl', ['Muíño', 'Faro', 'Submarino']);
ok('gardar enche', cantos('gl') === 3);
// ⚠️ Que saia dúas veces o mesmo nunha sesión nótase moito.
gardar('gl', ['Faro', 'Ponte']);
ok('⚠️ e non mete repetidos', cantos('gl') === 4, cantos('gl'));
ok('as reservas de cada idioma son independentes', cantos('es') === 0);

// ⚠️ Consómese e QUÍTASE: se quedase, repetiríase en canto se esgotase
// a variedade, e a gracia é que non se repita nunca.
const t1 = seguinte('gl');
// ⚠️ Xa non devolve unha cadea: devolve a ficha {t,l,d,url}. O título
// limpo é o que se di en voz alta; o orixinal é o que fai a ligazón.
ok('seguinte dá unha ficha, non unha cadea',
  t1 && typeof t1 === 'object' && typeof t1.l === 'string' && t1.l.length > 0, JSON.stringify(t1));
ok('  e trae a ligazón feita',
  typeof t1.url === 'string' && t1.url.startsWith('https://gl.wikipedia.org/wiki/'), t1.url);
ok('⚠️ e quítao da reserva', cantos('gl') === 3);
const sacados = [t1, seguinte('gl'), seguinte('gl'), seguinte('gl')].map((x) => x.l);
ok('⚠️ sácanse todos sen repetir ningún', new Set(sacados).size === 4, sacados.join(','));
ok('coa reserva baleira devolve null, non peta', seguinte('gl') === null);

// Tope
localStorage.clear();
gardar('gl', Array.from({ length: 200 }, (_, i) => `t${i}`));
ok('⚠️ hai tope: a reserva non medra sen fin', cantos('gl') === LIMIARES.TOPE, cantos('gl'));
baleirar('gl');
ok('pódese baleirar', cantos('gl') === 0);

// ⚠️ Un localStorage estragado non pode tirar o xerador.
localStorage.setItem('impro_wiki_v1', '{{{ isto non é JSON');
ok('⚠️ unha reserva estragada dá 0, non peta', cantos('gl') === 0);
localStorage.setItem('impro_wiki_v1', '["non","é","un","obxecto"]');
ok('⚠️ e un JSON que non é o esperado, tamén', cantos('gl') === 0);
localStorage.clear();

// ── Reposición ────────────────────────────────────────────────────
globalThis.__fetchs.length = 0;
globalThis.__fetchFallar.length = 0;

// Remedo da resposta da API, con ruído dentro a propósito.
const RESPOSTA = {
  query: {
    pages: {
      1: { title: 'Muíño de vento', description: 'construción' },
      2: { title: 'Anexo:Lista de cousas' },
      3: { title: '1987' },
      4: { title: 'Faro de Fisterra', description: 'faro en Galicia' },
      5: { title: 'Aphis gossypii', description: 'especie de insecto' },
      6: { title: 'Mercurio (planeta)', description: 'planeta do Sistema Solar' },
    },
  },
};
const fetchOrixinal = globalThis.fetch;
globalThis.fetch = async (u) => {
  globalThis.__fetchs.push(String(u));
  if (globalThis.__fetchFallar.includes('wiki')) throw new TypeError('Failed to fetch');
  return { ok: true, status: 200, json: async () => RESPOSTA };
};

let r = await repoñer('gl', { forzar: true });
ok('repoñer pide á API', globalThis.__fetchs.some((u) => u.includes('api.php')));
ok('e devolve canto quedou', r.ok && r.n > 0, JSON.stringify(r));
// ⚠️ Se o filtro está a botar o 90 %, iso é un dato, non un detalle.
ok('⚠️ dise cantos se pediron e cantos se aceptaron',
  r.pedidos === 6 && r.aceptados === 3, `${r.pedidos}/${r.aceptados}`);
ok('⚠️ e o ruído non entrou na reserva', cantos('gl') === 3, cantos('gl'));
const fichas = [seguinte('gl'), seguinte('gl'), seguinte('gl')];
const gardados = fichas.map((x) => x.l).sort();
ok('⚠️ o paréntese limpouse ao gardar', gardados.includes('Mercurio'), gardados.join(','));
ok('e non hai anexos nin anos', !gardados.some((x) => /Anexo|1987|Aphis/.test(x)), gardados.join(','));

// ⚠️ ESTE É O CASO QUE FALTABA E QUE DEIXABA A CATEGORÍA SEN LIGAZÓN.
// O título límpase para dicilo en voz alta, pero a URL ten que levar o
// ORIXINAL: `/wiki/Mercurio` vai á desambiguación, non ao planeta.
const merc = fichas.find((x) => x.l === 'Mercurio');
ok('⚠️ pero a ligazón conserva o título ORIXINAL',
  merc && /Mercurio%20\(planeta\)|Mercurio_\(planeta\)|Mercurio%20%28planeta%29/.test(merc.url),
  merc && merc.url);
ok('  e a descrición de Wikidata non se tira',
  fichas.some((x) => x.d && x.d.length > 0), JSON.stringify(fichas.map((x) => x.d)));

// ⚠️ NUNCA LANZA. Chámase en segundo plano; un fallo de rede aquí non
// pode chegar á interface.
globalThis.__fetchFallar.push('wiki');
let petou = false;
try { r = await repoñer('gl', { forzar: true }); } catch { petou = true; }
ok('⚠️ un fallo de rede non lanza', !petou);
ok('e dío en vez de calalo', r.ok === false && r.motivo === 'sen-rede', JSON.stringify(r));
globalThis.__fetchFallar.length = 0;

// ⚠️ O teu reparo do backlog: «nun local con mal wifi falla». Coa
// reserva chea, sen rede segue funcionando.
localStorage.clear();
gardar('gl', ['Muíño', 'Faro', 'Submarino', 'Ponte']);
globalThis.__fetchFallar.push('wiki');
const senRede = tomar('gl');
ok('⚠️ SEN REDE, coa reserva chea, segue dando estímulos',
  senRede && typeof senRede.l === 'string', JSON.stringify(senRede));
globalThis.__fetchFallar.length = 0;

// Non se pide nada se hai de sobra.
// ⚠️ Antes de medir hai que deixar rematar a reposición de fondo que
// disparou o `tomar` de arriba: se non, o que se conta é a súa, e a
// proba falla por unha carreira, non polo código.
await new Promise((res) => setTimeout(res, 30));
localStorage.clear();
gardar('gl', Array.from({ length: LIMIARES.TOPE }, (_, i) => `x${i}`));
globalThis.__fetchs.length = 0;
r = await repoñer('gl');
ok('⚠️ coa reserva chea non se molesta á API', globalThis.__fetchs.length === 0 && r.motivo === 'abondo');

// Unha resposta rara non pode romper nada.
globalThis.fetch = async () => ({ ok: true, json: async () => ({ mal: true }) });
localStorage.clear();
r = await repoñer('gl', { forzar: true });
ok('⚠️ unha resposta co formato cambiado non peta', r.ok === true && cantos('gl') === 0, JSON.stringify(r));
globalThis.fetch = async () => ({ ok: false, status: 429 });
r = await repoñer('gl', { forzar: true });
ok('e un 429 dise, non se ignora', r.ok === false && r.motivo === 'resposta');

globalThis.fetch = fetchOrixinal;
localStorage.clear();


// ═══════════════════════════════════════════════════════════════════
// COMPATIBILIDADE COA RESERVA VELLA
// ═══════════════════════════════════════════════════════════════════
// ⚠️ Quen xa usase a categoría ten no dispositivo unha lista de CADEAS,
// do formato anterior. Baleirarlla para cambiar un formato interno é
// facerlle pagar a el unha decisión miña: convértese.
localStorage.clear();
localStorage.setItem('impro_wiki_v1', JSON.stringify({ gl: ['Muíño', 'Mercurio (planeta)'] }));
ok('a reserva vella séguese contando', cantos('gl') === 2, cantos('gl'));
const vella = seguinte('gl');
ok('⚠️ e unha cadea vella convértese en ficha',
  vella && vella.l === 'Muíño' || vella.l === 'Mercurio', JSON.stringify(vella));
ok('  cunha ligazón utilizable', typeof vella.url === 'string' && vella.url.includes('wikipedia.org'), vella.url);

// ── Os seis idiomas ────────────────────────────────────────────────
// ⚠️ `WIKIS` estaba en gl/es/en cando a interface xa ía por seis, e as
// outras tres caían ao galego. Un estímulo dise en voz alta.
['gl', 'es', 'en', 'pt', 'it', 'ca', 'eu'].forEach((l) => {
  ok(`${l}: ten a súa Wikipedia`, wikiDe(l) === l, wikiDe(l));
});
ok('e un idioma descoñecido segue a caer ao galego', wikiDe('zz') === 'gl');

console.log(f ? `\n${f} FALLOS` : '\n✓ Todos os casos da Wikipedia pasan');
process.exit(f ? 1 : 0);
