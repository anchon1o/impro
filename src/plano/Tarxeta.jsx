// ═══════════════════════════════════════════════════════════════════
// PLANO · tarxeta para apuntes
// ═══════════════════════════════════════════════════════════════════
// O plano preparado para SAÍR DA PANTALLA: imprimir, pegar nun caderno
// ou mandar por mensaxe.
//
// ⚠️ Non é «exportar máis grande». É outro documento: título, o que se
// busca, os momentos en fila e unha lenda de quen é quen. Un plano solto
// nun papel non se entende sen a lenda —tres círculos de cores non din
// nada— e ese é xusto o momento no que non se pode preguntar.
//
// ⚠️ RENDERIZADOR PURO, e reutiliza `VistaPlanta` tal cal. Non hai un
// segundo debuxo do escenario: é o mesmo compoñente incrustado. Foi
// para isto para o que se fixeron puras as vistas.
// ═══════════════════════════════════════════════════════════════════

import { VistaPlanta } from './VistaPlanta.jsx';
import { cor, textoSobre } from './paleta.js';
import { secuencia, elementosDaCapa } from './modelo.js';

const W = 1400;
const H = 900;

// ⚠️ SVG NON PARTE LIÑAS. Un texto longo sae nunha soa liña e
// desbórdase fóra do lenzo sen aviso: no navegador vese cortado, e no
// PNG simplemente non está. Hai que partilo a man.
export function envolver(texto, porLiña = 78, maxLiñas = 3) {
  const palabras = String(texto || '').trim().split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return [];
  const liñas = [];
  let actual = '';
  for (const p of palabras) {
    const proba = actual ? `${actual} ${p}` : p;
    if (proba.length > porLiña && actual) { liñas.push(actual); actual = p; } else actual = proba;
    if (liñas.length === maxLiñas) break;
  }
  if (liñas.length < maxLiñas && actual) liñas.push(actual);
  // Se sobra texto, dise cun reticente en vez de cortar a media palabra.
  const usadas = liñas.join(' ').split(/\s+/).length;
  if (usadas < palabras.length && liñas.length) {
    liñas[liñas.length - 1] = `${liñas[liñas.length - 1]}…`;
  }
  return liñas;
}

// ⚠️ Máximo catro momentos. Con cinco, cada un baixa de 300 px e as
// figuras xa non se distinguen; é mellor dicir que hai máis que
// amosalos todos ilexibles.
const MAX_MOMENTOS = 4;

