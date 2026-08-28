// ═══════════════════════════════════════════════════════════════════
// PLANO · vista de planta
// ═══════════════════════════════════════════════════════════════════
// ⚠️ RENDERIZADOR PURO. Sen estado, sen `useTheme`, sen manexadores de
// eventos propios. Recibe o plano, o momento, unha paleta e unhas
// unidades, e devolve SVG.
//
// Iso é o que fai que o mesmo compoñente sirva para tres cousas que
// doutro xeito serían tres implementacións que se desincronizan:
//   · o editor
//   · a miniatura da lista
//   · a exportación a PNG/SVG (PL1c)
//
// ⚠️ E É O QUE FAI POSIBLE EXPORTAR EN CLARO ESTANDO EN TEMA ESCURO.
// Se lese o tema por dentro, habería que cambiar o tema da app enteira
// para xerar unha imaxe.
//
// ⚠️ A capa de selección NON está aquí: vai por riba, no editor. Se os
// tiradores se debuxasen dentro, aparecerían na imaxe exportada.
// ═══════════════════════════════════════════════════════════════════

import {
  unidades, aUnidades, tamUnidades, liñasReixa, normalizarReixa,
  centroCela, etiquetaCela, num, camiño,
} from './xeometria.js';
import { cor, textoSobre } from './paleta.js';
import { colocacionDe, elementosDaCapa } from './modelo.js';
import { simbolo, FiguraPlanta } from './iconosPlano.jsx';
import { SimboloPixel } from './EditorIcona.jsx';

// ── Cotas ──────────────────────────────────────────────────────────
function Cotas({ escenario, u, paleta }) {
  const t = Math.max(11, u.W * 0.026);
  const g = u.W * 0.028;
  const fmt = (m) => `${num(m, 0).toFixed(2).replace('.', ',')} m`;
  const linea = { stroke: paleta.cota, strokeWidth: Math.max(1, u.W * 0.0016), fill: 'none' };
  return (
    <g pointerEvents="none">
      {/* ⚠️ A cota do ancho vai polo FORO, non polo proscenio. Arriba
          está o público, e é a zona que máis se mira do plano: unha
          liña de cota cruzándoa estorba xusto onde importa. */}
      <path d={`M0 ${u.H + g} h${u.W}`} {...linea} />
      <path d={`M0 ${u.H + g - 5} v10 M${u.W} ${u.H + g - 5} v10`} {...linea} />
      <text x={u.W / 2} y={u.H + g + 8} fill={paleta.cota} fontSize={t} fontFamily={paleta.fonte} textAnchor="middle" dominantBaseline="hanging">{fmt(escenario.anchoM)}</text>
      {/* Fondo, á dereita */}
      <path d={`M${u.W + g} 0 v${u.H}`} {...linea} />
      <path d={`M${u.W + g - 5} 0 h10 M${u.W + g - 5} ${u.H} h10`} {...linea} />
      <text
        x={u.W + g + 8} y={u.H / 2} fill={paleta.cota} fontSize={t}
        fontFamily={paleta.fonte} textAnchor="middle"
        transform={`rotate(90 ${u.W + g + 8} ${u.H / 2})`}
      >
        {fmt(escenario.fondoM)}
      </text>
    </g>
  );
}

