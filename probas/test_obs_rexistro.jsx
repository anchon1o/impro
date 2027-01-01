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
// PROBAS · rexistro en directo
// ═══════════════════════════════════════════════════════════════════
// ⚠️ ESTA PANTALLA ÚSASE CUNHA ESCENA DIANTE, e iso decide que hai que
// probar. Non que se vexa ben: que non che deixe tirado.
//
//   · Que a aliñación non se poida saltar. É o denominador de todo, e
//     non ten arranxo despois.
//   · Que un evento NON dependa da rede. Se a interface agarda unha
//     resposta, quen observa perde a acción seguinte mirando unha
//     rodiña; e se o evento se perde en silencio, a estatística queda
//     mal sen que ninguén o saiba.
//   · Que desfacer funcione ANTES de que o evento chegase ao servidor.
//     O erro descóbrese medio segundo despois, non cando a rede
//     conteste.
// ═══════════════════════════════════════════════════════════════════

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { ThemeCtx, AuthCtx, LangCtx, TEMAS, completarTema } from '../src/core.jsx';
import { ObsRexistro } from '../src/tabs/ObsRexistro.jsx';
import { rexistrar, desfacer, enviarCola, lerCola } from '../src/estatisticas.js';
import { supabase } from '../src/supabase.js';


let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };
const cadro = () => act(async () => { await new Promise((r) => setTimeout(r, 30)); });

