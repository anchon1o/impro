// ═══════════════════════════════════════════════════════════════════
// CARTEIS · debuxo
// ═══════════════════════════════════════════════════════════════════
// Todo se debuxa nun canvas: o que se ve é exactamente o que se exporta,
// e a mesma función serve para a historia, a publicación e a impresión.
//
// ⚠️ A historia de Instagram tapa arriba (nome da conta) e abaixo (caixa
// de resposta). `seguro` é a franxa onde non pode ir texto.
// ═══════════════════════════════════════════════════════════════════

export const FORMATOS = [
  { id: 'post', w: 1080, h: 1350, seguro: [0, 0] },
  { id: 'historia', w: 1080, h: 1920, seguro: [230, 270] },
  { id: 'cadrado', w: 1080, h: 1080, seguro: [0, 0] },
  { id: 'imprimir', w: 2480, h: 3508, seguro: [0, 0] },
];

export const MODELOS = ['foco', 'formas', 'berro', 'entrada'];

// fondo, tinta (texto sobre o fondo), cor forte, segunda cor
export const PALETAS = [
  { id: 'noite', fondo: '#17131f', tinta: '#fff6e5', forte: '#ffc93c', outra: '#e0457b' },
  { id: 'papel', fondo: '#f6ecd9', tinta: '#22201c', forte: '#e4432b', outra: '#1f6f78' },
  { id: 'mar', fondo: '#0d3b46', tinta: '#f3f7ee', forte: '#ff8a5b', outra: '#7fd1ae' },
  { id: 'rosa', fondo: '#ffd3dc', tinta: '#3a0f2b', forte: '#c21e56', outra: '#f2a51a' },
  { id: 'lima', fondo: '#d8f05c', tinta: '#14210f', forte: '#2b4bff', outra: '#ff5d3a' },
  { id: 'tinta', fondo: '#ffffff', tinta: '#111111', forte: '#111111', outra: '#9a9a9a' },
];

// Cor de texto lexible enriba doutra.
export function sobre(hex) {
  const n = parseInt(hex.slice(1), 16);
  const l = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] > 0.3 ? '#15120f' : '#ffffff';
}

// Parte un texto en liñas. `medir(texto)` devolve o ancho nesa letra.
export function partir(medir, texto, ancho) {
  const liñas = [];
  let act = '';
  for (const p of String(texto || '').trim().split(/\s+/).filter(Boolean)) {
    const proba = act ? `${act} ${p}` : p;
    if (act && medir(proba) > ancho) { liñas.push(act); act = p; } else act = proba;
  }
  if (act) liñas.push(act);
  return liñas;
}

// O maior corpo co que o texto colle na caixa sen partir ningunha palabra.
export function axustar(medirA, texto, ancho, alto, { max = 400, min = 18, entre = 1.05 } = {}) {
  let a = min, b = max, bo = { corpo: min, liñas: partir((x) => medirA(x, min), texto, ancho) };
  while (b - a > 1) {
    const c = (a + b) / 2;
    const l = partir((x) => medirA(x, c), texto, ancho);
    if (l.length * c * entre <= alto && l.every((x) => medirA(x, c) <= ancho)) { bo = { corpo: c, liñas: l }; a = c; } else b = c;
  }
  return bo;
}

