// ═══════════════════════════════════════════════════════════════════
// REDE · onde está cada quen e con quen traballa
// ═══════════════════════════════════════════════════════════════════
// Case ningunha ficha ten coordenadas, pero case todas teñen CIDADE, e os
// nomes do elenco, da dirección ou de quen xestiona xa están escritos.
// Aquí só se le o que hai: nin se pide nada á rede nin se garda nada.
// ═══════════════════════════════════════════════════════════════════

export const norma = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// ⚠️ Táboa escrita a man e non un servizo: o mapa ábrese coa mesma
// rapidez con 5 fichas ca con 500, e sen mandarlle a ninguén a lista.
const CIDADES = {
  'santiago de compostela': [42.8782, -8.5448], santiago: [42.8782, -8.5448], compostela: [42.8782, -8.5448],
  'a coruna': [43.3623, -8.4115], 'la coruna': [43.3623, -8.4115], coruna: [43.3623, -8.4115],
  vigo: [42.2406, -8.7207], pontevedra: [42.431, -8.6444], ourense: [42.3358, -7.8639], lugo: [43.0097, -7.5568], ferrol: [43.4832, -8.2369],
  'illa de arousa': [42.5606, -8.8699], 'a illa de arousa': [42.5606, -8.8699], vilagarcia: [42.5963, -8.7643], cangas: [42.2644, -8.7846], narón: [43.5021, -8.1527],
  madrid: [40.4168, -3.7038], barcelona: [41.3874, 2.1686], valencia: [39.4699, -0.3763], alicante: [38.3452, -0.481], sevilla: [37.3891, -5.9845],
  bilbao: [43.263, -2.935], zaragoza: [41.6488, -0.8891], malaga: [36.7213, -4.4214], granada: [37.1773, -3.5986], murcia: [37.9922, -1.1307], valladolid: [41.6523, -4.7245],
  salamanca: [40.9701, -5.6635], oviedo: [43.3614, -5.8593], gijon: [43.5322, -5.6611], santander: [43.4623, -3.81], donostia: [43.3183, -1.9812], 'san sebastian': [43.3183, -1.9812],
  pamplona: [42.8125, -1.6458], 'vitoria gasteiz': [42.8467, -2.6716], palma: [39.5696, 2.6502], palmas: [28.1235, -15.4363], girona: [41.9794, 2.8214], tarragona: [41.1189, 1.2445], leon: [42.5987, -5.5671], burgos: [42.3439, -3.6969], toledo: [39.8628, -4.0273], cordoba: [37.8882, -4.7794],
  lisboa: [38.7223, -9.1393], porto: [41.1579, -8.6291], braga: [41.5454, -8.4265], coimbra: [40.2033, -8.4103],
  londres: [51.5072, -0.1276], london: [51.5072, -0.1276], paris: [48.8566, 2.3522], roma: [41.9028, 12.4964], milan: [45.4642, 9.19], milano: [45.4642, 9.19], berlin: [52.52, 13.405], amsterdam: [52.3676, 4.9041], bruxelas: [50.8503, 4.3517], bruselas: [50.8503, 4.3517],
  chicago: [41.8781, -87.6298], 'nueva york': [40.7128, -74.006], 'nova york': [40.7128, -74.006], 'new york': [40.7128, -74.006], 'los angeles': [34.0522, -118.2437], toronto: [43.6532, -79.3832], calgary: [51.0447, -114.0719], montreal: [45.5019, -73.5674],
  bogota: [4.711, -74.0721], medellin: [6.2442, -75.5812], 'buenos aires': [-34.6037, -58.3816], santiagodechile: [-33.4489, -70.6693], lima: [-12.0464, -77.0428], 'ciudad de mexico': [19.4326, -99.1332], montevideo: [-34.9011, -56.1645], 'sao paulo': [-23.5558, -46.6396],
};
const CLAVES = Object.entries(CIDADES).map(([k, v]) => [norma(k), v]).sort((a, b) => b[0].length - a[0].length);

export function coordsDeCidade(texto) {
  const x = ` ${norma(texto)} `;
  if (!x.trim()) return null;
  if (x.includes(' santiago de chile ')) return CIDADES.santiagodechile;
  // A que aparece antes; a igual posición, a máis longa (xa veñen así).
  let mellor = null; let pos = Infinity;
  for (const [k, v] of CLAVES) {
    const i = x.indexOf(` ${k} `);
    if (i >= 0 && i < pos) { pos = i; mellor = v; }
  }
  return mellor;
}

