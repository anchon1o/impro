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
// PROBAS · recuperación de contrasinal
// ═══════════════════════════════════════════════════════════════════
// ⚠️ O BUG NON ERA UN ERRO: ERA UNHA METADE QUE FALTABA.
//
// `resetPasswordForEmail()` só MANDA a ligazón. Quen cambia o
// contrasinal é `updateUser()`, e no proxecto non se chamaba nin unha
// vez. Ao premer a ligazón, Supabase crea unha sesión e emite
// `PASSWORD_RECOVERY`; a app collía a sesión, dábase por satisfeita e
// nunca pedía nada. Entrabas, e o contrasinal seguía a ser o vello.
//
// Non petaba, non daba erro e mesmo parecía funcionar —entrabas!—, así
// que a única forma de detectalo é probar as PEZAS que faltaban:
//
//   1 · que o tipo de evento chegue a quen escoita;
//   2 · que exista unha chamada a `updateUser` de verdade;
//   3 · que unha ligazón caducada, que non emite evento ningún, se
//       note igual.
// ═══════════════════════════════════════════════════════════════════

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { ThemeCtx, AuthCtx, LangCtx, TEMAS, completarTema, idiomaGardado, IDIOMA_RESERVA } from '../src/core.jsx';
import { NovoContrasinal } from '../src/auth/NovoContrasinal.jsx';
import { LoginModal } from '../src/auth/LoginModal.jsx';
import { onAuthChange, actualizarContrasinal, avisoDaUrl, limparUrl, traducirErro } from '../src/auth.js';
import { supabase } from '../src/supabase.js';
import { TEXTOS } from '../src/textos.js';


let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };
const cadro = () => act(async () => { await new Promise((r) => setTimeout(r, 20)); });

const T = completarTema(TEMAS[0].escuro, 'escuro');
const marco = (hijo, lang) => (
  <ThemeCtx.Provider value={{ T, dark: true, toggle() {}, tema: TEMAS[0], setTema() {}, setDark() {} }}>
    <AuthCtx.Provider value={{ logueado: true, user: { id: 'u1', email: 'a@b.c' }, pedirLogin() {}, esAdmin: false }}>
      <LangCtx.Provider value={{ lang, setLang() {} }}>{hijo}</LangCtx.Provider>
    </AuthCtx.Provider>
  </ThemeCtx.Provider>
);

const texto = (n) => {
  const o = [];
  (function w(x) {
    if (x == null) return;
    if (typeof x === 'string' || typeof x === 'number') { o.push(String(x)); return; }
    if (Array.isArray(x)) return x.forEach(w);
    if (x.props) ['placeholder', 'title'].forEach((k) => {
      if (typeof x.props[k] === 'string') o.push(x.props[k]);
    });
    if (x.children) w(x.children);
  }(n));
  return o.join(' ');
};
const todos = (n, pred, out = []) => {
  if (!n || typeof n !== 'object') return out;
  if (Array.isArray(n)) { n.forEach((x) => todos(x, pred, out)); return out; }
  if (pred(n)) out.push(n);
  if (n.children) todos(n.children, pred, out);
  return out;
};

// ═══════════════════════════════════════════════════════════════════
// 1 · O TIPO DE EVENTO CHEGA A QUEN ESCOITA
// ═══════════════════════════════════════════════════════════════════
// ⚠️ Isto é o bug enteiro nunha liña. `onAuthChange` recibía
// `(_event, session)` e pasaba só a sesión, así que `PASSWORD_RECOVERY`
// e `SIGNED_IN` eran indistinguibles para a app.
let escoitador = null;
supabase.auth.onAuthStateChange = (cb) => {
  escoitador = cb;
  return { data: { subscription: { unsubscribe() {} } } };
};

const recibido = [];
const parar = onAuthChange((s, evento) => recibido.push({ s, evento }));
escoitador('PASSWORD_RECOVERY', { user: { id: 'u1' } });
escoitador('SIGNED_IN', { user: { id: 'u1' } });

ok('⚠️ o tipo de evento chega ao chamante',
  recibido.length === 2 && recibido[0].evento === 'PASSWORD_RECOVERY',
  JSON.stringify(recibido.map((r) => r.evento)));
ok('  e distínguese dun inicio de sesión normal',
  recibido[0].evento !== recibido[1].evento);
ok('  a sesión segue chegando igual', !!recibido[0].s?.user?.id);
parar();

