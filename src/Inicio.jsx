import { useState, useEffect} from 'react';
import { useTheme, useAuth, useViewport, mkS, TAB_LABELS, TYPE, useLang, t} from './core.jsx';
// A orde da botonera pode fixala quen administra desde o panel.
import { aplicarOrde, ordeGardada, cargar as cargarAxustes } from './axustesGlobais.js';
import { Icona } from './iconos.jsx';

// IM-M02 — Pantalla de inicio tipo botonera.
//
// Antes a app abría directamente en «Generar» e as áreas só eran
// accesibles desde a tira de pestanas, que en móbil hai que desprazar
// horizontalmente para descubrir o que hai ao final (Manual, Universo).
// Esta pantalla dálle a cada área o mesmo peso visual e o mesmo tamaño de
// pulsación.
//
// Dentro dunha sección mantense o menú horizontal de sempre.

// As descricións tamén se traducen: antes estaban fixas en galego mentres
// as etiquetas viñan de UI_STRINGS, así que ao poñer a app en castelán a
// botonera mostraba "Generar" cunha descrición en galego.
export const DESCS={
  es:{musica:"Bases de acordes para improvisar canciones.",
      luces:"Gobos y ambientes para proyectar en escena.",
      estatisticas:"Observa una competición o un entrenamiento y mide lo que pasa en escena.",
      generar:"Estímulos por categoría, escenas, retos con dinámica y plantillas propias.",
      plano:"Dibuja el escenario: quién está dónde, hacia dónde mira y cómo se mueve.",
      sonido:"Mesa de sonido táctil: capas simultáneas, efectos y contadores.",
      guia:"Catálogo de dinámicas con pasos, objetivos y variantes.",
      sesiones:"Escaletas y sesiones, por estructura.",
      grupos:"Tu compañía: comparte escaletas, planos y sonidos.",
      qr:"Abre una sala y recoge propuestas del público en directo.",
      universo:"Compañías, escuelas, festivales y formatos verificados.",
      axenda:"Cursos, talleres y shows. Sugiere los tuyos.",
      manual:"Cómo funciona cada parte de la aplicación.",
      ajustes:"Idioma, tema y preferencias.",
      admin:"Usuarios, estímulos, dinámicas y estadísticas."},
  gl:{musica:"Bases de acordes para improvisar cancións.",
      luces:"Gobos e ambientes para proxectar en escena.",
      estatisticas:"Observa unha competición ou un adestramento e mide o que pasa en escena.",
      generar:"Estímulos por categoría, escenas, retos con dinámica e plantillas propias.",
      plano:"Debuxa o escenario: quen está onde, cara a onde mira e como se move.",
      sonido:"Mesa de son táctil: capas simultáneas, efectos e contadores.",
      guia:"Catálogo de dinámicas con pasos, obxectivos e variantes.",
      sesiones:"Escaletas e sesións, por estrutura.",
      grupos:"A túa compañía: comparte escaletas, planos e sons.",
      qr:"Abre unha sala e recolle propostas do público en directo.",
      universo:"Compañías, escolas, festivais e formatos verificados.",
      axenda:"Cursos, obradoiros e shows. Suxire os teus.",
      manual:"Como funciona cada parte da aplicación.",
      ajustes:"Idioma, tema e preferencias.",
      admin:"Usuarios, estímulos, dinámicas e estatísticas."},
  en:{musica:"Chord backings for improvised songs.",
      luces:"Gobos and moods to project on stage.",
      estatisticas:"Watch a competition or a training session and measure what happens on stage.",
      generar:"Prompts by category, scenes, exercise challenges and your own templates.",
      plano:"Draw the stage: who stands where, where they look and how they move.",
      sonido:"Touch sound desk: simultaneous layers, effects and counters.",
      guia:"Exercise library with steps, goals and variations.",
      sesiones:"Running orders and sessions, by structure.",
      grupos:"Your company: share running orders, plans and sounds.",
      qr:"Open a room and collect audience suggestions live.",
      universo:"Companies, schools, festivals and verified formats.",
      axenda:"Courses, workshops and shows. Suggest your own.",
      manual:"How every part of the app works.",
      ajustes:"Language, theme and preferences.",
      admin:"Users, prompts, exercises and statistics."},
  pt:{musica:"Bases de acordes para improvisar canções.",
      luces:"Gobos e ambientes para projetar em cena.",
      estatisticas:"Observa uma competição ou um treino e mede o que acontece em cena.",
      
      generar:"Estímulos por categoria, cenas, desafios com exercício e modelos teus.",
      plano:"Desenha o palco: quem está onde, para onde olha e como se move.",
      guia:"Biblioteca de exercícios com passos, objetivo e variantes.",
      sesiones:"Alinhamentos por estrutura, para ensaio ou espetáculo.",
      sonido:"Mesa de som tátil para o direto, com camadas e cenas.",
      grupos:"A tua companhia: partilha alinhamentos, planos e sons.",
      qr:"Abre uma sala e recolhe propostas do público em direto.",
      universo:"Diretório colaborativo de grupos, escolas e pessoas.",
      axenda:"Cursos, oficinas e espetáculos. Sugere os teus.",
      manual:"Como funciona cada parte da aplicação.",
      ajustes:"Tema, ícones, idioma, cópia de segurança e estatísticas."},
  it:{musica:"Basi di accordi per improvvisare canzoni.",
      luces:"Gobo e atmosfere da proiettare in scena.",
      estatisticas:"Osserva una gara o un allenamento e misura quello che succede in scena.",
      
      generar:"Stimoli per categoria, scene, sfide con esercizio e modelli tuoi.",
      plano:"Disegna il palco: chi sta dove, dove guarda e come si muove.",
      guia:"Libreria di esercizi con passi, obiettivo e varianti.",
      sesiones:"Scalette per struttura, per le prove o per lo spettacolo.",
      sonido:"Mixer tattile per il dal vivo, con livelli e scene.",
      grupos:"La tua compagnia: condividi scalette, piante e suoni.",
      qr:"Apri una sala e raccogli proposte dal pubblico in diretta.",
      universo:"Elenco collaborativo di gruppi, scuole e persone.",
      axenda:"Corsi, laboratori e spettacoli. Proponi i tuoi.",
      manual:"Come funziona ogni parte dell’applicazione.",
      ajustes:"Tema, icone, lingua, backup e statistiche."},
  ca:{musica:"Bases d’acords per a improvisar cançons.",
      luces:"Gobos i ambients per a projectar en escena.",
      estatisticas:"Observa una competició o un entrenament i mesura què passa a escena.",
      
      generar:"Estímuls per categoria, escenes, reptes amb exercici i plantilles teves.",
      plano:"Dibuixa l’escenari: qui és on, cap a on mira i com es mou.",
      guia:"Biblioteca d’exercicis amb passos, objectiu i variants.",
      sesiones:"Escaletes per estructura, per a assaig o espectacle.",
      sonido:"Taula de so tàctil per al directe, amb capes i escenes.",
      grupos:"La teva companyia: comparteix escaletes, plànols i sons.",
      qr:"Obre una sala i recull propostes del públic en directe.",
      universo:"Directori col·laboratiu de grups, escoles i persones.",
      axenda:"Cursos, tallers i espectacles. Proposa els teus.",
      manual:"Com funciona cada part de l’aplicació.",
      ajustes:"Tema, icones, idioma, còpia de seguretat i estadístiques."},
  eu:{musica:"Abestiak inprobisatzeko akorde-oinarriak.",
      luces:"Eszenan proiektatzeko goboak eta giroak.",
      estatisticas:"Behatu lehiaketa edo entrenamendu bat eta neurtu eszenan gertatzen dena.",
      generar:"Estimuluak kategoriaka, eszenak, erronkak eta zure ereduak.",
      plano:"Marraztu agertokia: nor non dagoen, nora begiratzen duen eta nola mugitzen den.",
      guia:"Dinamiken katalogoa, urrats, helburu eta aldaerekin.",
      sesiones:"Gidoiak egituraren arabera, entsegurako edo ikuskizunerako.",
      sonido:"Ukipen bidezko soinu-mahaia, geruzekin eta eszenekin.",
      grupos:"Zure konpainia: partekatu gidoiak, planoak eta soinuak.",
      qr:"Ireki gela bat eta jaso publikoaren proposamenak zuzenean.",
      universo:"Egiaztatutako konpainiak, eskolak, jaialdiak eta formatuak.",
      axenda:"Ikastaroak, tailerrak eta ikuskizunak. Proposatu zureak.",
      manual:"Aplikazioaren atal bakoitzak nola funtzionatzen duen.",
      ajustes:"Gaia, ikonoak, hizkuntza, segurtasun-kopia eta estatistikak.",
      admin:"Erabiltzaileak, estimuluak, dinamikak eta estatistikak."},
};

