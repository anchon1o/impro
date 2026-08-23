// ═══════════════════════════════════════════════════════════════════
// PLANO · iconos da súa barra
// ═══════════════════════════════════════════════════════════════════
// ⚠️ NIN son os de `iconos.jsx` NIN son os de `iconosPlano.jsx`.
//
//   `iconos.jsx`        iconos de área, con estilos alternativos e
//                       selector. Non tocar: o seu array de cobertura é
//                       a vara de medir de I11.
//   `iconosPlano.jsx`   CONTIDO do debuxo: cadeiras, micros, figuras.
//   este ficheiro       os controis do editor.
//
// Estaban feitos con caracteres soltos (✥ ✎ ▦ ↔ ↶) e non pegaban: son
// de familias tipográficas distintas, cada un cae a un tamaño óptico
// diferente e algúns nin existen en iOS, onde saen como cadrado baleiro
// ou como emoji a cor.
//
// Todos nunha caixa de 24×24, trazo de 1,8, `currentColor` e
// `strokeLinecap` redondo, para que sexan a mesma familia entre eles e
// coa app.
// ═══════════════════════════════════════════════════════════════════

const T = {
  fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
  strokeLinecap: 'round', strokeLinejoin: 'round',
};

const D = {
  // ── ferramentas ──
  mover: <><path d="M12 3v18M3 12h18" {...T} /><path d="M12 3l-2.4 2.6M12 3l2.4 2.6M12 21l-2.4-2.6M12 21l2.4-2.6M3 12l2.6-2.4M3 12l2.6 2.4M21 12l-2.6-2.4M21 12l2.6 2.4" {...T} /></>,
  lapis: <><path d="M4 20l1-4.2L15.4 5.4a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.2 19 4 20Z" {...T} /><path d="M14.4 6.6l3 3" {...T} /></>,
  // ── engadir ──
  persoa: <><circle cx="10" cy="7.5" r="3.2" {...T} /><path d="M4.2 20a5.8 5.8 0 0 1 11.6 0" {...T} /><path d="M19 6.5v5M16.5 9h5" {...T} /></>,
  obxecto: <><rect x="3.5" y="9" width="10.5" height="8" rx="1.6" {...T} /><path d="M6 9V7.2a1.6 1.6 0 0 1 1.6-1.6h2.8A1.6 1.6 0 0 1 12 7.2V9" {...T} /><path d="M19 6.5v5M16.5 9h5" {...T} /></>,
  equipo: <><rect x="8.5" y="3.5" width="6" height="10" rx="3" {...T} /><path d="M5.5 11a6 6 0 0 0 12 0M11.5 17v3.5M8 20.5h7" {...T} /></>,
  // ── escenario ──
  reixa: <><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="1.6" {...T} /><path d="M9.1 3.2v17.6M14.9 3.2v17.6M3.2 9.1h17.6M3.2 14.9h17.6" {...T} /></>,
  cota: <><path d="M3 8v8M21 8v8M3 12h18" {...T} /><path d="M6.4 9.6L3 12l3.4 2.4M17.6 9.6L21 12l-3.4 2.4" {...T} /></>,
  // ── historial ──
  desfacer: <><path d="M4 9h10.5a5 5 0 0 1 0 10H8" {...T} /><path d="M7.6 5L3.6 9l4 4" {...T} /></>,
  refacer: <><path d="M20 9H9.5a5 5 0 0 0 0 10H16" {...T} /><path d="M16.4 5l4 4-4 4" {...T} /></>,
  // ── vistas ──
  planta: <><rect x="3.2" y="4.5" width="17.6" height="15" rx="1.6" {...T} /><path d="M3.2 9.5h17.6M9.1 4.5v15" {...T} /><circle cx="6.1" cy="7" r="1.15" fill="currentColor" /></>,
  publico: <><path d="M3 20l4.5-9h9L21 20Z" {...T} /><circle cx="12" cy="6.5" r="2.6" {...T} /><path d="M7.5 15.5h9" {...T} /></>,
  doble: <><rect x="3.2" y="4.5" width="7.4" height="15" rx="1.4" {...T} /><rect x="13.4" y="4.5" width="7.4" height="15" rx="1.4" {...T} /><path d="M13.4 14.5l7.4 0" {...T} /></>,
  // ── inspector e cabeceira ──
  exportar: <><path d="M12 3.5v11" {...T} /><path d="M8.2 10.8L12 14.6l3.8-3.8" {...T} /><path d="M4.5 17v2.5h15V17" {...T} /></>,
  foco: <><circle cx="12" cy="12" r="3.4" {...T} /><path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7" {...T} /></>,
  visible: <><path d="M2.6 12S6.4 5.8 12 5.8 21.4 12 21.4 12 17.6 18.2 12 18.2 2.6 12 2.6 12Z" {...T} /><circle cx="12" cy="12" r="2.8" {...T} /></>,
  oculto: <><path d="M4 4l16 16" {...T} /><path d="M9.6 6.3A8.7 8.7 0 0 1 12 5.8c5.6 0 9.4 6.2 9.4 6.2a17 17 0 0 1-3.2 3.9M6.6 8.2A17.6 17.6 0 0 0 2.6 12S6.4 18.2 12 18.2a8.9 8.9 0 0 0 3.1-.55" {...T} /></>,
  bloqueado: <><rect x="5" y="10.4" width="14" height="9.6" rx="2" {...T} /><path d="M8.4 10.4V7.6a3.6 3.6 0 0 1 7.2 0v2.8" {...T} /></>,
  aberto: <><rect x="5" y="10.4" width="14" height="9.6" rx="2" {...T} /><path d="M8.4 10.4V7.6a3.6 3.6 0 0 1 7.05-.9" {...T} /></>,
  borrar: <><path d="M4.6 6.6h14.8" {...T} /><path d="M9 6.6V4.9a1.3 1.3 0 0 1 1.3-1.3h3.4A1.3 1.3 0 0 1 15 4.9v1.7" {...T} /><path d="M6.4 6.6l.9 12.2a1.6 1.6 0 0 0 1.6 1.5h6.2a1.6 1.6 0 0 0 1.6-1.5l.9-12.2" {...T} /><path d="M10.2 10.2v6.6M13.8 10.2v6.6" {...T} /></>,
  volver: <><path d="M14.6 5.5L8 12l6.6 6.5" {...T} /></>,
  gardar: <><path d="M5 4.5h11l3 3v12H5Z" {...T} /><path d="M8.4 4.5v5h6.2v-5M8.4 19.5v-5.6h7.2v5.6" {...T} /></>,
  gardado: <><path d="M4.5 12.6l4.8 4.8L19.5 7.2" {...T} /></>,
  // Os dous modos. ⚠️ Antes eran 🎭 e 🔧: o primeiro é o emoji da
  // propia app, e nunha pantalla que xa vai dentro de ImproApp non
  // distingue nada — lese como «isto é ImproApp», non como «isto é o
  // plano escénico».
  escenico: <><path d="M3.5 19.5h17" {...T} /><circle cx="9" cy="6.6" r="2.7" {...T} /><path d="M9 9.3v6.2M6 12h6M7.2 19.5l1.4-4M10.8 19.5l-1.4-4" {...T} /><circle cx="17" cy="9.4" r="2" {...T} /><path d="M17 11.4v4.3M15.6 19.5l1.4-3.8 1.4 3.8" {...T} /></>,
  tecnico: <><rect x="3.4" y="4" width="17.2" height="16" rx="2" {...T} /><path d="M8 7.6v8.8M12 7.6v8.8M16 7.6v8.8" {...T} /><circle cx="8" cy="13.4" r="1.7" fill="currentColor" /><circle cx="12" cy="9.6" r="1.7" fill="currentColor" /><circle cx="16" cy="12.2" r="1.7" fill="currentColor" /></>,
  esquerda: <><path d="M14.6 5.5L8 12l6.6 6.5" {...T} /></>,
  dereita: <><path d="M9.4 5.5L16 12l-6.6 6.5" {...T} /></>,
  simultaneo: <><path d="M4 7.5h16M4 16.5h16" {...T} /><path d="M16.4 4.6L20 7.5l-3.6 2.9M16.4 13.6L20 16.5l-3.6 2.9" {...T} /></>,
  secuencial: <><path d="M4 7.5h9" {...T} /><path d="M9.4 4.6L13 7.5l-3.6 2.9" {...T} /><path d="M11 16.5h9" {...T} /><path d="M16.4 13.6L20 16.5l-3.6 2.9" {...T} /></>,
  tocar: <><path d="M7.5 4.8l11 7.2-11 7.2Z" {...T} /></>,
  pausa: <><path d="M9 4.8v14.4M15 4.8v14.4" {...T} /></>,
  momento: <><rect x="3.4" y="5" width="17.2" height="14" rx="2" {...T} /><path d="M12 8.6v6.8M8.6 12h6.8" {...T} /></>,
  frecha: <><path d="M3.5 12h15" {...T} /><path d="M14 7.4l4.8 4.6-4.8 4.6" {...T} /></>,
};

export const NOMES_ICONA_PLANO = Object.keys(D);

// ⚠️ Un nome descoñecido non pode devolver `undefined`: un botón sen
// icono queda cun oco de 24 px que parece un fallo de carga, e ninguén
// relaciona iso cun nome mal escrito. Devólvese un punto visible.
export function IconaPlano({ nome, size = 20, style = null }) {
  const d = D[nome] || <circle cx="12" cy="12" r="4" fill="currentColor" />;
  return (
    <svg
      viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"
      style={{ display: 'block', flexShrink: 0, ...(style || {}) }}
    >
      {d}
    </svg>
  );
}
