// ═══════════════════════════════════════════════════════════════════
// UNIVERSO — Plantillas de ficha (IM-M06 / M07)
//
// Decisión de deseño: as CATEGORÍAS viven na base de datos (o admin
// pode crealas e editalas), pero as PLANTILLAS viven aquí, no código.
//
// Por que non todo en base de datos:
//   · As catro plantillas son unha taxonomía estable. As categorías non:
//     mañá pode facer falta «Podcast» ou «Editorial».
//   · Cada tipo de campo precisa un compoñente que o pinte e o valide.
//     Iso é código igualmente; telo declarado en SQL só engade unha
//     indirección sen gañar flexibilidade real.
//   · A táboa de edición masiva (M09) precisa saber as columnas para
//     construír a grella. Derivalas dunha constante é directo.
//
// O que SI é configurable desde Admin: que categorías existen, con que
// plantilla, e cales dos campos opcionais se activan en cada unha
// (columna `campos_activos` de `universo_categorias`).
//
// Os campos gárdanse na columna `datos` (jsonb) de `universo`. Só se
// escriben os que teñan contido, así que a regra «na ficha só se amosan
// os campos con contido» sae soa do modelo.
//
// ⚠️ I02 · AS ETIQUETAS SON CLAVES, NON TEXTO. `etiqueta`, `axuda` e
// `pista` gardan a clave (`universo.campo.aforo`) e resólvense con
// `t(lang, …)` ao PINTAR, non aquí. Resolvelas ao declarar conxelaría
// as etiquetas no idioma que houbese ao cargar o módulo, e cambiar de
// idioma non faría nada: este ficheiro avalíase unha soa vez.
//
// ⚠️ E por iso o campo chámase `etiqueta` e non `label`: se quedase co
// nome vello, calquera consumidor que non se actualizase seguiría
// pintando —a clave crúa, en minúscula, no medio da pantalla— sen dar
// erro. Así non pinta nada e vese que falta.
// ═══════════════════════════════════════════════════════════════════

// Tipos admitidos. Cada un terá o seu editor e o seu validador.
//   texto · texto_longo · numero · data · url · lista (array de textos)
export const TIPOS_CAMPO = ["texto","texto_longo","numero","data","url","lista"];

// Campos comúns a TODAS as fichas. Son columnas reais de `universo`,
// non van en `datos`.
export const CAMPOS_COMUNS = [
  {id:"nome",       tipo:"texto",       etiqueta:"universo.campo.nome",       obrigatorio:true,  columna:true},
  {id:"tipo",       tipo:"texto",       etiqueta:"universo.campo.tipo",  obrigatorio:true,  columna:true},
  {id:"descricion", tipo:"texto_longo", etiqueta:"universo.campo.descricion", obrigatorio:true,  columna:true},
  {id:"pais",       tipo:"texto",       etiqueta:"universo.campo.pais",       obrigatorio:false, columna:true},
  {id:"cidade",     tipo:"texto",       etiqueta:"universo.campo.cidade",     obrigatorio:false, columna:true},
  {id:"logo",       tipo:"texto",       etiqueta:"universo.campo.logo",      obrigatorio:false, columna:true},
  {id:"logo_url",   tipo:"url",         etiqueta:"universo.campo.logoUrl", obrigatorio:false, columna:true},
  {id:"tags",       tipo:"lista",       etiqueta:"universo.campo.tags",  obrigatorio:false, columna:true},
];

// Ligazóns: forma pechada, columna `ligazons` (jsonb).
// Cada rede acepta o formato natural de escribila. Instagram e YouTube
// admiten @usuario, que é como a xente os comparte; a ficha convérteos en
// enlace completo. Quitouse Bluesky: apenas se usa no ámbito do impro.
export const LIGAZONS = [
  {id:"web",       etiqueta:"universo.lig.web",       emoji:"🌐", pista:"universo.ligPista.web"},
  {id:"instagram", etiqueta:"universo.lig.instagram", emoji:"📸", pista:"universo.ligPista.instagram", base:"https://instagram.com/"},
  {id:"youtube",   etiqueta:"universo.lig.youtube",   emoji:"▶️", pista:"universo.ligPista.youtube",   base:"https://youtube.com/"},
  {id:"facebook",  etiqueta:"universo.lig.facebook",  emoji:"👤", pista:"universo.ligPista.facebook",   base:"https://facebook.com/"},
  // `outras` é un array libre: [{etiqueta, url}]
];

