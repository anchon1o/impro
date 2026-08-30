// ═══════════════════════════════════════════════════════════════════
// PROBAS · contador do que hai por moderar
// ═══════════════════════════════════════════════════════════════════
// ⚠️ UN CONTADOR QUE MENTE É PEOR QUE NINGÚN CONTADOR.
//
// Se di cero cando hai catorce propostas agardando, deixas de entrar a
// mirar — que é exactamente o problema que este contador viña resolver,
// pero agora con confianza. Así que o que se proba aquí non é que
// sume: é que NON invente e que non tire nada abaixo.
//
//   · Se unha táboa falla, esa cola vale `null` e as outras contan.
//   · O total nunca inclúe o que non se puido contar.
//   · E dise cales fallaron, en vez de calalo.
// ═══════════════════════════════════════════════════════════════════

import { contarPendentes, COLAS } from '../src/pendentes.js';
import { supabase } from '../src/supabase.js';

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };

// Un dobre que responde o que se lle diga por táboa.
const conRespostas = (mapa) => {
  const pedidos = [];
  supabase.from = (taboa) => ({
    select: (cols, opts) => {
      pedidos.push({ taboa, cols, opts });
      return {
        eq: async () => {
          const r = mapa[taboa];
          if (r instanceof Error) return { count: null, error: { message: r.message } };
          return { count: r, error: null };
        },
      };
    },
  });
  return pedidos;
};

// ── 1 · Todo ben ────────────────────────────────────────────────────
let pedidos = conRespostas({ perfis: 2, universo: 5, eventos: 1, reportes: 3 });
let r = await contarPendentes();
ok('súmanse as catro colas', r.total === 11, r.total);
ok('e dise canto hai en cada unha',
  r.por.usuarios === 2 && r.por.universo === 5 && r.por.axenda === 1 && r.por.reportes === 3,
  JSON.stringify(r.por));
ok('sen fallos, a lista de fallos vai baleira', r.fallos.length === 0);

// ⚠️ Cóntase, non se traen as filas. Isto corre cada pouco e en móbil:
// descargar as fichas para logo facer `.length` sería tirar datos.
ok('⚠️ pídese o reconto e ningunha fila',
  pedidos.every((p) => p.opts && p.opts.count === 'exact' && p.opts.head === true),
  JSON.stringify(pedidos.map((p) => p.opts)));
ok('  e faise unha consulta por cola, non máis', pedidos.length === COLAS.length, pedidos.length);

// ── 2 · Unha táboa que falla ────────────────────────────────────────
// ⚠️ O caso importante. Se falta unha migración ou a RLS non deixa, o
// contador ten que seguir servindo para as outras tres.
conRespostas({ perfis: 4, universo: new Error('relation does not exist'), eventos: 2, reportes: 0 });
r = await contarPendentes();
ok('⚠️ unha táboa rota non tira o contador abaixo', r.total === 6, r.total);
ok('  a cola que falla queda en null, non en cero', r.por.universo === null, String(r.por.universo));
ok('⚠️ e o total NON a conta como cero', r.total === 6 && !r.fallos.includes('usuarios'), r.total);
ok('  e dise cal foi', r.fallos.join(',') === 'universo', r.fallos.join(','));

// ── 3 · Todas rotas ─────────────────────────────────────────────────
conRespostas({
  perfis: new Error('x'), universo: new Error('x'), eventos: new Error('x'), reportes: new Error('x'),
});
r = await contarPendentes();
ok('con todo roto o total é cero e os fallos son catro',
  r.total === 0 && r.fallos.length === 4, `${r.total} / ${r.fallos.length}`);

// ── 4 · Nunca lanza ─────────────────────────────────────────────────
// ⚠️ Isto píntase na cabeceira da app. Unha promesa rexeitada aquí
// deixaría a cabeceira sen renderizar: o contador é un adorno útil,
// non pode ser un punto de fallo.
supabase.from = () => { throw new Error('estoupa antes de nada'); };
let lanzou = false;
try { r = await contarPendentes(); } catch { lanzou = true; }
ok('⚠️ non lanza nin cando a consulta estoupa de raíz', !lanzou);
ok('  e devolve algo utilizable', r && r.total === 0 && r.fallos.length === 4, JSON.stringify(r?.fallos));

// ── 5 · As colas apuntan a pestanas que existen ─────────────────────
// O número píntase enriba da pestana de Admin co mesmo id. Se alguén
// renomea unha, o número quedaría flotando sen pestana.
const { readFileSync } = await import('node:fs');
const { fileURLToPath } = await import('node:url');
const admin = readFileSync(fileURLToPath(new URL('../src/tabs/TabAdmin.jsx', import.meta.url)), 'utf8');
const sen = COLAS.filter((c) => !new RegExp(`id:"${c.id}"`).test(admin));
ok('⚠️ cada cola ten a súa pestana en Admin', sen.length === 0, sen.map((c) => c.id).join(' '));

console.log(f ? `\n${f} FALLOS` : '\n✓ Os casos do contador pasan');
process.exit(f ? 1 : 0);