// ═══════════════════════════════════════════════════════════════════
// 2 · A CHAMADA QUE FALTABA
// ═══════════════════════════════════════════════════════════════════
let pedido = null;
supabase.auth.updateUser = async (campos) => { pedido = campos; return { error: null }; };

const r = await actualizarContrasinal('un_contrasinal_novo');
ok('⚠️ `updateUser` chámase de verdade', pedido !== null, 'non se chamou');
ok('  e mándalle o contrasinal', pedido?.password === 'un_contrasinal_novo', JSON.stringify(pedido));
ok('  e devolve ok', r.ok === true && r.error === null);

supabase.auth.updateUser = async () => ({ error: { message: 'New password should be different from the old password.' } });
const r2 = await actualizarContrasinal('o_de_sempre');
ok('un erro de Supabase devólvese como clave',
  r2.ok === false && r2.error === 'auth.erroMesmoContrasinal', r2.error);

// ⚠️ Devolve claves, non frases: o módulo é puro e non sabe o idioma.
ok('e as claves de erro existen nos seis idiomas',
  ['auth.erroCredenciais', 'auth.erroCurto', 'auth.erroMesmoContrasinal', 'auth.erroSesion']
    .every((k) => Object.keys(TEXTOS).every((l) => TEXTOS[l][k])));
// ⚠️ O que non recoñece devólvese CRÚ, a mantenta: un erro en inglés que
// se poida buscar é mellor que un «erro descoñecido» que non di nada.
ok('e un erro descoñecido pasa tal cal, sen inventar',
  traducirErro('Something odd from GoTrue') === 'Something odd from GoTrue');

// ═══════════════════════════════════════════════════════════════════
// 3 · A LIGAZÓN CADUCADA, QUE NON EMITE EVENTO NINGÚN
// ═══════════════════════════════════════════════════════════════════
// ⚠️ Este é o caso que máis se parece a «non funciona»: Supabase non
// chama a ninguén, só deixa `#error=…` na URL. Sen lelo, premer unha
// ligazón vella non fai absolutamente nada visible.
const conHash = (h) => { window.location.hash = h; };

// ⚠️ O contedor de probas non ten `history`. Póñoo aquí facendo o que
// fai un navegador de verdade —`replaceState` a unha URL sen fragmento
// LIMPA o fragmento—, para que o caso de abaixo poida fallar: se
// `limparUrl()` deixase de chamarse, o hash quedaría e vríase.
window.location.pathname = window.location.pathname || '/';
window.history = {
  replaceState(_e, _t, url) {
    if (typeof url === 'string' && !url.includes('#')) window.location.hash = '';
  },
};

conHash('');
ok('sen fragmento non hai aviso', avisoDaUrl() === null);
conHash('#access_token=abc&type=recovery');
ok('unha ligazón boa tampouco dá aviso', avisoDaUrl() === null, avisoDaUrl());
conHash('#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');
ok('⚠️ unha ligazón caducada si', avisoDaUrl() === 'auth.ligazonCaducada', avisoDaUrl());
conHash('#error=server_error&error_description=algo');
ok('  e outro fallo dá o aviso xenérico', avisoDaUrl() === 'auth.ligazonErro', avisoDaUrl());

limparUrl();
ok('⚠️ e o fragmento límpase, ou recargar repetiría o aviso',
  !window.location.hash || window.location.hash.length < 2, window.location.hash);

// ═══════════════════════════════════════════════════════════════════
// 4 · O PANEL
// ═══════════════════════════════════════════════════════════════════
supabase.auth.updateUser = async () => ({ error: null });

const montar = async (props, lang) => {
  let ren = null;
  await act(async () => { ren = TestRenderer.create(marco(<NovoContrasinal {...props} />, lang)); });
  await cadro();
  return ren;
};

const pGl = await montar({}, 'gl');
const pEn = await montar({}, 'en');
ok('o panel está no seu idioma',
  texto(pGl.toJSON()).includes('Gardar o contrasinal') && texto(pEn.toJSON()).includes('Save the password'));
ok('⚠️ e non ten claves crúas',
  !/\b(auth|comun)\.\w/.test(texto(pEn.toJSON())),
  (texto(pEn.toJSON()).match(/\b(auth|comun)\.\w+/g) || []).join(' '));

