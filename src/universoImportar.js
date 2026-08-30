// ═══════════════════════════════════════════════════════════════════
// universoImportar.js — carga inicial de fichas desde JSON
// ═══════════════════════════════════════════════════════════════════
// Módulo puro: nin React, nin Supabase, nin DOM. Só recibe texto e
// devolve o que se vai facer con el. Así se pode probar enteiro, e así
// a pantalla non ten máis traballo que pintar o resultado.
//
// ── POR QUE HAI UN PASO INTERMEDIO ──────────────────────────────────
//
// ⚠️ Analizar e escribir están separados A PROPÓSITO. `analizar()` non
// toca nada: devolve canto entraría, canto xa está e canto vén mal, e
// só despois se escribe. Unha carga masiva que empeza a inserir en
// canto pegas o texto é imposible de revisar, e o que se estraga
// —vinte fichas mal categorizadas na base de datos— hai que arranxalo
// á man unha por unha.
//
// ── O QUE NON FAI, E É DELIBERADO ───────────────────────────────────
//
// ⚠️ NON actualiza o que xa existe. Nin sequera para encher campos
// baleiros. Se «Improversados» xa está —e está, é unha das 26
// sementadas—, sáltase e dise. Completar unha ficha existente cun
// texto que veu de fóra é a forma máis fácil de pisar unha corrección
// que fixeches ti a man na táboa de Admin.
//
// ⚠️ E NON BORRA NUNCA. O seed vello empezaba cun `delete` e por iso é
// unha mina: se se executa dúas veces, a segunda leva por diante o que
// engadiches entre medias.
// ═══════════════════════════════════════════════════════════════════

import { PLANTILLAS, CAMPOS_COMUNS, LIGAZONS } from './universoModelo.js';

// As claves de `datos` admitidas por cada plantilla. Sae do modelo, non
// dunha lista escrita a man: se se engade un campo a unha plantilla,
// aquí acéptase soa.
const camposDe = (plantilla) => new Set((PLANTILLAS[plantilla]?.campos || []).map((c) => c.id));

const REDES = new Set(LIGAZONS.map((l) => l.id));
const COMUNS = new Set(CAMPOS_COMUNS.map((c) => c.id));

const texto = (v) => (typeof v === 'string' ? v.trim() : '');
const lista = (v) => (Array.isArray(v) ? v.map(texto).filter(Boolean) : []);

// A comparación que decide se unha ficha xa existe. Sen maiúsculas e
// sen espazos de máis: «As Teimas » e «as teimas» son a mesma.
export const clave = (nome) => texto(nome).toLowerCase().replace(/\s+/g, ' ');

// ═══════════════════════════════════════════════════════════════════
// UNHA FICHA
// ═══════════════════════════════════════════════════════════════════
// Devolve {ficha} ou {erro}. O erro é unha CLAVE de textos.js máis os
// seus ocos: este módulo non sabe en que idioma está a interface.

