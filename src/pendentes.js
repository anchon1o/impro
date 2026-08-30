// ═══════════════════════════════════════════════════════════════════
// pendentes.js — canto hai por moderar
// ═══════════════════════════════════════════════════════════════════
// Hai catro colas de moderación —contas por aprobar, fichas de
// Universo, eventos da axenda e reportes— e ata agora había que entrar
// nas catro pestanas a mirar unha por unha. Isto cóntaas.
//
// ⚠️ CÓNTANSE, NON SE TRAEN. `head: true` con `count: 'exact'` fai que
// Postgres devolva o número e ningunha fila. Isto execútase cada pouco
// e en móbil: traer as filas para logo facer `.length` sería descargar
// datos que ninguén vai ler.
//
// ⚠️ E NUNCA LANZA. Se unha das táboas non existe —porque falta unha
// migración— ou a RLS non deixa, esa cola devolve `null` e as outras
// contan igual. Un contador é un adorno útil: non pode tirar a
// cabeceira da app enteira, que é o que pasaría se unha promesa
// rexeitase.

import { supabase } from './supabase.js';

// As catro colas, coa pestana de Admin á que hai que ir.
export const COLAS = [
  { id: 'usuarios', taboa: 'perfis', columna: 'aprobado', valor: false },
  { id: 'universo', taboa: 'universo', columna: 'estado', valor: 'pendente' },
  { id: 'axenda', taboa: 'eventos', columna: 'estado', valor: 'pendente' },
  { id: 'reportes', taboa: 'reportes', columna: 'estado', valor: 'aberto' },
];

async function contar({ taboa, columna, valor }) {
  try {
    const { count, error } = await supabase
      .from(taboa)
      .select('id', { count: 'exact', head: true })
      .eq(columna, valor);
    if (error) throw error;
    return typeof count === 'number' ? count : 0;
  } catch (e) {
    // Un aviso na consola e nada máis: quen mira a app non ten que
    // enterarse de que unha táboa vai mal por un contador.
    console.warn(`[pendentes] ${taboa}:`, e?.message);
    return null;
  }
}

/**
 * Devolve `{ total, por: {usuarios, universo, axenda, reportes}, fallos }`.
 *
 * ⚠️ `total` suma só o que se puido contar. Se unha cola falla, o total
 * queda curto e `fallos` dio. Preferible a un número inventado: un
 * contador que mente é peor que un contador que falta, porque decides
 * non entrar a mirar.
 */
export async function contarPendentes() {
  const res = await Promise.all(COLAS.map((c) => contar(c)));
  const por = {};
  let total = 0;
  const fallos = [];
  COLAS.forEach((c, i) => {
    por[c.id] = res[i];
    if (res[i] === null) fallos.push(c.id); else total += res[i];
  });
  return { total, por, fallos };
}
