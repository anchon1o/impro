// ═══════════════════════════════════════════════════════════════════
// XERAR · estímulos da Wikipedia
// ═══════════════════════════════════════════════════════════════════
// Módulo puro (só `fetch` e `localStorage`). Nin React, nin DOM.
//
// ── POR QUE NON `Especial:Aleatoria` ────────────────────────────────
//
// `https://es.wikipedia.org/wiki/Especial:Aleatoria` é o que usa un
// humano nun navegador, e funciona perfectamente... escribíndoo na
// barra de enderezos. Desde a app NON:
//
//   1. Devolve unha PÁXINA HTML, non datos. Habería que raspala.
//   2. E sobre todo: as páxinas de artigo **non levan cabeceiras
//      CORS**, así que o navegador bloquea a resposta antes de que a
//      app poida lela. Nin sequera dá un erro claro: dá un `TypeError`
//      seco de «Failed to fetch», que é o mesmo que dá non ter rede.
//
// O que si funciona é a **API**, que admite CORS de forma explícita
// engadindo `origin=*`:
//
//   https://gl.wikipedia.org/w/api.php
//     ?action=query&list=random&rnnamespace=0
//     &rnfilterredir=nonredirects&rnlimit=20&format=json&origin=*
//
// De paso dá VINTE nun tiro en vez dun, que é o que fai posible o de
// abaixo.
//
// ── E POR QUE HAI BÚFER ─────────────────────────────────────────────
//
// ⚠️ O teu propio reparo no backlog: «nun local con mal wifi falla».
// Un xerador que depende da rede é un xerador que che deixa tirado
// diante do público, que é o único momento no que se usa.
//
// Así que non se pide un artigo cando se preme o botón. Gárdase unha
// reserva no dispositivo e **cónsomese de aí**; a reserva reponse soa
// en segundo plano cando hai rede e cando baixa do limiar. Se non hai
// rede, segue funcionando ata esgotala; se se esgota, dise.
// ═══════════════════════════════════════════════════════════════════

const CLAVE = 'impro_wiki_v1';
const TOPE = 60;        // canto se garda como moito
const LIMIAR = 12;      // por baixo disto, repóñese
const POR_TIRO = 20;    // cantos pide a API de cada vez

// A Wikipedia do idioma activo. ⚠️ Non ten sentido dar estímulos en
// castelán a alguén que ten a app en galego: o estímulo dise en voz
// alta nun escenario.
// ⚠️ Os SEIS, non tres. Estaba en gl/es/en cando a interface xa ía por
// seis, e as outras tres caían ao galego sen dar erro — o mesmo que lle
// pasaba ás táboas de meses. Un estímulo dise en voz alta: darllo en
// galego a quen ten a app en italiano non é un detalle.
export const WIKIS = { gl: 'gl', es: 'es', en: 'en', pt: 'pt', it: 'it', ca: 'ca', eu: 'eu' };
export const wikiDe = (lang) => WIKIS[lang] || 'gl';

// ⚠️ `generator=random` en vez de `list=random`, e `prop=description`.
// Custa o mesmo —unha soa petición— e trae a descrición curta de
// Wikidata: «especie de insecto», «páxina de desambiguación», «ano».
// Ver o filtro: é o que salva a categoría.
export const url = (lang) => `https://${wikiDe(lang)}.wikipedia.org/w/api.php`
  + '?action=query&generator=random&grnnamespace=0&grnfilterredir=nonredirects'
  + `&grnlimit=${POR_TIRO}&prop=description&format=json&origin=*`;

export const paxinaDe = (lang, titulo) => `https://${wikiDe(lang)}.wikipedia.org/wiki/${encodeURIComponent(titulo)}`;

// ═══════════════════════════════════════════════════════════════════
// FILTRO
// ═══════════════════════════════════════════════════════════════════
// ⚠️ ISTO É O TRABALLO DE VERDADE. Un artigo ao chou da Wikipedia NON
// é un bo estímulo de impro na maioría dos casos: sae moitísimo
// «Anexo:Lista de...», moita desambiguación, moitos anos soltos e
// moitísima especie con nome latino e ficha de tres liñas.
//
// Diante do público non se pode descartar á man. Ou o filtro fai o
// traballo, ou a categoría non serve.