// ── Reixa ──────────────────────────────────────────────────────────
function Reixa({ escenario, u, paleta }) {
  const R = normalizarReixa(escenario.reixa);
  if (!R.visible) return null;
  const L = liñasReixa(R);
  const gr = Math.max(0.8, u.W * 0.0014);
  const t = Math.max(10, u.W * 0.022);
  return (
    <g pointerEvents="none">
      {L.verticais.map((v) => <path key={`v${v}`} d={`M${v * u.W} 0 v${u.H}`} stroke={paleta.reixa} strokeWidth={gr} fill="none" />)}
      {L.horizontais.map((h) => <path key={`h${h}`} d={`M0 ${h * u.H} h${u.W}`} stroke={paleta.reixa} strokeWidth={gr} fill="none" />)}
      {R.numeracion !== 'nengunha' && Array.from({ length: R.cols * R.filas }, (_, i) => {
        const c = aUnidades(centroCela(i, R), u);
        // ⚠️ AO MEDIO DA CELA, GRANDE E AO FONDO.
        //
        // Estaban na esquina para que non quedasen debaixo dun actor.
        // Pero un número de cela é un dato de FONDO —é o nome do sitio,
        // como o nome dunha rúa nun mapa— e na esquina lese peor
        // xustamente cando máis fai falta: de lonxe, nun ensaio, cun
        // iPad enriba dunha mesa.
        //
        // Ao medio e a case tres veces o tamaño lese dun golpe, e vai
        // por baixo de todo o demais, así que un actor tápao sen que
        // moleste: os elementos píntanse despois.
        return (
          <text
            key={i} x={c.x} y={c.y}
            fill={paleta.reixaTexto} fontSize={Math.max(18, u.W * 0.058)}
            fontFamily={paleta.fonte} fontWeight="700"
            textAnchor="middle" dominantBaseline="central"
            opacity="0.34"
          >
            {etiquetaCela(i, R.numeracion)}
          </text>
        );
      })}
    </g>
  );
}

