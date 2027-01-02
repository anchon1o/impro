// ⚠️ ARRIBA DO TODO, ANTES DOS IMPORTS. Os idiomas cárganse baixo
// demanda e só o galego vén de serie; sen isto, unha comparación
// entre idiomas estaría comparando o galego consigo mesmo e pasaría
// sen probar nada. Vai aquí porque os `import` estáticos avalíanse
// igual —están izados—, pero as SENTENZAS execútanse en orde, e esta
// ten que ser a primeira.
const { cargarTodosOsTextos } = await import('../src/textos.js');
const { activarIdioma } = await import('../src/core.jsx');
await cargarTodosOsTextos();
for (const l of ['es', 'en', 'pt', 'it', 'ca', 'eu']) await activarIdioma(l);

// ═══════════════════════════════════════════════════════════════════
// PROBAS · invariantes do proxecto
// ═══════════════════════════════════════════════════════════════════
// ⚠️ Isto non proba unha función: proba as REGRAS.
//
// O PROJECT_CONTEXT leva unha morea de normas gañadas a base de que
// algo rompese: non mesturar `border` con `border*Color`, non escribir
// cores a man, `window.innerHeight || 800`, o motor fóra de React, toda
// área nova en `UI_STRINGS`… Están escritas nun documento que hai que
// lembrar ler.
//
// Aquí compróbanse. Unha regra que só vive nun `.md` incúmprese en canto
// pasan tres meses ou entra outra conversación; unha que ten proba,
// non.
//
// ⚠️ E as excepcións van declaradas cunha razón, non silenciadas: se
// alguén engade unha, ten que escribir por que.
// ═══════════════════════════════════════════════════════════════════

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';


const RAIZ = fileURLToPath(new URL('../src', import.meta.url));

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };

function ficheiros(dir, out = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) ficheiros(p, out);
    else if (/\.(js|jsx)$/.test(n)) out.push(p);
  }
  return out;
}

const TODOS = ficheiros(RAIZ).map((p) => ({
  ruta: p.replace(`${RAIZ}/`, ''),
  txt: readFileSync(p, 'utf8'),
}));

ok(`hai ${TODOS.length} ficheiros fonte que revisar`, TODOS.length > 50, TODOS.length);

// Liñas sen o que sexa comentario: as regras son sobre CÓDIGO. Un
// comentario que menciona `border:` non é unha infracción, é a
// explicación de por que non se usa.
const codigo = (txt) => txt.split('\n')
  .map((l, i) => ({ n: i + 1, l }))
  .filter(({ l }) => !/^\s*(\/\/|\*|\/\*)/.test(l));