const T = completarTema(TEMAS[0].escuro, 'escuro');
const texto = (n) => {
  const o = [];
  (function w(x) {
    if (x == null) return;
    if (typeof x === 'string' || typeof x === 'number') { o.push(String(x)); return; }
    if (Array.isArray(x)) return x.forEach(w);
    if (x.props && typeof x.props.placeholder === 'string') o.push(x.props.placeholder);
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
const botons = (r) => todos(r.toJSON(), (n) => n.type === 'button');
const boton = (r, txt) => botons(r).find((b) => JSON.stringify(b.children || '').includes(txt));

// ── Datos ───────────────────────────────────────────────────────────
const COMP = { id: 'c1', nome: 'Copa' };
const SESION = { id: 's1', nome: 'Sesión 1' };
const PERSOAS = [
  { id: 'p1', nome: 'Ana', activa: true }, { id: 'p2', nome: 'Brais', activa: true },
];
const METRICAS = [
  { id: 'm1', nome: 'Propón', emoji: '💡', tipo: 'contador', ambito: 'persoa', activa: true, rapida: true, orde: 10 },
  { id: 'm2', nome: 'Protagonista', emoji: '👑', tipo: 'sinon', ambito: 'persoa', activa: true, rapida: true, orde: 20 },
  { id: 'm3', nome: 'Arquivada', tipo: 'contador', ambito: 'persoa', activa: false, arquivada: true, rapida: true, orde: 30 },
];
const IMPROS = [{ id: 'i1', sesion_id: 's1', orde: 10, comezo: null, fin: null }];

const montar = async (improPersoas, lang = 'gl') => {
  let r = null;
  await act(async () => {
    r = TestRenderer.create(
      <ThemeCtx.Provider value={{ T, dark: true, toggle() {}, tema: TEMAS[0], setTema() {}, setDark() {} }}>
        <AuthCtx.Provider value={{ logueado: true, user: { id: 'u1' }, pedirLogin() {}, esAdmin: false }}>
          <LangCtx.Provider value={{ lang, setLang() {} }}>
            <ObsRexistro competicion={COMP} sesion={SESION} impros={IMPROS} persoas={PERSOAS}
              metricas={METRICAS} improPersoas={improPersoas} onCambio={() => {}} />
          </LangCtx.Provider>
        </AuthCtx.Provider>
      </ThemeCtx.Provider>,
    );
  });
  await cadro();
  return r;
};

// ═══ 1 · A ALIÑACIÓN NON SE PODE SALTAR ════════════════════════════
const sen = await montar([]);
const txSen = texto(sen.toJSON());
ok('⚠️ sen aliñación pídese a aliñación, non a botonera',
  txSen.includes('Quen xoga esta impro'), txSen.slice(0, 100));
ok('  e explícase por que, non se dá por sabido',
  txSen.includes('non ten arranxo despois'));
// ⚠️ O que importa: que NON haxa forma de rexistrar nada aínda.
ok('⚠️ e non hai ningún botón de métrica á vista',
  !txSen.includes('Propón') && !txSen.includes('Protagonista'), txSen.slice(0, 140));
ok('  o botón de empezar está desactivado sen ninguén escollido',
  boton(sen, 'Empezar con')?.props.disabled === true);
await act(async () => { sen.unmount(); });

// ═══ 2 · COA ALIÑACIÓN, DOUS TOQUES ════════════════════════════════
const IP = [{ impro_id: 'i1', persoa_id: 'p1' }, { impro_id: 'i1', persoa_id: 'p2' }];
const con = await montar(IP);
const tx = texto(con.toJSON());
ok('coa aliñación aparecen os participantes', tx.includes('Ana') && tx.includes('Brais'));
// ⚠️ As accións non se ven ata tocar a persoa: é o que mantén a
// pantalla lexible cando hai seis xogando.
ok('⚠️ as métricas non se ven ata tocar a persoa', !tx.includes('Propón'), tx.slice(0, 120));

localStorage.removeItem('impro_obs_cola');
await act(async () => { boton(con, 'Ana').props.onClick(); });
await cadro();
const tx2 = texto(con.toJSON());
ok('un toque na persoa abre as súas accións', tx2.includes('Propón') && tx2.includes('Protagonista'));
// ⚠️ Unha métrica arquivada non pode seguir na botonera: os datos
// vellos consérvanse, pero non se rexistran máis.
ok('⚠️ e unha métrica arquivada non aparece', !tx2.includes('Arquivada'));

await act(async () => { boton(con, 'Propón').props.onClick(); });
await cadro();
const tx3 = texto(con.toJSON());
// O texto do evento vén en anacos, así que se comproban os anacos e
// non a frase montada: un espazo de máis non é un fallo.
ok('⚠️ dous toques e o evento xa está rexistrado',
  tx3.includes('Últimos eventos') && tx3.includes('Ana') && tx3.includes('Propón') && tx3.includes('Desfacer'),
  tx3.slice(-160));
ok('  e as accións péchanse soas para o seguinte', !tx3.includes('Protagonista'));
await act(async () => { con.unmount(); });

// ═══ 3 · A CAIXA DE SAÍDA ══════════════════════════════════════════
// ⚠️ Aquí é onde se decide se isto serve nunha sala de verdade.
localStorage.removeItem('impro_obs_cola');
let intentos = 0;
supabase.from = () => ({
  upsert: async () => { intentos++; return { error: { message: 'sen rede' } }; },
  delete: () => ({ eq: async () => ({ error: null }) }),
});

const ev = rexistrar({ competicion_id: 'c1', impro_id: 'i1', persoa_id: 'p1', metrica_id: 'm1', valor: 1 });
ok('⚠️ `rexistrar` devolve ao instante, sen agardar á rede',
  ev && typeof ev.id === 'string' && ev.id.length > 0);
ok('  co seu propio id, feito no aparello', !!ev.id);
ok('  e o evento queda gardado aínda que a rede falle', lerCola().length === 1, lerCola().length);

await enviarCola();
ok('⚠️ e NON se perde ao fallar o envío: queda na cola', lerCola().length === 1, lerCola().length);

// ⚠️ Desfacer ten que funcionar antes de que o evento chegase a
// ningures. Se dependese do servidor, corrixir un erro obrigaría a
// agardar — e o erro descóbrese medio segundo despois.
await desfacer(ev.id);
ok('⚠️ desfacer funciona co evento aínda sen enviar', lerCola().length === 0, lerCola().length);

// Agora coa rede de volta.
const enviados = [];
supabase.from = () => ({
  upsert: async (filas) => { enviados.push(...filas); return { error: null }; },
  delete: () => ({ eq: async () => ({ error: null }) }),
});
const a = rexistrar({ competicion_id: 'c1', metrica_id: 'm1', persoa_id: 'p1' });
const b = rexistrar({ competicion_id: 'c1', metrica_id: 'm1', persoa_id: 'p2' });
await enviarCola();
ok('cando a rede volve, a cola báleirase soa',
  lerCola().length === 0 && enviados.length >= 2, `${lerCola().length} / ${enviados.length}`);
ok('  e cada evento leva o seu id, para non duplicar no reintento',
  enviados.some((x) => x.id === a.id) && enviados.some((x) => x.id === b.id));

// ⚠️ Un reintento non pode crear duplicados: por iso é `upsert` e non
// `insert`. Se un envío chegou e a resposta se perdeu, `insert` daría
// erro de clave duplicada e o evento quedaría atascado para sempre,
// bloqueando todos os de detrás.
// Lese o ficheiro e non `String(funcion)`, porque o envío está nunha
// función interna que non se exporta.
const { readFileSync } = await import('node:fs');
const { fileURLToPath } = await import('node:url');
const fonte = readFileSync(fileURLToPath(new URL('../src/estatisticas.js', import.meta.url)), 'utf8');
const envio = fonte.slice(fonte.indexOf('async function correrCola'));
ok('⚠️ a cola envíase con upsert, non con insert',
  /upsert/.test(envio) && !/\.insert\(/.test(envio), envio.slice(0, 80));

console.log(f ? `\n${f} FALLOS` : '\n✓ Os casos do rexistro en directo pasan');
process.exit(f ? 1 : 0);