// ── Un elemento ────────────────────────────────────────────────────
function Elemento({ el, c, u, paleta, seleccionado, onPointerDown, refsAnim }) {
  const rexistrar = (clave) => (refsAnim ? (n) => {
    if (!refsAnim.current) return;
    if (n) refsAnim.current.set(clave, n); else refsAnim.current.delete(clave);
  } : undefined);
  const p = aUnidades(c, u);
  const corEl = cor(paleta, el.cor);
  const s = tamUnidades(el.ancho, u);
  const manexo = onPointerDown ? { onPointerDown: (e) => onPointerDown(e, el.id), style: { cursor: el.bloqueado ? 'not-allowed' : 'grab' } } : { pointerEvents: 'none' };

  // ⚠️ `visible:false` non se debuxa, pero o elemento SEGUE existindo
  // no documento: é alguén que aínda non entrou ou que xa saíu, non
  // alguén borrado.
  if (!c.visible) return null;

  const foco = c.foco ? (
    <circle cx={0} cy={0} r={s * 1.5} fill={paleta.foco} opacity="0.16" />
  ) : null;

  if (el.tipo === 'actor') {
    const r = s / 2;
    const num1 = el.numero;
    return (
      <g transform={`translate(${p.x} ${p.y})`} opacity={c.opacidade === undefined ? 1 : c.opacidade} ref={rexistrar(el.id)} {...manexo}>
        {foco}
        {/* A proa da mirada. Vai FÓRA do grupo xirado do corpo porque a
            postura pode cambiar a silueta e a mirada non depende dela.
            ⚠️ Con `mirada: null` non se debuxa: un actor sen mirada
            definida non pode aparecer apuntando ao leste. */}
        {c.mirada !== null && (
          <g transform={`rotate(${c.mirada})`} ref={rexistrar(`${el.id}:mirada`)}>
            <path
              d={`M${r * 0.9} 0 L${r * 2.05} ${-r * 0.42} L${r * 2.05} ${r * 0.42} Z`}
              fill={corEl} opacity="0.9"
            />
          </g>
        )}
        {/* ⚠️ Bordo de contraste. Coas cores con nome hai un NEGRO e un
            BRANCO: sen bordo, o negro desaparece no tema escuro e o
            branco no claro, e é xusto o actor que máis se busca. */}
        <circle cx={0} cy={0} r={r * 1.06} fill="none" stroke={paleta.fondo || '#ffffff'} strokeWidth={r * 0.16} opacity="0.85" />
        <g color={corEl}><FiguraPlanta r={r} postura={c.postura} /></g>
        {typeof num1 === 'number' && (
          <text
            x={0} y={0} fill={textoSobre(corEl)} fontSize={r * 1.05} fontWeight="700"
            fontFamily={paleta.fonte} textAnchor="middle" dominantBaseline="central"
            pointerEvents="none"
          >
            {num1}
          </text>
        )}
        {el.nome && (
          <text
            x={0} y={r + Math.max(12, u.W * 0.03)} fill={paleta.texto}
            fontSize={Math.max(11, u.W * 0.024)} fontFamily={paleta.fonte}
            textAnchor="middle" pointerEvents="none"
          >
            {el.nome}
          </text>
        )}
        {seleccionado && <circle cx={0} cy={0} r={r * 1.62} fill="none" stroke={paleta.seleccion} strokeWidth={Math.max(1.5, u.W * 0.004)} strokeDasharray={`${r * 0.35} ${r * 0.26}`} />}
      </g>
    );
  }

  // Obxectos e técnicos: símbolo cenital escalado desde a caixa de 100.
  // ⚠️ Se o elemento trae símbolo propio, é ese e non o do catálogo: o
  // catálogo é o punto de partida, non a última palabra.
  // ⚠️ Orde de preferencia: emoji > símbolo propio debuxado > catálogo.
  // O que escolleu quen fixo o plano gaña sempre sobre o de serie.
  const propio = el.simboloPx && el.simboloPx.px;
  const sim = simbolo(el.simbolo);
  const k = s / 100;
  return (
    <g transform={`translate(${p.x} ${p.y}) rotate(${c.rotacion})`} opacity={c.opacidade === undefined ? 1 : c.opacidade} ref={rexistrar(el.id)} {...manexo}>
      {foco}
      {el.emoji
        ? (
          <text
            x={0} y={0} fontSize={s} textAnchor="middle" dominantBaseline="central"
            // ⚠️ Non se rota co elemento: un emoji xirado 90° lese coma
            // un erro, non coma un obxecto de lado.
            transform={`rotate(${-c.rotacion})`}
          >
            {el.emoji}
          </text>
        )
        : propio
          ? <g transform={`translate(${-s / 2} ${-s / 2}) scale(${s / 32})`}><SimboloPixel px={el.simboloPx.px} size={32} cor={corEl} /></g>
          : <g transform={`scale(${k}) translate(-50 -50)`} color={corEl}>{sim.d}</g>}
      {el.nome && (
        <text
          x={0} y={s * 0.62 + Math.max(10, u.W * 0.026)} fill={paleta.textoTenue}
          fontSize={Math.max(10, u.W * 0.022)} fontFamily={paleta.fonte}
          textAnchor="middle" pointerEvents="none"
        >
          {el.nome}
        </text>
      )}
      {seleccionado && <rect x={-s * 0.62} y={-s * 0.62} width={s * 1.24} height={s * 1.24} rx={s * 0.1} fill="none" stroke={paleta.seleccion} strokeWidth={Math.max(1.5, u.W * 0.004)} strokeDasharray={`${s * 0.14} ${s * 0.1}`} />}
    </g>
  );
}

// ── Recorridos ─────────────────────────────────────────────────────
// ⚠️ O punteado faise con `strokeDasharray`, non debuxando segmento a
// segmento: un trazo a man de 40 puntos convertido en 40 segmentos son
// 40 nodos que hai que reconciliar en cada repintado.
const TRAZOS = { punteado: '14 11', raiado: '30 14', continuo: null };

