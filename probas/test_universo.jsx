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
// PROBAS · Universo (I02)
// ═══════════════════════════════════════════════════════════════════
// ⚠️ QUE SIGA IGUAL EN GALEGO NON PROBA NADA. A proba é que CAMBIE.
//
// Unha área «traducida» na que ninguén mirou o resultado noutro idioma
// vese igual en galego que antes, e as probas pasan. Por iso aquí todo
// se monta polo menos dúas veces, e o que se comproba é a diferenza.
//
// E os dous fallos silenciosos que hai que pillar:
//
//   1 · A CLAVE CRÚA. `t()` remata en `|| key`, así que unha clave mal
//       escrita non peta: píntase `universo.form.cidade` en minúscula no
//       medio do formulario. Aquí ningún texto pode conter «universo.».
//
//   2 · A ETIQUETA CONXELADA. As etiquetas dos campos veñen dun array
//       de datos (`universoModelo.js`). Se se resolvesen ao declaralas,
//       quedarían no idioma que houbese ao cargar o módulo e cambiar de
//       idioma non faría nada. Por iso se monta o formulario en inglés
//       e se comproba que os NOMES DOS CAMPOS tamén cambiaron.
// ═══════════════════════════════════════════════════════════════════

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { ThemeCtx, AuthCtx, LangCtx, TEMAS, completarTema } from '../src/core.jsx';
import { TabUniverso } from '../src/tabs/TabUniverso.jsx';
import { UniversoForm } from '../src/tabs/UniversoForm.jsx';
import { PLANTILLAS, CAMPOS_COMUNS, LIGAZONS, validarFicha } from '../src/universoModelo.js';
import { TEXTOS } from '../src/textos.js';


let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };
const cadro = () => act(async () => { await new Promise((r) => setTimeout(r, 30)); });

const T = completarTema(TEMAS[0].escuro, 'escuro');
const marco = (hijo, lang, auth = {}) => (
  <ThemeCtx.Provider value={{ T, dark: true, toggle() {}, tema: TEMAS[0], setTema() {}, setDark() {} }}>
    <AuthCtx.Provider value={{ logueado: false, user: null, pedirLogin() {}, esAdmin: false, ...auth }}>
      <LangCtx.Provider value={{ lang, setLang() {} }}>{hijo}</LangCtx.Provider>
    </AuthCtx.Provider>
  </ThemeCtx.Provider>
);

// Todo o texto visible dunha árbore renderizada, incluídos os
// atributos que se len: un `placeholder` sen traducir vese igual de ben
// que unha etiqueta sen traducir.
const texto = (n) => {
  const o = [];
  (function w(x) {
    if (x == null) return;
    if (typeof x === 'string' || typeof x === 'number') { o.push(String(x)); return; }
    if (Array.isArray(x)) return x.forEach(w);
    if (x.props) ['placeholder', 'title', 'alt'].forEach((k) => {
      if (typeof x.props[k] === 'string') o.push(x.props[k]);
    });
    if (x.children) w(x.children);
  }(n));
  return o.join(' ');
};

const montar = async (hijo, lang, auth) => {
  let r = null;
  await act(async () => { r = TestRenderer.create(marco(hijo, lang, auth)); });
  await cadro();
  const tx = texto(r.toJSON());
  await act(async () => { r.unmount(); });
  return tx;
};

// ═══════════════════════════════════════════════════════════════════
// 1 · A PORTADA DE UNIVERSO
// ═══════════════════════════════════════════════════════════════════
const gl = await montar(<TabUniverso />, 'gl');
const en = await montar(<TabUniverso />, 'en');
const ca = await montar(<TabUniverso />, 'ca');

ok('en galego vese en galego', gl.includes('Engadir entrada') && gl.includes('Fichas'));
ok('en inglés vese en inglés', en.includes('Add an entry') && en.includes('Cards'));
ok('e en catalán, en catalán', ca.includes('Afegeix una entrada') && ca.includes('Fitxes'));

// ⚠️ O caso que importa: que a portada NON siga en galego cando o
// idioma é outro. Comprobar só que aparece a cadea inglesa non chega:
// podería estar a pintar as dúas.
ok('⚠️ e en inglés NON queda texto galego', !en.includes('Engadir entrada') && !en.includes('Fichas'));
ok('⚠️ nin en catalán', !ca.includes('Engadir entrada'));

ok('a presentación da área tamén cambia',
  gl.includes('Coñeces algunha máis') && en.includes('Know another one'));

