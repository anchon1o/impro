// ═══════════════════════════════════════════════════════════════════
// PLANO · animador
// ═══════════════════════════════════════════════════════════════════
// ⚠️ NON IMPORTA REACT E NON DEBE FACELO NUNCA. Mesma razón exacta que
// `audio/motor.js`: interpolar a 60 fps disparando `setState` repinta o
// documento enteiro sesenta veces por segundo e mata calquera tableta.
//
// ⚠️ E ESTÁ PARTIDO EN DÚAS METADES A PROPÓSITO:
//
//   `estadoEn(prep, t)`   FUNCIÓN PURA. Dado un instante, di onde está
//                         todo. Sen reloxo, sen fotogramas, sen DOM.
//                         É onde vive todo o razoamento, e por iso é
//                         probable ata o último caso raro.
//
//   `crearReprodutor()`   O reloxo. Chama a `estadoEn` unha vez por
//                         fotograma e entrega o resultado. Case non ten
//                         lóxica, que é o que se quere de algo que non
//                         se pode probar sen navegador.
//
// Se as dúas estivesen xuntas, a única forma de comprobar que un
// fundido cruza ben a metade sería gravar a pantalla.
// ═══════════════════════════════════════════════════════════════════

import { paraReproducir, colocacionDe, interpolar, validar } from './modelo.js';
import { clamp01, num, puntoEn, acumuladas, suave } from './xeometria.js';

// Aplánase UNHA vez, igual que `paraDirecto()` nas escaletas. Se a liña
// de tempo, a reprodución e a exportación fixesen cada unha as súas
// contas, poderían discrepar nos tempos.
export function preparar(plano) {
  const P = validar(plano);
  const { pasos, total } = paraReproducir(P);
  // As lonxitudes dos recorridos precalcúlanse aquí, non en cada
  // fotograma: percorrer 400 puntos 60 veces por segundo é o tipo de
  // conta que quenta unha tableta sen que se vexa por que.
  const cacheRec = {};
  P.recorridos.forEach((r) => { cacheRec[r.id] = acumuladas(r.puntos); });
  return { plano: P, pasos, total, cacheRec };
}

const paso = (prep, t) => {
  const ps = prep.pasos;
  if (ps.length === 0) return null;
  // ⚠️ Se non hai nada que dure —un plano de momentos sen duración
  // unidos por cortes—, TODOS os pasos empezan no instante 0, e a
  // regra de «o último que xa empezou» resolvería ao final. Nese caso
  // o correcto é o principio: non hai animación, hai un plano parado.
  //
  // E é coherente: un corte non dura. Para deterse nun momento, a
  // duración ponse NO MOMENTO, non na transición.
  if (!(prep.total > 0)) return ps[0];
  const tt = clamp01(t / prep.total) * prep.total;
  // ⚠️ Búscase o ÚLTIMO paso que xa empezou, non o primeiro que contén
  // `t`. Un corte dura 0 e un momento pode durar 0 tamén: con
  // intervalos medio abertos, un instante que cae xusto na fronteira
  // pertence a dous pasos á vez e a reprodución dá un salto atrás.
  let out = ps[0];
  for (const p of ps) { if (p.inicio <= tt + 1e-9) out = p; else break; }
  return out;
};

export const pasoEn = paso;

// Momento que se está a amosar nun instante. Durante unha transición é
// o de PARTIDA: a liña de tempo ten que marcar de onde vés, non a onde
// vas, ou o resalte adiántase e parece que xa chegaches.
export function momentoEn(prep, t) {
  const p = paso(prep, t);
  if (!p) return null;
  return p.tipo === 'momento' ? p.momentoId : p.de;
}