function Recorridos({ plano, paleta, u, idp, seleccion, onPointerDown }) {
  const rs = plano.recorridos.filter((r) => r.puntos.length >= 2);
  if (rs.length === 0) return null;
  const gr = Math.max(2, u.W * 0.005);
  return (
    <g>
      <defs>
        {rs.filter((r) => r.frechaFinal).map((r) => (
          // ⚠️ O id do marcador leva PREFIXO. `url(#id)` resólvese en
          // todo o documento, non dentro do <svg>: se o debuxo visible
          // e o agochado de exportar usan o mesmo id, a frecha da imaxe
          // sae coa cor do tema en vez de coa paleta de exportación.
          <marker
            key={r.id} id={`${idp}-f-${r.id}`} markerWidth="6" markerHeight="6"
            refX="4.6" refY="3" orient="auto" markerUnits="strokeWidth"
          >
            <path d="M0 0.6 L5.4 3 L0 5.4 Z" fill={cor(paleta, r.cor || 'muted', paleta.textoTenue)} />
          </marker>
        ))}
      </defs>
      {rs.map((r) => {
        const pts = r.puntos.map((p) => aUnidades(p, u));
        const c = r.elementoId
          ? cor(paleta, (plano.elementos.find((e) => e.id === r.elementoId) || {}).cor, paleta.textoTenue)
          : paleta.textoTenue;
        const dash = TRAZOS[r.estilo];
        return (
          <g key={r.id}>
            {/* Liña grosa invisible por baixo: acertarlle cun dedo a
                unha liña de 3 px é imposible. Isto dálle 22 px de
                acerto sen que se vexa. */}
            {onPointerDown && (
              <path
                d={camiño(pts, r.tension)} fill="none" stroke="transparent"
                strokeWidth={gr * 5} strokeLinecap="round"
                onPointerDown={(e) => onPointerDown(e, r.id)}
                style={{ cursor: 'pointer' }}
              />
            )}
            <path
              d={camiño(pts, r.tension)} fill="none" stroke={c}
              strokeWidth={seleccion === r.id ? gr * 1.7 : gr}
              strokeLinecap="round" strokeLinejoin="round"
              strokeDasharray={dash || undefined}
              markerEnd={r.frechaFinal ? `url(#${idp}-f-${r.id})` : undefined}
              opacity={seleccion === r.id ? 1 : 0.9}
              pointerEvents="none"
            />
            {seleccion === r.id && pts.map((p, i) => (
              <circle key={i} cx={p.x} cy={p.y} r={gr * 0.9} fill={paleta.seleccion} pointerEvents="none" />
            ))}
          </g>
        );
      })}
    </g>
  );
}

// ═══════════════════════════════════════════════════════════════════

