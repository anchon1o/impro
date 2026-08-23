// ═══════════════════════════════════════════════════════════════════
// PLANO · lista de canles (input list)
// ═══════════════════════════════════════════════════════════════════
// ⚠️ ISTO É O QUE SE MANDA Á SALA. O debuxo serve para situar; esta
// lista é a que se imprime e se pega na mesa de son.
//
// Renderizador puro, coma as demais vistas: recibe plano e paleta.
// ═══════════════════════════════════════════════════════════════════

import { listaDeCanles, NOMES_SOPORTE, resumoTecnico } from './tecnico.js';
import { envolver } from './Tarxeta.jsx';

const W = 1000;
const FILA = 46;
const CAB = 210;

export function ListaCanles({ plano, paleta }) {
  const L = listaDeCanles(plano);
  const R = resumoTecnico(plano);
  const notas = envolver(plano.notas, 74, 1);

  // ⚠️ O alto depende do número de filas. Un lenzo fixo ou corta a
  // lista por abaixo ou deixa medio folio baleiro cando hai tres micros.
  const H = Math.max(420, CAB + Math.max(1, L.filas.length) * FILA + 90);
  const t = (v) => ({ fontFamily: paleta.fonte, fill: v });

  const cols = [
    { x: 60, w: 74, et: 'Canle' },
    { x: 140, w: 300, et: 'Que é' },
    { x: 450, w: 210, et: 'Modelo' },
    { x: 668, w: 150, et: 'Pé' },
    { x: 824, w: 116, et: '+48V' },
  ];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet"
      style={{ display: 'block', touchAction: 'none' }}
      data-vista="lista"
      xmlns="http://www.w3.org/2000/svg"
    >
      {paleta.fondo && <rect x="0" y="0" width={W} height={H} fill={paleta.fondo} />}

      <text x="60" y="86" {...t(paleta.texto)} fontSize="42" fontWeight="700">{plano.nome || 'Plano'}</text>
      <text x="60" y="122" {...t(paleta.textoTenue)} fontSize="23">Lista de canles</text>
      {notas[0] && <text x="60" y="154" {...t(paleta.textoTenue)} fontSize="21">{notas[0]}</text>}

      {/* ⚠️ O aviso de canles repetidos vai ARRIBA E EN VERMELLO. Un
          rider con dous micros no mesmo canle é peor que non mandar
          rider: o técnico monta segundo o papel. Se o aviso fose unha
          nota ao pé, ninguén o vería. */}
      {L.repetidos.length > 0 && (
        <>
          <rect x="60" y={CAB - 74} width={W - 120} height="38" rx="8" fill={paleta.seleccion} opacity="0.14" />
          <text x="76" y={CAB - 49} {...t('#c0392b')} fontSize="21" fontWeight="700">
            Canles repetidos: {L.repetidos.join(', ')} — hai que resolvelos antes de mandar isto.
          </text>
        </>
      )}

      {/* Cabeceira */}
      {cols.map((c) => (
        <text key={c.et} x={c.x} y={CAB - 12} {...t(paleta.textoTenue)} fontSize="19" fontWeight="700">{c.et}</text>
      ))}
      <path d={`M60 ${CAB} h${W - 120}`} stroke={paleta.chanBorde} strokeWidth="2" fill="none" />

      {L.filas.length === 0 && (
        <text x={W / 2} y={CAB + 60} {...t(paleta.textoTenue)} fontSize="23" textAnchor="middle">
          Aínda non hai nada de son neste plano.
        </text>
      )}

      {L.filas.map((fi, i) => {
        const y = CAB + i * FILA;
        return (
          <g key={fi.id}>
            {i % 2 === 1 && <rect x="60" y={y + 6} width={W - 120} height={FILA - 6} fill={paleta.reixa} opacity="0.25" />}
            {fi.duplicado && <rect x="60" y={y + 6} width={W - 120} height={FILA - 6} fill="#c0392b" opacity="0.16" />}
            <text
              x={cols[0].x} y={y + 34} {...t(fi.canle === null ? paleta.textoTenue : paleta.texto)}
              fontSize="23" fontWeight="700"
            >
              {/* ⚠️ Un guión, non un oco: un oco lese como «esta fila
                  está mal copiada», e un guión como «falta poñelo». */}
              {fi.canle === null ? '—' : fi.canle}
            </text>
            <text x={cols[1].x} y={y + 34} {...t(paleta.texto)} fontSize="22">{fi.nome.slice(0, 30)}</text>
            <text x={cols[2].x} y={y + 34} {...t(paleta.textoTenue)} fontSize="21">{fi.modelo.slice(0, 20)}</text>
            <text x={cols[3].x} y={y + 34} {...t(paleta.textoTenue)} fontSize="21">
              {fi.soporte === 'ningun' ? '' : NOMES_SOPORTE[fi.soporte]}
            </text>
            {fi.alimentacion && (
              <text x={cols[4].x} y={y + 34} {...t(paleta.texto)} fontSize="21" fontWeight="700">+48V</text>
            )}
          </g>
        );
      })}

      <path d={`M60 ${H - 62} h${W - 120}`} stroke={paleta.reixa} strokeWidth="2" fill="none" />
      <text x="60" y={H - 30} {...t(paleta.textoTenue)} fontSize="20">
        {L.total} {L.total === 1 ? 'entrada' : 'entradas'}
        {L.senCanle > 0 && ` · ${L.senCanle} sen asignar`}
        {R.watios ? ` · ${R.watios} W` : ''}
        {R.porSubcapa.filter((x) => x.subcapa !== 'audio').map((x) => ` · ${x.nome}: ${x.n}`).join('')}
      </text>
    </svg>
  );
}