// ⚠️ FUNCIÓN PURA. Devolve, para cada elemento, onde está e con que
// opacidade nese instante.
export function estadoEn(prep, t) {
  const P = prep.plano;
  const p = paso(prep, t);
  const saida = { momentoId: null, colocacions: {}, paso: p };
  if (!p) return saida;

  if (p.tipo === 'momento') {
    saida.momentoId = p.momentoId;
    P.elementos.forEach((el) => {
      const c = colocacionDe(P, p.momentoId, el.id);
      if (c) saida.colocacions[el.id] = { ...c, opacidade: c.visible ? 1 : 0 };
    });
    return saida;
  }

  // Transición.
  saida.momentoId = p.de;
  const dur = p.duracion;
  const bruto = dur > 0 ? clamp01((t - p.inicio) / dur) : 1;
  const trans = P.transicions.find((x) => x.id === p.transicionId) || {};

  // ⚠️ ORDE SECUENCIAL. Todos á vez é o normal, pero unha entrada
  // encadeada —«primeiro móvese ela, despois el»— cambia por completo o
  // que se le na escena, e non se pode conseguir partindo a transición
  // en dúas porque entón as duracións xa non son relativas.
  //
  // Repártese a duración entre os que fan ALGO, na orde do reparto. Ten
  // que ser unha orde estable e visible: se fose a orde na que os
  // moveu quen editaba, o mesmo plano animaríase distinto segundo por
  // onde empezases a colocar.
  const enMovemento = trans.orde === 'secuencial'
    ? P.elementos.filter((el) => {
      const d = p.diferenzas[el.id];
      return d && d.accion !== 'mantense';
    }).map((el) => el.id)
    : null;
  const nSec = enMovemento ? enMovemento.length : 0;

  P.elementos.forEach((el) => {
    const a = colocacionDe(P, p.de, el.id);
    const b = colocacionDe(P, p.a, el.id);
    const dif = p.diferenzas[el.id];

    if (!a && !b) return;

    // ⚠️ NON TODO CAMBIO IMPLICA MOVEMENTO. Se entre os dous momentos
    // este elemento non fai nada, non se interpola: cópiase. Sen isto,
    // un actor quieto recibiría igualmente unha posición calculada e
    // acumularía erro de coma flotante ata bailar un píxel.
    if (dif && dif.accion === 'mantense') {
      saida.colocacions[el.id] = { ...a, opacidade: a.visible ? 1 : 0 };
      return;
    }

    // Tempo LOCAL deste elemento. En simultáneo é o da transición; en
    // secuencial, a súa quenda dentro dela.
    const iSec = enMovemento ? enMovemento.indexOf(el.id) : -1;
    const bruto2 = iSec >= 0 && nSec > 0
      ? clamp01(bruto * nSec - iSec)
      : bruto;

    // ⚠️ Un CORTE non interpola nada, aínda que a transición teña
    // duración gardada: salta.
    if (p.modo === 'corte') {
      const c = bruto2 < 1 ? a : b;
      if (c) saida.colocacions[el.id] = { ...c, opacidade: c.visible ? 1 : 0 };
      return;
    }

    // Aparicións e desaparicións: interpólase a OPACIDADE, non a
    // posición. Alguén que entra non vén voando desde fóra do plano.
    if (!a || !b || (dif && (dif.accion === 'aparece' || dif.accion === 'desaparece'))) {
      const base = b || a;
      const entra = (!a && b) || (dif && dif.accion === 'aparece');
      const f = suave(bruto2);
      saida.colocacions[el.id] = {
        ...base,
        visible: true,
        opacidade: p.modo === 'fundido' ? (entra ? f : 1 - f) : (bruto2 < 0.5 ? (entra ? 0 : 1) : (entra ? 1 : 0)),
      };
      return;
    }

    // Traxectoria: recta, curva ou un recorrido debuxado.
    let punto = null;
    const tj = trans.traxectorias ? trans.traxectorias[el.id] : null;
    if (tj && prep.cacheRec[tj]) {
      const rec = P.recorridos.find((r) => r.id === tj);
      if (rec) punto = puntoEn(rec.puntos, suave(bruto2), prep.cacheRec[tj]);
    }

    const c = interpolar(a, b, bruto2, punto ? { punto } : {});
    saida.colocacions[el.id] = { ...c, opacidade: c.visible ? 1 : 0 };
  });

  return saida;
}

// ═══════════════════════════════════════════════════════════════════
// O RELOXO
// ═══════════════════════════════════════════════════════════════════
// ⚠️ O tempo mídese contra o reloxo real (`performance.now`), non
// sumando 16 ms por fotograma. Un fotograma perdido —e pérdense— faría
// que a animación durase máis do que di a transición, e a diferenza
// nótase ao comparar coa liña de tempo.