export function VistaPlanta({
  plano, momentoId, paleta, capa = 'escenico',
  seleccion = null, onPointerDownElemento = null, onPointerDownFondo = null,
  base = 1000, verOutraCapa = true, margeCotas = true,
  // ⚠️ `idp` distingue os ids de <marker> entre o debuxo visible e o
  // agochado de exportar. Sen iso, as frechas da imaxe saen coa cor do
  // tema, porque `url(#id)` resólvese en todo o documento.
  idp = 'v', refTrazo = null, onPointerDownRecorrido = null, seleccionRecorrido = null,
  // ⚠️ Durante a reprodución as posicións non veñen do momento: veñen
  // interpoladas do animador. `colocacions` sobreponse; `refsAnim`
  // recolle os nodos para poder escribirlles o `transform` directo, sen
  // pasar por React.
  colocacions = null, refsAnim = null,
  // Filtro de subcapa técnica. Null = todo.
  subcapa = null,
  // ⚠️ Para poder incrustar esta vista dentro doutro SVG (a tarxeta de
  // apuntes). Un `<svg>` anidado con `width="100%"` resólvese contra o
  // lenzo de fóra, non contra o oco que se lle dá: sen isto, as catro
  // miniaturas da tarxeta pintaríanse todas a tamaño completo, unha
  // enriba doutra.
  encaixe = null,
}) {
  const u = unidades(plano.escenario, base);
  const cotas = plano.escenario.cotas && margeCotas;
  // Marxe para as cotas. Sen ela, a cota do ancho sae fóra da viewBox y
  // non se ve: é o típico «funciona pero falta a metade de arriba».
  const m = cotas ? u.W * 0.075 : u.W * 0.012;
  const vb = `${-m} ${-m} ${u.W + m * 2} ${u.H + m * 2}`;

  // ⚠️ Píntase primeiro a capa que NON está activa, e apagada. Vela
  // axuda a colocar —un micro colócase respecto de onde está a xente—
  // pero non pode competir coa que estás a editar nin recoller toques.
  const outra = capa === 'escenico' ? 'tecnico' : 'escenico';
  // ⚠️ O filtro agocha, pero NON desactiva: un elemento que non se ve
  // segue existindo no documento e segue na lista de canles. Se
  // filtrar borrase, alguén perdería medio rider por ter posto un
  // filtro e esquecelo.
  const daCapa = elementosDaCapa(plano, capa)
    .filter((el) => !subcapa || capa !== 'tecnico' || el.subcapa === subcapa);
  const daOutra = verOutraCapa ? elementosDaCapa(plano, outra) : [];

  const pinta = (el, interactivo) => {
    const c = (colocacions && colocacions[el.id]) || colocacionDe(plano, momentoId, el.id);
    if (!c) return null;
    return (
      <Elemento
        key={el.id} el={el} c={c} u={u} paleta={paleta} refsAnim={refsAnim}
        seleccionado={interactivo && seleccion === el.id}
        onPointerDown={interactivo && !el.bloqueado ? onPointerDownElemento : null}
      />
    );
  };

  return (
    <svg
      viewBox={vb}
      x={encaixe ? encaixe.x : undefined}
      y={encaixe ? encaixe.y : undefined}
      width={encaixe ? encaixe.ancho : '100%'}
      height={encaixe ? encaixe.alto : '100%'}
      preserveAspectRatio="xMidYMid meet"
      // ⚠️ `touch-action: none` ou Safari fai scroll e zoom da PÁXINA ao
      // arrastrar un actor, e o plano móvese enteiro debaixo do dedo.
      style={{ display: 'block', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}
      // Identifica de que debuxo se trata: o do editor, o agochado de
      // exportar ou unha miniatura. Serve tamén para poder distinguilos
      // nas probas sen depender do tamaño.
      data-vista={idp}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* ⚠️ `fondo: null` na paleta transparente significa NON debuxar o
          rectángulo. Debuxalo invisible non vale: seguiría collendo os
          clics no SVG exportado. */}
      {paleta.fondo && <rect x={-m} y={-m} width={u.W + m * 2} height={u.H + m * 2} fill={paleta.fondo} />}
      {paleta.chan && (
        <rect
          x={0} y={0} width={u.W} height={u.H} fill={paleta.chan}
          onPointerDown={onPointerDownFondo ? (e) => onPointerDownFondo(e) : undefined}
        />
      )}
      <Reixa escenario={plano.escenario} u={u} paleta={paleta} />
      {cotas && <Cotas escenario={plano.escenario} u={u} paleta={paleta} />}

      <Recorridos
        plano={plano} paleta={paleta} u={u} idp={idp}
        seleccion={seleccionRecorrido} onPointerDown={onPointerDownRecorrido}
      />

      <g opacity="0.28" pointerEvents="none">{daOutra.map((el) => pinta(el, false))}</g>
      <g>{daCapa.map((el) => pinta(el, true))}</g>

      {/* O bordo vai ENRIBA de todo: se vai debaixo, un elemento pegado
          ao bordo tápao e o escenario parece aberto por ese lado. */}
      {/* ⚠️ O TRAZO EN CURSO vai fóra da árbore de React: cada
          `pointermove` engadindo un punto ao estado repintaría o
          documento enteiro. Escríbese por `ref` e só ao soltar entra
          no plano. Non se renderiza ao exportar porque alí non se
          pasa `refTrazo`. */}
      {refTrazo && (
        <path
          ref={refTrazo} d="" fill="none" stroke={paleta.seleccion}
          strokeWidth={Math.max(2, u.W * 0.005)} strokeLinecap="round"
          strokeLinejoin="round" strokeDasharray="14 11" pointerEvents="none"
        />
      )}

      <rect
        x={0} y={0} width={u.W} height={u.H} fill="none"
        stroke={paleta.chanBorde} strokeWidth={Math.max(1.5, u.W * 0.0035)} pointerEvents="none"
      />
    </svg>
  );
}
