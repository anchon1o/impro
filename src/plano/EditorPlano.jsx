// ═══════════════════════════════════════════════════════════════════
// PLANO · editor
// ═══════════════════════════════════════════════════════════════════
// O orquestrador: ten o documento, o historial e a selección. Todo o
// demais é presentación.
//
// ⚠️ CATRO LAYOUTS, NON UN ENCOLLIDO. Os cortes son os reais da app
// (`useViewport`: 520 · 900 · 1180), non uns inventados:
//
//   móbil       barra abaixo · inspector en folla inferior
//   iPad V      rail esquerdo · inspector flotante sobre o escenario
//   iPad H      rail · escenario · inspector fixo   ← a principal
//   escritorio  igual, con máis aire
//
// ⚠️ O ESCENARIO MANDA. Sobre o 78-80 % do oco. Todo o demais encolle
// antes ca el.
// ═══════════════════════════════════════════════════════════════════

import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { useTheme, useViewport, useLang, mkS, t } from '../core.jsx';
import { paletaDesdeTema, cor as corTok, PALETAS, NOMES_PALETA } from './paleta.js';
import * as exp from './exportar.js';
import { VistaPlanta } from './VistaPlanta.jsx';
import { VistaPublico } from './VistaPublico.jsx';
import { Tarxeta } from './Tarxeta.jsx';
import { ListaCanles } from './ListaCanles.jsx';
import {
  camposDe, normalizarMeta, seguinteCanle, listaDeCanles,
  NOMES_SUBCAPA, listaComoTexto, resumoTecnico,
} from './tecnico.js';
import { nomesSimbolos, SIMBOLOS, EMOJIS_OBXECTO, limparEmoji } from './iconosPlano.jsx';
import { IconaPlano } from './iconosUI.jsx';
import * as H from './historial.js';
import * as anim from './animador.js';
import { EditorIcona } from './EditorIcona.jsx';
import {
  FiguraModular, normalizarFigura, figuraBaleira,
  CABELOS, ARRIBA, ABAIXO, PELES, PELOS,
} from './figura.jsx';
import { listarSimbolos, gardarSimbolo } from './almacen.js';
import {
  validar, novoElemento, engadirElemento, borrarElemento, establecerColocacion,
  colocacionDe, elementoPorId, seguinteCorActor, seguinteNumeroActor,
  CORES_ACTOR, NOMES_COR_ACTOR, POSTURAS, elementosDaCapa,
  engadirRecorrido, borrarRecorrido, mudarRecorrido, recorridoPorId, ESTILOS_LINA,
  novoMomento, borrarMomento, indiceMomento, TIPOS_TRANSICION, diferenzas,
  moverMomento, mudarMomento, momentoPorId,
} from './modelo.js';
import {
  caixaEscenario, MIRADA_PUBLICO, normalizarAngulo,
  unidades, aUnidades, camiño, simplificar,
} from './xeometria.js';
import { usePunteiro } from './usePunteiro.js';

// ⚠️ Claves, non textos. Resolvelas ao declarar o módulo conxelaríaas
// no idioma que houbese ao cargalo, e cambiar de idioma non faría nada.
const K_POSTURA = { 'de-pe': 'editor.dePe', sentado: 'editor.sentado', agachado: 'editor.agachado', deitado: 'editor.deitado', elevado: 'editor.elevado' };

// As oito direccións. Sen isto hai que arrastrar un control para poñer
// «mira ao público», que é o 80 % dos casos.
// ⚠️ REIXA 3×3, co CENTRO como «sen mirada».
//
// Antes eran oito botóns nunha fila de catro máis un de «ao público»:
// nove controis para escoller unha dirección, cando a dirección xa TEN
// unha forma natural que todo o mundo entende. Nun 3×3 non hai que ler
// nada, e o centro —o único oco que sobra— é exactamente o que faltaba:
// poder dicir «sen mirada definida» sen mentir cun ángulo.
//
// A orde é a da pantalla, non a dos graos: arriba é o público.
const REIXA_MIRADA = [
  225, 270, 315,
  180, null, 0,
  135, 90, 45,
];
const FRECHA_MIRADA = { 225: '↖', 270: '↑', 315: '↗', 180: '←', 0: '→', 135: '↙', 90: '↓', 45: '↘' };

// ⚠️ Un só botón para todo o editor. Antes cada control levaba un
// carácter solto (✥ ✎ ▦ ↔ ↶) e non pegaban entre eles: son de
// familias tipográficas distintas, caen a tamaños ópticos diferentes e
// algúns nin existen en iOS, onde saen como cadrado baleiro ou como
// emoji a cor. Agora todos son SVG da mesma familia.
function Boton({
  T, activo, cor: c, icona, etiqueta, children, apagado, ...rest
}) {
  const tinta = apagado ? T.text4 : activo ? (c || T.accent) : T.text2;
  const soIcona = !!icona && !etiqueta && !children;
  return (
    <button
      type="button"
      disabled={apagado}
      style={{
        background: activo ? `${c || T.accent}1F` : T.bg3,
        borderStyle: 'solid', borderWidth: 1,
        borderColor: activo ? (c || T.accent) : T.border,
        borderRadius: 10,
        minHeight: 40, minWidth: 40,
        // Cadrado cando só leva icono: unha barra de botóns de anchos
        // distintos lese como desordenada aínda estando aliñada.
        width: soIcona ? 40 : undefined,
        padding: soIcona ? 0 : '0 0.6rem',
        color: tinta,
        fontSize: '0.8rem', fontFamily: 'inherit', fontWeight: activo ? 700 : 500,
        cursor: apagado ? 'default' : 'pointer',
        opacity: apagado ? 0.45 : 1,
        display: 'inline-flex', alignItems: 'center',
        justifyContent: 'center', gap: '0.35rem',
        transition: 'background 0.12s, border-color 0.12s',
      }}
      {...rest}
    >
      {icona && <IconaPlano nome={icona} size={19} />}
      {etiqueta}
      {children}
    </button>
  );
}