// Azar repetible: a mesma semente dá sempre o mesmo cartel.
export function azar(semente) {
  let s = (semente >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const LOCAIS = { gl: 'gl-ES', es: 'es-ES', ca: 'ca-ES', eu: 'eu-ES', en: 'en-GB', pt: 'pt-PT', it: 'it-IT' };
export function candoTexto(evento, lang = 'gl') {
  if (!evento?.dataInicio) return evento?.hora || '';
  const d = new Date(`${evento.dataInicio}T12:00:00`);
  if (Number.isNaN(d.getTime())) return evento.hora || '';
  const txt = d.toLocaleDateString(LOCAIS[lang] || LOCAIS.gl, { weekday: 'long', day: 'numeric', month: 'long' });
  return [txt.charAt(0).toUpperCase() + txt.slice(1), evento.hora].filter(Boolean).join(' · ');
}

export function datosDeEvento(e, { compania, lugar } = {}, lang = 'gl') {
  return {
    serie: '', titulo: e?.titulo || '', compania: compania?.nome || '',
    cando: candoTexto(e, lang),
    onde: [lugar?.nome || e?.enderezo, e?.cidade].filter(Boolean).join(', '),
    prezo: e?.prezo || '',
  };
}

export const nomeFicheiro = (titulo, formato) => `${String(titulo || 'cartel').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 50) || 'cartel'}-${formato}.png`;

// ── Debuxo ──────────────────────────────────────────────────────────
const TEXTO = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const LETRA = { foco: 'Anton', formas: 'Abril Fatface', berro: 'Bowlby One', entrada: 'Anton' };
const letra = (c, corpo, familia, peso = 400) => { c.font = `${peso} ${corpo}px "${familia}", ${TEXTO}`; };

function bloque(c, texto, x, y, ancho, alto, { familia, peso, cor, max, entre = 1.05, aliñar = 'left', abaixo = false }) {
  const r = axustar((t, k) => { letra(c, k, familia, peso); return c.measureText(t).width; }, texto, ancho, alto, { max, entre });
  letra(c, r.corpo, familia, peso);
  c.fillStyle = cor; c.textAlign = aliñar; c.textBaseline = 'alphabetic';
  const total = r.liñas.length * r.corpo * entre;
  const y0 = abaixo ? y + alto - total : y;
  const px = aliñar === 'center' ? x + ancho / 2 : x;
  r.liñas.forEach((l, i) => c.fillText(l, px, y0 + r.corpo * (0.88 + i * entre)));
  return { y: y0, alto: total, corpo: r.corpo };
}

// Foto que enche unha caixa, tinguida coa paleta para que calquera foto
// de móbil pareza parte do cartel.
function foto(c, img, x, y, w, h, p, forza = 0.55) {
  const k = Math.max(w / img.width, h / img.height);
  const iw = img.width * k, ih = img.height * k;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.drawImage(img, x + (w - iw) / 2, y + (h - ih) * 0.35, iw, ih);
  c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(x, y, w, h);
  c.globalCompositeOperation = 'multiply'; c.globalAlpha = forza; c.fillStyle = p.forte; c.fillRect(x, y, w, h);
  c.restore();
}

// Pé común: cando, onde, prezo, compañía.
function pe(c, d, x, y, w, h, u, { cor, forte, aliñar = 'left' }) {
  const fila = [[d.cando, 800, forte, 52], [d.onde, 600, cor, 41], [d.prezo, 600, cor, 37]].filter((f) => f[0]);
  const compa = d.compania ? 1 : 0;
  const pesos = fila.reduce((s, f) => s + f[3], 0) + compa * 39;
  const k = Math.min(u, h / (pesos * 1.42 || 1));
  let py = y + h - pesos * 1.42 * k;
  const unha = (txt, peso, c2, corpo) => { bloque(c, txt, x, py, w, corpo * 1.3 * k, { familia: 'sans-serif', peso, cor: c2, max: corpo * k, entre: 1.15, aliñar }); py += corpo * 1.42 * k; };
  if (compa) unha(d.compania, 800, cor, 39);
  fila.forEach((f) => unha(...f));
}

function cadeira(c, x, y, h, cor) {
  const w = h * 0.5;
  c.save(); c.strokeStyle = cor; c.lineWidth = h * 0.045; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
  c.moveTo(x - w * 0.42, y - h); c.lineTo(x - w * 0.38, y - h * 0.44); c.lineTo(x - w * 0.5, y);
  c.moveTo(x + w * 0.3, y - h); c.lineTo(x + w * 0.34, y - h * 0.44);
  c.moveTo(x - w * 0.42, y - h * 0.94); c.lineTo(x + w * 0.3, y - h * 0.94);
  c.moveTo(x - w * 0.4, y - h * 0.74); c.lineTo(x + w * 0.31, y - h * 0.74);
  c.moveTo(x + w * 0.62, y - h * 0.36); c.lineTo(x + w * 0.66, y); c.moveTo(x - w * 0.2, y - h * 0.36); c.lineTo(x - w * 0.22, y + h * 0.06);
  c.stroke();
  c.fillStyle = cor; c.beginPath(); c.moveTo(x - w * 0.42, y - h * 0.47); c.lineTo(x + w * 0.36, y - h * 0.47); c.lineTo(x + w * 0.66, y - h * 0.35); c.lineTo(x - w * 0.22, y - h * 0.35); c.closePath(); c.fill();
  c.restore();
}

function foco(c, W, H, u, m, top, bot, p, d, img) {
  const cx = W * 0.5, chan = top + (bot - top) * 0.47, rx = W * 0.36, ry = rx * 0.2;
  const cono = () => { c.beginPath(); c.moveTo(cx - W * 0.05, -2); c.lineTo(cx + W * 0.05, -2); c.lineTo(cx + rx, chan); c.ellipse(cx, chan, rx, ry, 0, 0, Math.PI); c.closePath(); };
  cono(); c.fillStyle = p.forte; c.fill();
  if (img) { c.save(); cono(); c.clip(); foto(c, img, cx - rx, 0, rx * 2, chan + ry, p); c.restore(); }
  else cadeira(c, cx - u * 10, chan + ry * 0.35, (chan - Math.max(0, top)) * 0.5, sobre(p.forte));
  const y0 = chan + ry + 34 * u, peH = 245 * u;
  let y = y0;
  if (d.serie) y += bloque(c, d.serie, m, y, W - 2 * m, 62 * u, { familia: 'sans-serif', peso: 800, cor: p.forte, max: 44 * u, aliñar: 'center' }).alto + 20 * u;
  bloque(c, d.titulo.toUpperCase(), m, y, W - 2 * m, bot - peH - 20 * u - y, { familia: LETRA.foco, cor: p.tinta, max: 330 * u, entre: 1.14, aliñar: 'center' });
  pe(c, d, m, bot - peH, W - 2 * m, peH, u, { cor: p.tinta, forte: p.forte, aliñar: 'center' });
}

function formas(c, W, H, u, m, top, bot, p, d, img, sem) {
  const n = 4, lado = W / n, filas = Math.max(2, Math.round(((top + bot) * 0.5 - top * 0.3) / lado));
  const alto = filas * lado;
  if (img) foto(c, img, 0, 0, W, alto, p);
  else {
    const r = azar(sem); const cores = [p.forte, p.outra, p.tinta];
    for (let j = 0; j < filas; j++) for (let i = 0; i < n; i++) {
      const x = i * lado, y = j * lado, a = cores[Math.floor(r() * 3)], b = cores[(cores.indexOf(a) + 1 + Math.floor(r() * 2)) % 3], t = Math.floor(r() * 6), g = Math.floor(r() * 4) * Math.PI / 2;
      c.save(); c.translate(x + lado / 2, y + lado / 2); c.rotate(g); const L = lado / 2;
      c.fillStyle = a; c.fillRect(-L - 0.5, -L - 0.5, lado + 1, lado + 1); c.fillStyle = b;
      c.beginPath();
      if (t === 0) { c.moveTo(-L, -L); c.arc(-L, -L, lado, 0, Math.PI / 2); c.fill(); }
      else if (t === 1) { c.arc(0, 0, L * 0.72, 0, 7); c.fill(); }
      else if (t === 2) { c.arc(0, -L, L, 0, Math.PI); c.fill(); c.beginPath(); c.arc(0, 0, L, 0, Math.PI); c.fill(); }
      else if (t === 3) { c.moveTo(-L, L); c.lineTo(L, L); c.lineTo(L, -L); c.fill(); }
      else { // caras: o que pasa en escena son persoas
        c.rotate(-g); c.arc(0, 0, L * 0.82, 0, 7); c.fill(); c.fillStyle = a;
        c.beginPath(); c.arc(-L * 0.3, -L * 0.2, L * 0.1, 0, 7); c.arc(L * 0.3, -L * 0.2, L * 0.1, 0, 7); c.fill();
        c.beginPath(); if (t === 4) c.arc(0, L * 0.12, L * 0.42, 0, Math.PI); else c.ellipse(0, L * 0.34, L * 0.2, L * 0.27, 0, 0, 7); c.fill();
      }
      c.restore();
    }
  }
  let y = alto + 40 * u; const peH = 245 * u;
  if (d.serie) y += bloque(c, d.serie, m, y, W - 2 * m, 60 * u, { familia: 'sans-serif', peso: 700, cor: p.forte, max: 40 * u }).alto + 8 * u;
  bloque(c, d.titulo, m, y, W - 2 * m, bot - peH - 24 * u - y, { familia: LETRA.formas, cor: p.tinta, max: 230 * u, entre: 1.02 });
  pe(c, d, m, bot - peH, W - 2 * m, peH, u, { cor: p.tinta, forte: p.forte });
}

function berro(c, W, H, u, m, top, bot, p, d, img) {
  if (img) { foto(c, img, 0, 0, W, H, p, 0.7); c.fillStyle = p.fondo; c.globalAlpha = 0.35; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  const peH = 250 * u, x = m * 0.8, y = top + (top ? 20 * u : m * 0.8), w = W - 2 * x, h = bot - peH - 120 * u - y, r = 70 * u;
  c.fillStyle = p.forte; c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.lineTo(x + w * 0.42, y + h); c.lineTo(x + w * 0.16, y + h + 105 * u); c.lineTo(x + w * 0.2, y + h);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fill();
  const cor = sobre(p.forte), q = 62 * u; let ty = y + q;
  if (d.serie) ty += bloque(c, d.serie, x + q, ty, w - 2 * q, 120 * u, { familia: 'sans-serif', peso: 800, cor, max: 50 * u }).alto + 18 * u;
  bloque(c, d.titulo, x + q, ty, w - 2 * q, y + h - q * 0.8 - ty, { familia: LETRA.berro, cor, max: 260 * u, entre: 1.08, abaixo: true });
  if (img) { c.fillStyle = p.fondo; c.fillRect(0, bot - peH - 24 * u, W, H); c.fillStyle = p.forte; c.beginPath(); c.moveTo(x + w * 0.2, y + h - 1); c.lineTo(x + w * 0.42, y + h - 1); c.lineTo(x + w * 0.16, y + h + 105 * u); c.fill(); }
  pe(c, d, m, bot - peH, W - 2 * m, peH, u, { cor: p.tinta, forte: p.id === 'noite' || p.id === 'mar' ? p.forte : p.tinta });
}

function entrada(c, W, H, u, m, top, bot, p, d, img) {
  c.fillStyle = p.forte; c.fillRect(0, 0, W, H);
  if (img) foto(c, img, 0, 0, W, H, p, 0.85);
  const x = m * 0.9, y = top + m * 0.9, w = W - 2 * x, h = bot - y - (top ? 20 * u : 0), corte = y + h * 0.66, r = 34 * u;
  c.fillStyle = p.fondo; c.beginPath();
  c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w, corte - r); c.arc(x + w, corte, r, -Math.PI / 2, Math.PI / 2, true);
  c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.lineTo(x, corte + r); c.arc(x, corte, r, Math.PI / 2, -Math.PI / 2, true); c.closePath(); c.fill();
  c.strokeStyle = p.tinta; c.lineWidth = 5 * u; c.setLineDash([2 * u, 18 * u]); c.lineCap = 'round'; c.beginPath(); c.moveTo(x + r * 1.8, corte); c.lineTo(x + w - r * 1.8, corte); c.stroke(); c.setLineDash([]);
  const q = 56 * u; let ty = y + q;
  c.fillStyle = p.outra; c.fillRect(x + q, ty, w - 2 * q, 16 * u); ty += 44 * u;
  if (d.serie) ty += bloque(c, d.serie, x + q, ty, w - 2 * q, 64 * u, { familia: 'sans-serif', peso: 800, cor: p.tinta, max: 44 * u }).alto + 24 * u;
  bloque(c, d.titulo.toUpperCase(), x + q, ty, w - 2 * q, corte - 36 * u - ty, { familia: LETRA.entrada, cor: p.tinta, max: 340 * u, entre: 1.14 });
  pe(c, d, x + q, corte + 40 * u, w - 2 * q, y + h - corte - 40 * u - q * 0.8, u * 1.05, { cor: p.tinta, forte: p.tinta });
}

const PINTORES = { foco, formas, berro, entrada };

export function debuxarCartel(c, { formato, modelo, paleta, datos, img, semente = 1 }) {
  const f = FORMATOS.find((x) => x.id === formato) || FORMATOS[0];
  const p = PALETAS.find((x) => x.id === paleta) || PALETAS[0];
  const d = Object.fromEntries(['serie', 'titulo', 'compania', 'cando', 'onde', 'prezo'].map((k) => [k, String(datos?.[k] || '').trim()]));
  const u = f.w / 1080, m = 72 * u;
  c.save();
  c.fillStyle = p.fondo; c.fillRect(0, 0, f.w, f.h);
  (PINTORES[modelo] || foco)(c, f.w, f.h, u, m, f.seguro[0] * u, f.h - (f.seguro[1] ? f.seguro[1] * u : m), p, d, img || null, semente);
  c.restore();
}