const RUIDO = [
  /^anexo:/i, /^lista de /i, /^list of /i, /^listaxe /i,
  /\(desambiguaci[oó]n\)/i, /\(disambiguation\)/i, /\(homónimos?\)/i,
  /^wikiproxecto/i, /^wikiproyecto/i, /^portal:/i,
  // Tempadas e edicións deportivas: «Temporada 1998-99 do...», «Copa
  // Mundial de 1954». Son datos, non imaxes.
  /temporada \d{4}/i, /\b\d{4}[-–/]\d{2,4}\b/,
  // Eleccións, censos e resultados.
  /^elecci[oó]n/i, /^eleccións/i, /^censo /i,
];

// Un ano solto, unha data ou un número non evocan nada.
const SO_DATA = /^\d{1,4}(\s*(a\.?\s?C\.?|d\.?\s?C\.?|aC|dC))?$/i;
const SO_DATA_LARGA = /^\d{1,2} de [a-záéíóúñ]+( de \d{1,4})?$/i;

// ⚠️ AQUÍ ESTABA O ERRO QUE MÁIS IMPORTABA.
//
// A primeira versión detectaba as especies pola FORMA do título: dous
// termos, o segundo en minúscula, sen acentos. E botaba «Traxedia
// grega», «Casa branca» e «Illa deserta», que son exactamente os bos.
// Un filtro que quita o ruído e tamén o bo é peor que non filtrar.
//
// A forma dun título non di o que é. A DESCRICIÓN si: a mesma petición
// pode traer a descrición curta de Wikidata —«especie de insecto»,
// «páxina de desambiguación», «ano»— e iso non se confunde con nada.
const DESC_FÓRA = [
  /\b(especie|especies|species|subespecie)\b/i,
  /\b(xénero|género|genus|taxón|taxon|familia de)\b/i,
  /\b(desambiguaci|disambiguation|homónimo)/i,
  /\b(ano|año|year|década|siglo|século)\b/i,
  /\b(lista|listaxe|list of|anexo)\b/i,
  /\b(cráter|asteroide|asteroid|estrela d|galaxia)\b/i,
  // Entidades administrativas mínimas: «parroquia do concello de…»,
  // «comuna francesa». Son fichas de datos, non imaxes.
  /\b(parroquia|comuna|municipio de|freguesia|localidade d)\b/i,
];

export function serve(titulo, descricion = '') {
  const t = String(titulo || '').trim();
  if (t.length < 3 || t.length > 42) return false;   // nin siglas nin parrafadas
  if (RUIDO.some((r) => r.test(t))) return false;
  if (SO_DATA.test(t) || SO_DATA_LARGA.test(t)) return false;
  // ⚠️ Un título con máis de cinco palabras non se pode dicir en voz
  // alta como estímulo: xa é unha frase.
  if (t.split(/\s+/).length > 5) return false;
  // ⚠️ E se non hai descrición —na Wikipedia galega faltan moitas— NON
  // se descarta. Ante a dúbida, pasa: un estímulo raro de cando en vez
  // é moito menos malo que quedar sen categoría.
  const d = String(descricion || '').trim();
  if (d && DESC_FÓRA.some((r) => r.test(d))) return false;
  return true;
}

// ⚠️ O paréntese desambiguador quítase: «Mercurio (planeta)» dise
// «Mercurio». O estímulo é a palabra, non a ficha.
export const limpar = (titulo) => String(titulo || '').replace(/\s*\([^)]*\)\s*$/, '').trim();

// ═══════════════════════════════════════════════════════════════════
// RESERVA
// ═══════════════════════════════════════════════════════════════════

const ler = () => {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE) || '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch { return {}; }
};

const escribir = (v) => {
  try { localStorage.setItem(CLAVE, JSON.stringify(v)); return true; } catch { return false; }
};

export function cantos(lang) {
  const b = ler();
  return Array.isArray(b[wikiDe(lang)]) ? b[wikiDe(lang)].length : 0;
}

// ⚠️ A RESERVA GARDA FICHAS, NON CADEAS.
//
// Gardaba só o título xa limpo, e a descrición de Wikidata usábase para
// filtrar e tirábase. Iso deixaba a categoría sen dúas cousas:
//
//   · a ficha, porque non quedaba nada que contar;
//   · e sobre todo a LIGAZÓN, porque o título limpo non serve para
//     construíla. «Mercurio (planeta)» límpase a «Mercurio», e
//     `/wiki/Mercurio` leva á desambiguación, non ao planeta.
//
// Así que se garda `{t, l, d}`: título orixinal (para a ligazón), limpo
// (para dicir en voz alta) e descrición (para a ficha).
export function ficha(x) {
  // ⚠️ Compatible co formato vello. Quen xa teña reserva no dispositivo
  // ten cadeas soltas: convértense en vez de tirarse. Baleirar a
  // reserva de alguén para cambiar un formato interno é facerlle pagar
  // a el unha decisión miña.
  if (typeof x === 'string') return { t: x, l: limpar(x), d: '' };
  if (x && typeof x === 'object' && typeof x.t === 'string') {
    return { t: x.t, l: x.l || limpar(x.t), d: x.d || '' };
  }
  return null;
}

