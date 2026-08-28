// ═══════════════════════════════════════════════════════════════════
// LIÑA DE TEMPO DUNHA SESIÓN
// ═══════════════════════════════════════════════════════════════════
// Módulo puro. Convierte unha lista de bloques —de modo ensaio ou dunha
// escaleta— nunha barra horizontal con proporcións, e di en que punto
// dela estamos.
//
// ⚠️ Sepárase da interface para poder probar as contas, que é onde
// están todos os casos raros: bloques sen duración, unha sesión enteira
// sen duracións, un bloque de dúas horas ao lado dun de dous minutos.
// Nada disto se ve pintando a barra; vese cando alguén abre a app cun
// ensaio real.
// ═══════════════════════════════════════════════════════════════════

const num = (v) => {
  if (typeof v === 'number' && Number.isFinite(v) && v > 0) return v;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }
  return 0;
};

// ⚠️ Un bloque sen duración non pode ocupar 0 %: desaparecería da barra
// e ninguén entendería por que falta un paso da sesión. Dáselle un
// mínimo visible, e márcase como `senTempo` para poder pintalo distinto
// —é información real: aínda non se decidiu canto dura—.
export const MINIMO_PCT = 3.5;

export function tramos(bloques, campo = 'm') {
  const bs = (Array.isArray(bloques) ? bloques : []).filter(Boolean);
  if (bs.length === 0) return { tramos: [], totalMin: 0 };

  const mins = bs.map((b) => num(b[campo] !== undefined ? b[campo] : b.duracion));
  const totalMin = mins.reduce((a, x) => a + x, 0);

  // ⚠️ Se NINGÚN bloque ten duración, repártese en partes iguais. A
  // alternativa —non pintar nada— deixaría a barra baleira xusto cando
  // se está montando a sesión, que é cando máis axuda ver a forma.
  if (totalMin <= 0) {
    const p = 100 / bs.length;
    let acum = 0;
    return {
      totalMin: 0,
      tramos: bs.map((b, i) => {
        const t = { b, i, min: 0, senTempo: true, pct: p, desde: acum, ata: acum + p };
        acum += p;
        return t;
      }),
    };
  }

  // Reparto proporcional, coa reserva do mínimo para os que non teñen
  // tempo. O que se lles dá quítaselle ao resto, para que a barra siga
  // sumando 100 e non se saia da caixa.
  const senTempo = mins.filter((m) => m <= 0).length;
  const reservado = senTempo * MINIMO_PCT;
  const restante = Math.max(0, 100 - reservado);

  let acum = 0;
  const out = bs.map((b, i) => {
    const min = mins[i];
    const pct = min > 0 ? (min / totalMin) * restante : MINIMO_PCT;
    const t = { b, i, min, senTempo: min <= 0, pct, desde: acum, ata: acum + pct };
    acum += pct;
    return t;
  });

  // ⚠️ O último estírase ata 100 exactos. Sumando porcentaxes con coma
  // flotante queda un oco de décimas ao final da barra, e vese: un
  // fío do fondo asomando por baixo do último bloque.
  if (out.length) { out[out.length - 1].ata = 100; out[out.length - 1].pct = 100 - out[out.length - 1].desde; }

  return { tramos: out, totalMin };
}

// Onde estamos: que tramo e canta porcentaxe da barra levamos.
// `indice` é o bloque activo e `restanSegundos` o que queda DESE bloque,
// que é o que ten a interface do modo ensaio.
export function posicion(lista, indice, restanSegundos) {
  const ts = lista && lista.tramos ? lista.tramos : [];
  if (ts.length === 0) return { pct: 0, tramo: null };
  const i = Math.max(0, Math.min(Math.round(Number(indice) || 0), ts.length - 1));
  const t = ts[i];
  const totalSeg = t.min * 60;
  // ⚠️ Sen duración non hai avance dentro do bloque: quédase ao
  // principio del. Dividir por cero daría `Infinity` e a marca sairía
  // fóra da barra.
  const feito = totalSeg > 0
    ? Math.max(0, Math.min(1, (totalSeg - Math.max(0, Number(restanSegundos) || 0)) / totalSeg))
    : 0;
  return { pct: t.desde + t.pct * feito, tramo: t, indice: i };
}

// Minutos totais en «1 h 25 min», que é como se din.
export function duracionLexible(minutos) {
  const m = Math.max(0, Math.round(Number(minutos) || 0));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r === 0 ? `${h} h` : `${h} h ${r} min`;
}