export function Tarxeta({ plano, paleta, capa = 'escenico' }) {
  const orde = secuencia(plano);
  const momentos = orde.slice(0, MAX_MOMENTOS);
  const sobran = orde.length - momentos.length;

  const titulo = plano.nome || 'Plano';
  const notas = envolver(plano.notas, 88, 2);

  const actores = elementosDaCapa(plano, 'escenico').filter((e) => e.tipo === 'actor');
  const hayRecorridos = plano.recorridos.some((r) => r.puntos.length >= 2);
  const hayFoco = plano.momentos.some((m) => Object.values(m.colocacion || {}).some((c) => c.foco));

  // Reparto do ancho. Cun só momento vai grande e centrado: unha
  // tarxeta dun plano estático non ten que parecer unha secuencia
  // á que lle faltan pasos.
  const arriba = 200 + (notas.length * 34);
  const oco = H - arriba - 190;
  const n = Math.max(1, momentos.length);
  const anchoDisp = W - 120;
  const sep = 26;
  const anchoCada = n === 1 ? Math.min(760, anchoDisp) : (anchoDisp - sep * (n - 1)) / n;
  const altoCada = Math.min(oco, anchoCada * 0.75);
  const x0 = n === 1 ? (W - anchoCada) / 2 : 60;

  const t = (v) => ({ fontFamily: paleta.fonte, fill: v });

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet"
      style={{ display: 'block', touchAction: 'none' }}
      data-vista="tarxeta"
      xmlns="http://www.w3.org/2000/svg"
    >
      {paleta.fondo && <rect x="0" y="0" width={W} height={H} fill={paleta.fondo} />}

      <text x="60" y="104" {...t(paleta.texto)} fontSize="52" fontWeight="700">{titulo}</text>
      {notas.map((l, i) => (
        <text key={i} x="60" y={152 + i * 34} {...t(paleta.textoTenue)} fontSize="25">{l}</text>
      ))}
      <path d={`M60 ${arriba - 46} h${W - 120}`} stroke={paleta.reixa} strokeWidth="2" fill="none" />

      {momentos.map((m, i) => {
        const x = x0 + i * (anchoCada + sep);
        return (
          <g key={m.id}>
            <VistaPlanta
              plano={plano} momentoId={m.id} paleta={paleta} capa={capa}
              base={700} margeCotas={false} verOutraCapa={false}
              idp={`tx-${m.id}`}
              encaixe={{ x, y: arriba, ancho: anchoCada, alto: altoCada }}
            />
            <circle cx={x + 26} cy={arriba + 24} r="19" fill={paleta.seleccion} />
            <text
              x={x + 26} y={arriba + 24} {...t(textoSobre(paleta.seleccion))}
              fontSize="22" fontWeight="700" textAnchor="middle" dominantBaseline="central"
            >
              {i + 1}
            </text>
            {m.nome && (
              <text x={x + 54} y={arriba + altoCada + 32} {...t(paleta.textoTenue)} fontSize="22">
                {m.nome.slice(0, 28)}
              </text>
            )}
          </g>
        );
      })}

      {sobran > 0 && (
        <text x={W - 60} y={arriba + altoCada + 32} {...t(paleta.textoTenue)} fontSize="22" textAnchor="end">
          +{sobran} máis
        </text>
      )}

      {/* ── Lenda ──────────────────────────────────────────────────
          ⚠️ Tres círculos de cores non din nada nun papel, e no papel
          é onde xa non se pode preguntar. */}
      <path d={`M60 ${H - 132} h${W - 120}`} stroke={paleta.reixa} strokeWidth="2" fill="none" />
      {actores.slice(0, 6).map((el, i) => {
        const x = 60 + i * 215;
        const c = cor(paleta, el.cor);
        return (
          <g key={el.id}>
            <circle cx={x + 16} cy={H - 88} r="16" fill={c} />
            {typeof el.numero === 'number' && (
              <text
                x={x + 16} y={H - 88} {...t(textoSobre(c))} fontSize="18" fontWeight="700"
                textAnchor="middle" dominantBaseline="central"
              >
                {el.numero}
              </text>
            )}
            <text x={x + 42} y={H - 81} {...t(paleta.texto)} fontSize="23">
              {(el.nome || `Persoa ${el.numero || i + 1}`).slice(0, 14)}
            </text>
          </g>
        );
      })}

      <g transform={`translate(60 ${H - 38})`}>
        {hayRecorridos && (
          <>
            <path d="M0 0 h56" stroke={paleta.textoTenue} strokeWidth="3" strokeDasharray="10 8" fill="none" />
            <path d="M56 -6 L70 0 L56 6 Z" fill={paleta.textoTenue} />
            <text x="82" y="7" {...t(paleta.textoTenue)} fontSize="21">Recorrido</text>
          </>
        )}
        <g transform="translate(240 0)">
          <path d="M0 -7 L16 0 L0 7 Z" fill={paleta.textoTenue} />
          <text x="28" y="7" {...t(paleta.textoTenue)} fontSize="21">Mirada</text>
        </g>
        {hayFoco && (
          <g transform="translate(400 0)">
            <circle cx="10" cy="0" r="13" fill={paleta.foco} opacity="0.3" />
            <circle cx="10" cy="0" r="5" fill={paleta.foco} />
            <text x="34" y="7" {...t(paleta.textoTenue)} fontSize="21">Foco</text>
          </g>
        )}
      </g>
    </svg>
  );
}
