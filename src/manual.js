// ═══════════════════════════════════════════════════════════════════
// manual.js — o contido do Manual
// ═══════════════════════════════════════════════════════════════════
// ⚠️ VIVE APARTE PARA QUE NON SE DESCARGUE SEMPRE.
//
// Estaba en `datos.js`, que importan `ModoShow` e `TabGenerar` —é
// dicir, cárgase no arranque—, así que estes 12 kB de prosa baixábanse
// en cada primeira visita aínda que ninguén abrise o Manual.
// `TabManual` xa vai en `lazy()`: agora o texto vai con el.
//
// ⚠️ E segue sendo CONTIDO, non interface: por iso está en galego e
// non en `textos.js`. Traducilo é unha decisión aberta —13 seccións e
// 52 apartados— e, se se toma, o camiño é un ficheiro por idioma aquí
// ao carón, cargado igual que este.

export const MANUAL_SECCIONES=[
  {id:"inicio",emoji:"🏠",titulo:"Pantalla de inicio",intro:"A app abre nunha botonera con todas as áreas á vista. O logo 🎭 da cabeceira devólvete aquí desde calquera sitio.",items:[
    {t:"Por que existe",d:"Antes a app abría en Xerar e o resto de áreas só se alcanzaban pola tira de pestanas, que en móbil hai que desprazar para descubrir o que hai ao final. Na botonera todas as áreas teñen o mesmo peso e o mesmo tamaño de pulsación."},
    {t:"Que cambia na interface",d:"Na botonera non se mostra a tira de pestanas: a propia botonera é a navegación. Ao entrar nunha área aparece o menú horizontal de sempre para moverte entre seccións sen volver ao inicio."},
    {t:"Cadeado nas tarxetas",d:"As tarxetas de Escaleta, Grupos e QR levan un cadeado porque precisan iniciar sesión. Podes entrar igualmente e ver o que fan; pediráseche a conta ao gardar."},
  ]},
  {id:"generar",emoji:"🎲",titulo:"Xerador de estímulos",intro:"1.653 estímulos reais do grupo de impro. Xera palabras e escenas para exercicios.",items:[
    {t:"Categorías",d:"11 categorías: PROFESIÓN, LUGAR, EMOCIÓN, ACCIÓN, OBXECTO, SUPERPODER, ESTILO, DUDA, CONFESIÓN, FRASE e NOME. Cada unha ten nivel Simple (máis accesible) e Plus (máis creativo)."},
    {t:"Escena combinada",d:"Pestana 🎬 Escena: combina varias categorías para xerar unha escena completa. Usa plantillas rápidas (Clásica, Conflito, Absurda...) ou escolle manualmente. O botón 🔒 conxela elementos para rexenerar só o resto."},
    {t:"Spotlight",d:"Toca calquera estímulo xerado para mostralo en pantalla completa ao grupo. Ideal para que todos o vexan á vez."},
    {t:"Favoritos",d:"Garda estímulos con ♡. Accede a todos os gardados dende a pestana ♡."},
    {t:"Reto",d:"Pestana ⚡ Reto: escolle unha dinámica ao chou da biblioteca e asígnalle estímulos do nivel activo. Amosa a dinámica coas súas instrucións, os estímulos e un resumo: 'Fai X usando Y en Z minutos'. Antes era unha área aparte da botonera; agora é un modo máis de Xerar, porque usa os mesmos estímulos."},
  ]},
  {id:"guia",emoji:"📖",titulo:"Biblioteca de dinámicas",intro:"Máis de 85 exercicios e xogos de impro documentados.",items:[
    {t:"Filtros e busca",d:"Filtra por tipo (calentamento, entrenamento, xogo, formato, musical, pausa, peche) ou busca por nome e descrición."},
    {t:"Favoritas",d:"Marca dinámicas con ★ para acceder rapidamente. Filtro especial '★ Favoritas'."},
    {t:"Detalle completo",d:"Cada dinámica ten descrición, pasos numerados, obxectivo pedagóxico e variantes. Toca calquera para ver o detalle completo."},
    {t:"Crear e editar",d:"Engade as túas propias dinámicas con todos os campos. Edita ou elimina as existentes."},
  ]},
  {id:"plano",emoji:"📐",titulo:"Plano",intro:"Debuxa o escenario: quen está onde, cara a onde mira e como se move.",items:[
    {t:"Escénico ou técnico",d:"Ao entrar escóllese sempre modo. Un plano ten as dúas capas sobre o mesmo escenario, pero as ferramentas non se mesturan: no escénico colócanse persoas e obxectos, no técnico micros, monitores e luz."},
    {t:"Momentos",d:"Un plano cun só momento é un plano estático. Engadindo momentos convértese nunha secuencia, e entre dous momentos hai unha transición. Non todo cambio implica movemento: alguén pode cambiar de mirada sen moverse do sitio."},
    {t:"Onde se garda",d:"Sen conta, os planos gárdanse neste aparello. Con conta van á nube e podes abrilos noutro. Os locais non se soben sós ao iniciar sesión: dise cales se poderían subir e decides ti."},
  ]},
  {id:"sesiones",emoji:"📋",titulo:"Planificación de sesións",intro:"Organiza, rexistra e cronometra as túas sesións de ensaio.",items:[
    {t:"Modelos",d:"Ao premer «Nova escaleta» escolles por onde empezar: en branco, ensaio, clase, espectáculo, obradoiro, quecemento rápido, sesión musical ou show Harold. Todo se pode cambiar, e coa ★ gardas a túa propia forma para reutilizala."},
    {t:"Bloques",d:"Cada sesión ten bloques con tipo (calentamento, entrenamento, xogo...), título, duración e notas. Marca como completados durante a sesión."},
    {t:"Timer integrado",d:"Cada bloque ten ▶ timer que lanza o temporizador flotante (barra inferior) coa duración exacta do bloque."},
    {t:"Historial",d:"As sesións gardadas quedan en Supabase con data, minutos totais e bloques completados."},
    {t:"Modo ensaio 🍅",d:"Pomodoro adaptado a impro. Presets: Estándar, Show e Maratón. A app xestiona os tempos e avisa con son ao cambiar de bloque."},
  ]},
  {id:"show",emoji:"🎛",titulo:"Cabina de son e escaleta",intro:"Panel completo para xestionar un show en directo.",items:[
    {t:"Audio — pistas múltiples",d:"Pestana 🎵 Audio: engade pistas de música simultáneas con volume independente por pista. Soporta YouTube embed e MP3 directo. Parar todas cun clic."},
    {t:"Efectos de son",d:"Pestana 🔊 Efectos: 8 efectos con síntese de audio (aplausos, campá, buzzer...). Asigna URLs MP3 propias para usar os teus sons."},
    {t:"Metrónomo",d:"Pestana 🥁 Metro: control de BPM de 30 a 240, visualización de pulsos, presets rápidos. Útil para escenas musicais."},
    {t:"Rundown",d:"Pestana 📋 Rundown: guión do show con actuacións ordenadas. Marca como activa (▶) ou completada (✓). Reordena con ▲▼."},
    {t:"Sorteo",d:"Pestana 🎲 Sorteo: sorteo de parellas, equipos e roles. Xerador de número 1-9 e letra aleatoria."},
  ]},
  {id:"modos",emoji:"🖥",titulo:"Modos de visualización",intro:"Hai tres formas distintas de ver a app durante un ensaio ou un show. Convén saber cal usar en cada momento.",items:[
    {t:"Vista normal",d:"A de sempre: cabeceira, pestanas e contido. É a que usas para preparar, consultar dinámicas, planificar sesións e administrar. Non está pensada para proxectar."},
    {t:"🎬 En directo",d:"Botón azul na cabeceira. Panel unificado de directo que xunta nunha soa pantalla o estímulo actual, o temporizador, o audio, os efectos, o rundown e o QR. Está pensado para o dispositivo que TI manexas durante a función, para non ter que cambiar de pestana no medio dunha escena. Ábrese enriba de todo e péchase co seu botón."},
    {t:"📺 Proxección",d:"Botón 📺 da cabeceira. É a vista que ve o PÚBLICO: estímulo grande, temporizador e rundown, sen controis nin nada que estorbe. Pensada para o proxector ou a segunda pantalla. Amosa avisos automáticos aos 30 e aos 10 segundos, e cando remata o tempo."},
    {t:"Cal uso e cando",d:"Preparación e ensaio → Cabina. Durante a función, no teu dispositivo → En directo. No proxector que ve a sala → Proxección. En directo e Proxección pódense ter abertos á vez: o que xeras nun reflíctese no outro."},
    {t:"Os nomes",d:"A pestana 🎛 Cabina é onde PREPARAS: audio, efectos, metrónomo e escaleta. 🎬 En directo é o panel que manexas DURANTE a función. 📺 Proxección é o que ve a sala. Antes chamábanse Show, Modo Show e Pantalla Pública, e as dúas primeiras confundíanse decote."},
  ]},
  {id:"temporizador",emoji:"⏱",titulo:"Temporizador",intro:"Ferramenta opcional. Non aparece ata que a pides, e péchase cando remates.",items:[
    {t:"Como abrilo",d:"En escritorio, o botón ⏱ da cabeceira. En móbil, dentro do menú ⋯. Ábrese como barra fixa na parte inferior e péchase co ✕. Mentres está pechado recuperas ese espazo de pantalla."},
    {t:"Dous modos",d:"⏲ Conta atrás para limitar unha escena ou un exercicio, con campá ao rematar e barra de progreso. ⏱ Cronómetro ascendente para medir canto dura algo sen límite previo. Cámbiase no despregable da esquerda."},
    {t:"Editar o tempo",d:"Toca as cifras cando estea detido e escribe. Acepta só minutos («5») ou minutos e segundos («4:30»). Tamén hai presets rápidos de 30 s a 10 min en conta atrás."},
    {t:"Controis",d:"▶ inicia ou continúa, ⏸ pausa, ↺ reinicia ao valor de partida. Desde Escaleta tamén se pode lanzar directamente cun tempo dado: se o temporizador estaba pechado, ábrese só."},
    {t:"No proxector",d:"O que marca o temporizador reflíctese na Pantalla Pública, para que a sala vexa o tempo que queda."},
  ]},
  {id:"grupos",emoji:"👥",titulo:"Xestor de grupos",intro:"Xestiona os teus grupos de impro con membros e estadísticas.",items:[
    {t:"Crear grupo",d:"Nome, cor e lista de membros. O grupo activo úsase para rastrexar estatísticas específicas por grupo."},
    {t:"Activar grupo",d:"Só un grupo pode estar activo á vez. As categorías xeradas rexístranse nas estatísticas do grupo activo."},
    {t:"Estatísticas",d:"Cada grupo acumula datos de categorías xeradas e número de sesións realizadas."},
  ]},
  {id:"qr",emoji:"📱",titulo:"QR para o público",intro:"Recolle propostas do público en tempo real durante o show.",items:[
    {t:"Configurar sala",d:"Preme '⚙️ Configurar e abrir sala'. Escolle preguntas dos presets ou escribe as túas propias (ex: 'Dime un secreto inconfesable'). Podes ter 1 ou máis preguntas por sala."},
    {t:"Abrir sala",d:"Xérase un código de 4 letras e un QR. O público escanea e ve a pregunta concreta que ti configuraches. Sen necesidade de conta nin instalación."},
    {t:"Tempo real",d:"As propostas aparecen en tempo real grazas a Supabase Realtime. Acepta propostas para engadilas ás ideas do grupo."},
    {t:"Unirse como público",d:"O público introduce o código de 4 letras ou escanea o QR. Ve a pregunta e envía a súa resposta."},
  ]},
  {id:"universo",emoji:"🌍",titulo:"Universo Impro",intro:"Directorio de compañías, festivais, escolas e persoas do mundo do impro.",items:[
    {t:"Contido",d:"Máis de 20 entradas: compañías de referencia mundial (Second City, UCB, iO, Loose Moose...), festivais internacionais, escolas e figuras históricas como Keith Johnstone, Viola Spolin e Del Close."},
    {t:"Filtros",d:"Filtra por tipo: Compañías, Festivais, Escolas, Persoas, Proxectos. Busca por nome, descrición ou etiquetas."},
    {t:"Detalle",d:"Cada entrada ten descrición completa, ubicación, etiquetas temáticas e enlace á web oficial."},
  ]},
  {id:"ajustes",emoji:"⚙️",titulo:"Axustes",intro:"Configuración xeral e tradución da interface.",items:[
    {t:"Idioma",d:"Cambia entre Castelán (base), Galego e Inglés. Os campos sen traducir mostran o castelán por defecto."},
    {t:"Tradución",d:"Exporta un JSON con todo o contido traducible e impórtao de volta despois de traducilo. Fluxo: exportar → traducir con Claude → importar."},
    {t:"Tema",d:"Alterna entre modo escuro (o de serie, de fondo case negro) e modo claro dende o botón ☀️/🌙 da cabeceira."},
  ]},
  {id:"admin",emoji:"🔐",titulo:"Panel de administración",intro:"Xestión avanzada. PIN por defecto: 1234.",items:[
    {t:"Estímulos",d:"Engade, edita ou elimina estímulos de calquera categoría e nivel. Os cambios gárdanse en Supabase e son visibles en todos os dispositivos."},
    {t:"Dinámicas",d:"Lista completa de dinámicas con filtro por tipo. Elimina as que non queiras."},
    {t:"Estatísticas",d:"Totais de estímulos xerados, minutos de ensaio e sesións. Gráfica das categorías máis usadas."},
    {t:"Config",d:"Cambia o PIN de admin. Borra datos locais (favoritos, historial). Información da app."},
  ]},
];