// Converte o que se escribiu nunha URL navegable.
//   "@improapp"              → https://instagram.com/improapp
//   "improapp.gal"           → https://improapp.gal
//   "https://improapp.gal"   → tal cal
export function urlLigazon(id, valor) {
  const v = String(valor || "").trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  const def = LIGAZONS.find(l => l.id === id);
  if (v.startsWith("@") && def?.base) return def.base + v.slice(1);
  if (def?.base && !v.includes(".") && !v.includes("/")) return def.base + v;
  return "https://" + v.replace(/^\/+/, "");
}

// Como amosalo na ficha: curto e lexible.
export function etiquetaLigazon(id, valor) {
  const v = String(valor || "").trim();
  if (v.startsWith("@")) return v;
  return v.replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/$/, "");
}

// Campos opcionais por plantilla. Van todos en `datos` (jsonb).
export const PLANTILLAS = {
  entidade:{
    etiqueta:"universo.plantilla.entidade",
    axuda:"universo.axuda.entidade",
    campos:[
      {id:"fundadores",   tipo:"lista",  etiqueta:"universo.campo.fundadores"},
      {id:"membros",      tipo:"lista",  etiqueta:"universo.campo.membros"},
      {id:"responsables", tipo:"lista",  etiqueta:"universo.campo.responsables"},
      {id:"data_inicio",  tipo:"data",   etiqueta:"universo.campo.dataInicio", columna:true},
      {id:"data_fin",     tipo:"data",   etiqueta:"universo.campo.dataFin",             columna:true},
      {id:"activo",       tipo:"texto",  etiqueta:"universo.campo.activo",          columna:true},
      {id:"formacion",    tipo:"texto",  etiqueta:"universo.campo.formacion"},
    ],
  },
  proxecto:{
    etiqueta:"universo.plantilla.proxecto",
    axuda:"universo.axuda.proxecto",
    campos:[
      {id:"autoria",     tipo:"texto",       etiqueta:"universo.campo.autoria"},
      {id:"direccion",   tipo:"texto",       etiqueta:"universo.campo.direccion"},
      {id:"elenco",      tipo:"lista",       etiqueta:"universo.campo.elenco"},
      {id:"produccion",  tipo:"texto",       etiqueta:"universo.campo.produccion"},
      {id:"estrea",      tipo:"texto",       etiqueta:"universo.campo.estrea"},
      {id:"duracion",    tipo:"numero",      etiqueta:"universo.campo.duracion"},
      {id:"xiras",       tipo:"lista",       etiqueta:"universo.campo.xiras"},
      {id:"licencia",    tipo:"texto_longo", etiqueta:"universo.campo.licencia"},
    ],
  },
  evento:{
    etiqueta:"universo.plantilla.evento",
    axuda:"universo.axuda.evento",
    campos:[
      {id:"organiza",     tipo:"texto",  etiqueta:"universo.campo.organiza"},
      {id:"periodicidade",tipo:"texto",  etiqueta:"universo.campo.periodicidade"},
      {id:"edicions",     tipo:"numero", etiqueta:"universo.campo.edicions"},
      {id:"primeira",     tipo:"data",   etiqueta:"universo.campo.primeira"},
      {id:"sede",         tipo:"texto",  etiqueta:"universo.campo.sede"},
      {id:"participantes",tipo:"lista",  etiqueta:"universo.campo.participantes"},
    ],
  },
  lugar:{
    etiqueta:"universo.plantilla.lugar",
    axuda:"universo.axuda.lugar",
    campos:[
      {id:"enderezo", tipo:"texto",  etiqueta:"universo.campo.enderezo"},
      {id:"aforo",    tipo:"numero", etiqueta:"universo.campo.aforo"},
      {id:"xestiona", tipo:"texto",  etiqueta:"universo.campo.xestiona"},
      {id:"apertura", tipo:"data",   etiqueta:"universo.campo.apertura"},
      {id:"servizos", tipo:"lista",  etiqueta:"universo.campo.servizos"},
    ],
  },
};

// Campos efectivos dunha categoría: os comúns + os da súa plantilla,
// filtrados polos que o admin deixara activos.
export function camposDeCategoria(categoria){
  const p = PLANTILLAS[categoria?.plantilla] || PLANTILLAS.entidade;
  const activos = categoria?.campos_activos;
  const opcionais = Array.isArray(activos)
    ? p.campos.filter(c => activos.includes(c.id))
    : p.campos;
  return {comuns:CAMPOS_COMUNS, opcionais, plantilla:p};
}