// Sen emojis: cada área ten un icono do set, e a cor sae do tema.
// Un emoji píntao o sistema operativo, así que ignora o tema, cambia de
// aspecto entre iOS, Android e Windows, e desentona co resto. Os iconos
// van en `currentColor` e collen o token de cor da área.
//
// ⚠️ `icona` ten que existir en `iconos.jsx`. Hai unha proba que
// percorre AREAS e falla se algunha queda sen icono.
// `ligazon`: a área vive aínda nunha app á parte e ábrese noutra xanela.
// É unha ponte: cando a sección estea dentro, quítase a ligazón e pasa a
// ter pestana propia en TABS. Mentres, márcase cun ↗ para non enganar.
export const AREAS=[
  {id:"generar",  icona:"generar",  cor:"accent"},
  {id:"sesiones", icona:"sesiones", cor:"info"},
  {id:"sonido",   icona:"sonido",   cor:"accent"},
  {id:"musica",   icona:"musica",   cor:"ok",   ligazon:"https://acordarche.vercel.app"},
  {id:"luces",    icona:"luces",    cor:"warn", ligazon:"https://goboteca.vercel.app"},
  {id:"qr",       icona:"qr",       cor:"ok",   conta:true},
  {id:"guia",     icona:"guia",     cor:"ok"},
  {id:"plano",    icona:"plano",    cor:"warn"},
  {id:"grupos",   icona:"grupos",   cor:"info", conta:true},
  {id:"axenda",   icona:"axenda",   cor:"info"},
  {id:"universo", icona:"universo", cor:"accent"},
  {id:"estatisticas", icona:"estatisticas", cor:"warn", conta:true},
  {id:"manual",   icona:"manual",   cor:"info"},
  {id:"ajustes",  icona:"ajustes",  cor:"muted"},
];
// V01 · Admin xa non está aquí: subiu á cabeceira. Era a única das áreas que
// non se usa facendo impro, e ocupaba unha tarxeta enteira para os admins.
// A descrición mantense en DESCS porque a segue usando o menú ⋯ de móbil.

