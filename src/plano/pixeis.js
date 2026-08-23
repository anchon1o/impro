// ═══════════════════════════════════════════════════════════════════
// PLANO · símbolos propios (32×32)
// ═══════════════════════════════════════════════════════════════════
// Módulo puro. Nin React, nin DOM, nin almacén.
//
// ⚠️ O PROBLEMA REAL NON É DEBUXAR: É QUE CABE.
//
// Un icono de 32×32 son 1.024 celas. Xerado do xeito obvio —un `<rect>`
// por cela pintada— un símbolo medio queda en 300-600 nodos SVG. Con
// dez símbolos nun plano son miles de nodos que hai que reconciliar en
// cada repintado, e a exportación a PNG multiplícao.
//
// `rectangulos()` funde as celas contiguas da mesma cor en rectángulos
// grandes. Un símbolo típico baixa de centos a menos de corenta.
//
// ⚠️ E A COR 1 É «A DO ELEMENTO», non un gris.
//
// Se todas as cores fosen fixas, un símbolo debuxado en negro
// desaparecería no tema escuro e un branco no claro. Coa cor 1 o
// símbolo segue o token do elemento e funciona nos catro temas e nas
// tres paletas de exportación. As outras si son fixas: quen quere unha
// planta verde quere unha planta verde.
// ═══════════════════════════════════════════════════════════════════

export const LADO = 32;

// 0 é baleiro. 1 é a cor do elemento. As demais, fixas.
export const PALETA_PIXEL = [
  null,        // 0 · baleiro
  'auto',      // 1 · a cor do elemento
  '#111111', '#5a5a5a', '#b0b0b0', '#ffffff',
  '#c0392b', '#e67e22', '#f1c40f',
  '#27ae60', '#16a085',
  '#2980b9', '#8e44ad',
  '#8d6e63', '#d5a021', '#ec87a5',
];

export const NOMES_COR = { 0: 'Baleiro', 1: 'Cor do elemento' };

const dentro = (x, y) => x >= 0 && y >= 0 && x < LADO && y < LADO;

export const matrizBaleira = () => new Array(LADO * LADO).fill(0);

export const clonar = (m) => (Array.isArray(m) ? m.slice() : matrizBaleira());

// ⚠️ Devolve unha matriz NOVA. Mutar a que está no historial faría que
// desfacer non desfixese nada, e é un fallo que non dá erro.
export function pintar(m, x, y, cor) {
  if (!dentro(x, y)) return m;
  const c = Math.max(0, Math.min(PALETA_PIXEL.length - 1, Math.round(Number(cor) || 0)));
  const out = clonar(m);
  out[y * LADO + x] = c;
  return out;
}

// Trazo entre dous puntos. ⚠️ Sen isto, mover o dedo rápido deixa o
// debuxo con ocos: chegan menos eventos que celas percorridas, e o
// resultado é unha liña de punteado que ninguén pediu. Bresenham.
export function liña(m, x0, y0, x1, y1, cor) {
  let out = clonar(m);
  let x = Math.round(x0); let y = Math.round(y0);
  const xf = Math.round(x1); const yf = Math.round(y1);
  const dx = Math.abs(xf - x); const dy = -Math.abs(yf - y);
  const sx = x < xf ? 1 : -1; const sy = y < yf ? 1 : -1;
  let err = dx + dy;
  let tope = LADO * LADO * 2;   // rede contra un bucle infinito
  for (;;) {
    out = pintar(out, x, y, cor);
    if ((x === xf && y === yf) || tope-- <= 0) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
  return out;
}

// Bote de pintura. Iterativo: recursivo desborda a pila cunha rexión
// grande, e 1.024 celas dan para desbordala nalgúns motores.
export function encher(m, x, y, cor) {
  if (!dentro(x, y)) return m;
  const orixe = m[y * LADO + x];
  const c = Math.max(0, Math.min(PALETA_PIXEL.length - 1, Math.round(Number(cor) || 0)));
  if (orixe === c) return m;
  const out = clonar(m);
  const pila = [[x, y]];
  while (pila.length) {
    const [px, py] = pila.pop();
    if (!dentro(px, py)) continue;
    const i = py * LADO + px;
    if (out[i] !== orixe) continue;
    out[i] = c;
    pila.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]);
  }
  return out;
}

export const estaBaleira = (m) => !Array.isArray(m) || m.every((v) => !v);

// ═══════════════════════════════════════════════════════════════════
// CODIFICACIÓN
// ═══════════════════════════════════════════════════════════════════
// ⚠️ 1.024 números nun JSON son uns 2 kB por símbolo, e o símbolo vai
// DENTRO do plano (ver máis abaixo). Con dez símbolos, o documento
// medra 20 kB de nada. Comprímese por tramos: un icono típico, que é
// case todo baleiro, baixa a menos de 200 bytes.
//
// Formato: `cor.repeticións` separados por coma. `2.15,0.40,1.3`