// ⚠️ AQUÍ ESTABA `UNIVERSO_DATA`: as 27 fichas do catálogo, escritas
// no código. Xa non está, e é a propósito.
//
// Non era unha reserva: era un SUBSTITUTO. `cargarUniverso()`
// devolvíao sempre que a táboa viñese baleira, así que a pestana
// víase chea sen haber nada gardado. E no intre en que alguén creaba
// a súa primeira ficha, `data.length > 0` e o catálogo desaparecía de
// golpe. Non se borraba nada: deixaba de substituírse. Desde fóra é
// idéntico a que alguén che baleirase o directorio, e foi o que
// pareceu (B90).
//
// As 27 viven agora na táboa `universo`, postas por
// `supabase_universo_restaurar.sql`. Son fichas de verdade: edítanse,
// móstranse no mapa e modéranse. Antes eran texto que non se podía
// tocar.
//
// ⚠️ Non se repoña «por se acaso». A decisión escrita do proxecto é
// «sen catálogo de reserva no código: se falta contido, dise», e
// `cargarUniverso()` distingue agora baleiro de sen conexión. A caché
// local segue valendo, porque son fichas reais que se viron aquí.
// ⚠️ RESERVA, NON A VERDADE. As categorías reais viven en
// `universo_categorias` (Supabase) e edítanse desde Admin. Esta lista só
// se usa cando non hai rede, para que os filtros non queden baleiros.
//
// ⚠️ Por iso mesmo envellece en silencio: tiña cinco categorías cando na
// base de datos xa había oito, e ninguén o notaba porque só se ve sen
// conexión. Vai coas sete de `supabase_universo_taxonomia.sql`, e hai
// unha proba que comproba que non volva descolgarse.
