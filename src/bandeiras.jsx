// ═══════════════════════════════════════════════════════════════════
// BANDEIRAS
// ═══════════════════════════════════════════════════════════════════
// ⚠️ POR QUE NON SON EMOJIS.
//
// **A bandeira galega non existe en Unicode.** Non hai 🇬🇱 para
// Galicia: os emojis de bandeira só cobren países con código ISO
// propio, e Galicia non o ten. Así que ou se debuxa, ou o galego —que
// é o idioma principal desta app— sería o único da lista sen bandeira.
//
// E hai máis razóns, agora que se debuxan:
//
// 1. **Os emojis de bandeira non se ven en todas partes.** En Windows
//    non se renderizan: sae o par de letras («ES», «GB») nun recadro.
// 2. **Cada sistema debúxaas distinto.** Nun iPad son brillantes e
//    redondeadas, en Android planas: nunha lista de cinco, unhas
//    cadran e outras non.
// 3. Aquí controlamos o tamaño exacto, que nun emoji depende da fonte.
//
// ⚠️ E as cores van a man A PROPÓSITO: unha bandeira que segue o tema
// deixa de ser unha bandeira. É a excepción máis obvia da regra de non
// escribir cores.
//
// Caixa de 24×16, proporción 3:2, cun bordo suave para que se separen
// do fondo tanto en tema claro coma escuro.
// ═══════════════════════════════════════════════════════════════════

const W = 24;
const H = 16;

const BANDEIRAS = {
  // Castelán · vermello-gualda-vermello, franxas 1:2:1.
  es: (
    <>
      <rect x="0" y="0" width={W} height={H} fill="#c60b1e" />
      <rect x="0" y="4" width={W} height="8" fill="#ffc400" />
    </>
  ),

  // ⚠️ Galego · branca cunha banda azul en diagonal, do ángulo
  // superior do mastro ao inferior do batente. É a que non existe como
  // emoji, e é a razón de que este ficheiro exista.
  gl: (
    <>
      <rect x="0" y="0" width={W} height={H} fill="#ffffff" />
      <path d="M0 0 L5.4 0 L24 12.4 L24 16 L18.6 16 L0 3.6 Z" fill="#0080c8" />
    </>
  ),

  // Inglés · simplificación da Union Jack. Non se intenta ser exacta
  // a 24 px: o que ten que facer é recoñecerse dun golpe.
  en: (
    <>
      <rect x="0" y="0" width={W} height={H} fill="#012169" />
      <path d="M0 0 L24 16 M24 0 L0 16" stroke="#ffffff" strokeWidth="3.4" />
      <path d="M0 0 L24 16 M24 0 L0 16" stroke="#c8102e" strokeWidth="1.6" />
      <path d={`M${W / 2} 0 v${H} M0 ${H / 2} h${W}`} stroke="#ffffff" strokeWidth="5.4" />
      <path d={`M${W / 2} 0 v${H} M0 ${H / 2} h${W}`} stroke="#c8102e" strokeWidth="3.2" />
    </>
  ),

  // Portugués · verde 2/5, vermello 3/5, esfera armilar simplificada
  // a un círculo amarelo sobre a xuntura.
  pt: (
    <>
      <rect x="0" y="0" width={W} height={H} fill="#da291c" />
      <rect x="0" y="0" width="9.6" height={H} fill="#046a38" />
      <circle cx="9.6" cy={H / 2} r="3.4" fill="none" stroke="#ffe000" strokeWidth="1.3" />
      <circle cx="9.6" cy={H / 2} r="1.5" fill="#ffffff" stroke="#c8102e" strokeWidth="0.7" />
    </>
  ),

  // ⚠️ Catalán · a senyera: catro barras vermellas sobre amarelo. As
  // proporcións reais son nove franxas (5 amarelas, 4 vermellas), non
  // catro raias soltas: a 16 px de alto iso son franxas de 1,78, e por
  // iso van con `height` fraccionario en vez de redondeado.
  ca: (
    <>
      <rect x="0" y="0" width={W} height={H} fill="#fcdd09" />
      {[1, 3, 5, 7].map((i) => (
        <rect key={i} x="0" y={(H / 9) * i} width={W} height={H / 9} fill="#da121a" />
      ))}
    </>
  ),

  // Ikurriña: fondo vermello, aspa verde e cruz branca por riba.
  eu: (
    <>
      <rect x="0" y="0" width={W} height={H} fill="#d52b1e" />
      <path d={`M0 0 L${W} ${H} M${W} 0 L0 ${H}`} stroke="#009b48" strokeWidth={H * 0.15} />
      <path d={`M${W / 2} 0 V${H} M0 ${H / 2} H${W}`} stroke="#ffffff" strokeWidth={H * 0.15} />
    </>
  ),

  // Italiano · verde, branca e vermella en vertical.
  it: (
    <>
      <rect x="0" y="0" width={W} height={H} fill="#ffffff" />
      <rect x="0" y="0" width="8" height={H} fill="#008c45" />
      <rect x="16" y="0" width="8" height={H} fill="#cd212a" />
    </>
  ),
};

export const NOMES_BANDEIRA = Object.keys(BANDEIRAS);

// ⚠️ Un idioma sen bandeira debuxada NON pode devolver un oco: quedaría
// unha fila da lista desaliñada e ninguén relacionaría iso cun id novo
// sen debuxo. Cae ao código de dúas letras, que segue dicindo cal é.
export function Bandeira({ id, size = 22, style = null }) {
  const d = BANDEIRAS[id];
  const alto = Math.round((size * H) / W);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`} width={size} height={alto}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0, borderRadius: 2.5, ...(style || {}) }}
    >
      {d || (
        <>
          <rect x="0" y="0" width={W} height={H} fill="#8a8a8a" />
          <text
            x={W / 2} y={H / 2 + 0.5} fill="#ffffff" fontSize="8" fontWeight="700"
            textAnchor="middle" dominantBaseline="middle"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            {String(id || '?').slice(0, 2).toUpperCase()}
          </text>
        </>
      )}
      {/* Bordo por dentro: sen el, a bandeira italiana e a galega
          perden o lado branco contra un fondo claro. */}
      <rect
        x="0.4" y="0.4" width={W - 0.8} height={H - 0.8} rx="2" fill="none"
        stroke="#00000033" strokeWidth="0.8"
      />
    </svg>
  );
}