export function codificar(m) {
  const a = Array.isArray(m) ? m : matrizBaleira();
  const partes = [];
  let actual = a[0] || 0;
  let conta = 0;
  for (let i = 0; i < LADO * LADO; i++) {
    const v = a[i] || 0;
    if (v === actual) conta += 1;
    else { partes.push(`${actual}.${conta}`); actual = v; conta = 1; }
  }
  partes.push(`${actual}.${conta}`);
  return partes.join(',');
}

// ⚠️ Defensiva ata o final: isto pode vir dun documento gardado por
// unha versión anterior, ou editado a man. Sempre devolve unha matriz
// do tamaño correcto, aínda que a entrada sexa lixo.
export function descodificar(cadea) {
  const out = matrizBaleira();
  if (typeof cadea !== 'string' || !cadea.trim()) return out;
  let i = 0;
  for (const parte of cadea.split(',')) {
    const [c, n] = parte.split('.');
    const cor = Math.max(0, Math.min(PALETA_PIXEL.length - 1, parseInt(c, 10) || 0));
    const veces = Math.max(0, parseInt(n, 10) || 0);
    for (let k = 0; k < veces && i < out.length; k++) { out[i] = cor; i += 1; }
    if (i >= out.length) break;
  }
  return out;
}

// ═══════════════════════════════════════════════════════════════════
// MATRIZ → RECTÁNGULOS
// ═══════════════════════════════════════════════════════════════════
// Fusión voraz en dúas direccións: dende cada cela sen usar, estírase á
// dereita mentres a cor coincida, e despois cara abaixo mentres a fila
// enteira coincida. Non dá o mínimo teórico de rectángulos, pero dá
// entre 10 e 30 veces menos ca un por cela, e faino nunha pasada.

export function rectangulos(m) {
  const a = Array.isArray(m) ? m : matrizBaleira();
  const usado = new Array(LADO * LADO).fill(false);
  const out = [];
  for (let y = 0; y < LADO; y++) {
    for (let x = 0; x < LADO; x++) {
      const i = y * LADO + x;
      const c = a[i] || 0;
      if (c === 0 || usado[i]) continue;
      let w = 1;
      while (x + w < LADO && (a[i + w] || 0) === c && !usado[i + w]) w += 1;
      let h = 1;
      crecer: while (y + h < LADO) {
        for (let k = 0; k < w; k++) {
          const j = (y + h) * LADO + x + k;
          if ((a[j] || 0) !== c || usado[j]) break crecer;
        }
        h += 1;
      }
      for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) usado[(y + dy) * LADO + x + dx] = true;
      }
      out.push({ x, y, w, h, cor: c });
    }
  }
  return out;
}

// Rectángulos agrupados por cor, para poder pintar cada grupo cun só
// `fill` en vez de repetilo en cada nodo.
export function porCor(m) {
  const grupos = new Map();
  rectangulos(m).forEach((r) => {
    if (!grupos.has(r.cor)) grupos.set(r.cor, []);
    grupos.get(r.cor).push(r);
  });
  return [...grupos.entries()].map(([cor, rects]) => ({ cor, rects }));
}

// Un só `d` de <path> por cor: aínda menos nodos ca un <rect> por
// rectángulo, e é o que se serializa ao exportar.
export const camiñoDe = (rects) => rects
  .map((r) => `M${r.x} ${r.y}h${r.w}v${r.h}h${-r.w}Z`).join('');

// ═══════════════════════════════════════════════════════════════════
// O SÍMBOLO COMO DATO
// ═══════════════════════════════════════════════════════════════════
// ⚠️ O SÍMBOLO VAI DENTRO DO PLANO, non só na biblioteca persoal.
//
// Se o elemento gardase só un id da biblioteca, un plano aberto noutro
// aparello —ou desde a conta, ou compartido— amosaría un oco onde
// estaba a cafeteira. A biblioteca é para REUTILIZAR; o plano ten que
// ser autosuficiente.
//
// Custa uns 200 bytes por símbolo. Paga a pena.

export const novoSimbolo = (nome, matriz) => ({
  nome: (typeof nome === 'string' && nome.trim()) ? nome.trim().slice(0, 24) : 'Símbolo',
  px: codificar(matriz),
});

export function normalizarSimbolo(s) {
  const o = s && typeof s === 'object' ? s : {};
  return {
    nome: (typeof o.nome === 'string' && o.nome.trim()) ? o.nome.trim().slice(0, 24) : 'Símbolo',
    px: typeof o.px === 'string' ? o.px : codificar(matrizBaleira()),
  };
}