// ═══════════════════════════════════════════════════════════════════
// 1 · O MOTOR NON IMPORTA REACT
// ═══════════════════════════════════════════════════════════════════
// ⚠️ `audio/motor.js` e `plano/animador.js` corren a 60 fps. Un
// `setState` por fotograma mata unha tableta. A regra está escrita nos
// dous ficheiros; aquí faise cumprir. E vale igual para os módulos de
// modelo: se importan React deixan de poderse probar sen renderizar.
const SEN_REACT = [
  'audio/motor.js', 'audio/metronomo.js', 'audio/almacen.js', 'audio/externo.js',
  'plano/animador.js', 'plano/xeometria.js', 'plano/modelo.js', 'plano/pixeis.js',
  'plano/tecnico.js', 'plano/historial.js', 'plano/paleta.js', 'plano/exportar.js',
  'escaleta.js', 'dinamicasBusca.js',
];
SEN_REACT.forEach((r) => {
  const fi = TODOS.find((x) => x.ruta === r);
  if (!fi) { ok(`⚠️ ${r} debería existir`, false, 'non atopado'); return; }
  const importa = /from\s+['"]react['"]/.test(fi.txt);
  ok(`⚠️ ${r} non importa React`, !importa);
});

// ═══════════════════════════════════════════════════════════════════
// 2 · `window.innerHeight` SEMPRE CON FALLBACK
// ═══════════════════════════════════════════════════════════════════
// ⚠️ Nalgunhas webviews é `undefined`, e entón todos os cálculos de
// layout dan NaN e non se debuxa nada. Sen erro.
const senFallback = [];
TODOS.forEach(({ ruta, txt }) => {
  codigo(txt).forEach(({ n, l }) => {
    if (!/window\.inner(Height|Width)/.test(l)) return;
    // Vale un `||`, un `??` ou un ternario con gardián
    // (`typeof window !== 'undefined' ? window.innerWidth : 1200`).
    if (/\|\||\?\?|\?[^?]*:/.test(l)) return;
    senFallback.push(`${ruta}:${n}`);
  });
});
ok('⚠️ ningún `window.innerHeight` sen `|| 800`', senFallback.length === 0, senFallback.join(' '));

// ═══════════════════════════════════════════════════════════════════
// 3 · NIN `border` NIN `borderTop` MESTURADOS CON `border*Color`
// ═══════════════════════════════════════════════════════════════════
// ⚠️ React só reescribe o que mudou. A abreviatura reinicia os catro
// lados, así que a cor desaparece ao cambiar de tema. Custou un bug
// (B24) e a regra é: só propiedades longas.
const mesturas = [];
TODOS.forEach(({ ruta, txt }) => {
  codigo(txt).forEach(({ n, l }) => {
    const abrev = /\bborder(Top|Right|Bottom|Left)?\s*:\s*[`'"]/.test(l);
    const cor = /border[A-Za-z]*Color\s*:/.test(l);
    if (abrev && cor) mesturas.push(`${ruta}:${n}`);
  });
});
ok('⚠️ ningunha mestura de `border` abreviado con `border*Color` (B24)',
  mesturas.length === 0, mesturas.join(' '));

// ═══════════════════════════════════════════════════════════════════
// 4 · NON SE ESCRIBEN CORES A MAN
// ═══════════════════════════════════════════════════════════════════
// ⚠️ Todo por `T.<token>`. Un hexadecimal a fío non segue os catro
// temas: queda ben nun e ilexible noutro.
//
// As excepcións van declaradas cunha RAZÓN. Se alguén engade unha, ten
// que escribir por que; silenciar sen razón é como non ter a regra.
const EXCEPCIONS = {
  'plano/paleta.js': 'as paletas de exportación son fixas a propósito: unha imaxe que se manda a unha sala non pode depender do tema de quen a exportou',
  'plano/figura.jsx': 'a pel e o pelo son tons fixos: a mesma persoa non pode saír doutra cor no papel',
  'plano/pixeis.js': 'a paleta dos símbolos propios é fixa; a cor 1 é a que segue o tema',
  'plano/ListaCanles.jsx': 'o vermello do aviso de canles repetidos ten que ser vermello en calquera paleta',
  'plano/iconosPlano.jsx': 'os pés das figuras van escuros para que non parezan flotar',
  'plano/VistaPublico.jsx': 'a sombra do chan é negra en calquera paleta',
  'iconos.jsx': 'as marcas propostas levan as súas cores',
  'ImproApp.jsx': 'o fondo do documento e a barra de desprazamento píntanse ANTES de que monte o tema; cun token veríase un flash branco ao arrancar',
  'LimiteErro.jsx': 'é a pantalla de erro: ten que poder debuxarse aínda que fose o propio sistema de temas o que rompeu',
  'PantallaPublica.jsx': 'proxéctase nunha sala a escuras: un tema claro convertiría a pantalla nunha lámpada apuntando ao público',
  'datos.js': 'o texto do manual pode citar unha cor ao explicala',
  'plano/VistaPlanta.jsx': 'o branco de reserva do bordo de contraste: se a paleta é transparente non hai fondo do que tirar',
  'plano/modelo.js': 'as cores dos actores son a súa IDENTIDADE: teñen que ser as mesmas en pantalla, no papel e nos catro temas, ou o mesmo plano dille cousas distintas a dúas persoas',
  'plano/EditorPlano.jsx': 'o gris do selector de cor propia é o valor de reserva do input nativo, non unha cor de interface',
  'cartel.js': 'un cartel imprímese e publícase fóra da app: as súas paletas non poden depender do tema de quen o fai',
  'bandeiras.jsx': 'unha bandeira que segue o tema deixa de ser unha bandeira: as cores dunha bandeira son a bandeira',
  'tabs/SelectorTemas.jsx': 'é o editor de temas: un `input type="color"` esixe un hexadecimal por definición, e aquí é onde se escollen as cores',
};
const conCores = [];
TODOS.forEach(({ ruta, txt }) => {
  if (EXCEPCIONS[ruta]) return;
  if (ruta === 'core.jsx') return;   // ten regra propia, aquí embaixo
  const achados = codigo(txt)
    .filter(({ l }) => /#[0-9a-fA-F]{6}\b/.test(l))
    .map(({ n }) => `${ruta}:${n}`);
  conCores.push(...achados);
});
ok('⚠️ ningunha cor a man fóra dos ficheiros que as definen',
  conCores.length === 0, conCores.slice(0, 10).join(' '));
ok('e todas as excepcións teñen razón escrita',
  Object.values(EXCEPCIONS).every((r) => r.length > 20),
  Object.entries(EXCEPCIONS).filter(([, r]) => r.length <= 20).map(([k]) => k).join(' '));

// ── 4b · `core.jsx`, por metades ────────────────────────────────────
// ⚠️ ESTE FICHEIRO ESTABA EXCEPCIONADO ENTEIRO, e a razón era boa a
// medias: arriba nacen os temas, si; abaixo hai COMPOÑENTES. Tres deles
// levaban o acento do primeiro tema escrito a fío, así que escollías
// outro tema e o estímulo a pantalla completa seguía saíndo morado. A
// regra existía, o ficheiro estaba fóra dela, e ninguén podía notalo.
//
// Agora córtase pola marca: arriba todo vale, abaixo nada, salvo que a
// liña leve escrita a súa razón ao lado.
const nucleo = TODOS.find(({ ruta }) => ruta === 'core.jsx');
const MARCA = 'FIN DAS DEFINICIÓNS DE COR';
const liñasNucleo = nucleo.txt.split('\n');
const corte = liñasNucleo.findIndex((l) => l.includes(MARCA));
ok(`⚠️ core.jsx leva a marca «${MARCA}»`, corte > 0, corte);

// Aquí SI se miran tamén os de tres díxitos: por baixo da marca non hai
// motivo para escribir nin `#fff`.
const soltas = [];
const razons = [];
liñasNucleo.forEach((l, i) => {
  if (i <= corte) return;
  if (/^\s*(\/\/|\*|\/\*)/.test(l)) return;
  if (!/#[0-9a-fA-F]{3,8}\b/.test(l)) return;
  // A razón vai no comentario da liña anterior, empezando por `cor a man:`
  const previa = liñasNucleo[i - 1] || '';
  const m = /cor a man:\s*(.+)$/.exec(previa);
  if (m) razons.push(m[1].trim()); else soltas.push(i + 1);
});
ok('⚠️ e ningunha cor a man por baixo da marca sen razón escrita',
  soltas.length === 0, soltas.join(' '));
ok(`e as ${razons.length} razóns declaradas din algo`,
  razons.length > 0 && razons.every((r) => r.length > 20),
  razons.filter((r) => r.length <= 20).join(' | '));

// ═══════════════════════════════════════════════════════════════════
// 5 · CAMPOS A 16 px
// ═══════════════════════════════════════════════════════════════════
// ⚠️ Por baixo de 16, iOS fai zoom ao tocar o campo e o layout salta.
const pequenos = [];
TODOS.forEach(({ ruta, txt }) => {
  codigo(txt).forEach(({ n, l }) => {
    const m = /fontSize:\s*['"](\d+)px['"]/.exec(l);
    if (m && Number(m[1]) < 16 && /input|select|textarea/i.test(l)) pequenos.push(`${ruta}:${n}`);
  });
});
ok('⚠️ ningún campo por baixo de 16px (iOS faría zoom)', pequenos.length === 0, pequenos.join(' '));

// ═══════════════════════════════════════════════════════════════════
// 6 · O QUE NUNCA SE ENTREGA
// ═══════════════════════════════════════════════════════════════════
// ⚠️ O perigo real non é que exista `supabase.js` —existe, e ten que
// existir— senón que unha url ou unha clave acaben escritas a fío
// nalgún outro ficheiro e viaxen nun zip. As credenciais van en
// variables de contorno e en ningún outro sitio.
const credenciais = [];
TODOS.forEach(({ ruta, txt }) => {
  if (ruta === 'supabase.js') return;   // este nunca se entrega
  codigo(txt).forEach(({ n, l }) => {
    if (/https:\/\/[a-z0-9]{16,}\.supabase\.co/.test(l)) credenciais.push(`${ruta}:${n} (url)`);
    if (/eyJ[A-Za-z0-9_-]{30,}/.test(l)) credenciais.push(`${ruta}:${n} (clave)`);
  });
});
ok('⚠️ ningunha credencial de Supabase escrita a fío',
  credenciais.length === 0, credenciais.join(' '));

// ═══════════════════════════════════════════════════════════════════
// 7 · TODA ÁREA EN `UI_STRINGS`
// ═══════════════════════════════════════════════════════════════════
// ⚠️ `t()` remata en `|| key`, así que unha clave que falta NON peta:
// amosa o identificador cru en minúscula, e iso pásase á produción.
const { AREAS, DESCS } = await import('../src/Inicio.jsx');
const { UI_STRINGS } = await import('../src/core.jsx');
const { TABS } = await import('../src/ImproApp.jsx');

const idiomas = ['es', 'gl', 'en'];
const senEtiqueta = [];
const senDesc = [];
AREAS.forEach((a) => {
  idiomas.forEach((i) => {
    if (!UI_STRINGS[i] || !UI_STRINGS[i][a.id]) senEtiqueta.push(`${a.id}/${i}`);
    if (!DESCS[i] || !DESCS[i][a.id]) senDesc.push(`${a.id}/${i}`);
  });
});
ok('⚠️ toda área ten etiqueta nos tres idiomas', senEtiqueta.length === 0, senEtiqueta.join(' '));
ok('⚠️ e descrición nos tres idiomas', senDesc.length === 0, senDesc.join(' '));

// ⚠️ Unha descrición orfa é rastro dunha área que se quitou e non se
// limpou. Pasou con Cabina e con Reto.
// ⚠️ Unha descrición orfa é rastro dunha área que se quitou e non se
// limpou. Pasou con Cabina e con Reto. As que quedan a propósito van
// declaradas cunha razón.
const ORFAS_OK = {
  admin: 'V01: Admin subiu á cabeceira e xa non está na botonera, pero o menú ⋯ de móbil segue amosando a súa descrición',
};
const orfas = [];
idiomas.forEach((i) => {
  Object.keys(DESCS[i] || {}).forEach((k) => {
    if (!AREAS.some((a) => a.id === k) && !ORFAS_OK[k]) orfas.push(`${k}/${i}`);
  });
});
ok('⚠️ e non queda ningunha descrición orfa sen declarar', orfas.length === 0, orfas.join(' '));
ok('e as declaradas teñen razón escrita',
  Object.values(ORFAS_OK).every((r) => r.length > 20));

// Todo o que está na botonera é pestana, agás as áreas-ponte (`ligazon`),
// que abren unha app á parte noutra xanela.
const semRuta = AREAS.filter((a) => !a.ligazon && !TABS.some((t) => t.id === a.id)).map((a) => a.id);
ok('⚠️ toda área da botonera é tamén pestana', semRuta.length === 0, semRuta.join(' '));

// ═══════════════════════════════════════════════════════════════════
// 8 · A REIXA DA BOTONERA CABE
// ═══════════════════════════════════════════════════════════════════
// ⚠️ Cada área nova pode facer que a botonera deixe de caber sen
// desprazar, que é toda a gracia da pantalla de inicio.
//
// ⚠️ E ESTA PROBA NON PODÍA FALLAR. Comprobaba `total <= h`, pero
// `total` calcúlase repartindo o alto DISPONIBLE entre as filas, así que
// vale `h` por construción. Probeino de 1 a 60 áreas nos catro tamaños:
// non falla nunca. Contaba no total e daba unha confianza que non había
// —é a norma 11 do documento do proxecto, na proba que xustamente ten
// que avisar ao engadir unha área—.
//
// O que hai que esixir non é que caiba: é que a tarxeta que sae siga
// sendo USABLE. Con 30 áreas «caben» tarxetas de 56 px, que non é caber,
// é apertar ata que non se le nada.
const ALTO_MINIMO = 110;   // icona + título + descrición de dúas liñas
[[390, 844, 3, 'iPhone'], [768, 1024, 4, 'iPad V'], [1024, 768, 5, 'iPad H'], [1440, 900, 5, 'Escritorio']]
  .forEach(([w, h, cols, nome]) => {
    const filas = Math.ceil(AREAS.length / cols);
    const libre = h - 178 - 12 * (filas - 1);
    const alto = Math.min(300, libre / filas);
    ok(`${nome} · as ${AREAS.length} áreas caben con tarxeta usable (${Math.round(alto)}px)`,
      alto >= ALTO_MINIMO, `${Math.round(alto)}px, mínimo ${ALTO_MINIMO}`);
  });

// E que se saiba canto queda antes de romper, que é o dato que fai falta
// cando alguén propón unha área nova.
const teito = (() => {
  for (let n = AREAS.length; n < 200; n++) {
    const malo = [[844, 3], [1024, 4], [768, 5], [900, 5]].some(([h, cols]) => {
      const filas = Math.ceil(n / cols);
      const libre = h - 178 - 12 * (filas - 1);
      return Math.min(300, libre / filas) < ALTO_MINIMO;
    });
    if (malo) return n - 1;
  }
  return 199;
})();
ok(`⚠️ caben ${teito} áreas como moito: quedan ${teito - AREAS.length}`, teito >= AREAS.length, teito);

// ═══════════════════════════════════════════════════════════════════
// 9 · I02 · AS CADEAS TRADUCIDAS
// ═══════════════════════════════════════════════════════════════════
const { TEXTOS, bloques } = await import('../src/textos.js');

// ⚠️ Unha clave que só está nun idioma non peta: `t()` cae a castelán
// e, se tampouco está, amosa o identificador cru en minúscula. Iso
// chega á produción sen que ninguén se decate. É o fallo silencioso
// máis fácil de cometer traducindo.
const claves = new Set();
idiomas.forEach((i) => Object.keys(TEXTOS[i] || {}).forEach((k) => claves.add(k)));
const incompletas = [];
claves.forEach((k) => {
  idiomas.forEach((i) => { if (!TEXTOS[i] || !TEXTOS[i][k]) incompletas.push(`${k}/${i}`); });
});
ok(`⚠️ as ${claves.size} claves de textos.js están nos tres idiomas`,
  incompletas.length === 0, incompletas.slice(0, 8).join(' '));

// ⚠️ Toda clave leva espazo de nomes. Sen prefixo, con 600 cadeas hai
// dous «Gardar» que significan cousas distintas e ninguén sabe cal
// está tocando.
const senPrefixo = [...claves].filter((k) => !k.includes('.'));
ok('⚠️ e todas levan espazo de nomes', senPrefixo.length === 0, senPrefixo.join(' '));

// ⚠️ Os ocos `{n}`, `{nome}`… teñen que ser os MESMOS nos tres
// idiomas: se a tradución inglesa esquece o `{n}`, o número
// desaparece da frase e ninguén o ve ata que alguén cambia de idioma.
const ocos = (v) => (String(v).match(/\{\w+\}/g) || []).sort().join(',');
const descadradas = [];
claves.forEach((k) => {
  const ref = ocos(TEXTOS.gl[k] || '');
  idiomas.forEach((i) => { if (ocos(TEXTOS[i][k] || '') !== ref) descadradas.push(`${k}/${i}`); });
});
ok('⚠️ e os ocos {n} cadran nos tres idiomas', descadradas.length === 0, descadradas.join(' '));

// Medidor de progreso de I02: cantas cadeas leva cada bloque.
const b = bloques('gl');
console.log(`   I02 · ${claves.size} cadeas en ${Object.keys(b).length} bloques: `
  + Object.entries(b).map(([k, n]) => `${k} ${n}`).join(' · '));

// ═══════════════════════════════════════════════════════════════════
// 10 · AS PROBAS CORREN EN CALQUERA MÁQUINA
// ═══════════════════════════════════════════════════════════════════
// ⚠️ Isto xa pasou, e é a peor forma de que pase: os 36 ficheiros de
// probas importaban por ruta absoluta —`/home/…/impro/src/wiki.js`—,
// que é o cartafol dunha máquina concreta. Nesa máquina os 1.773 casos
// pasaban. En calquera outra, e en GitHub Actions, os 36 ficheiros
// petan con `ERR_MODULE_NOT_FOUND` ANTES de correr un só caso.
//
// E non o colle nada máis: `eslint.config.js` só mira `src/**` e o
// `build` non toca `probas/`. Ou sexa que a rede que ten que avisar de
// que algo rompeu era xusto o que estaba roto, e en silencio.
//
// Os módulos van relativos (`../src/…`) e as rutas de disco derívanse
// de `import.meta.url`.
const AQUI = fileURLToPath(new URL('.', import.meta.url));
// Construído por anacos a propósito: escrito enteiro, este ficheiro
// atoparíase a si mesmo.
const rutaDeMaquina = new RegExp(`['"\`]/(${['home', 'Users', 'mnt', 'var', 'tmp'].join('|')})/`);
const atadas = [];
readdirSync(AQUI)
  .filter((n) => /\.(mjs|jsx|js|sh)$/.test(n))
  .forEach((n) => {
    // Só liñas de código, coma no resto do ficheiro: unha ruta citada
    // nun comentario non rompe nada — este mesmo bloque cita a que
    // había.
    codigo(readFileSync(join(AQUI, n), 'utf8')).forEach(({ n: liña, l }) => {
      if (rutaDeMaquina.test(l)) atadas.push(`${n}:${liña}`);
    });
  });
ok('⚠️ ningunha proba atada ao cartafol dunha máquina',
  atadas.length === 0, atadas.slice(0, 10).join(' '));

console.log(f ? `\n${f} FALLOS` : '\n✓ Todos os invariantes do proxecto pasan');
process.exit(f ? 1 : 0);
