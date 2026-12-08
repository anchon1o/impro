// ============================================================
// proxeccionCanle.js — Pantalla Pública nunha ventá aparte
// ============================================================
//
// Ata agora a Proxección montábase ENRIBA da mesma ventá: para proxectar
// había que mostrar a app enteira ou renunciar a controlala. Con isto
// ábrese nunha segunda ventá (que se arrastra ao proxector e se pon a
// pantalla completa) e a ventá principal segue sendo o panel de mando.
//
// ⚠️ Vai por `BroadcastChannel`, non por Supabase: as dúas ventás están
// no mesmo navegador e no mesmo ordenador, así que funciona SEN REDE,
// que é xusto o caso dun teatro. O lado malo: non serve para proxectar
// desde outro dispositivo (iso sería Realtime, e queda para despois).
//
// ⚠️ A ventá nova pide o estado ao nacer (`ola`). Sen isto quedaría en
// branco ata o seguinte cambio de estímulo ou ata o seguinte segundo do
// temporizador, e cun temporizador parado iso pode ser nunca.

const NOME = 'impro_proxeccion';
export const PARAM_PROXECCION = 'proxeccion';

const canle = () => {
  try {
    return typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(NOME) : null;
  } catch {
    return null;
  }
};

export const proxeccionDisponible = () => typeof BroadcastChannel !== 'undefined';

export const esVentaProxeccion = () => {
  try {
    return new URLSearchParams(window.location.search).has(PARAM_PROXECCION);
  } catch {
    return false;
  }
};

export function abrirVentaProxeccion() {
  const url = `${window.location.origin}${window.location.pathname}?${PARAM_PROXECCION}=1`;
  return window.open(url, 'impro_proxeccion', 'width=1280,height=720');
}

// Lado da app: emite o estado e responde cando unha ventá nova o pide.
export function crearEmisor(lerEstado) {
  const c = canle();
  if (!c) return { emitir() {}, pechar() {} };
  c.onmessage = (e) => {
    if (e.data?.tipo === 'ola') c.postMessage({ tipo: 'estado', estado: lerEstado() });
  };
  return {
    emitir: (estado) => { try { c.postMessage({ tipo: 'estado', estado }); } catch { /* ignórase */ } },
    pechar: () => c.close(),
  };
}

// Lado da ventá de proxección.
export function escoitarProxeccion(aoRecibir) {
  const c = canle();
  if (!c) return () => {};
  c.onmessage = (e) => {
    if (e.data?.tipo === 'estado') aoRecibir(e.data.estado || {});
  };
  c.postMessage({ tipo: 'ola' });
  return () => c.close();
}