// ═══════════════════════════════════════════════════════════════════
// 2 · NINGUNHA CLAVE CRÚA Á VISTA
// ═══════════════════════════════════════════════════════════════════
// ⚠️ `t()` devolve a clave cando non atopa a cadea, e iso píntase sen
// dar erro ningún. É o fallo máis fácil de cometer traducindo e o máis
// difícil de ver: parece unha etiqueta rara, non un erro.
[['gl', gl], ['en', en], ['ca', ca]].forEach(([id, tx]) => {
  ok(`⚠️ ningunha clave crúa á vista en ${id}`,
    !/universo\.\w/.test(tx) && !/comun\.\w/.test(tx),
    (tx.match(/\b(universo|comun)\.\w+/g) || []).slice(0, 4).join(' '));
});

// ═══════════════════════════════════════════════════════════════════
// 3 · O FORMULARIO, E AS ETIQUETAS QUE VEÑEN DUN ARRAY
// ═══════════════════════════════════════════════════════════════════
const CATS = [{ id: 'sala', nome: 'Sala', emoji: '🏠', plantilla: 'lugar' }];
const form = (lang) => montar(
  <UniversoForm cats={CATS} logueado={false} onEnviar={() => {}} onCancelar={() => {}} />, lang);

const fGl = await form('gl');
const fEn = await form('en');
const fIt = await form('it');

ok('o formulario en galego', fGl.includes('Propoñer unha entrada') && fGl.includes('Enviar proposta'));
ok('e en inglés', fEn.includes('Propose an entry') && fEn.includes('Send proposal'));
ok('e en italiano', fIt.includes('Proponi una voce'));

// ⚠️ Estas son as que quedan conxeladas se se resolven ao declarar:
// «Aforo» e «Enderezo» non están no JSX, veñen de PLANTILLAS.lugar.
ok('⚠️ as etiquetas dos campos veñen dun array e AÍNDA ASÍ cambian',
  fGl.includes('Aforo') && fEn.includes('Capacity') && !fEn.includes('Aforo'));
ok('⚠️ e a etiqueta da propia plantilla tamén',
  fGl.includes('Lugar') && fEn.includes('Venue'));

// As pistas dos campos de ligazón son outro array.
ok('as pistas das ligazóns tamén cambian',
  fGl.includes('@usuario') && fEn.includes('@username'));

ok('⚠️ e no formulario tampouco hai claves crúas',
  !/universo\.\w/.test(fEn) && !/comun\.\w/.test(fEn),
  (fEn.match(/\b(universo|comun)\.\w+/g) || []).slice(0, 4).join(' '));

// ═══════════════════════════════════════════════════════════════════
// 4 · A VALIDACIÓN DEVOLVE CLAVES, NON FRASES
// ═══════════════════════════════════════════════════════════════════
// ⚠️ `validarFicha` está nun módulo puro que non sabe o idioma. Se
// armase a frase alí, sairía sempre en galego —e sen dar erro, que é o
// que fai que ninguén se decate ata que un usuario o conta.
const erros = validarFicha({ nome: '', desc: '', tipo: 'sala' }, CATS[0]);
ok('unha ficha baleira dá erros', erros.length >= 2, erros.length);
ok('⚠️ e cada erro é unha clave, non unha frase',
  erros.every((e) => e.clave && e.campoClave && e.msg === undefined),
  JSON.stringify(erros[0]));
ok('as claves dos erros existen nas seis táboas',
  erros.every((e) => Object.keys(TEXTOS).every((l) => TEXTOS[l][e.clave] && TEXTOS[l][e.campoClave])));

// ═══════════════════════════════════════════════════════════════════
// 5 · O MODELO NON GARDA TEXTO
// ═══════════════════════════════════════════════════════════════════
// ⚠️ Se alguén engade un campo novo á plantilla e lle escribe a
// etiqueta a man, non falla nada: sae en galego nos seis idiomas. Aquí
// esíxese que TODA etiqueta do modelo sexa unha clave que exista.
const claves = [
  ...CAMPOS_COMUNS.map((c) => c.etiqueta),
  ...LIGAZONS.flatMap((L) => [L.etiqueta, L.pista]),
  ...Object.values(PLANTILLAS).flatMap((p) => [p.etiqueta, p.axuda, ...p.campos.map((c) => c.etiqueta)]),
];
const soltas = claves.filter((k) => !k || !k.startsWith('universo.'));
ok(`as ${claves.length} etiquetas do modelo son claves`, soltas.length === 0, soltas.join(' '));

