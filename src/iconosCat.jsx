// ═══════════════════════════════════════════════════════════════════
// ICONOS DEBUXADOS · categorías de estímulos e accións
// ═══════════════════════════════════════════════════════════════════
// Mesma grella (24×24) e mesmo estilo de dous tons ca os da botonera:
// a forma principal chea e a secundaria ao 45 %. Todo en `currentColor`.
//
// ⚠️ Os emojis de `CAT_ICONS` seguen existindo, pero só para quen teña
// escollido o estilo «Emojis» en Axustes. Por defecto, debuxos: un emoji
// cámbiao cada sistema e nunha botonera queda a cousa de chat.
// ═══════════════════════════════════════════════════════════════════
import { estiloActual } from './iconos.jsx';
import { CAT_ICONS_FALLBACK } from './estimulos.js';

const c = 'currentColor';
const S2 = 0.45;

const CATS = {
  'PROFESIÓN': <><path d="M9 3.5h6a1.5 1.5 0 0 1 1.5 1.5v2H14.7V5.3H9.3V7H7.5V5A1.5 1.5 0 0 1 9 3.5Z" fill={c}/><path d="M2.5 7h19v5.5h-19Z" fill={c}/><path d="M2.5 13.8h7.3v1.7h4.4v-1.7h7.3v6.7h-19Z" fill={c} fillOpacity={S2}/></>,
  'OBJETO': <><path d="M12 2.3 21 6.8 12 11.3 3 6.8Z" fill={c}/><path d="M3 8.6 11.2 12.7v9L3 17.6Z" fill={c} fillOpacity={S2}/><path d="M21 8.6 12.8 12.7v9L21 17.6Z" fill={c}/></>,
  'LUGAR': <><path fillRule="evenodd" d="M12 2a6.6 6.6 0 0 1 6.6 6.6c0 4.4-6.6 10.4-6.6 10.4S5.4 13 5.4 8.6A6.6 6.6 0 0 1 12 2Zm0 4.2a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8Z" fill={c}/><ellipse cx="12" cy="20.6" rx="7" ry="1.7" fill={c} fillOpacity={S2}/></>,
  'EMOCIÓN': <><path d="M12 20.8S3 15.3 3 8.9A4.7 4.7 0 0 1 12 7Z" fill={c}/><path d="M12 20.8s9-5.5 9-11.9A4.7 4.7 0 0 0 12 7Z" fill={c} fillOpacity={S2}/></>,
  'ACCIÓN': <><circle cx="15.2" cy="4.3" r="2.3" fill={c}/><path d="M8 8.2 13.3 7.3l2.3 4 3.7.9-.4 1.9-4.7-1-1-1.7-1.2 3.4 3 2.6-.8 5-2-.3.5-3.9-3.7-3 1.4-4.7-1.6.3-1.5 2.5-1.7-1Z" fill={c}/><path d="M9.3 15.2 10.8 16.4 8 21.4H3.8v-1.9h3Z" fill={c} fillOpacity={S2}/></>,
  'NOMBRE': <><path fillRule="evenodd" d="M2.5 6h19v13h-19Zm9 3.5v1.6h7V9.5Zm0 3.2v1.6h5v-1.6Z" fill={c}/><path d="M9.8 2.8h4.4V6H9.8Z" fill={c} fillOpacity={S2}/><circle cx="7.3" cy="11" r="1.7" fill="none" stroke={c}/></>,
  'SUPERPODER': <><path d="M13.8 1.8 5 13.3h5.8L9.6 22.2 19 10.2h-6.2Z" fill={c}/><path d="M2.3 5.5h4v1.6h-4ZM1.5 9h3.3v1.6H1.5ZM18.3 15.5h4v1.6h-4ZM17 19h3.3v1.6H17Z" fill={c} fillOpacity={S2}/></>,
  'ESTILO': <><path d="M2.5 10.5h19v10.7h-19Z" fill={c}/><path d="m2.3 5.6 18.3-3.5.9 4.3L3.2 9.9Z" fill={c} fillOpacity={S2}/></>,
  'DUDA': <><path d="M12 2.3c3.5 0 6 2.1 6 5.2 0 2.4-1.4 3.7-2.9 4.8-1.2.9-1.7 1.4-1.7 2.7v.6h-3.1v-.9c0-2.4 1.2-3.5 2.7-4.6 1.1-.8 1.7-1.4 1.7-2.5 0-1.3-1-2.2-2.7-2.2-1.8 0-2.9 1.1-3 2.9H5.8C6 4.8 8.4 2.3 12 2.3Z" fill={c}/><circle cx="11.9" cy="19.6" r="2.1" fill={c} fillOpacity={S2}/></>,
  'CONFESIÓN': <><path d="M4 9.5h16v11.7H4Z" fill={c}/><path fillRule="evenodd" d="M12 1.8a5 5 0 0 1 5 5V8h-2.2V6.8a2.8 2.8 0 0 0-5.6 0V8H7V6.8a5 5 0 0 1 5-5Z" fill={c} fillOpacity={S2}/></>,
  // Ollo de pechadura: o que se agocha.
  'SECRETO': <><path d="M5 2h14v20H5Z" fill={c} fillOpacity={S2}/><path d="M12 6.2a3.4 3.4 0 0 1 1.9 6.2l1.3 5.4H8.8l1.3-5.4A3.4 3.4 0 0 1 12 6.2Z" fill={c}/></>,
  // Marquesiña de teatro.
  'TÍTULO': <><path d="M2 7h20v10H2Z" fill={c}/><path d="M5.5 10h13v1.6h-13Zm2.5 3h8v1.5H8Z" fill="#0008"/><path d="M3 3h2.6v2.6H3Zm5.1 0h2.6v2.6H8.1Zm5.2 0h2.6v2.6h-2.6Zm5.1 0H21v2.6h-2.6ZM6 18.5h2.4V22H6Zm9.6 0H18V22h-2.4Z" fill={c} fillOpacity={S2}/></>,
  // Globo que arrinca: a primeira frase da escena.
  'PRIMERA FRASE': <><path d="M2.5 3h19v13h-9.2L7 21v-5H2.5Z" fill={c} fillOpacity={S2}/><path d="M9.3 5.8 16 9.5l-6.7 3.7Z" fill={c}/></>,
  'FRASE': <><path d="M2.5 3h14.7v10.5H8.7L4.9 17v-3.5H2.5Z" fill={c}/><path d="M18.8 7.5h2.7V18h-2v3.2L16 18h-5.7l2.7-2.7h5.8Z" fill={c} fillOpacity={S2}/></>,
  'WIKIPEDIA': <><path d="M2.3 4.5c3.5-.9 6.5-.5 8.9 1.3v14.7c-2.4-1.7-5.4-2.1-8.9-1.2Z" fill={c}/><path d="M21.7 4.5c-3.5-.9-6.5-.5-8.9 1.3v14.7c2.4-1.7 5.4-2.1 8.9-1.2Z" fill={c} fillOpacity={S2}/></>,
  'RELACIÓN': <><circle cx="7.3" cy="6" r="3.3" fill={c}/><path d="M1.5 19.5c0-5.5 2-8.7 5.8-8.7 1.5 0 2.7.5 3.7 1.4-1.5 1.7-2.2 4.2-2.2 7.3Z" fill={c}/><circle cx="16.7" cy="6" r="3.3" fill={c} fillOpacity={S2}/><path d="M10.8 19.5c0-5.5 2-8.7 5.9-8.7 3.8 0 5.8 3.2 5.8 8.7Z" fill={c} fillOpacity={S2}/></>,
  'OBJETIVO': <><path fillRule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 2.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Z" fill={c} fillOpacity={S2}/><path fillRule="evenodd" d="M12 6.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Zm0 2.2a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6Z" fill={c}/><circle cx="12" cy="12" r="1.6" fill={c}/></>,
  'ÉPOCA': <><path d="M5 2h14v2.3H5ZM5 19.7h14V22H5Z" fill={c}/><path d="M7 5.5h10c0 3.3-1.8 4.9-3.4 6.5 1.6 1.6 3.4 3.2 3.4 6.5H7c0-3.3 1.8-4.9 3.4-6.5C8.8 10.4 7 8.8 7 5.5Z" fill={c} fillOpacity={S2}/><path d="M12 13.5c1.7 1.3 3 2.5 3.2 5H8.8c.2-2.5 1.5-3.7 3.2-5Z" fill={c}/></>,
};

