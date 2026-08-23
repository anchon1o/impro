// ═══════════════════════════════════════════════════════════════════
// PLANO · figura modular
// ═══════════════════════════════════════════════════════════════════
// A figura de corpo enteiro que se ve na vista de público, composta por
// pezas intercambiables: pelo, roupa de arriba, roupa de abaixo, pel.
//
// ⚠️ O TORSO SEMPRE LEVA A COR DO ELEMENTO. Non é unha limitación por
// non ter rematado: é o que fai que o plano siga servindo.
//
// A cor nun plano non é decoración, é a IDENTIDADE. Toda a lectura
// —«o dous cruza por detrás do un»— depende de poder recoñecer a cada
// un dun golpe de vista, e a lenda da tarxeta impresa asocia cor con
// nome. Se a roupa fose libre, dous actores poderían acabar vestidos
// igual e o plano deixaría de dicir nada. Pelo e pel si son libres:
// axudan a distinguir sen competir coa cor.
//
// ⚠️ E SÓ HAI PEZAS PARA A FIGURA DE PÉ.
//
// Sentado, agachado ou deitado seguen sendo silueta. Facer cada peza en
// cada postura son cinco veces o traballo de debuxo para que un plano
// de movemento escénico non gañe absolutamente nada: o que importa
// nesas posturas é a silueta, non se leva camisa ou camiseta.
//
// Caixa de referencia: 100 de ancho × 200 de alto, cos PÉS EN (50,200).
// ═══════════════════════════════════════════════════════════════════

import { FiguraAlzado } from './iconosPlano.jsx';

// Tons fixos a propósito: a pel non pode depender do tema nin da
// paleta de exportación, ou a mesma persoa saería doutra cor no papel.
export const PELES = ['#f2d3b3', '#e0b48c', '#c68a5e', '#8d5a3b', '#5c3a26'];
export const PELOS = ['#2b2118', '#5b3a22', '#a8703c', '#d9b26a', '#9a9a9a', '#e8e8e8', '#7b3fa0'];

export const CABELOS = ['curto', 'longo', 'recollido', 'rapado', 'gorro'];
export const ARRIBA = ['camiseta', 'camisa', 'chaqueta', 'vestido'];
export const ABAIXO = ['pantalon', 'saia', 'curto'];

export const figuraBaleira = () => ({
  cabelo: 'curto', arriba: 'camiseta', abaixo: 'pantalon', pel: 1, corPelo: 0,
});

export function normalizarFigura(fi) {
  const o = fi && typeof fi === 'object' ? fi : {};
  const n = (v, lista, d) => (lista.includes(v) ? v : d);
  const i = (v, max) => {
    const k = Math.round(Number(v));
    return Number.isFinite(k) && k >= 0 && k <= max ? k : 0;
  };
  return {
    cabelo: n(o.cabelo, CABELOS, 'curto'),
    arriba: n(o.arriba, ARRIBA, 'camiseta'),
    abaixo: n(o.abaixo, ABAIXO, 'pantalon'),
    pel: i(o.pel, PELES.length - 1),
    corPelo: i(o.corPelo, PELOS.length - 1),
  };
}

// ── Pezas ──────────────────────────────────────────────────────────
// Cada peza é unha función de cores. Nada de `currentColor` aquí: unha
// figura ten catro cores á vez e `currentColor` só dá unha.

const cabeza = (pel) => <circle cx="50" cy="34" r="22" fill={pel} />;

const CABELO = {
  rapado: (c) => <path d="M28 30a22 22 0 0 1 44 0 22 22 0 0 0-44 0Z" fill={c} />,
  curto: (c) => <path d="M28 34a22 22 0 0 1 44 0c0-6-4-9-8-10-4 4-24 4-28 0-4 1-8 4-8 10Z" fill={c} />,
  longo: (c) => <path d="M27 34a23 23 0 0 1 46 0v34c-4 2-7 0-7-6V38c-6 4-26 4-32 0v24c0 6-3 8-7 6Z" fill={c} />,
  recollido: (c) => (<><path d="M28 34a22 22 0 0 1 44 0c0-7-5-11-10-12-5 4-19 4-24 0-5 1-10 5-10 12Z" fill={c} /><circle cx="50" cy="10" r="8" fill={c} /></>),
  gorro: (c) => (<><path d="M26 30a24 24 0 0 1 48 0Z" fill={c} /><rect x="24" y="28" width="52" height="7" rx="3.5" fill={c} /></>),
};

