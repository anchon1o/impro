// ═══════════════════════════════════════════════════════════════════
// PROBAS · taxonomía de Universo
// ═══════════════════════════════════════════════════════════════════
// ⚠️ A LISTA DO CÓDIGO SÓ SE VE SEN CONEXIÓN, E POR ISO ENVELLECE SOA.
//
// As categorías reais viven en `universo_categorias`, na base de datos.
// `UNIVERSO_TIPOS` (datos.js) é a reserva para cando non hai rede.
// Tiña CINCO categorías cando na base de datos xa había OITO, e ninguén
// o notou en meses: só se ve cando falla a conexión, que é xusto cando
// ninguén está mirando se o filtro está completo.
//
// Non podo probar contra Supabase desde aquí. O que si podo é atar as
// dúas fontes que SI están no repo —a lista do código e a migración
// SQL— e esixir que digan o mesmo. Se alguén engade unha categoría só
// nun sitio, isto falla.
// ═══════════════════════════════════════════════════════════════════

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { UNIVERSO_TIPOS } from '../src/datos.js';
import { PLANTILLAS } from '../src/universoModelo.js';

let f = 0;
const ok = (t, c, e = '') => { console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : ' — ' + e)); if (!c) f++; };

const BRUTO = readFileSync(fileURLToPath(new URL('../supabase_universo_taxonomia.sql', import.meta.url)), 'utf8');
// Só as liñas de SQL. O ficheiro cita nos comentarios o que NON se debe
// facer —`array_append`, `verificado`— e sen isto a proba atopábase os
// seus propios avisos e daba positivo. Pasoume ao primeiro intento.
const SQL = BRUTO.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');

// As sete acordadas, escritas a man aquí a propósito: se as collese de
// `UNIVERSO_TIPOS` estaría comparando a lista consigo mesma.
const SETE = ['persoa', 'compañía', 'escola', 'festival', 'proxecto', 'espectáculo', 'espazo'];
const FÓRA = ['colectivo', 'garito', 'formato'];

const doCodigo = UNIVERSO_TIPOS.filter((c) => c.id !== 'todos').map((c) => c.id);

ok('a lista do código ten as sete categorías',
  SETE.every((id) => doCodigo.includes(id)) && doCodigo.length === SETE.length,
  doCodigo.join(' '));

ok('⚠️ e ningunha das retiradas',
  !FÓRA.some((id) => doCodigo.includes(id)),
  doCodigo.filter((id) => FÓRA.includes(id)).join(' '));

ok('vai na orde acordada, coa persoa diante',
  doCodigo.join(' ') === SETE.join(' '), doCodigo.join(' '));

ok('e «Todo» segue a ser a primeira pastilla',
  UNIVERSO_TIPOS[0].id === 'todos');

// ── A migración di o mesmo ──────────────────────────────────────────
ok('a migración crea «espectáculo»',
  /insert into public\.universo_categorias[\s\S]*'espectáculo'/.test(SQL));

// ⚠️ Espectáculo NON leva plantilla propia: vai sobre `proxecto`, que xa
// ten autoría, elenco, estrea e duración. Se alguén lle pon unha
// plantilla inventada, a restrición da base de datos rexéitaa e a
// migración peta á metade.
const mEspect = /\('espectáculo',[^)]*'(entidade|proxecto|evento|lugar)'/.exec(SQL);
ok('e sobre unha plantilla que existe de verdade',
  mEspect && PLANTILLAS[mEspect[1]], mEspect ? mEspect[1] : 'non atopo a plantilla');

FÓRA.forEach((id) => {
  ok(`a migración quita «${id}»`, new RegExp(`'${id}'`).test(SQL));
});

// ⚠️ A orde importa e é fácil de esquecer: se se borra a categoría
// antes de mover as fichas, quedan fichas apuntando a unha categoría
// que xa non existe e desaparecen dos filtros.
const posMover = SQL.indexOf("set tipo = 'compañía'");
const posBorrar = SQL.indexOf('delete from public.universo_categorias');
ok('⚠️ e move as fichas ANTES de borrar as categorías',
  posMover > 0 && posBorrar > posMover, `mover:${posMover} borrar:${posBorrar}`);

// ⚠️ `tags` é jsonb, non text[]: `array_append` daría un erro de tipos.
ok('as etiquetas trátanse como jsonb', SQL.includes("'[\"colectivo\"]'::jsonb"));
ok('e non como array de Postgres', !/array_append/.test(SQL));

// ⚠️ `verificado` é columna XERADA desde `estado`. Escribir nela devolve
// «column can only be updated to DEFAULT», e é o erro que rompe o seed
// vello.
ok('⚠️ e non se escribe en `verificado`, que é xerada',
  !/(insert|update)[\s\S]{0,200}\bverificado\s*=/.test(SQL) && !/\bverificado\b/.test(SQL.split('COMPROBACIÓN')[0]));

// A migración non pode borrar fichas.
ok('⚠️ a migración non borra ningunha ficha',
  !/delete\s+from\s+public\.universo\b(?!_categorias)/i.test(SQL));

console.log(f ? `\n${f} FALLOS` : '\n✓ A taxonomía de Universo cadra nos dous sitios');
process.exit(f ? 1 : 0);