// Cor fixa por categoría (token do tema): a mesma en Xerar, na Escena e
// no directo, para recoñecela sen ler.
const CORES = {
  'PROFESIÓN': 'info', 'NOMBRE': 'info', 'RELACIÓN': 'danger', 'EMOCIÓN': 'danger',
  'LUGAR': 'warn', 'ÉPOCA': 'warn', 'OBJETO': 'ok', 'ACCIÓN': 'ok', 'OBJETIVO': 'ok',
  'SUPERPODER': 'accent', 'ESTILO': 'accent', 'DUDA': 'info', 'CONFESIÓN': 'danger',
  'SECRETO': 'danger', 'TÍTULO': 'warn', 'PRIMERA FRASE': 'ok',
  'FRASE': 'accent', 'WIKIPEDIA': 'text3',
};
export const corCat = (T, cat) => T[CORES[cat]] || T.accent;

export function IconaCat({ cat, size = 24, cor, style, emoji }) {
  if (estiloActual() === 'emojis' || !CATS[cat]) {
    return <span aria-hidden="true" style={{ fontSize: size * 0.86, lineHeight: 1, display: 'block', width: size, height: size, textAlign: 'center', flexShrink: 0, ...style }}>{CAT_ICONS_FALLBACK[cat] || emoji || '◆'}</span>;
  }
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true" focusable="false" style={{ color: cor, display: 'block', flexShrink: 0, ...style }}>{CATS[cat]}</svg>;
}