// Valida unha ficha. Devolve [] se está ben, ou lista de erros.
// Compártese entre o formulario de proposta (M08) e a táboa masiva (M09):
// unha soa fonte de verdade para as dúas.
// ⚠️ ALIAS DE CAMPO. A columna da base de datos chámase `descricion`, pero o
// cliente traballa con `desc` desde o principio. Ese dobre nome xa causou
// dous fallos: unha descrición cuberta dábase por baleira na validación, e
// TabReto amosaba `desc` onde as dinámicas gardan `descripcion`.
// A partir de aquí resólvese nun só sitio, para que ningún consumidor teña
// que saber cal é o nome «bo».
export const ALIAS = { descricion: ['descricion', 'desc'] };

export function valorCampo(ficha, id) {
  for (const k of (ALIAS[id] || [id])) {
    const v = ficha?.[k];
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return ficha?.datos?.[id];
}

// ⚠️ OS ERROS DEVOLVEN CLAVES, NON FRASES. Este módulo é puro e non
// sabe en que idioma está a interface; se armase a frase aquí, quedaría
// conxelada no idioma que houbese ao cargar o módulo e cambiar de
// idioma non faría nada. Devolve `clave` (a frase) e `campoClave` (o
// nome do campo), e quen pinta resolve as dúas:
//   t(lang, e.clave, {campo: t(lang, e.campoClave)})
export function validarFicha(ficha, categoria){
  const erros=[];
  const {comuns,opcionais}=camposDeCategoria(categoria);
  const val=id=>comuns.some(c=>c.id===id&&c.columna)?valorCampo(ficha,id):ficha?.datos?.[id];

  for(const c of comuns){
    if(c.obrigatorio && !String(val(c.id)??"").trim())
      erros.push({campo:c.id, clave:"universo.val.obrigatorio", campoClave:c.etiqueta});
  }
  for(const c of [...comuns,...opcionais]){
    const v=val(c.id);
    if(v===undefined||v===null||v==="") continue;
    if(c.tipo==="numero" && isNaN(Number(v)))
      erros.push({campo:c.id, clave:"universo.val.numero", campoClave:c.etiqueta});
    if(c.tipo==="data" && isNaN(Date.parse(v)))
      erros.push({campo:c.id, clave:"universo.val.data", campoClave:c.etiqueta});
    if(c.tipo==="url" && !/^https?:\/\/.+\..+/.test(String(v)))
      erros.push({campo:c.id, clave:"universo.val.url", campoClave:c.etiqueta});
    if(c.tipo==="lista" && !Array.isArray(v))
      erros.push({campo:c.id, clave:"universo.val.lista", campoClave:c.etiqueta});
  }
  for(const [k,v] of Object.entries(ficha?.ligazons||{})){
    if(k==="outras"||!v) continue;
    const t=String(v).trim();
    // Acéptase @usuario, dominio solto ou URL completa. Só se rexeita o que
    // non pode chegar a ser un enderezo.
    const ok = t.startsWith("@") || /^https?:\/\/.+\..+/.test(t) || /^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(t) || /^[\w.-]+$/.test(t);
    if(!ok) erros.push({campo:`ligazons.${k}`, clave:"universo.val.ligazon", campoClave:`universo.lig.${k}`});
  }
  return erros;
}


// ─────────────────────────────────────────────
// CAMPOS DE LISTA
// ─────────────────────────────────────────────
// Compártense entre o formulario e a táboa masiva. Antes cada un tiña a súa
// copia e comportábanse distinto: nun podíanse escribir comas e no outro non.
export const listaDesdeTexto = t =>
  String(t ?? '').split(/[\n,]/).map(s => s.trim()).filter(Boolean);

export const textoDesdeLista = v =>
  Array.isArray(v) ? v.join(', ') : (v ?? '');

// Normaliza unha ficha vinda de calquera orixe ao formato do cliente.
export function normalizarFicha(f) {
  const out = { ...f };
  if (out.descricion !== undefined && out.desc === undefined) out.desc = out.descricion;
  if (out.desc !== undefined && out.descricion === undefined) out.descricion = out.desc;
  if (!Array.isArray(out.tags)) out.tags = listaDesdeTexto(out.tags);
  return out;
}