// `aprox`: está na cidade, non nesa rúa.
export function situar(e) {
  if (e?.lat != null && e?.lon != null) return { lat: Number(e.lat), lon: Number(e.lon), aprox: false };
  const c = coordsDeCidade(e?.cidade);
  return c ? { lat: c[0], lon: c[1], aprox: true } : null;
}
export function situarEvento(ev, entradas) {
  const ficha = (id) => (entradas || []).find((x) => x.id === id);
  return situar(ev) || situar(ficha(ev.lugarId)) || situar(ficha(ev.organizaId));
}

// Xunta o que cae no mesmo sitio: dez fichas de Santiago son UN punto
// cun 10, non dez iconas apiladas das que só se pode tocar a de riba.
export function agrupar(puntos) {
  const m = new Map();
  (puntos || []).forEach((p) => {
    const k = `${p.lat.toFixed(3)},${p.lon.toFixed(3)}`;
    if (!m.has(k)) m.set(k, { lat: p.lat, lon: p.lon, itens: [] });
    m.get(k).itens.push(p);
  });
  return [...m.values()];
}

// ── Conexións ────────────────────────────────────────────────────
const CAMPOS = ['membros', 'fundadores', 'elenco', 'direccion', 'autoria', 'produccion', 'organiza', 'xestiona', 'responsables', 'participantes'];
const partir = (v) => (Array.isArray(v) ? v : String(v || '').split(/,|;| e | y | and | i | & /)).map((x) => String(x).trim()).filter(Boolean);
const igual = (a, b) => {
  const x = norma(a); const y = norma(b);
  if (!x || !y) return false;
  // «Gala Martínez» é «Gala Martínez-Romero», pero «Ana» non é «Ana Pérez».
  return x === y || (y.includes(' ') && x.startsWith(`${y} `)) || (x.includes(' ') && y.startsWith(`${x} `));
};
export const nomesDe = (e) => {
  const o = [];
  CAMPOS.forEach((c) => partir(e?.datos?.[c]).forEach((n) => o.push({ campo: c, nome: n })));
  return o;
};

// Devolve [{entrada, como:[campo…], persoas:[nome…]}]: `como` cando unha
// nomea a outra; `persoas` cando comparten xente aínda que esa xente non
// teña ficha.
export function conexions(e, todas) {
  const meus = nomesDe(e);
  const fóra = [];
  (todas || []).forEach((o) => {
    if (!o || o.id === e.id) return;
    const seus = nomesDe(o);
    const como = [...new Set([...meus.filter((m) => igual(m.nome, o.nome)), ...seus.filter((m) => igual(m.nome, e.nome))].map((m) => m.campo))];
    const persoas = como.length ? [] : [...new Map(meus.filter((m) => seus.some((s) => igual(m.nome, s.nome))).map((m) => [norma(m.nome), m.nome])).values()];
    if (como.length || persoas.length) fóra.push({ entrada: o, como, persoas });
  });
  return fóra.sort((a, b) => b.como.length - a.como.length || b.persoas.length - a.persoas.length);
}

export const eventosDe = (e, eventos, hoxe) => (eventos || []).filter((v) => (v.dataFin || v.dataInicio) >= hoxe
  && (v.organizaId === e.id || v.lugarId === e.id || (norma(e.nome).length > 4 && ` ${norma(`${v.titulo} ${v.desc}`)} `.includes(` ${norma(e.nome)} `))));

// ── Ao calendario do móbil (.ics) ────────────────────────────────
export function ics(ev, onde = '') {
  const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
  const d = (iso) => iso.replace(/-/g, '');
  const mais = (iso, n) => { const x = new Date(`${iso}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const h = /^(\d{1,2})[:.h](\d{2})/.exec(ev.hora || '');
  const un = !ev.dataFin || ev.dataFin === ev.dataInicio;
  let cando;
  if (h && un) {
    const ini = Number(h[1]); const fin = ini + 2;
    cando = [`DTSTART:${d(ev.dataInicio)}T${h[1].padStart(2, '0')}${h[2]}00`, `DTEND:${d(fin > 23 ? mais(ev.dataInicio, 1) : ev.dataInicio)}T${String(fin % 24).padStart(2, '0')}${h[2]}00`];
  } else cando = [`DTSTART;VALUE=DATE:${d(ev.dataInicio)}`, `DTEND;VALUE=DATE:${d(mais(ev.dataFin || ev.dataInicio, 1))}`];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//improApp//GL', 'BEGIN:VEVENT', `UID:${ev.id}@improapp`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    ...cando, `SUMMARY:${esc(ev.titulo)}`, `LOCATION:${esc(onde || ev.cidade)}`, `DESCRIPTION:${esc([ev.desc, ev.url].filter(Boolean).join('\n'))}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