// ── Accións: trazo, para botóns pequenos ───────────────────────────
const AC = {
  dado: <><rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M9 9h.01M15 15h.01M12 12h.01M15 9h.01M9 15h.01" strokeWidth="2.6"/></>,
  cadeado: <><rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></>,
  cadeadoAberto: <><rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 7.6-1.7"/></>,
  corazon: <path d="M12 20s-7.5-4.7-7.5-10A4.1 4.1 0 0 1 12 7.6 4.1 4.1 0 0 1 19.5 10c0 5.3-7.5 10-7.5 10Z"/>,
  x: <path d="M6 6l12 12M18 6 6 18"/>,
  mais: <path d="M12 5v14M5 12h14"/>,
  menos: <path d="M5 12h14"/>,
  arriba: <path d="m6 15 6-6 6 6"/>,
  abaixo: <path d="m6 9 6 6 6-6"/>,
  esquerda: <path d="m15 6-6 6 6 6"/>,
  dereita: <path d="m9 6 6 6-6 6"/>,
  play: <path d="M7 4.5v15l13-7.5Z" fill="currentColor" stroke="none"/>,
  pausa: <><rect x="6" y="5" width="4.2" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="13.8" y="5" width="4.2" height="14" rx="1" fill="currentColor" stroke="none"/></>,
  reiniciar: <><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4.5 4v4.5H9"/></>,
  ampliar: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>,
  info: <><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.5h.01"/></>,
  gardar: <><path d="M5 4h11l3.5 3.5V20H5Z"/><path d="M8 4v5h7V4M8 20v-6.5h8V20"/></>,
  copiar: <><rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2"/><path d="M15.5 8.5V4H4v11.5h4.5"/></>,
  modelo: <><path d="M5 3.5h14v17l-7-4-7 4Z"/></>,
  lixo: <path d="M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l1 13.5h9l1-13.5M10.5 10.5v6M13.5 10.5v6"/>,
  son: <><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/></>,
  luz: <><path d="M9 3.5h6l1 6.5H8ZM8.5 10 5 20.5h14L15.5 10"/></>,
  acordes: <><path d="M9 17.5V5.5l10-2v12"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/></>,
  persoas: <><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 2.5-6.5 6.5-6.5s6.5 2.5 6.5 6.5M15.5 4.9a3.5 3.5 0 0 1 0 6.2M18 14.2c2.2.9 3.5 2.9 3.5 5.8"/></>,
  nota: <><path d="M5 3.5h14v17H5Z"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/></>,
  lista: <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>,
  compartir: <><circle cx="6" cy="12" r="2.5"/><circle cx="17.5" cy="5.5" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="m8.3 10.8 7-4M8.3 13.2l7 4"/></>,
  ligazon: <path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>,
  mapa: <><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/></>,
  calendario: <><rect x="4" y="5" width="16" height="15.5" rx="2"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/></>,
  lapis: <path d="m4 20 1-4.5L16 4.5l3.5 3.5L8.5 19Z"/>,
  mando: <><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><circle cx="12" cy="8" r="2"/><path d="M10 14h.01M14 14h.01M10 17.5h.01M14 17.5h.01"/></>,
  pantalla: <><rect x="3" y="4.5" width="18" height="12.5" rx="2"/><path d="M8.5 20.5h7M12 17v3.5"/></>,
  tic: <path d="m5 12.5 4.5 4.5L19 7.5"/>,
  raio: <path d="M13 3 5.5 13.5H11L10 21l7.5-10.5H12Z"/>,
  bicho: <><rect x="7.5" y="8" width="9" height="12" rx="4.5"/><path d="M9 8a3 3 0 0 1 6 0M12 12v8M7.5 12H3.5M7.5 16.5H4M16.5 12h4M16.5 16.5H20M8.5 4.5 10 6M15.5 4.5 14 6"/></>,
  reloxo: <><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></>,
};
export function Ic({ n, size = 18, cor, style }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" style={{ color: cor, display: 'inline-block', verticalAlign: '-0.2em', flexShrink: 0, ...style }}>{AC[n] || null}</svg>;
}