export function Inicio({onIr,lang,onDirecto}){
  const {T}=useTheme();const S=mkS(T);
  // O hover pasa por estado de React en vez de escribir no DOM: se React e
  // o DOM discrepan sobre o estilo, gañan cousas raras ao redebuxar.
  const [hover,setHover]=useState(null);
  const {logueado}=useAuth();
  const {w,esMovil,h}=useViewport();

  // Resolve o token de cor da área contra o tema activo.
  const corDe=a=>T[a.cor]||T.accent;
  const visibles=AREAS;
  // ⚠️ Cárgase da caché primeiro e refréscase por detrás. A botonera é o
  // PRIMEIRO que se pinta: agardar por unha consulta faría que se vise
  // un salto de orde en cada arranque.
  const [orde,setOrde]=useState(()=>ordeGardada());
  useEffect(()=>{let vivo=true;cargarAxustes().then(()=>{if(vivo)setOrde(ordeGardada());});return()=>{vivo=false;};},[]);
  // ⚠️ Ordénase DESPOIS de filtrar, e nunca se filtra pola orde: unha
  // área que non estea na lista gardada iría ao final, non
  // desaparecería. Ver `axustesGlobais.js`.
  // Columnas fixadas en vez de auto-fit. Con auto-fit e un minmax por
  // franxa aparecía unha descontinuidade: a 900px baixaba a 2 columnas e
  // volvía a 3 a partir de 1024, é dicir, a grella empeoraba ao agrandar a
  // pantalla. Fixándoas é monótono e predicible.
  // Con iconos grandes e sen descrición caben máis por fila: as once
  // vense dun golpe de vista, sen desprazar.
  // Persiste, e vén APAGADA por defecto (proposta D): con 14 áreas o que
  // importa é velas todas dun golpe. O botón «?» acéndeas.
  const [axuda,setAxudaEstado]=useState(()=>{
    try{const v=localStorage.getItem("impro_desc_botonera");return v==="1";}
    catch(e){return false;}
  });
  const setAxuda=v=>{
    const n=typeof v==="function"?v(axuda):v;
    setAxudaEstado(n);
    try{localStorage.setItem("impro_desc_botonera",n?"1":"0");}catch(e){/* modo privado */}
  };

  const cols=w<340?2:w<560?3:w<900?4:5;
  const ordenadas=aplicarOrde(visibles,orde);
  const filas=Math.ceil(ordenadas.length/cols);
  const oco=cols*filas-ordenadas.length;   // ocos na última fila

  // A reixa enche a pantalla: calcúlase o alto dispoñible e repártese
  // entre as filas, en vez de fixar un alto e deixar media pantalla
  // baleira nun iPad. O icono escala con el, así que en tablet pasa de
  // 52 a uns 84 px sen tocar nada.
  const GAP=esMovil?9:12;
  const DIRECTO=onDirecto?(esMovil?60:68):0;   // botón «En directo»
  const RESERVA=(esMovil?150:178)+(DIRECTO?DIRECTO+GAP:0)+(esMovil&&!logueado?38:0);   // 38: o aviso «sen conta»          // cabeceira + título + marxes
  const libre=Math.max(200,(h||800)-RESERVA-GAP*(filas-1));
  const altoT=Math.max(axuda?(esMovil?134:140):(esMovil?72:100),Math.min(300,libre/filas));
  // Coas descricións acesas o icono cede sitio ao texto. Sen elas
  // recupera todo o protagonismo.
  const szIcona=Math.max(28,Math.min(84,Math.round(altoT*(axuda?0.28:0.42))));

  // A descrición sae das tarxetas: engade texto que só se le a primeira
  // vez e rouba o sitio ao icono, que é o que se recoñece de lonxe.
  // Queda detrás do botón de axuda, e completa no Manual.

  return(
    <div style={{animation:"slideUp 0.3s ease"}}>
      <div style={{display:"flex",alignItems:"flex-start",gap:"0.6rem",marginBottom:esMovil?"1.1rem":"1.5rem"}}>
        <div style={{flex:1,minWidth:0}}>
          <h1 style={{...S.h1,margin:0}}>{t(lang,"inicio.queQueresFacer")}</h1>
          {!logueado&&<p style={{...S.caption,margin:"0.35rem 0 0"}}>{t(lang,"inicio.senConta")}</p>}
        </div>
        <button onClick={()=>setAxuda(v=>!v)}
          aria-pressed={axuda} aria-label={axuda?"Agochar as descricións":"Que fai cada área"}
          title={axuda?"Agochar as descricións":"Que fai cada área"}
          style={{
            width:38,height:38,borderRadius:11,flexShrink:0,
            background:axuda?T.accent+"1A":T.bg2,
            borderStyle:"solid",borderWidth:1,
            borderColor:axuda?T.accent:T.border,
            color:axuda?T.accent:T.text3,
            cursor:"pointer",fontFamily:"inherit",fontWeight:800,fontSize:"0.95rem",
            display:"flex",alignItems:"center",justifyContent:"center",
            transition:"background 0.15s, border-color 0.15s, color 0.15s",
          }}>?</button>
      </div>

      {onDirecto&&<button onClick={onDirecto} style={{
        width:"100%",height:DIRECTO,marginBottom:GAP,background:T.accent,color:T.bg,border:"none",
        borderRadius:15,padding:"0 1rem",cursor:"pointer",fontFamily:"inherit",textAlign:"left",
        display:"flex",alignItems:"center",gap:"0.8rem",
      }}>
        <Icona nome="endirecto" size={30} cor={T.bg}/>
        <span style={{minWidth:0}}>
          <span style={{display:"block",fontWeight:800,fontSize:"1rem",lineHeight:1.25}}>{t(lang,"inicio.directo")}</span>
          <span style={{display:"block",fontSize:"0.78rem",lineHeight:1.3,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t(lang,"inicio.directoDesc")}</span>
        </span>
      </button>}

      <div style={{display:"grid",gridTemplateColumns:`repeat(${cols},minmax(0,1fr))`,gap:GAP}}>
        {ordenadas.map((a,idx)=>{
          const bloqueada=a.conta&&!logueado;
          const cor=corDe(a);
          return(
            <button key={a.id} title={a.ligazon?t(lang,"inicio.outraXanela"):undefined}
              onClick={()=>a.ligazon?window.open(a.ligazon,"_blank","noopener"):onIr(a.id)}
              style={{
                background:hover===a.id?cor+"14":T.bg2,
                height:altoT,
                // As once áreas non enchen a última fila (con 4 columnas
                // quedan 4+4+3). En vez de deixar o oco á dereita,
                // céntranse: unha fila descentrada lese como un erro.
                gridColumn:(oco&&idx===ordenadas.length-(ordenadas.length%cols||cols))
                  ?`${Math.floor(oco/2)+1} / span 1`:undefined,
                // ⚠️ Só propiedades longas, nunca a abreviatura `border`:
                // mesturalas rompe ao cambiar de tema, porque React só
                // reescribe o que mudou e `border` reinicia os catro lados
                // levando por diante a cor da área (B24).
                borderStyle:"solid",
                borderWidth:1,
                borderColor:hover===a.id?cor:T.border,
                borderRadius:16,
                padding:esMovil?"0.6rem 0.4rem":"0.9rem 0.6rem",
                cursor:"pointer",
                textAlign:"center",
                fontFamily:"inherit",
                display:"flex",
                flexDirection:"column",
                alignItems:"center",
                justifyContent:"center",
                gap:0,
                position:"relative",
                transform:hover===a.id?"translateY(-2px)":"none",
                transition:"transform 0.15s, border-color 0.15s, background 0.15s",
              }}
              onMouseEnter={()=>setHover(a.id)}
              onMouseLeave={()=>setHover(null)}
            >
              {/* Un cadeado e non a palabra: en móbil o texto pisaba o icono. */}
              {bloqueada&&<span title={t(lang,"inicio.conta")} style={{position:"absolute",top:7,right:8,opacity:0.8}}>
                <Icona nome="admin" size={12} cor={T.text3} estilo="estilo2"/></span>}

              {a.ligazon&&<span aria-hidden="true" style={{position:"absolute",top:5,right:9,
                color:T.text3,fontSize:"0.8rem",fontWeight:700}}>↗</span>}

              {/* O icono é o protagonista: é o que se recoñece de lonxe e
                  sen ler. A 52 px aproveita a grella de 24 moito mellor
                  que os 25 de antes. */}
              <Icona nome={a.icona} size={szIcona} cor={cor}/>

              <span style={{
                ...TYPE.h3,color:T.text,fontWeight:800,
                fontSize:altoT>180?(axuda?"0.98rem":"1.05rem"):altoT>130?"0.95rem":"0.82rem",
                letterSpacing:"-0.02em",lineHeight:1.2,
                marginTop:altoT>180?(axuda?"0.7rem":"1rem"):altoT<96?"0.4rem":"0.7rem",
              }}>
                {TAB_LABELS[lang]?.[a.id]||a.id}
              </span>

              {/* O subliñado só cando hai descrición: aí separa o nome
                  do texto e gaña algo. Sen descrición é unha raia que
                  ocupa sitio e non separa nada, así que a cor xa a leva
                  o propio icono. */}
              {axuda&&<span style={{
                width:24,height:3,borderRadius:2,background:cor,
                marginTop:esMovil?"0.4rem":"0.5rem",flexShrink:0,
              }}/>}

              {axuda&&<span style={{
                color:T.text3,fontSize:esMovil?"0.68rem":"0.74rem",lineHeight:1.35,
                marginTop:"0.5rem",display:"-webkit-box",
                // Recórtase a 3 liñas: a altura da tarxeta é fixa e unha
                // descrición longa desbordaría por abaixo.
                WebkitLineClamp:altoT>200?4:altoT<150?2:3,
                WebkitBoxOrient:"vertical",overflow:"hidden",
                maxWidth:"22ch",
              }}>{(DESCS[lang]||DESCS.gl)[a.id]||""}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