export function gardar(lang, entradas) {
  const w = wikiDe(lang);
  const b = ler();
  const previos = (Array.isArray(b[w]) ? b[w] : []).map(ficha).filter(Boolean);
  // Sen repetidos: a API pode devolver algo que xa está na reserva, e
  // que saia dúas veces o mesmo nunha sesión nótase moito. Compárase
  // polo título limpo, que é o que ve quen o usa.
  const vistos = new Set(previos.map((x) => x.l));
  const novos = entradas.map(ficha).filter((x) => x && !vistos.has(x.l));
  b[w] = [...previos, ...novos].slice(-TOPE);
  escribir(b);
  return b[w].length;
}

// ⚠️ Consómese da reserva e o título QUÍTASE. Se quedase, repetiríase
// en canto se esgotase a variedade, e a gracia da categoría é
// precisamente que non se repita nunca.
export function seguinte(lang) {
  const w = wikiDe(lang);
  const b = ler();
  const lista = (Array.isArray(b[w]) ? b[w] : []).map(ficha).filter(Boolean);
  if (lista.length === 0) return null;
  const i = Math.floor(Math.random() * lista.length);
  const escollida = lista[i];
  b[w] = lista.filter((_, k) => k !== i);
  escribir(b);
  // A ligazón ármase aquí, co título ORIXINAL, e vai xa feita: quen
  // pinta non ten por que saber de que Wikipedia sae.
  return { ...escollida, url: paxinaDe(lang, escollida.t) };
}

export const baleirar = (lang) => {
  const b = ler();
  if (lang) delete b[wikiDe(lang)]; else Object.keys(b).forEach((k) => delete b[k]);
  escribir(b);
};

// ═══════════════════════════════════════════════════════════════════
// REPOSICIÓN
// ═══════════════════════════════════════════════════════════════════
// ⚠️ NUNCA LANZA. Chámase en segundo plano e un fallo de rede aquí non
// pode chegar á interface: a interface xa sabe que facer se a reserva
// está baleira, e non ten nada que facer cun erro de rede.

let enMarcha = false;

export async function repoñer(lang, { forzar = false } = {}) {
  if (enMarcha) return { ok: false, motivo: 'xa-en-marcha' };
  if (!forzar && cantos(lang) >= LIMIAR) return { ok: true, motivo: 'abondo', n: cantos(lang) };
  enMarcha = true;
  try {
    const r = await fetch(url(lang));
    if (!r || !r.ok) return { ok: false, motivo: 'resposta', n: cantos(lang) };
    const datos = await r.json();
    // `generator=random` devolve un obxecto `pages` indexado por id,
    // non un array. ⚠️ Non se pode supoñer a forma: se cambia, quédase
    // en cero e dise, non peta.
    const paxinas = (datos && datos.query && datos.query.pages) || {};
    const brutos = Object.values(paxinas)
      .filter((x) => x && typeof x.title === 'string')
      .map((x) => ({ titulo: x.title, desc: x.description || '' }));
    const bos = brutos
      .filter((x) => serve(x.titulo, x.desc))
      .map((x) => ({ t: x.titulo, l: limpar(x.titulo), d: x.desc }))
      .filter((x) => serve(x.l));
    const n = gardar(lang, bos);
    // Dise cantos se descartaron: se o filtro está a botar o 90 %, iso
    // é un dato, non un detalle.
    return { ok: true, n, pedidos: brutos.length, aceptados: bos.length };
  } catch (e) {
    // ⚠️ Un `TypeError` seco é o que dá tanto «non hai rede» coma «CORS
    // bloqueou isto». Non se pode distinguir desde aquí, así que non se
    // adiviña: dise que non se puido e xa.
    return { ok: false, motivo: 'sen-rede', detalle: String(e && e.message), n: cantos(lang) };
  } finally {
    enMarcha = false;
  }
}

// O que usa a interface: devolve un título xa, e repón por detrás.
export function tomar(lang) {
  const titulo = seguinte(lang);
  if (cantos(lang) < LIMIAR) repoñer(lang);
  return titulo;
}

export const LIMIARES = { TOPE, LIMIAR, POR_TIRO };