export function revisar(cru, tiposValidos) {
  if (!cru || typeof cru !== 'object' || Array.isArray(cru)) {
    return { erro: 'importar.erroObxecto' };
  }
  const nome = texto(cru.nome);
  if (!nome) return { erro: 'importar.erroSenNome' };

  const tipo = texto(cru.tipo);
  if (!tipo) return { erro: 'importar.erroSenTipo', vals: { nome } };
  // ⚠️ O tipo compróbase contra as categorías REAIS da base de datos,
  // non contra unha lista escrita aquí. Se alguén crea unha categoría
  // nova en Admin, o importador acéptaa sen tocar código; e se escribe
  // «compañia» sen til, rexéitase en vez de crear unha ficha orfa que
  // non aparece en ningún filtro.
  if (!tiposValidos.has(tipo)) {
    return { erro: 'importar.erroTipo', vals: { nome, tipo } };
  }

  // Coordenadas: as dúas ou ningunha. Hai unha restrición na base de
  // datos que o esixe, e unha ficha con só latitude non se debuxa.
  const temLat = cru.lat !== undefined && cru.lat !== null && cru.lat !== '';
  const temLon = cru.lon !== undefined && cru.lon !== null && cru.lon !== '';
  if (temLat !== temLon) return { erro: 'importar.erroCoords', vals: { nome } };
  const lat = temLat ? Number(cru.lat) : null;
  const lon = temLon ? Number(cru.lon) : null;
  if (temLat && (!Number.isFinite(lat) || !Number.isFinite(lon))) {
    return { erro: 'importar.erroCoordsNum', vals: { nome } };
  }

  // Só as redes coñecidas. Unha clave inventada iría a `ligazons` e non
  // a pintaría ninguén: mellor ignorala que gardar lixo.
  const ligazons = {};
  Object.entries(cru.ligazons || {}).forEach(([k, v]) => {
    if (REDES.has(k) && texto(v)) ligazons[k] = texto(v);
  });
  if (texto(cru.web) && !ligazons.web) ligazons.web = texto(cru.web);

  // ⚠️ `datos` fíltrase pola plantilla da categoría. Unha clave que non
  // corresponde —«aforo» nunha persoa— non se garda: quedaría no jsonb
  // sen que ningunha pantalla a amosase nunca.
  const plantilla = tiposValidos.get(tipo);
  const admitidas = camposDe(plantilla);
  const datos = {};
  const ignoradas = [];
  Object.entries(cru.datos || {}).forEach(([k, v]) => {
    if (COMUNS.has(k)) return;                 // xa vai como columna
    if (!admitidas.has(k)) { ignoradas.push(k); return; }
    const val = Array.isArray(v) ? lista(v) : (typeof v === 'boolean' ? v : texto(v));
    if (val === '' || (Array.isArray(val) && val.length === 0)) return;
    datos[k] = val;
  });

  return {
    ficha: {
      nome,
      tipo,
      desc: texto(cru.desc) || texto(cru.descricion),
      cidade: texto(cru.cidade),
      pais: texto(cru.pais) || '🌍',
      tags: lista(cru.tags),
      logo: texto(cru.logo) || '🎭',
      logoUrl: texto(cru.logoUrl),
      ligazons,
      datos,
      dataInicio: texto(cru.dataInicio) || null,
      dataFin: texto(cru.dataFin) || null,
      activo: cru.activo !== false,
      enderezo: texto(cru.enderezo),
      lat,
      lon,
      estado: 'publicada',
    },
    ignoradas,
  };
}

// ═══════════════════════════════════════════════════════════════════
// O LOTE ENTEIRO
// ═══════════════════════════════════════════════════════════════════

export function analizar(bruto, { categorias = [], existentes = [] } = {}) {
  let cru;
  try {
    cru = JSON.parse(bruto);
  } catch (e) {
    return { erroGlobal: 'importar.erroJson', detalle: String(e && e.message) };
  }
  // Admítese tanto o array coma {fichas:[…]}: as IAs devolven as dúas
  // formas e discutir por iso non lle aforra tempo a ninguén.
  const arr = Array.isArray(cru) ? cru : (Array.isArray(cru?.fichas) ? cru.fichas : null);
  if (!arr) return { erroGlobal: 'importar.erroArray' };
  if (arr.length === 0) return { erroGlobal: 'importar.erroBaleiro' };

  const tipos = new Map(
    categorias.filter((c) => c.activa !== false).map((c) => [c.id, c.plantilla || 'entidade']),
  );
  const xaHai = new Set(existentes.map((e) => clave(e.nome)));

  const novas = []; const repetidas = []; const erros = []; const avisos = [];
  // ⚠️ Tamén se mira dentro do propio ficheiro. Un JSON con «As Teimas»
  // dúas veces creaba dúas fichas iguais e daba o lote por bo.
  const noLote = new Set();

  arr.forEach((x, i) => {
    const r = revisar(x, tipos);
    if (r.erro) { erros.push({ fila: i + 1, clave: r.erro, vals: r.vals || {} }); return; }
    const k = clave(r.ficha.nome);
    if (xaHai.has(k)) { repetidas.push(r.ficha.nome); return; }
    if (noLote.has(k)) { repetidas.push(r.ficha.nome); return; }
    noLote.add(k);
    if (r.ignoradas.length) {
      avisos.push({ nome: r.ficha.nome, clave: 'importar.avisoCampos', vals: { campos: r.ignoradas.join(', ') } });
    }
    // Unha ficha sen descrición non é un erro —é mellor tela có nome
    // solto—, pero dise, porque é o que hai que completar despois.
    if (!r.ficha.desc) avisos.push({ nome: r.ficha.nome, clave: 'importar.avisoSenDesc', vals: {} });
    novas.push(r.ficha);
  });

  return { novas, repetidas, erros, avisos, total: arr.length };
}