const agora = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());

export function crearReprodutor({ obterPrep, aoCadro, aoRematar, bucle = false }) {
  let id = 0;
  let base = 0;          // reloxo real cando empezou
  let desde = 0;         // posición no tempo da animación cando empezou
  let tocando = false;
  let ultimo = 0;

  const parar = () => {
    if (id && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id);
    id = 0;
    tocando = false;
  };

  const tic = () => {
    id = 0;
    if (!tocando) return;
    const prep = obterPrep();
    if (!prep || prep.total <= 0) { parar(); if (aoRematar) aoRematar(); return; }
    let t = desde + (agora() - base) / 1000;
    if (t >= prep.total) {
      if (bucle) { t = 0; base = agora(); desde = 0; }
      else {
        ultimo = prep.total;
        if (aoCadro) aoCadro(estadoEn(prep, prep.total), prep.total, prep);
        parar();
        if (aoRematar) aoRematar();
        return;
      }
    }
    ultimo = t;
    if (aoCadro) aoCadro(estadoEn(prep, t), t, prep);
    if (typeof requestAnimationFrame === 'function') id = requestAnimationFrame(tic);
    else parar();
  };

  return {
    tocar(desdeT = null) {
      const prep = obterPrep();
      if (!prep || prep.total <= 0) return false;
      // ⚠️ Se se preme play estando ao final, reiníciase. Doutro xeito
      // parece que o botón non fai nada.
      const t0 = desdeT !== null ? clamp01(desdeT / prep.total) * prep.total
        : (ultimo >= prep.total - 1e-6 ? 0 : ultimo);
      desde = t0;
      ultimo = t0;
      base = agora();
      tocando = true;
      if (typeof requestAnimationFrame === 'function') id = requestAnimationFrame(tic);
      else tic();
      return true;
    },
    pausar() { ultimo = this.tempo(); parar(); },
    tempo() {
      if (!tocando) return ultimo;
      const prep = obterPrep();
      const t = desde + (agora() - base) / 1000;
      return prep ? Math.min(t, prep.total) : t;
    },
    irA(t) {
      const prep = obterPrep();
      if (!prep) return;
      const tt = Math.max(0, Math.min(num(t, 0), prep.total));
      ultimo = tt;
      desde = tt;
      base = agora();
      if (aoCadro) aoCadro(estadoEn(prep, tt), tt, prep);
    },
    tocando: () => tocando,
    parar,
  };
}

// ═══════════════════════════════════════════════════════════════════
// APLICACIÓN AOS NODOS
// ═══════════════════════════════════════════════════════════════════
// ⚠️ Escríbese DIRECTO no atributo do nodo SVG. É a metade da razón de
// que isto exista fóra de React.
//
// ⚠️ E o que NON se pode escribir así distínguese aquí: a postura
// cambia a silueta e a capa activa cambia que elementos hai. Iso non é
// un atributo, é outro debuxo. `cambiosDiscretos()` di cando fai falta
// un repintado de verdade, que nunha transición son coma moito dous ou
// tres, non sesenta por segundo.

export function aplicarAosNodos(colocacions, refs, unidades) {
  if (!refs || !refs.current) return;
  Object.keys(colocacions).forEach((id) => {
    const c = colocacions[id];
    const g = refs.current.get(id);
    if (g && g.setAttribute) {
      g.setAttribute('transform', `translate(${c.x * unidades.W} ${c.y * unidades.H})`);
      g.setAttribute('opacity', String(c.opacidade === undefined ? 1 : c.opacidade));
    }
    const m = refs.current.get(`${id}:mirada`);
    if (m && m.setAttribute) m.setAttribute('transform', `rotate(${c.mirada})`);
  });
}

// Devolve unha pegada só do que NON se pode animar por atributo. Se
// cambia, hai que repintar; se non, non.
export function pegadaDiscreta(colocacions) {
  return Object.keys(colocacions).sort().map((id) => {
    const c = colocacions[id];
    return `${id}:${c.postura}:${c.foco ? 1 : 0}:${c.visible ? 1 : 0}`;
  }).join('|');
}