const ARRIBA_D = {
  camiseta: (c) => (<>
    <path d="M30 60h40a10 10 0 0 1 10 10v52a10 10 0 0 1-10 10H30a10 10 0 0 1-10-10V70a10 10 0 0 1 10-10Z" fill={c} />
    <path d="M20 70l-6 26 9 3 5-20Z M80 70l6 26-9 3-5-20Z" fill={c} opacity="0.9" />
  </>),
  camisa: (c) => (<>
    <path d="M30 60h40a10 10 0 0 1 10 10v52a10 10 0 0 1-10 10H30a10 10 0 0 1-10-10V70a10 10 0 0 1 10-10Z" fill={c} />
    <path d="M18 68l-6 44 10 2 6-40Z M82 68l6 44-10 2-6-40Z" fill={c} opacity="0.9" />
    <path d="M49 60h2v72h-2Z" fill="#00000033" />
  </>),
  chaqueta: (c) => (<>
    <path d="M28 60h44a12 12 0 0 1 12 12v50a12 12 0 0 1-12 12H28a12 12 0 0 1-12-12V72a12 12 0 0 1 12-12Z" fill={c} />
    <path d="M14 70l-6 46 11 2 6-42Z M86 70l6 46-11 2-6-42Z" fill={c} opacity="0.9" />
    <path d="M42 60l8 16 8-16-4-2-4 6-4-6Z" fill="#ffffff55" />
  </>),
  vestido: (c) => (<>
    <path d="M32 60h36a9 9 0 0 1 9 9l9 66H24l8-66a9 9 0 0 1 9-9Z" fill={c} />
    <path d="M22 70l-6 26 9 3 5-20Z M78 70l6 26-9 3-5-20Z" fill={c} opacity="0.9" />
  </>),
};

const ABAIXO_D = {
  pantalon: (c) => <path d="M34 132h13v68H34Z M57 132h13v68H57Z" fill={c} />,
  curto: (c) => (<>
    <path d="M34 132h13v34H34Z M57 132h13v34H57Z" fill={c} />
    <path d="M36 166h9v34h-9Z M59 166h9v34h-9Z" fill="#00000000" />
  </>),
  saia: (c) => <path d="M30 132h40l7 30H23Z" fill={c} />,
};

const pernas = (pel, tipo) => {
  if (tipo === 'saia') return <path d="M38 162h8v38h-8Z M58 162h8v38h-8Z" fill={pel} />;
  if (tipo === 'curto') return <path d="M36 166h9v34h-9Z M59 166h9v34h-9Z" fill={pel} />;
  return null;
};

// ⚠️ `vestido` non leva peza de abaixo: se se pintase, asomaría por
// debaixo da saia como se fose un pantalón curto.
const levaAbaixo = (arriba) => arriba !== 'vestido';

export function FiguraModular({ figura, cor, postura = 'de-pe' }) {
  // ⚠️ Sen figura definida ou en postura non estándar, silueta. Nunca
  // un oco: un actor que non se ve é un actor que non se pode mover.
  if (!figura || postura !== 'de-pe') {
    return <g color={cor}><FiguraAlzado postura={postura} /></g>;
  }
  const fi = normalizarFigura(figura);
  const pel = PELES[fi.pel];
  const pelo = PELOS[fi.corPelo];
  return (
    <g>
      {/* Brazos e pernas debaixo da roupa, para que a roupa os tape. */}
      <path d="M14 96l8 3 6-22-9-3Z M86 96l-8 3-6-22 9-3Z" fill={pel} />
      {levaAbaixo(fi.arriba) && pernas(pel, fi.abaixo)}
      {fi.arriba === 'vestido' && pernas(pel, 'saia')}

      {levaAbaixo(fi.arriba) && ABAIXO_D[fi.abaixo](cor === 'auto' ? '#555' : shade(cor))}
      {ARRIBA_D[fi.arriba](cor)}

      {cabeza(pel)}
      {CABELO[fi.cabelo](fi.cabelo === 'gorro' ? cor : pelo)}

      {/* Pés: sempre escuros, para que a figura non pareza flotar. */}
      <path d="M32 194h16v6H32Z M55 194h16v6H55Z" fill="#2b2b2b" />
    </g>
  );
}

// Escurece a cor do elemento para a roupa de abaixo. ⚠️ Así hai
// contraste entre arriba e abaixo sen meter unha cor allea que rompa a
// identidade: segue sendo «o azul», pero non é unha mancha uniforme.
export function shade(hex, k = 0.62) {
  const m = /^#([0-9a-fA-F]{6})$/.exec(String(hex || ''));
  if (!m) return '#555555';
  const n = parseInt(m[1], 16);
  const r = Math.round(((n >> 16) & 255) * k);
  const g = Math.round(((n >> 8) & 255) * k);
  const b = Math.round((n & 255) * k);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}
