// ============================================================
// datos.js — Contido estático da app
// Dinámicas, plantillas, playlists, efectos, manual e Universo Impro.
// Separado de ImproApp.jsx para manter o compoñente principal lexible.
// ============================================================

export const PLANTILLAS_BASE=[
  {label:"Clásica",cats:["PROFESIÓN","LUGAR","EMOCIÓN"]},
  {label:"Conflicto",cats:["PROFESIÓN","ACCIÓN","EMOCIÓN"]},
  {label:"Absurda",cats:["SUPERPODER","LUGAR","CONFESIÓN"]},
  {label:"Dramática",cats:["NOMBRE","LUGAR","FRASE"]},
  {label:"Cine",cats:["PROFESIÓN","ESTILO","EMOCIÓN"]},
  {label:"Completa",cats:["PROFESIÓN","LUGAR","EMOCIÓN","ACCIÓN"]},
];

export const PLANTILLAS=[
  {id:"p1",nombre:"Entrenamiento estándar 90 min",descripcion:"Sesión equilibrada",bloques:[{tipo:"calentamiento",titulo:"Calentamiento físico",duracion:15,notas:"Zip Zap Zop"},{tipo:"entrenamiento",titulo:"Ejercicios de base",duracion:25,notas:"Sí y..."},{tipo:"pausa",titulo:"Descanso",duracion:10,notas:""},{tipo:"juego",titulo:"Juego libre",duracion:20,notas:"Película en géneros"},{tipo:"formato",titulo:"Formato completo",duracion:15,notas:"Harold corto"},{tipo:"cierre",titulo:"Cierre",duracion:5,notas:"Ronda de una palabra"}]},
  {id:"p2",nombre:"Calentamiento rápido 30 min",descripcion:"Antes de un show",bloques:[{tipo:"calentamiento",titulo:"Activación rápida",duracion:10,notas:"Zip Zap Zop"},{tipo:"entrenamiento",titulo:"Escenas cortas",duracion:15,notas:"Sí y..."},{tipo:"cierre",titulo:"Foco",duracion:5,notas:"Círculo de silencio"}]},
  {id:"p3",nombre:"Show Harold 60 min",descripcion:"Harold completo",bloques:[{tipo:"calentamiento",titulo:"Calentamiento",duracion:15,notas:""},{tipo:"formato",titulo:"Harold completo",duracion:45,notas:"Con sugerencia del público"}]},
  {id:"p4",nombre:"Sesión musical 75 min",descripcion:"Impro con música",bloques:[{tipo:"calentamiento",titulo:"Beatbox colectivo",duracion:10,notas:""},{tipo:"musical",titulo:"Género musical",duracion:15,notas:""},{tipo:"pausa",titulo:"Descanso",duracion:7,notas:""},{tipo:"musical",titulo:"Canción del personaje",duracion:15,notas:""},{tipo:"musical",titulo:"El musical en 5 min",duracion:15,notas:""},{tipo:"cierre",titulo:"Ronda de una palabra",duracion:5,notas:""}]},
];

export const POMO_PRESETS=[
  {label:"Estándar",bloques:[{t:"trabajo",n:"Exercicio",m:20},{t:"descanso",n:"Descanso",m:5},{t:"trabajo",n:"Exercicio",m:20},{t:"descanso",n:"Descanso",m:5},{t:"trabalho",n:"Exercicio",m:20},{t:"longo",n:"Descanso longo",m:15}]},
  {label:"Show",bloques:[{t:"trabajo",n:"Calentamento",m:15},{t:"trabajo",n:"Formato 1",m:20},{t:"descanso",n:"Pausa",m:10},{t:"trabajo",n:"Formato 2",m:20}]},
  {label:"Maratón",bloques:[{t:"trabajo",n:"Calentamento",m:15},{t:"trabajo",n:"Bloque 1",m:25},{t:"descanso",n:"Descanso",m:5},{t:"trabajo",n:"Bloque 2",m:25},{t:"descanso",n:"Descanso",m:5},{t:"trabajo",n:"Bloque 3",m:25}]},
];

// ── DINÁMICAS ──
// As 247 dinámicas base vivían aquí: 160 kB que se descargaban en cada
// visita, abrísese ou non a Guía, e que só se podían editar despregando.
// Agora viven na táboa `dinamicas` de Supabase (supabase_dinamicas_seed.sql)
// e edítanse desde Admin → Dinámicas.
//
// ⚠️ Non volver poñer aquí un catálogo de reserva. Se a Guía sae baleira,
// o que pasa é que falta executar a sementeira, e a propia app xa o di.
// Un fallback no código volvería agochar ese fallo, que é exactamente o
// que fixo que B17 tardase tanto en verse.

// PLAYLISTS_DEFAULT borrouse: as 8 URLs estaban baleiras e ningunha
// pantalla a usaba. A música vive agora en Sonido.

export const EFECTOS_DEFAULT=[
  {id:"aplausos",nombre:"Aplausos",emoji:"👏",url:""},
  {id:"campana",nombre:"Campana",emoji:"🔔",url:""},
  {id:"bien",nombre:"¡Bien!",emoji:"⭐",url:""},
  {id:"buzzer",nombre:"Buzzer",emoji:"🚨",url:""},
  {id:"risas",nombre:"Risas",emoji:"😂",url:""},
  {id:"drum",nombre:"Redoble",emoji:"🥁",url:""},
  {id:"fanfare",nombre:"Fanfarria",emoji:"🎺",url:""},
  {id:"error",nombre:"Error",emoji:"❌",url:""},
];

// ⚠️ `MANUAL_SECCIONES` mudouse a `src/manual.js`: son 12 kB de prosa
// que ían no anaco de arranque por estar aquí. Ver a cabeceira alí.

export const UNIVERSO_TIPOS=[
  {id:"todos",label:"Todo",emoji:"🌍"},
  {id:"persoa",label:"Persoas",emoji:"👤"},
  {id:"compañía",label:"Compañías",emoji:"🎭"},
  {id:"escola",label:"Escolas",emoji:"🏫"},
  {id:"festival",label:"Festivais",emoji:"🎪"},
  {id:"proxecto",label:"Proxectos",emoji:"🚀"},
  {id:"espectáculo",label:"Espectáculos",emoji:"🎬"},
  {id:"espazo",label:"Espazos",emoji:"📍"},
];