// ⚠️ A confirmación non é adorno: nunha recuperación non hai contrasinal
// vello que avise do erro. Se te trabucas escribindo, quedas fóra outra
// vez e coa ligazón do correo xa gastada.
const campos = todos(pGl.toJSON(), (n) => n.type === 'input');
ok('hai dous campos, non un', campos.length === 2, campos.length);

await act(async () => { campos[0].props.onChange({ target: { value: 'contrasinal1' } }); });
await act(async () => { campos[1].props.onChange({ target: { value: 'contrasinal2' } }); });
const boton = todos(pGl.toJSON(), (n) => n.type === 'button')[0];
await act(async () => { boton.props.onClick(); });
await cadro();
ok('⚠️ dous contrasinais distintos non se gardan',
  texto(pGl.toJSON()).includes('non son iguais'), texto(pGl.toJSON()).slice(-120));

// E curto tampouco.
const c2 = todos(pGl.toJSON(), (n) => n.type === 'input');
await act(async () => { c2[0].props.onChange({ target: { value: 'abc' } }); });
await act(async () => { c2[1].props.onChange({ target: { value: 'abc' } }); });
await act(async () => { todos(pGl.toJSON(), (n) => n.type === 'button')[0].props.onClick(); });
await cadro();
ok('nin un de menos de 6', texto(pGl.toJSON()).includes('6 caracteres'));

// ⚠️ De modal NON leva Cancelar: se se puidese pechar, quedarías dentro
// co contrasinal vello e a recuperación seguiría sen servir de nada.
const modal = await montar({ modal: true }, 'gl');
const txModal = texto(modal.toJSON());
ok('⚠️ de modal non hai forma de saír sen poñelo',
  !txModal.includes('Cancelar'), txModal.slice(-80));
ok('  e explica de onde vén', txModal.includes('ligazón do email'));
const embebido = texto((await montar({ onCancelar() {} }, 'gl')).toJSON());
ok('  pero en Axustes si se pode cancelar', embebido.includes('Cancelar'));

// ═══════════════════════════════════════════════════════════════════
// 5 · O MODAL DE ACCESO, FÓRA DO CONTEXTO DE IDIOMA
// ═══════════════════════════════════════════════════════════════════
// ⚠️ `LoginModal` móntase desde `AuthGate`, que envolve a app e queda
// FÓRA de `LangCtx`. Por iso estaba sen traducir: non había de onde
// sacar o idioma. Aquí próbase SEN contexto, que é como corre de verdade.
const senCtx = async (props) => {
  let ren = null;
  await act(async () => {
    ren = TestRenderer.create(
      <ThemeCtx.Provider value={{ T, dark: true, toggle() {}, tema: TEMAS[0], setTema() {}, setDark() {} }}>
        <LoginModal onClose={() => {}} {...props} />
      </ThemeCtx.Provider>,
    );
  });
  await cadro();
  return texto(ren.toJSON());
};

const sinLang = await senCtx({});
ok('⚠️ o modal de acceso funciona sen contexto de idioma',
  !/\b(auth|comun)\.\w/.test(sinLang),
  (sinLang.match(/\b(auth|comun)\.\w+/g) || []).slice(0, 3).join(' '));
ok('  e sae no idioma de reserva', sinLang.includes(TEXTOS[IDIOMA_RESERVA]['auth.esquecin']),
  idiomaGardado());

// ⚠️ E o aviso da ligazón caducada ten que verse AO ABRIR: se non, non
// hai maneira de saber por que premer a ligazón non fixo nada.
const conAviso = await senCtx({ aviso: 'auth.ligazonCaducada' });
ok('⚠️ e amosa o aviso da ligazón caducada ao abrir',
  conAviso.includes(TEXTOS[IDIOMA_RESERVA]['auth.ligazonCaducada'].slice(0, 20)),
  conAviso.slice(0, 90));

// ═══════════════════════════════════════════════════════════════════
// 6 · O IDIOMA POR DEFECTO
// ═══════════════════════════════════════════════════════════════════
// ⚠️ Había dous `ls.get('impro_lang','es')` espallados: quen nunca
// escollera idioma arrancaba a app en CASTELÁN, nunha app galega. É o
// mesmo B81 dado a volta, e non daba erro ningún.
ok('⚠️ sen idioma gardado, a reserva é a mesma que a de t()',
  idiomaGardado() === IDIOMA_RESERVA, idiomaGardado());

console.log(f ? `\n${f} FALLOS` : '\n✓ Os casos de recuperación pasan');
process.exit(f ? 1 : 0);
