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
// PROBAS · liña de tempo da impro
// ═══════════════════════════════════════════════════════════════════
// ⚠️ UN GRÁFICO NON PETA CANDO ESTÁ MAL: DEBUXA ALGO.
//
// Un punto na posición equivocada, unha escala inventada ou unha fila
// que falta non dan erro ningún: dan unha imaxe que parece correcta e
// da que alguén vai sacar conclusións sobre unha persoa. Por iso aquí
// non se comproba «que se pinte», senón ONDE cae cada cousa.
// ═══════════════════════════════════════════════════════════════════

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { ThemeCtx, LangCtx, TEMAS, completarTema } from '../src/core.jsx';
import { ObsLiñaTempo } from '../src/tabs/ObsLiñaTempo.jsx';


let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };

const T = completarTema(TEMAS[0].escuro, 'escuro');
const todos = (n, pred, out = []) => {
  if (!n || typeof n !== 'object') return out;
  if (Array.isArray(n)) { n.forEach((x) => todos(x, pred, out)); return out; }
  if (pred(n)) out.push(n);
  if (n.children) todos(n.children, pred, out);
  return out;
};
const texto = (n) => {
  const o = [];
  (function w(x) {
    if (x == null) return;
    if (typeof x === 'string' || typeof x === 'number') { o.push(String(x)); return; }
    if (Array.isArray(x)) return x.forEach(w);
    if (x.children) w(x.children);
  }(n));
  return o.join(' ');
};

const T0 = '2026-08-30T20:00:00.000Z';
const en = (segundos) => new Date(new Date(T0).getTime() + segundos * 1000).toISOString();

const PERSOAS = [{ id: 'p1', nome: 'Ana' }, { id: 'p2', nome: 'Brais' }, { id: 'p3', nome: 'Fóra' }];
const METRICAS = [{ id: 'm1', nome: 'Propón', emoji: '💡' }, { id: 'm2', nome: 'Nega', emoji: '🚫' }];
const IP = [{ impro_id: 'i1', persoa_id: 'p1' }, { impro_id: 'i1', persoa_id: 'p2' }];

const pinta = (props) => {
  let r = null;
  act(() => {
    r = TestRenderer.create(
      <ThemeCtx.Provider value={{ T, dark: true, toggle() {}, tema: TEMAS[0], setTema() {}, setDark() {} }}>
        <LangCtx.Provider value={{ lang: 'gl', setLang() {} }}>
          <ObsLiñaTempo persoas={PERSOAS} metricas={METRICAS} improPersoas={IP} ancho={560} {...props} />
        </LangCtx.Provider>
      </ThemeCtx.Provider>,
    );
  });
  return r;
};

// ── 1 · Sen datos suficientes, dise ─────────────────────────────────
// ⚠️ Non se debuxa unha escala inventada. Un gráfico que aparenta ser
// correcto e non o é fai máis dano que un oco.
ok('sen `comezo` non se debuxa nada, dise',
  texto(pinta({ impro: { id: 'i1' }, eventos: [] }).toJSON()).includes('non se empezou'),
  texto(pinta({ impro: { id: 'i1' }, eventos: [] }).toJSON()));
ok('e sen aliñación tampouco',
  texto(pinta({ impro: { id: 'i9', comezo: T0 }, eventos: [] }).toJSON()).includes('non hai a quen'));

// ── 2 · Onde cae cada punto ─────────────────────────────────────────
const IMPRO = { id: 'i1', comezo: T0, fin: en(120) };
const EVENTOS = [
  { id: 'e1', impro_id: 'i1', persoa_id: 'p1', metrica_id: 'm1', ts: T0 },        // 0 s
  { id: 'e2', impro_id: 'i1', persoa_id: 'p1', metrica_id: 'm2', ts: en(60) },    // metade
  { id: 'e3', impro_id: 'i1', persoa_id: 'p2', metrica_id: 'm1', ts: en(120) },   // final
  { id: 'e4', impro_id: 'iX', persoa_id: 'p1', metrica_id: 'm1', ts: en(30) },    // outra impro
];
const r = pinta({ impro: IMPRO, eventos: EVENTOS });
const marcas = todos(r.toJSON(), (n) => n.type === 'text' && String(n.children?.[0] || '').match(/[💡🚫]/));
ok('píntase un marcador por evento desta impro', marcas.length === 3, marcas.length);

// ⚠️ O evento doutra impro non pode aparecer aquí. É o erro máis fácil
// de cometer filtrando, e o máis difícil de ver: sae un punto de máis.
ok('⚠️ e o evento doutra impro NON se cola', marcas.length === 3);

const MARXE = 82; const UTIL = 560 - 82 - 10;
const xs = marcas.map((m) => Number(m.props.x)).sort((a, b) => a - b);
ok('⚠️ o do segundo 0 vai ao principio da escala', Math.abs(xs[0] - MARXE) < 1, xs[0]);
ok('⚠️ o da metade vai á metade', Math.abs(xs[1] - (MARXE + UTIL / 2)) < 1, xs[1]);
ok('⚠️ e o do final, ao final', Math.abs(xs[2] - (MARXE + UTIL)) < 1, xs[2]);

// ── 3 · O emoji identifica a métrica ────────────────────────────────
// Con seis métricas farían falta seis cores distinguibles nos oito
// temas. O emoji lese igual en todos e non precisa lenda.
const emojis = marcas.map((m) => texto(m)).join('');
ok('cada marcador leva o emoji da súa métrica',
  emojis.includes('💡') && emojis.includes('🚫'), emojis);

// ── 4 · Quen xogou e non fixo nada ──────────────────────────────────
// ⚠️ A fila baleira NON se oculta: quen xogou e non rexistrou nada é
// precisamente o que hai que ver. Se se escondese, o gráfico só
// amosaría a quen xa se lle nota.
const soAna = pinta({ impro: IMPRO, eventos: [EVENTOS[0]] });
const tx = texto(soAna.toJSON());
ok('⚠️ quen xogou sen eventos segue tendo fila', tx.includes('Brais') && tx.includes('sen eventos'), tx);
ok('  e quen non xogou non aparece', !tx.includes('Fóra'));

// ── 5 · Nada de cores a man ─────────────────────────────────────────
const cru = JSON.stringify(r.toJSON());
ok('⚠️ ningunha cor escrita a man no gráfico',
  !/#[0-9a-fA-F]{6}\b/.test(cru.replace(new RegExp(Object.values(T).filter((v) => typeof v === 'string' && v.startsWith('#')).map((v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g'), '')),
  (cru.match(/#[0-9a-fA-F]{6}/g) || []).slice(0, 4).join(' '));

// ── 6 · Unha impro que segue en marcha ──────────────────────────────
// Sen `fin`, a escala chega ata o último evento máis un pouco: non se
// pode inventar canto vai durar.
const viva = pinta({ impro: { id: 'i1', comezo: T0 }, eventos: [EVENTOS[0], EVENTOS[1]] });
const vivas = todos(viva.toJSON(), (n) => n.type === 'text' && String(n.children?.[0] || '').match(/[💡🚫]/));
ok('unha impro sen rematar tamén se debuxa', vivas.length === 2, vivas.length);
ok('  e o último evento non queda pegado ao bordo',
  Number(vivas[1].props.x) < 560 - 10, vivas[1].props.x);

console.log(f ? `\n${f} FALLOS` : '\n✓ Os casos da liña de tempo pasan');
process.exit(f ? 1 : 0);
