// ============================================================
// tabs/ObsLiñaTempo.jsx — a impro vista no tempo
// ============================================================
// SVG a man, sen librería: son catro contas e unha escala. `recharts`
// sumaría entre 150 e 400 kB para debuxar puntos nunha liña.
//
// Unha fila por persoa, cada evento no minuto en que pasou. O que se ve
// dun golpe non é canto fixo cadaquén —iso xa está na táboa— senón
// CANDO: quen abre e desaparece, quen entra ao final, os ocos onde non
// pasou nada, e os momentos en que se amontoou todo.
//
// ⚠️ O marcador é o EMOJI DA MÉTRICA, non unha cor.
// Con seis métricas farían falta seis cores distinguibles nos oito
// temas —catro presets por día e noite— e que ademais non chocasen coas
// semánticas. O emoji lese igual en todos, non precisa lenda e xa o
// escolliches ti ao crear a métrica.

import { useTheme, t, useLang, FONT_MONO } from '../core.jsx';

const ALTO_FILA = 26;
const MARXE_ESQ = 82;
const MARXE_DER = 10;
const ALTO_EIXE = 18;

const dous = (n) => String(n).padStart(2, '0');
const reloxo = (s) => `${dous(Math.floor(s / 60))}:${dous(Math.round(s % 60))}`;

export function ObsLiñaTempo({ impro, eventos, persoas, metricas, improPersoas, ancho = 560 }) {
  const { T } = useTheme();
  const { lang } = useLang() || {};

  // ⚠️ Sen `comezo` non hai liña de tempo posible, e dise en vez de
  // debuxar unha escala inventada. Un gráfico que aparenta ser correcto
  // e non o é fai máis dano que un oco.
  if (!impro?.comezo) {
    return (
      <p style={{ color: T.text4, fontSize: '0.8rem', margin: '0.4rem 0' }}>
        {t(lang, 'obs.senComezo')}
      </p>
    );
  }

  const t0 = new Date(impro.comezo).getTime();
  const fin = impro.fin ? new Date(impro.fin).getTime() : null;

  const daImpro = (eventos || [])
    .filter((e) => e.impro_id === impro.id && e.ts)
    .map((e) => ({ ...e, s: (new Date(e.ts).getTime() - t0) / 1000 }))
    .filter((e) => e.s >= 0);

  // A escala chega ata onde rematase a impro ou ata o último evento, o
  // que sexa maior: se a impro segue en marcha, non hai fin coñecido.
  const ultimo = daImpro.reduce((m, e) => Math.max(m, e.s), 0);
  const dur = Math.max(30, fin ? (fin - t0) / 1000 : ultimo + 10);

  const filas = persoas.filter((p) => (improPersoas || [])
    .some((x) => x.impro_id === impro.id && x.persoa_id === p.id));

  if (filas.length === 0) {
    return (
      <p style={{ color: T.text4, fontSize: '0.8rem', margin: '0.4rem 0' }}>
        {t(lang, 'obs.senAliñacionLiña')}
      </p>
    );
  }

  const util = ancho - MARXE_ESQ - MARXE_DER;
  const x = (s) => MARXE_ESQ + (s / dur) * util;
  const alto = filas.length * ALTO_FILA + ALTO_EIXE + 6;

  // Marcas cada 30 s mentres non pasen de doce; se non, cada minuto.
  const paso = dur / 30 > 12 ? 60 : 30;
  const marcas = [];
  for (let s = 0; s <= dur; s += paso) marcas.push(s);

  const emojiDe = (id) => metricas.find((m) => m.id === id)?.emoji || '•';
  const nomeDe = (id) => metricas.find((m) => m.id === id)?.nome || '';

  return (
    <svg viewBox={`0 0 ${ancho} ${alto}`} width="100%" role="img"
      aria-label={t(lang, 'obs.liñaTempo')} style={{ display: 'block', overflow: 'visible' }}>
      {/* Reixa */}
      {marcas.map((s) => (
        <g key={s}>
          <line x1={x(s)} y1={0} x2={x(s)} y2={alto - ALTO_EIXE}
            stroke={T.border} strokeWidth="1" />
          <text x={x(s)} y={alto - 5} fill={T.text4} fontSize="9"
            fontFamily={FONT_MONO} textAnchor="middle">{reloxo(s)}</text>
        </g>
      ))}

      {filas.map((p, i) => {
        const y = i * ALTO_FILA + ALTO_FILA / 2;
        const seus = daImpro.filter((e) => e.persoa_id === p.id);
        return (
          <g key={p.id}>
            <line x1={MARXE_ESQ} y1={y} x2={ancho - MARXE_DER} y2={y}
              stroke={T.border2} strokeWidth="1" />
            <text x={MARXE_ESQ - 8} y={y + 4} fill={T.text2} fontSize="11"
              textAnchor="end">{p.nome}</text>
            {seus.map((e) => (
              <text key={e.id} x={x(e.s)} y={y + 5} fontSize="13" textAnchor="middle">
                {emojiDe(e.metrica_id)}
                <title>{`${reloxo(e.s)} · ${p.nome} · ${nomeDe(e.metrica_id)}`}</title>
              </text>
            ))}
            {/* ⚠️ Unha fila baleira NON se oculta. Quen xogou e non fixo
                nada rexistrable é precisamente o que hai que ver: se se
                escondese, o gráfico só amosaría a quen xa se lle nota. */}
            {seus.length === 0 && (
              <text x={MARXE_ESQ + 6} y={y + 4} fill={T.text4} fontSize="9">
                {t(lang, 'obs.nadaNesta')}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