export function EditorPlano({ planoInicial, capa, onGardar, onSaír }) {
  const { T } = useTheme();
  const S = mkS(T);
  const v = useViewport();
  const { lang } = useLang() || {};
  // I02 · atallo: todas as cadeas desta pantalla pasan por aquí.
  const tt = (k, vals) => t(lang, k, vals);
  const paleta = useMemo(() => paletaDesdeTema(T), [T]);

  const [hist, setHist] = useState(() => H.crear(validar(planoInicial)));
  const plano = H.actual(hist);
  const [momentoId, setMomentoId] = useState(() => validar(planoInicial).momentos[0].id);
  const [sel, setSel] = useState(null);
  const [panel, setPanel] = useState(false);
  // ⚠️ A vista é estado da INTERFACE, non do documento. Un plano non se
  // garda «en vista de público»: gárdase, e mírase como se queira.
  const [vista, setVista] = useState('planta');
  // O reprodutor créase unha vez: le a vista por referencia.
  const refVista = useRef('planta');
  refVista.current = vista;
  const refUltimoPub = useRef(0);
  const [expAberto, setExpAberto] = useState(false);
  const [expPaleta, setExpPaleta] = useState('claro');
  // ⚠️ Que se exporta é unha decisión á parte de con que cores. A
  // tarxeta non é «a vista máis grande»: é outro documento.
  const [expQue, setExpQue] = useState('vista');
  const [expEstado, setExpEstado] = useState(null);
  const refExp = useRef(null);
  const [sucio, setSucio] = useState(false);
  const refCaixa = useRef(null);
  const refTrazo = useRef(null);
  const trazo = useRef(null);
  // ⚠️ `ferramenta` é da interface, non do documento.
  const [ferramenta, setFerramenta] = useState('mover');
  const [selRec, setSelRec] = useState(null);
  const [editandoIcona, setEditandoIcona] = useState(false);
  // ⚠️ Filtro de subcapa: estado da interface. Un plano non se garda
  // «vendo só o son».
  const [subcapa, setSubcapa] = useState(null);
  const [simbolos, setSimbolos] = useState(() => listarSimbolos());
  // ⚠️ A reprodución é estado da INTERFACE: un plano non se garda «a
  // medio reproducir». `colocacions` só existe mentres se toca.
  const [tocando, setTocando] = useState(false);
  const [colocacions, setColocacions] = useState(null);
  const refsAnim = useRef(new Map());
  const refPrep = useRef(null);
  const refPegada = useRef('');

  const aplicar = useCallback((seguinte, etiqueta = null) => {
    setHist((h) => H.push(h, seguinte, { etiqueta }));
    setSucio(true);
  }, []);

  // ⚠️ O momento activo pode desaparecer (borrado, ou desfacer por
  // riba da súa creación). Sen esta rede, `colocacionDe` devolve null
  // para todo e o escenario queda baleiro sen dicir por que.
  useEffect(() => {
    if (!plano.momentos.some((m) => m.id === momentoId)) setMomentoId(plano.momentos[0].id);
  }, [plano, momentoId]);
  useEffect(() => {
    if (sel && !elementoPorId(plano, sel)) setSel(null);
  }, [plano, sel]);
  // ⚠️ E o mesmo co recorrido escollido: desfacer por riba de cando se
  // debuxou déixao apuntando a algo que xa non existe, e o inspector
  // queda amosando «Recorrido · 0 puntos» sen nada seleccionado.
  useEffect(() => {
    if (selRec && !recorridoPorId(plano, selRec)) setSelRec(null);
  }, [plano, selRec]);

  // ── Oco para o escenario ─────────────────────────────────────────
  // ⚠️ MÍDESE O CONTEDOR REAL, NON A XANELA.
  //
  // Isto era o bug de «o plano superponse ao menú lateral nalgunhas
  // resolucións». O ancho calculábase restándolle á XANELA o rail e o
  // inspector… pero o editor vive dentro dun `<main>` con `maxWidth:
  // 1100` e as súas marxes. Entre 1180 e 1400 px de xanela, a conta
  // daba máis ancho do que hai de verdade, e o escenario metíase
  // debaixo do panel da dereita.
  //
  // Non é un caso raro: é xusto o rango dun portátil normal. E non
  // había forma de dar con el mirando o código, porque as dúas contas
  // son correctas por separado.
  const refZona = useRef(null);
  const [anchoReal, setAnchoReal] = useState(0);
  useEffect(() => {
    const medir = () => {
      const n = refZona.current;
      if (n && n.getBoundingClientRect) {
        const r = n.getBoundingClientRect();
        if (r.width > 0) setAnchoReal(r.width);
      }
    };
    medir();
    window.addEventListener('resize', medir);
    return () => window.removeEventListener('resize', medir);
    // Remídese tamén ao cambiar de vista ou de panel, que é cando muda
    // o oco sen que cambie a xanela.
  }, [vista, expAberto, sel, selRec, v.w, v.h]);

  // ⚠️ `window.innerHeight` pode ser undefined nalgunhas webviews: sen
  // o `|| 800` todo o cálculo dá NaN e non se debuxa nada.
  const alto = (v.h || 800);
  const railAncho = v.esMovil ? 0 : (v.esEscritorio ? 56 : v.esTabletH ? 52 : 46);
  const inspAncho = v.esEscritorio ? 290 : v.esTabletH ? 250 : 0;
  const barraAlto = v.esMovil ? 54 : 0;
  const cabeceira = 46;
  // O medido manda; a conta pola xanela só é a rede para o primeiro
  // render, antes de que haxa nada que medir.
  const anchoCalculado = (v.w || 900) - railAncho - inspAncho - (v.esMovil ? 16 : 28);
  // ⚠️ O MENOR DOS DOUS, sempre. Ningún deles pode ser maior có oco
  // real: o calculado pode pasarse cando hai un `maxWidth` por riba
  // —era o bug—, e o medido pode pasarse mentres o navegador aínda non
  // recolocou tras un cambio de orientación. Collendo o menor, os dous
  // erros son inofensivos.
  const dispo = {
    ancho: Math.max(120, anchoReal > 0 ? Math.min(anchoReal, anchoCalculado) : anchoCalculado),
    alto: Math.max(120, alto - cabeceira - barraAlto - 44 - (v.esMovil ? 90 : 40)),
  };
  const caixa = caixaEscenario({ x: 0, y: 0, ...dispo }, plano.escenario);

  const resumoTec = resumoTecnico(plano);

  // ── Ferramentas ──────────────────────────────────────────────────
  const engadirActor = () => {
    const el = novoElemento('actor', {
      nome: '', cor: seguinteCorActor(plano), numero: seguinteNumeroActor(plano),
    });
    const seguinte = establecerColocacion(engadirElemento(plano, el, momentoId), momentoId, el.id, { x: 0.5, y: 0.40 });
    aplicar(seguinte);
    setSel(el.id);
    if (v.esMovil) setPanel(true);
  };

  const engadirSimbolo = (nome) => {
    const esTec = capa === 'tecnico';
    const sc = SIMBOLOS[nome]?.subcapa || 'audio';
    const el = novoElemento(esTec ? 'tecnico' : 'obxecto', {
      simbolo: nome, cor: esTec ? 'info' : 'muted',
      // ⚠️ Un micro sen canle é traballo por facer que despois hai que
      // lembrar. Ponse o primeiro libre ao crealo; cámbiase se non vale.
      ...(esTec ? { subcapa: sc, meta: sc === 'audio' ? { canle: seguinteCanle(plano) } : {} } : {}),
    });
    let seguinte = engadirElemento(plano, el, momentoId);
    seguinte = establecerColocacion(seguinte, momentoId, el.id, { x: 0.5, y: 0.58 });
    aplicar(seguinte);
    setSel(el.id);
  };

  const engadirSimboloPropio = (sim) => {
    setSimbolos(gardarSimbolo(sim));
    const esTec = capa === 'tecnico';
    const el = novoElemento(esTec ? 'tecnico' : 'obxecto', {
      simboloPx: sim, nome: sim.nome, cor: esTec ? 'info' : 'muted',
    });
    let seguinte = engadirElemento(plano, el, momentoId);
    seguinte = establecerColocacion(seguinte, momentoId, el.id, { x: 0.5, y: 0.58 });
    aplicar(seguinte);
    setSel(el.id);
    setEditandoIcona(false);
  };

  const usarSimboloGardado = (sim) => {
    const esTec = capa === 'tecnico';
    const el = novoElemento(esTec ? 'tecnico' : 'obxecto', {
      simboloPx: { nome: sim.nome, px: sim.px }, nome: sim.nome, cor: esTec ? 'info' : 'muted',
    });
    let seguinte = engadirElemento(plano, el, momentoId);
    seguinte = establecerColocacion(seguinte, momentoId, el.id, { x: 0.5, y: 0.58 });
    aplicar(seguinte);
    setSel(el.id);
  };

  const mudar = (parcial, etiqueta = null) => {
    if (!sel) return;
    aplicar(establecerColocacion(plano, momentoId, sel, parcial), etiqueta);
  };

  const mudarElemento = (parcial) => {
    if (!sel) return;
    aplicar({ ...plano, elementos: plano.elementos.map((e) => (e.id === sel ? { ...e, ...parcial } : e)) });
  };

  const borrar = () => {
    if (!sel) return;
    aplicar(borrarElemento(plano, sel));
    setSel(null);
    setPanel(false);
  };

  const alternarReixa = () => aplicar({
    ...plano,
    escenario: { ...plano.escenario, reixa: { ...plano.escenario.reixa, visible: !plano.escenario.reixa.visible } },
  });
  const alternarCotas = () => aplicar({ ...plano, escenario: { ...plano.escenario, cotas: !plano.escenario.cotas } });

  // ── Punteiro ─────────────────────────────────────────────────────
  // ⚠️ ARRASTRAR E DEBUXAR PASAN POLA MESMA CAPA (`usePunteiro`). Son o
  // mesmo problema —dedo que baixa, se move e sae— e telo dúas veces
  // significaba arranxar cada rareza de iOS dúas veces.
  const u = unidades(plano.escenario);

  const empezar = (p, st) => {
    if (st.modo === 'debuxar') {
      trazo.current = [p];
      if (refTrazo.current) refTrazo.current.setAttribute('d', '');
      return;
    }
    const c = colocacionDe(plano, momentoId, st.elementoId);
    if (!c) return;
    st.dx = c.x - p.x;
    st.dy = c.y - p.y;
  };

  const movendo = (p, st) => {
    if (st.modo === 'debuxar') {
      const ps = trazo.current;
      if (!ps) return;
      // ⚠️ Puntos case pegados non aportan nada e multiplican o
      // traballo. Sáltanse antes de acumular, non despois.
      const ult = ps[ps.length - 1];
      if (Math.hypot(p.x - ult.x, p.y - ult.y) < 0.004) return;
      ps.push(p);
      // ⚠️ Escríbese DIRECTO no nodo. Un `setState` por movemento
      // repintaría o documento enteiro 60 veces por segundo.
      if (refTrazo.current) refTrazo.current.setAttribute('d', camiño(ps.map((q) => aUnidades(q, u)), 0.5));
      return;
    }
    mudarPor(st.elementoId, {
      x: Math.min(1, Math.max(0, p.x + (st.dx || 0))),
      y: Math.min(1, Math.max(0, p.y + (st.dy || 0))),
    }, `mover:${st.elementoId}`);
  };

  const rematar = (st) => {
    if (st.modo === 'debuxar') {
      const ps = trazo.current || [];
      trazo.current = null;
      if (refTrazo.current) refTrazo.current.setAttribute('d', '');
      // ⚠️ Simplifícase AO SOLTAR, non mentres se debuxa: mentres se
      // debuxa quérese ver o que fai o dedo. Un trazo nun iPad deixa
      // entre 300 e 900 puntos e quedan entre 15 e 40.
      const limpo = simplificar(ps, 0.006);
      if (limpo.length < 2) return;
      const seguinte = engadirRecorrido(plano, limpo, { elementoId: sel || null });
      aplicar(seguinte);
      const novo = seguinte.recorridos[seguinte.recorridos.length - 1];
      if (novo) { setSelRec(novo.id); setSel(null); }
      return;
    }
    // Corta a fusión do historial: o seguinte arrastre xa é outro paso.
    setHist((h) => H.pechar(h));
  };

  const punteiro = usePunteiro({ refCaixa, onEmpezar: empezar, onMover: movendo, onRematar: rematar });

  const baixarElemento = (e, id) => {
    // ⚠️ Mentres se reproduce non se edita: as posicións que se ven non
    // son as do documento, son interpoladas. Arrastrar aí gardaría un
    // fotograma no medio como se fose o momento.
    if (tocando) { parar(); return; }
    const el = elementoPorId(plano, id);
    if (!el || el.bloqueado) return;
    // ⚠️ O Pencil debuxa aínda estando en modo mover. Nun iPad iso é a
    // diferenza entre trazar un recorrido nun intre e pelexar cun modo.
    const modo = (ferramenta === 'debuxar' || e.pointerType === 'pen') ? 'debuxar' : 'mover';
    if (modo === 'mover') { setSel(id); setSelRec(null); if (v.esMovil) setPanel(true); }
    punteiro.baixar(e, { modo, elementoId: id });
  };

  const baixarFondo = (e) => {
    if (tocando) { parar(); return; }
    const modo = (ferramenta === 'debuxar' || e.pointerType === 'pen') ? 'debuxar' : 'mover';
    if (modo === 'mover') { setSel(null); setSelRec(null); setPanel(false); return; }
    punteiro.baixar(e, { modo });
  };

  const mudarPor = (id, parcial, etiqueta) => {
    setHist((h) => H.push(h, establecerColocacion(H.actual(h), momentoId, id, parcial), { etiqueta }));
    setSucio(true);
  };

  const gardar = async () => { await onGardar(plano); setSucio(false); };

  // ⚠️ EXPORTAR NON SERIALIZA O SVG QUE SE VE. Ese leva a paleta do
  // tema e a capa de selección; a imaxe sairía con tiradores punteados
  // arredor do actor que tiveses escollido. Renderízase un SEGUNDO
  // debuxo, agochado, coa paleta de exportación e sen selección, e
  // serialízase ese. É posible porque as vistas son puras.
  const exportar = async (formato) => {
    setExpEstado('traballando');
    try {
      const nodo = refExp.current && refExp.current.querySelector
        ? refExp.current.querySelector('svg') : null;
      if (!nodo) { setExpEstado('erro'); return; }
      const med = exp.medidasDe(exp.serializar(nodo), 2000);
      const cadea = exp.prepararSvg(exp.serializar(nodo), med);
      const blob = formato === 'svg' ? exp.svgABlob(cadea) : await exp.svgAPng(cadea, 2000);
      const nome = exp.nomeFicheiro(
        plano.nome, formato,
        expQue === 'tarxeta' ? 'tarxeta' : expQue === 'lista' ? 'canles' : (vista === 'publico' ? 'publico' : null),
      );
      const r = await exp.compartirOuDescargar(blob, nome, plano.nome);
      setExpEstado(r.via === 'cancelado' ? null : (r.ok ? 'feito' : 'erro'));
    } catch (e) {
      setExpEstado('erro');
    }
  };

  const VistaExp = expQue === 'tarxeta' ? Tarxeta
    : expQue === 'lista' ? ListaCanles
      : (vista === 'publico' ? VistaPublico : VistaPlanta);
  const panelExportar = expAberto && (
    <div style={{ ...S.panel, padding: '0.75rem', display: 'grid', gap: '0.6rem' }}>
      <div>
        <p style={{ ...S.ptitle(T.text3), margin: '0 0 0.35rem' }}>{tt('editor.queSeExporta')}</p>
        <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
          <Boton T={T} activo={expQue === 'vista'} onClick={() => setExpQue('vista')} etiqueta={tt('editor.vistaActual')} />
          <Boton T={T} activo={expQue === 'tarxeta'} onClick={() => setExpQue('tarxeta')} etiqueta={tt('editor.tarxeta')} />
          {/* ⚠️ A lista de canles só no modo técnico: no escénico non
              hai nada que listar e sería unha opción que dá un folio
              baleiro. */}
          {capa === 'tecnico' && (
            <Boton T={T} activo={expQue === 'lista'} onClick={() => setExpQue('lista')} etiqueta={tt('editor.listaDeCanles')} />
          )}
        </div>
      </div>
      {/* ⚠️ O campo aparece SÓ coa tarxeta escollida, e é onde se
          descobre que fai falta: a tarxeta amosa «o que se busca» e se
          está baleiro vese o oco. Nun panel de axustes xeral, ninguén
          o encontraría ata despois de imprimir. */}
      {expQue === 'tarxeta' && (
        <div>
          <p style={{ ...S.ptitle(T.text3), margin: '0 0 0.35rem' }}>{tt('editor.oQueSeBusca')}</p>
          <input
            value={plano.notas} placeholder={tt('editor.obxectivo')}
            onChange={(e) => aplicar({ ...plano, notas: e.target.value }, 'notas')}
            style={{ ...S.input }}
          />
        </div>
      )}
      <div>
        <p style={{ ...S.ptitle(T.text3), margin: '0 0 0.35rem' }}>{tt('editor.coresDaImaxe')}</p>
        <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
          {Object.keys(PALETAS).map((k) => (
            <Boton key={k} T={T} activo={expPaleta === k} onClick={() => setExpPaleta(k)}>{NOMES_PALETA[k]}</Boton>
          ))}
        </div>
      </div>
      {/* ⚠️ Non todo o mundo abre un PNG nun teatro: moitas salas piden
          o input list no corpo do correo. */}
      {expQue === 'lista' && (
        <Boton
          T={T} etiqueta={tt(expEstado === 'copiado' ? 'editor.copiado' : 'editor.copiarComoTexto')}
          activo={expEstado === 'copiado'} cor={T.ok}
          onClick={async () => {
            const txt = listaComoTexto(plano);
            if (!txt) { setExpEstado('erro'); return; }
            try {
              await navigator.clipboard.writeText(txt);
              setExpEstado('copiado');
            } catch { setExpEstado('erro'); }
          }}
        />
      )}
      <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
        <Boton T={T} cor={T.accent} onClick={() => exportar('png')} title={tt('editor.exportarPNG')}>🖼 PNG</Boton>
        <Boton T={T} cor={T.info} onClick={() => exportar('svg')} title={tt('editor.exportarSVG')}>◇ SVG</Boton>
        <Boton T={T} onClick={() => setExpAberto(false)}>Pechar</Boton>
      </div>
      {expEstado === 'traballando' && <p style={{ color: T.text4, fontSize: '0.78rem', margin: 0 }}>{tt('editor.xerando')}</p>}
      {expEstado === 'feito' && <p style={{ color: T.ok, fontSize: '0.78rem', margin: 0 }}>{tt('editor.listo')}</p>}
      {expEstado === 'erro' && <p style={{ color: T.danger, fontSize: '0.78rem', margin: 0 }}>{tt('editor.erroImaxe')}</p>}
      {/* ⚠️ Fóra da pantalla, non `display:none`: un nodo oculto con
          display:none non ten caixa e hai navegadores que nin o
          serializan ben. `position:absolute` con `left:-99999px` si
          existe de verdade. */}
      <div ref={refExp} aria-hidden="true" style={{ position: 'absolute', left: -99999, top: 0, width: 1400, height: 900, pointerEvents: 'none' }}>
        <VistaExp plano={plano} momentoId={momentoId} paleta={PALETAS[expPaleta]} capa={capa} seleccion={null} idp="x" />
      </div>
    </div>
  );

  const elSel = sel ? elementoPorId(plano, sel) : null;
  const cSel = sel ? colocacionDe(plano, momentoId, sel) : null;

  // ── Barra de ferramentas ─────────────────────────────────────────
  const ferramentas = (
    <>
      {/* ⚠️ AS FERRAMENTAS DOS DOUS MODOS NON SE MESTURAN. No escénico
          non hai micrófonos; no técnico non se engaden actores. */}
      {capa === 'escenico' && <Boton T={T} onClick={engadirActor} title={tt('editor.engadirPersoa')} cor={T.accent} icona="persoa" />}
      <select
        value=""
        onChange={(e) => {
          const v = e.target.value;
          if (!v) return;
          if (v === '__novo') { setEditandoIcona(true); return; }
          if (v.startsWith('sm-')) {
            const sim = simbolos.find((x) => x.id === v);
            if (sim) usarSimboloGardado(sim);
            return;
          }
          engadirSimbolo(v);
        }}
        style={{
          ...S.input, minHeight: 40, fontSize: '16px', padding: '0 0.4rem',
          borderRadius: 10, background: T.bg3, color: T.text2,
          width: v.esMovil ? 108 : railAncho - 4,
        }}
        title={capa === 'tecnico' ? 'Engadir equipo' : 'Engadir obxecto'}
      >
        <option value="">{tt(capa === 'tecnico' ? 'editor.engadirEquipo' : 'editor.engadirObxecto')}</option>
        {nomesSimbolos(capa).map((n) => <option key={n} value={n}>{SIMBOLOS[n].nome}</option>)}
        {/* ⚠️ Os propios van AO FINAL e nun grupo aparte: mesturados co
            catálogo, un símbolo teu chamado «Mesa» aparecería ao lado
            do de serie e non se sabería cal é cal. */}
        {simbolos.length > 0 && (
          <optgroup label="Os meus símbolos">
            {simbolos.map((sm) => <option key={sm.id} value={sm.id}>{sm.nome}</option>)}
          </optgroup>
        )}
        <option value="__novo">＋ Debuxar un símbolo…</option>
      </select>
      {/* ⚠️ Só no modo técnico, e só cando hai máis dunha subcapa con
          algo: un filtro que non filtra nada é un control que estorba. */}
      {capa === 'tecnico' && resumoTec.porSubcapa.length > 1 && (
        <select
          value={subcapa || ''}
          onChange={(e) => setSubcapa(e.target.value || null)}
          style={{
            ...S.input, minHeight: 40, fontSize: '16px', padding: '0 0.4rem',
            borderRadius: 10, background: T.bg3, color: T.text2,
            width: v.esMovil ? 108 : railAncho - 4,
          }}
          title={tt('editor.verSoUnhaCapa')}
        >
          <option value="">{tt('editor.todo')}</option>
          {resumoTec.porSubcapa.map((x) => <option key={x.subcapa} value={x.subcapa}>{x.nome} ({x.n})</option>)}
        </select>
      )}
      <Boton T={T} onClick={() => setFerramenta('mover')} activo={ferramenta === 'mover'} title={tt('editor.mover')} icona="mover" />
      <Boton T={T} onClick={() => setFerramenta('debuxar')} activo={ferramenta === 'debuxar'} cor={T.ok} title={tt('editor.debuxarRecorrido')} icona="lapis" />
      <Boton T={T} onClick={alternarReixa} activo={plano.escenario.reixa.visible} title={tt('editor.reixa')} icona="reixa" />
      <Boton T={T} onClick={alternarCotas} activo={plano.escenario.cotas} title={tt('editor.cotas')} icona="cota" />
      <Boton T={T} onClick={() => setHist(H.desfacer(hist))} apagado={!H.podeDesfacer(hist)} title={tt('comun.desfacer')} icona="desfacer" />
      <Boton T={T} onClick={() => setHist(H.refacer(hist))} apagado={!H.podeRefacer(hist)} title={tt('comun.refacer')} icona="refacer" />
    </>
  );

  // ── Inspector ────────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════
  // MOMENTOS E REPRODUCIÓN
  // ═══════════════════════════════════════════════════════════════
  const idxMomento = indiceMomento(plano, momentoId);
  // ⚠️ A transición que se edita é a que TRAE AQUÍ, non a que sae.
  //
  // Parecía máis natural amarrala ao momento de saída —«de aquí ao
  // seguinte»— e é o revés do que fai a cabeza: creas o momento 3,
  // sáltase a el, e o que queres axustar é como se chega desde o 2.
  // Coa regra de saída, o panel aparecía baleiro xusto no intre en que
  // fai falta. No primeiro momento, que non ten entrada, amósase a de
  // saída para que non quede baleiro.
  const transDe = (id) => plano.transicions.find((t) => t.a === id)
    || plano.transicions.find((t) => t.de === id) || null;

  const engadirMomento = () => {
    const seguinte = novoMomento(plano, momentoId);
    aplicar(seguinte);
    // ⚠️ Salta ao momento novo. Crealo e quedar no anterior fai que
    // pareza que non pasou nada, e o seguinte cambio edita o de antes.
    const i = indiceMomento(seguinte, momentoId);
    const novo = seguinte.momentos[i + 1];
    if (novo) setMomentoId(novo.id);
  };

  const quitarMomento = () => {
    if (plano.momentos.length <= 1) return;
    const i = idxMomento;
    const seguinte = borrarMomento(plano, momentoId);
    aplicar(seguinte);
    setMomentoId((seguinte.momentos[Math.max(0, i - 1)] || seguinte.momentos[0]).id);
  };

  const mudarTransicion = (id, parcial) => aplicar({
    ...plano,
    transicions: plano.transicions.map((t) => (t.id === id ? { ...t, ...parcial } : t)),
  });

  // ⚠️ O reprodutor créase UNHA vez e le o plano por referencia. Se se
  // recrease en cada render, cada cambio cortaría a reprodución.
  refPrep.current = useMemo(() => anim.preparar(plano), [plano]);

  const reprodutor = useMemo(() => anim.crearReprodutor({
    obterPrep: () => refPrep.current,
    aoCadro: (estado) => {
      // ⚠️ AS POSICIÓNS ESCRÍBENSE DIRECTO NOS NODOS. Un `setState` por
      // fotograma repintaría o documento sesenta veces por segundo.
      anim.aplicarAosNodos(estado.colocacions, refsAnim, unidades(plano.escenario));
      // ⚠️ E só se repinta de verdade cando cambia algo que NON é un
      // atributo: a postura cambia a silueta, e iso é outro debuxo.
      // Nunha transición son dous ou tres repintados, non sesenta.
      const pegada = anim.pegadaDiscreta(estado.colocacions);
      // ⚠️ A VISTA DE PÚBLICO NON PODE USAR O ATALLO DOS NODOS: alí cada
      // figura vai en perspectiva (tamaño e altura dependen do fondo),
      // non é un `translate`. Só recibía as colocacións cando cambiaba a
      // postura, así que as figuras saltaban dun momento ao seguinte sen
      // transición (reporte do 26/08). Mentres se ve, repíntase con
      // React, limitado a ~30 fps: é un SVG pequeno.
      const agora = performance.now();
      const verPublico = refVista.current === 'publico' || refVista.current === 'doble';
      if (pegada !== refPegada.current || (verPublico && agora - refUltimoPub.current > 33)) {
        refPegada.current = pegada;
        refUltimoPub.current = agora;
        setColocacions(estado.colocacions);
      }
    },
    aoRematar: () => setTocando(false),
  }), []);   // ⚠️ Sen dependencias A PROPÓSITO: recrear o reprodutor en
             // cada render cortaría a reprodución en canto se tocase
             // calquera cousa. Le o plano por `refPrep`.

  useEffect(() => () => reprodutor.parar(), [reprodutor]);

  const tocar = () => {
    if (tocando) { reprodutor.pausar(); setTocando(false); return; }
    // Sempre desde o momento no que estás.
    const p = refPrep.current;
    const inicio = p.pasos.find((x) => x.tipo === 'momento' && x.momentoId === momentoId);
    setSel(null); setSelRec(null);
    refPegada.current = '';
    if (reprodutor.tocar(inicio ? inicio.inicio : 0)) setTocando(true);
  };

  // ⚠️ Ao parar, DESCÁRTASE o estado interpolado. Se quedase, o
  // escenario seguiría amosando medio movemento e o seguinte arrastre
  // partiría dunha posición que non está no documento.
  const parar = () => {
    reprodutor.pausar();
    setTocando(false);
    setColocacions(null);
    refPegada.current = '';
  };

  const totalAnim = refPrep.current.total;

  const recSel = selRec ? recorridoPorId(plano, selRec) : null;

  const inspectorRecorrido = recSel && (
    <div style={{ display: 'grid', gap: '0.7rem' }}>
      <p style={{ ...S.ptitle(T.text3), margin: 0 }}>{tt('editor.recorridoPuntos', { n: recSel.puntos.length })}</p>
      <div>
        <p style={{ ...S.ptitle(T.text3), margin: '0 0 0.35rem' }}>{tt('editor.lina')}</p>
        <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
          {ESTILOS_LINA.map((e) => (
            <Boton key={e} T={T} activo={recSel.estilo === e} onClick={() => aplicar(mudarRecorrido(plano, selRec, { estilo: e }))}>
              {e === 'punteado' ? '┈┈' : e === 'raiado' ? '╌╌' : '──'}
            </Boton>
          ))}
        </div>
      </div>
      <div>
        <p style={{ ...S.ptitle(T.text3), margin: '0 0 0.35rem' }}>{tt('editor.curvatura')}</p>
        <input
          type="range" min="0" max="100" step="10" value={Math.round(recSel.tension * 100)}
          onChange={(e) => aplicar(mudarRecorrido(plano, selRec, { tension: Number(e.target.value) / 100 }), `tension:${selRec}`)}
          style={{ width: '100%' }}
        />
      </div>
      {/* ⚠️ Asignar o recorrido a alguén non é decorativo: a liña colle
          a súa cor, e na Fase 2 será a traxectoria que siga na
          transición. Por iso a lista son os actores, non todo. */}
      <div>
        <p style={{ ...S.ptitle(T.text3), margin: '0 0 0.35rem' }}>{tt('editor.deQuenE')}</p>
        <select
          value={recSel.elementoId || ''}
          onChange={(e) => aplicar(mudarRecorrido(plano, selRec, { elementoId: e.target.value || null }))}
          style={{ ...S.input, fontSize: '16px' }}
        >
          <option value="">{tt('editor.deNinguen')}</option>
          {plano.elementos.filter((e) => e.tipo === 'actor').map((e) => (
            <option key={e.id} value={e.id}>{e.nome || tt('editor.persoaN', { n: e.numero || '' })}</option>
          ))}
        </select>
      </div>
      <div style={{ display: 'flex', gap: '0.3rem' }}>
        <Boton T={T} activo={recSel.frechaFinal} onClick={() => aplicar(mudarRecorrido(plano, selRec, { frechaFinal: !recSel.frechaFinal }))} title={tt('editor.frechaAoFinal')} icona="frecha" etiqueta={tt('editor.frecha')} />
        <Boton T={T} cor={T.danger} onClick={() => { aplicar(borrarRecorrido(plano, selRec)); setSelRec(null); setPanel(false); }} title={tt('editor.borrarRecorrido')} icona="borrar" />
      </div>
    </div>
  );

  const mSel = momentoPorId(plano, momentoId);

  // ⚠️ O momento edítase no INSPECTOR cando non hai nada escollido, en
  // vez de nun panel propio. Un plano cun só momento non ten nada que
  // nomear, e cando tes algo seleccionado o que queres editar é iso.
  // Aproveita o oco en vez de engadir outra caixa á pantalla.
  const inspectorMomento = plano.momentos.length > 1 && mSel && (
    <div style={{ display: 'grid', gap: '0.6rem', marginBottom: '0.9rem' }}>
      <p style={{ ...S.ptitle(T.text3), margin: 0 }}>{tt('editor.momentoDe', { i: idxMomento + 1, n: plano.momentos.length })}</p>
      <input
        value={mSel.nome} placeholder={tt('comun.senNome')}
        onChange={(e) => aplicar(mudarMomento(plano, momentoId, { nome: e.target.value }), `nome:${momentoId}`)}
        style={{ ...S.input }}
      />
      {/* ⚠️ A duración é do MOMENTO, non da transición: un corte non
          dura, así que para deterse aquí ponse o tempo aquí. */}
      <label style={{ color: T.text3, fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
        <input
          type="range" min="0" max="20" step="0.5"
          value={mSel.duracion === null ? 0 : mSel.duracion}
          onChange={(e) => {
            const n = Number(e.target.value);
            aplicar(mudarMomento(plano, momentoId, { duracion: n === 0 ? null : n }), `dur:${momentoId}`);
          }}
          style={{ flex: 1 }}
        />
        {mSel.duracion ? `${mSel.duracion.toFixed(1).replace('.', ',')} s` : tt('editor.senPausa')}
      </label>
      <div style={{ display: 'flex', gap: '0.3rem' }}>
        <Boton
          T={T} icona="esquerda" title={tt('editor.moverAntes')} apagado={idxMomento === 0}
          onClick={() => { parar(); aplicar(moverMomento(plano, momentoId, -1)); }}
        />
        <Boton
          T={T} icona="dereita" title={tt('editor.moverDespois')} apagado={idxMomento === plano.momentos.length - 1}
          onClick={() => { parar(); aplicar(moverMomento(plano, momentoId, 1)); }}
        />
      </div>
    </div>
  );

  const inspector = recSel ? inspectorRecorrido : !elSel ? (
    <div>
      {inspectorMomento}
      <p style={{ color: T.text4, fontSize: '0.8rem', textAlign: 'center', padding: '1rem 0.5rem', margin: 0 }}>
        {ferramenta === 'debuxar'
          ? tt('editor.debuxaCoDedo')
          : tt('editor.tocaAlgo')}
      </p>
    </div>
  ) : (
    <div style={{ display: 'grid', gap: '0.7rem' }}>
      <input
        value={elSel.nome} placeholder={tt(elSel.tipo === 'actor' ? 'editor.nome' : 'editor.etiqueta')}
        onChange={(e) => mudarElemento({ nome: e.target.value })}
        style={{ ...S.input }}
      />

      <div>
        <p style={{ ...S.ptitle(T.text3), margin: '0 0 0.35rem' }}>{tt('editor.cor')}</p>
        <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {CORES_ACTOR.map((c) => (
            <button
              key={c} type="button" onClick={() => mudarElemento({ cor: c })}
              title={NOMES_COR_ACTOR[c] || c}
              style={{
                width: 30, height: 30, borderRadius: '50%', cursor: 'pointer', background: c,
                borderStyle: 'solid', borderWidth: elSel.cor === c ? 3 : 1,
                borderColor: elSel.cor === c ? T.text : T.border2,
              }}
            />
          ))}
          {/* ⚠️ E unha propia. Con nove cores, o décimo actor repite;
              nun grupo grande iso é xusto o que rompe a lectura do
              plano. O selector nativo é feo pero é o único que dá unha
              roda de cor de verdade sen escribir unha. */}
          <input
            type="color" value={/^#[0-9a-fA-F]{6}$/.test(elSel.cor) ? elSel.cor : '#888888'}
            onChange={(e) => mudarElemento({ cor: e.target.value })}
            title={tt('editor.corPropia')}
            style={{
              width: 30, height: 30, padding: 0, borderRadius: '50%', cursor: 'pointer',
              borderStyle: 'solid', borderWidth: 1, borderColor: T.border2, background: 'none',
            }}
          />
        </div>
      </div>

      {/* ⚠️ MIRADA E MOVEMENTO SON COUSAS DISTINTAS. Isto xira sen mover. */}
      <div>
        <p style={{ ...S.ptitle(T.text3), margin: '0 0 0.35rem' }}>{tt('editor.mirada')}</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 40px)', gap: 3, justifyContent: 'start' }}>
          {REIXA_MIRADA.map((g, i) => (
            <Boton
              key={i} T={T}
              activo={cSel && (g === null ? cSel.mirada === null : normalizarAngulo(cSel.mirada) === g)}
              onClick={() => mudar({ mirada: g })}
              title={g === null ? tt('editor.senMirada') : `${g}°`}
              etiqueta={g === null ? '·' : FRECHA_MIRADA[g]}
            />
          ))}
        </div>
      </div>

      {/* ── Metadatos técnicos ──────────────────────────────────────
          ⚠️ O que se manda a unha sala non é o debuxo: é a lista. E a
          lista só se pode xerar se isto son campos e non un cadro de
          notas libre, onde cada un escribiría «SM58», «sm 58» ou
          «dinámico Shure». */}
      {elSel.capa === 'tecnico' && (
        <div style={{ display: 'grid', gap: '0.45rem' }}>
          <p style={{ ...S.ptitle(T.info), margin: 0 }}>{NOMES_SUBCAPA[elSel.subcapa] || tt('editor.tecnicoTitulo')}</p>
          {camposDe(elSel.subcapa).map((c) => {
            const val = (elSel.meta || {})[c.clave];
            const poñer = (v2) => mudarElemento({ meta: normalizarMeta(elSel.subcapa, { ...elSel.meta, [c.clave]: v2 }) });
            if (c.tipo === 'bool') {
              return (
                <Boton key={c.clave} T={T} activo={!!val} cor={T.warn} etiqueta={c.etiqueta}
                  onClick={() => poñer(!val)}
                />
              );
            }
            if (c.tipo === 'escolla') {
              return (
                <select
                  key={c.clave} value={val || c.opcions[0]}
                  onChange={(e) => poñer(e.target.value)}
                  style={{ ...S.input, fontSize: '16px' }}
                >
                  {c.opcions.map((o) => <option key={o} value={o}>{(c.nomes || {})[o] || o}</option>)}
                </select>
              );
            }
            return (
              <label key={c.clave} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: T.text3 }}>
                <span style={{ minWidth: 62 }}>{c.etiqueta}</span>
                <input
                  value={val === undefined ? '' : val}
                  inputMode={c.tipo === 'numero' ? 'numeric' : undefined}
                  placeholder={c.tipo === 'numero' ? '—' : ''}
                  onChange={(e) => poñer(c.tipo === 'numero'
                    ? (e.target.value.trim() === '' ? undefined : e.target.value)
                    : e.target.value)}
                  style={{ ...S.input, flex: 1, minWidth: 0 }}
                />
              </label>
            );
          })}
          {/* ⚠️ O aviso de canle repetido vai NO ELEMENTO, non só na
              lista exportada: aquí é onde se pode arranxar. */}
          {(() => {
            const fi = listaDeCanles(plano).filas.find((x) => x.id === elSel.id);
            return fi && fi.duplicado ? (
              <p style={{ color: T.danger, fontSize: '0.74rem', margin: 0 }}>
                {tt('editor.canleRepetido', { n: fi.canle })}
              </p>
            ) : null;
          })()}
        </div>
      )}

      {/* ⚠️ FÓRA PEL, PELO E ROUPA.
          Eran cinco filas de botóns e dúas de cores para decidir o
          aspecto dun boneco que na planta é un círculo. Todo iso
          ocupaba máis ca escenario nunha tableta vertical, e o que se
          le nun plano é a COR e a POSTURA, non se leva camisa. A figura
          modular segue debuxándose na vista de público cos valores por
          defecto; o que se quita é o panel para tocalos. */}
      {elSel.tipo === 'actor' && (
        <div>
          <p style={{ ...S.ptitle(T.text3), margin: '0 0 0.35rem' }}>{tt('editor.postura')}</p>
          <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
            {POSTURAS.map((p) => (
              <Boton key={p} T={T} activo={cSel && cSel.postura === p} onClick={() => mudar({ postura: p })}
                etiqueta={tt(K_POSTURA[p])}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── Símbolo do obxecto ──────────────────────────────────────
          ⚠️ Un catálogo de símbolos vectoriais nunca vai chegar: cada
          exercicio inventa un obxecto novo, e mentres non estea
          debuxado todo é «unha caixa». Cos emojis hai milleiros, todo o
          mundo os recoñece, e xa son o estilo de iconos por defecto da
          app. A grella é só un atallo: o campo de abaixo acepta
          calquera, así que non hai que tocar código para engadir un. */}
      {elSel.tipo !== 'actor' && elSel.capa === 'escenico' && (
        <div>
          <p style={{ ...S.ptitle(T.text3), margin: '0 0 0.35rem' }}>{tt('editor.simbolo')}</p>
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(34px, 1fr))',
            gap: 2, maxHeight: 132, overflowY: 'auto', marginBottom: '0.35rem',
          }}
          >
            <button
              type="button" onClick={() => mudarElemento({ emoji: undefined })}
              title={tt('editor.senEmoji')}
              style={{
                height: 32, borderRadius: 8, cursor: 'pointer', fontSize: '0.95rem',
                background: !elSel.emoji ? `${T.accent}1F` : T.bg3,
                borderStyle: 'solid', borderWidth: 1,
                borderColor: !elSel.emoji ? T.accent : T.border, color: T.text3,
              }}
            >
              ✕
            </button>
            {EMOJIS_OBXECTO.map((e) => (
              <button
                key={e} type="button" onClick={() => mudarElemento({ emoji: e })}
                style={{
                  height: 32, borderRadius: 8, cursor: 'pointer', fontSize: '1.05rem',
                  background: elSel.emoji === e ? `${T.accent}1F` : T.bg3,
                  borderStyle: 'solid', borderWidth: 1,
                  borderColor: elSel.emoji === e ? T.accent : T.border,
                }}
              >
                {e}
              </button>
            ))}
          </div>
          <input
            value={elSel.emoji || ''} placeholder={tt('editor.calqueraEmoji')}
            onChange={(ev) => mudarElemento({ emoji: limparEmoji(ev.target.value) || undefined })}
            style={{ ...S.input }}
          />
        </div>
      )}

      {elSel.tipo !== 'actor' && (
        <div>
          <p style={{ ...S.ptitle(T.text3), margin: '0 0 0.35rem' }}>{tt('editor.xiro')}</p>
          <input
            type="range" min="0" max="359" step="15"
            value={cSel ? Math.round(cSel.rotacion) : 0}
            onChange={(e) => mudar({ rotacion: Number(e.target.value) }, `xirar:${sel}`)}
            style={{ width: '100%' }}
          />
        </div>
      )}

      <div>
        <p style={{ ...S.ptitle(T.text3), margin: '0 0 0.35rem' }}>{tt('editor.tamano')}</p>
        <input
          type="range" min="30" max="220" step="5"
          value={Math.round(elSel.ancho * 1000)}
          onChange={(e) => mudarElemento({ ancho: Number(e.target.value) / 1000, alto: Number(e.target.value) / 1000 })}
          style={{ width: '100%' }}
        />
      </div>

      <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
        {/* ⚠️ Sen texto. Un foco, un ollo e un cadeado dinse sós, e a
            etiqueta ao lado facía que catro botóns ocupasen dúas filas
            nun iPad vertical. O `title` segue aí para o escritorio. */}
        <Boton T={T} activo={!!(cSel && cSel.foco)} cor={T.warn} onClick={() => mudar({ foco: !(cSel && cSel.foco) })} title={tt('editor.foco')} icona="foco" />
        <Boton
          T={T} activo={!!(cSel && !cSel.visible)} onClick={() => mudar({ visible: !(cSel && cSel.visible) })}
          title={tt(cSel && cSel.visible ? 'editor.enEscena' : 'editor.foraDeEscena')}
          icona={cSel && cSel.visible ? 'visible' : 'oculto'}
          etiqueta={tt(cSel && cSel.visible ? 'editor.enEscena' : 'editor.fora')}
        />
        <Boton
          T={T} activo={elSel.bloqueado} onClick={() => mudarElemento({ bloqueado: !elSel.bloqueado })}
          title={tt(elSel.bloqueado ? 'editor.desbloquear' : 'editor.bloquear')}
          icona={elSel.bloqueado ? 'bloqueado' : 'aberto'}
        />
        <Boton T={T} cor={T.danger} onClick={borrar} title={tt('comun.borrar')} icona="borrar" />
      </div>
    </div>
  );

  // ⚠️ A vista de público é de LECTURA. Arrastrar en perspectiva
  // obrigaría a decidir se o dedo move en profundidade ou en
  // horizontal, e non hai resposta boa. Edítase na planta; isto é o
  // espello. Por iso non recibe manexadores.
  const publico = (ancho, alt) => (
    <div style={{ width: ancho, height: alt, margin: '0 auto' }}>
      <VistaPublico
        plano={plano} momentoId={momentoId} paleta={paleta} capa={capa}
        seleccion={tocando ? null : sel} colocacions={colocacions}
      />
    </div>
  );

  const planta = (ancho, alt) => (
    <div
      ref={refCaixa}
      style={{ width: ancho, height: alt, margin: '0 auto', position: 'relative' }}
      {...punteiro.manexadores}
    >
      <VistaPlanta
        plano={plano} momentoId={momentoId} paleta={paleta} capa={capa}
        seleccion={tocando ? null : sel} idp="v" refTrazo={refTrazo} subcapa={subcapa}
        seleccionRecorrido={tocando ? null : selRec}
        colocacions={colocacions} refsAnim={refsAnim}
        onPointerDownElemento={baixarElemento}
        onPointerDownFondo={baixarFondo}
        onPointerDownRecorrido={(e, id) => {
          if (ferramenta === 'debuxar' || e.pointerType === 'pen') { baixarFondo(e); return; }
          setSelRec(id); setSel(null); if (v.esMovil) setPanel(true);
        }}
      />
    </div>
  );

  let lenzo;
  if (vista === 'publico') {
    lenzo = publico(dispo.ancho, Math.min(dispo.alto, dispo.ancho * 0.7));
  } else if (vista === 'doble') {
    // ⚠️ En pantalla ancha, as dúas ao lado: comparalas é todo o
    // sentido da vista doble. En estreita, unha debaixo da outra —
    // partir 390 px en dous deixa dous selos ilexibles.
    const ladoALado = (v.w || 900) >= 900;
    const a = ladoALado ? Math.floor(dispo.ancho / 2) - 6 : dispo.ancho;
    const cx = caixaEscenario({ x: 0, y: 0, ancho: a, alto: ladoALado ? dispo.alto : dispo.alto * 0.52 }, plano.escenario);
    lenzo = (
      <div style={{ display: 'flex', flexDirection: ladoALado ? 'row' : 'column', gap: 12, alignItems: 'center', justifyContent: 'center' }}>
        {planta(cx.ancho, cx.alto)}
        {publico(a, Math.min(ladoALado ? dispo.alto : dispo.alto * 0.44, a * 0.7))}
      </div>
    );
  } else {
    lenzo = planta(caixa.ancho, caixa.alto);
  }

  // ⚠️ A miniatura é a MESMA `VistaPlanta`, con `margeCotas` apagado e
  // sen manexadores. Non hai un segundo debuxo que manter: é
  // exactamente o que permite ter as vistas puras. Un número solto non
  // dá para recoñecer un momento entre catro; a silueta si.
  const Miniatura = ({ m, activo }) => (
    <div
      style={{
        width: 52, height: 39, borderRadius: 7, overflow: 'hidden',
        borderStyle: 'solid', borderWidth: activo ? 2 : 1,
        borderColor: activo ? T.accent : T.border,
        background: T.bg2, pointerEvents: 'none',
      }}
    >
      <VistaPlanta
        plano={{ ...plano, escenario: { ...plano.escenario, cotas: false, reixa: { ...plano.escenario.reixa, visible: false } } }}
        momentoId={m.id} paleta={paleta} capa={capa} base={400}
        margeCotas={false} verOutraCapa={false} idp={`mn-${m.id}`}
      />
    </div>
  );

  // ── Liña de tempo ────────────────────────────────────────────────
  // ⚠️ Cun só momento NON aparece. Un plano estático non debe pagar
  // interface que non usa; en canto premes «+» xa é unha secuencia.
  const trans = transDe(momentoId);
  // Só quen cambia de sitio entre eses dous momentos.
  const quenSeMove = trans
    ? plano.elementos.filter((el) => {
      const d = diferenzas(plano, trans.de, trans.a)[el.id];
      return d && d.cambios && d.cambios.includes('move');
    })
    : [];
  const linaDeTempo = (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', justifyContent: 'center' }}>
      {plano.momentos.length > 1 && (
        <Boton
          T={T} cor={T.ok} activo={tocando} onClick={tocar} apagado={totalAnim <= 0}
          title={tt(tocando ? 'editor.pausar' : 'editor.reproducir')} icona={tocando ? 'pausa' : 'tocar'}
        />
      )}
      {plano.momentos.map((m, i) => (
        <button
          key={m.id} type="button"
          onClick={() => { parar(); setMomentoId(m.id); }}
          title={m.nome || tt('editor.momentoN', { n: i + 1 })}
          aria-current={momentoId === m.id ? 'true' : undefined}
          style={{
            background: 'none', border: 'none', padding: 0, cursor: 'pointer',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
            fontFamily: 'inherit',
          }}
        >
          {/* ⚠️ En móbil non hai miniatura: 52 px nunha pantalla de 390
              non se ven, só quitan sitio á liña de tempo. */}
          {!v.esMovil && <Miniatura m={m} activo={momentoId === m.id} />}
          <span style={{
            color: momentoId === m.id ? T.accent : T.text3,
            fontSize: '0.72rem', fontWeight: momentoId === m.id ? 700 : 500,
            minHeight: v.esMovil ? 34 : undefined,
            display: 'flex', alignItems: 'center',
            padding: v.esMovil ? '0 0.6rem' : 0,
            borderRadius: 8,
            borderStyle: v.esMovil ? 'solid' : 'none',
            borderWidth: v.esMovil ? 1 : 0,
            borderColor: momentoId === m.id ? T.accent : T.border,
          }}
          >
            {m.nome ? m.nome.slice(0, 10) : i + 1}
          </span>
        </button>
      ))}
      <Boton T={T} onClick={engadirMomento} title={tt('editor.engadirMomento')} icona="momento" />
      {plano.momentos.length > 1 && (
        <Boton T={T} onClick={quitarMomento} title={tt('editor.quitarMomento')} icona="borrar" />
      )}
    </div>
  );

  // ⚠️ A transición edítase desde o momento de PARTIDA: é «de aquí ao
  // seguinte». Poñela nun panel á parte obrigaría a escoller un obxecto
  // que na cabeza de ninguén existe.
  const panelTransicion = trans && !tocando && (
    <div style={{ ...S.panel, padding: '0.6rem 0.75rem', display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
      <span style={{ color: T.text4, fontSize: '0.72rem' }}>
        {indiceMomento(plano, trans.de) + 1} → {indiceMomento(plano, trans.a) + 1}
      </span>
      {TIPOS_TRANSICION.map((tp) => (
        <Boton
          key={tp} T={T} activo={trans.tipo === tp}
          onClick={() => mudarTransicion(trans.id, { tipo: tp })}
          etiqueta={tt(tp === 'corte' ? 'editor.corte' : tp === 'movemento' ? 'editor.movemento' : 'editor.fundido')}
        />
      ))}
      {trans.tipo !== 'corte' && (
        <label style={{ color: T.text3, fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <input
            type="range" min="0.2" max="8" step="0.2" value={trans.duracion}
            onChange={(e) => mudarTransicion(trans.id, { duracion: Number(e.target.value) })}
            style={{ width: 96 }}
          />
          {trans.duracion.toFixed(1).replace('.', ',')} s
        </label>
      )}
      {/* ⚠️ A traxectoria só se ofrece para quen SE MOVE de verdade
          nesta transición. Listar todo o reparto obrigaría a buscar
          entre xente que nesta transición non vai a ningures, e
          asignarlle un recorrido a alguén quieto non fai nada: é un
          control que parece roto. */}
      {/* ⚠️ Todos á vez ou un tras outro. Non se pode conseguir
          partindo a transición en dúas: entón as duracións deixan de
          ser relativas e cambiar unha descoloca a outra. */}
      {trans.tipo !== 'corte' && quenSeMove.length > 1 && (
        <Boton
          T={T} activo={trans.orde === 'secuencial'}
          icona={trans.orde === 'secuencial' ? 'secuencial' : 'simultaneo'}
          title={tt(trans.orde === 'secuencial' ? 'editor.unTrasOutro' : 'editor.todosAVez')}
          onClick={() => mudarTransicion(trans.id, { orde: trans.orde === 'secuencial' ? 'simultaneo' : 'secuencial' })}
        />
      )}
      {trans.tipo === 'movemento' && quenSeMove.map((el) => (
        <label key={el.id} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', color: T.text3 }}>
          <span style={{
            width: 10, height: 10, borderRadius: '50%',
            background: corTok(paleta, el.cor), display: 'inline-block',
          }}
          />
          <select
            value={(trans.traxectorias && trans.traxectorias[el.id]) || 'recta'}
            onChange={(e) => mudarTransicion(trans.id, {
              traxectorias: { ...trans.traxectorias, [el.id]: e.target.value },
            })}
            style={{ ...S.input, minHeight: 32, fontSize: '16px', padding: '0 0.3rem', borderRadius: 8 }}
          >
            <option value="recta">{tt('editor.recta')}</option>
            {plano.recorridos.map((r, i) => (
              <option key={r.id} value={r.id}>
                {tt('editor.recorridoN', { n: i + 1 })}{r.elementoId === el.id ? ' ✓' : ''}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );

  const barraVistas = (
    <div style={{ display: 'flex', gap: '0.3rem', justifyContent: 'center' }}>
      {[['planta', 'editor.planta', 'planta'], ['publico', 'editor.publico', 'publico'], ['doble', 'editor.doble', 'doble']].map(([id, k, ic]) => (
        <Boton
          key={id} T={T} activo={vista === id} onClick={() => setVista(id)} title={tt(k)}
          icona={ic} etiqueta={v.esMovil ? null : tt(k)}
        />
      ))}
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      {/* Cabeceira */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <Boton T={T} onClick={onSaír} title={tt('editor.volverALista')} icona="volver" />
        <span style={{
          color: T.text, fontWeight: 700, fontSize: '0.9rem', flex: 1, minWidth: 0,
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}
        >
          {plano.nome}
        </span>
        <span style={{ color: T.text4, fontSize: '0.72rem' }}>
          {elementosDaCapa(plano, capa).length} {tt(capa === 'tecnico' ? 'editor.equipos' : 'editor.elementos')}
        </span>
        <Boton T={T} onClick={() => { setExpAberto((x) => !x); setExpEstado(null); }} title={tt('comun.exportar')} activo={expAberto} icona="exportar" />
        <Boton
          T={T} activo={sucio} cor={T.ok} onClick={gardar} title={tt(sucio ? 'comun.gardar' : 'comun.gardado')}
          icona={sucio ? 'gardar' : 'gardado'} etiqueta={tt(sucio ? 'comun.gardar' : 'comun.gardado')}
        />
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
        {/* Rail esquerdo — non en móbil */}
        {!v.esMovil && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', width: railAncho, flexShrink: 0 }}>
            {ferramentas}
          </div>
        )}

        <div ref={refZona} style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {lenzo}
          {barraVistas}
          {plano.momentos.length > 1 && panelTransicion}
          {linaDeTempo}
          {panelExportar}
          {editandoIcona && (
            <EditorIcona
              onGardar={engadirSimboloPropio}
              onCancelar={() => setEditandoIcona(false)}
            />
          )}
        </div>

        {/* Inspector fixo — só iPad H e escritorio */}
        {inspAncho > 0 && (
          <div style={{ ...S.panel, width: inspAncho, flexShrink: 0, padding: '0.75rem' }}>{inspector}</div>
        )}
      </div>

      {/* Inspector flotante — iPad vertical */}
      {inspAncho === 0 && !v.esMovil && (elSel || recSel || plano.momentos.length > 1) && (
        <div style={{ ...S.panel, padding: '0.75rem' }}>{inspector}</div>
      )}

      {/* Móbil: barra abaixo e folla inferior */}
      {v.esMovil && (
        <>
          <div style={{ display: 'flex', gap: '0.3rem', overflowX: 'auto', paddingBottom: '0.2rem' }}>{ferramentas}</div>
          {(panel || (!elSel && !recSel && plano.momentos.length > 1)) && (
            <div style={{
              ...S.panel, padding: '0.75rem',
              borderTopStyle: 'solid', borderTopWidth: 3, borderTopColor: T.accent,
            }}
            >
              {inspector}
            </div>
          )}
        </>
      )}
    </div>
  );
}