const faltan = [];
claves.forEach((k) => Object.keys(TEXTOS).forEach((l) => { if (!TEXTOS[l][k]) faltan.push(`${k}/${l}`); }));
ok('e todas existen nos seis idiomas', faltan.length === 0, faltan.slice(0, 6).join(' '));

// ⚠️ E que existan non abonda: dúas linguas coa mesma cadea adoitan ser
// unha copia sen traducir. Non é erro por si só —«Emoji» é «Emoji» en
// todas—, pero se pasase coa maioría, é que non se traduciu.
const distintas = claves.filter((k) => TEXTOS.en[k] !== TEXTOS.gl[k]).length;
ok('e a maioría din algo distinto en inglés que en galego',
  distintas > claves.length * 0.6, `${distintas} de ${claves.length}`);

// ═══════════════════════════════════════════════════════════════════
// 6 · BALEIRO NON É O MESMO QUE SEN CONEXIÓN
// ═══════════════════════════════════════════════════════════════════
// ⚠️ ISTO PARECEU UNHA PERDA DE DATOS E NON O ERA.
//
// `cargarUniverso()` recibía un catálogo de 27 fichas escritas en
// `datos.js` e devolvíao sempre que a táboa viñese baleira. Así, coa
// base de datos sen sementar, a pestana víase CHEA. E no intre en que
// alguén creaba a súa primeira ficha, `data.length > 0` e as 27
// desaparecían de golpe.
//
// Non se borrou nada nunca: deixou de substituírse. Pero desde fóra é
// idéntico a que alguén che baleirase o directorio.
//
// A regra do proxecto xa o dicía en dous sitios —«unha táboa baleira
// non é un erro, distinguir cargando/baleiro/sen conexión» e «sen
// catálogo de reserva no código: se falta contido, dise»—. Aquí
// esíxese.
const universo = await import('../src/universo.js');
const { supabase } = await import('../src/supabase.js');

const conResposta = (r) => {
  supabase.from = () => ({
    select: () => ({ order: async () => r }),
  });
};

conResposta({ data: [], error: null });
const baleiro = await universo.cargarUniverso();
ok('⚠️ unha táboa baleira dise, non se disimula',
  baleiro.motivo === 'baleiro' && baleiro.entradas.length === 0, JSON.stringify(baleiro.motivo));

// ⚠️ O caso que importa: NON pode aparecer contido que non está gardado.
ok('⚠️ e non se inventa un catálogo desde o código',
  baleiro.entradas.length === 0, `${baleiro.entradas.length} fichas saídas de ningures`);

conResposta({ data: [{ id: '1', nome: 'Unha', tipo: 'persoa', descricion: 'x', estado: 'publicada' }], error: null });
const cheo = await universo.cargarUniverso();
ok('con fichas de verdade, motivo «ok»', cheo.motivo === 'ok' && cheo.entradas.length === 1, cheo.motivo);

conResposta({ data: null, error: { message: 'sen rede' } });
const caido = await universo.cargarUniverso();
ok('⚠️ e un fallo de consulta NON se confunde con baleiro',
  caido.motivo !== 'baleiro', caido.motivo);
ok('  a caché si vale: son fichas reais que se viron aquí',
  caido.motivo === 'cache' && caido.entradas.length === 1, caido.motivo);

localStorage.removeItem('impro_universo_cache');
conResposta({ data: null, error: { message: 'sen rede' } });
const nada = await universo.cargarUniverso();
ok('  e sen caché dise que non se puido', nada.motivo === 'sen-rede', nada.motivo);

// ⚠️ E que non volva. `UNIVERSO_DATA` sacouse de `datos.js` unha vez as
// 27 fichas estiveron na base de datos. Repoñelo «por se acaso» é
// repoñer B90 enteiro: a pestana volvería verse chea sen haber nada
// gardado, e volvería baleirarse soa á primeira ficha que alguén crease.
const datosJs = readFileSync(fileURLToPath(new URL('../src/datos.js', import.meta.url)), 'utf8');
ok('⚠️ non hai catálogo de Universo escrito no código',
  !/export const UNIVERSO_DATA/.test(datosJs));
const universoJs = readFileSync(fileURLToPath(new URL('../src/universo.js', import.meta.url)), 'utf8');
ok('  nin `universo.js` tira de `datos.js`', !/from '\.\/datos\.js'/.test(universoJs));

console.log(f ? `\n${f} FALLOS` : '\n✓ Os casos de Universo pasan');
process.exit(f ? 1 : 0);
