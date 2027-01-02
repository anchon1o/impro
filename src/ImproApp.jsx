// ============================================================
// ImproApp.jsx
// Punto de entrada: navegación principal, autenticación e migración.
// A maioría dos módulos viven agora en ficheiros propios (T04).
// ============================================================

import { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import {
  ThemeCtx, LangCtx, AuthCtx, useAuth, useLang, useTheme, useThemeProvider,
  EstimulosProvider, useEstimulos, TAB_LABELS, LANGS, ls, mkS, TimerBar, useAudio,
  FONT_UI, FONT_MONO, TYPE, useViewport, idiomaGardado, t, activarIdioma,
} from './core.jsx';
import { Icona, useEstiloIconos } from './iconos.jsx';
import {
  getSession, onAuthChange, getPerfil, signOut, avisoDaUrl, limparUrl, contaDeImproApp,
} from './auth.js';
import { saveDinamica, saveGrupo, saveSesion, novoIdGrupo } from './db.js';
import { invalidarCache } from './estimulos.js';
import { supabaseConfigured } from './supabase.js';
import { Bandeira } from './bandeiras.jsx';

import { contarPendentes } from './pendentes.js';
import { LoginModal } from './auth/LoginModal.jsx';
import { voltaDeCagando, rematarCagando } from './cagando.js';
import { NovoContrasinal } from './auth/NovoContrasinal.jsx';
import { LoginGate } from './auth/LoginGate.jsx';
import { recollerLigazonSon } from './pontes.js';
import { Inicio } from './Inicio.jsx';
import { BotonReporte } from './tabs/BotonReporte.jsx';
import { LimiteErro } from './LimiteErro.jsx';
import { rutaDirecto } from './directo.js';
import { crearEmisor, esVentaProxeccion, escoitarProxeccion, abrirVentaProxeccion, proxeccionDisponible } from './proxeccionCanle.js';

// ⚠️ Carga baixo demanda. Estas tres pestanas son as máis pesadas do
// proxecto e as que menos xente abre: Sonido arrastra o motor de audio
// enteiro, Admin son 9 seccións e Manual 13. Cargalas de saída facía
// que as pagase todo o mundo, incluído quen só entra a Xerar estímulos.
//
// `React.lazy` precisa export por defecto; estes ficheiros exportan por
// nome, así que se adapta aquí en vez de tocar catro ficheiros.
const TabSonido = lazy(() => import('./sonido/TabSonido.jsx').then(m => ({ default: m.TabSonido })));
const TabAdmin  = lazy(() => import('./tabs/TabAdmin.jsx').then(m => ({ default: m.TabAdmin })));
const TabManual = lazy(() => import('./tabs/TabManual.jsx').then(m => ({ default: m.TabManual })));
const TabEstatisticas = lazy(() => import('./tabs/TabEstatisticas.jsx').then(m => ({ default: m.TabEstatisticas })));
// ⚠️ As dúas pantallas de directo tamén baixo demanda. Estaban no anaco
// de arranque —24 kB `ModoShow`— e só se abren cando hai función: quen
// entra a mirar unha dinámica no autobús descargábaas igual.
const ModoShow = lazy(() => import('./ModoShow.jsx').then(m => ({ default: m.ModoShow })));
const PantallaDirecto = lazy(() => import('./PantallaDirecto.jsx').then(m => ({ default: m.PantallaDirecto })));
const PantallaPublica = lazy(() => import('./PantallaPublica.jsx').then(m => ({ default: m.PantallaPublica })));
// ⚠️ Plano tamén baixo demanda, e por unha razón máis forte cás outras:
// vai ser o anaco máis grande do proxecto. O arranque son 673 kB e T10
// xa quere baixalo; isto non pode subilo.
const TabPlano  = lazy(() => import('./tabs/TabPlano.jsx').then(m => ({ default: m.TabPlano })));
// ⚠️ Estes oito ían con import estático: 140 kB entre todos, cargados
// sempre, aínda que a maioría dunha sesión só visite dous ou tres.
// `Inicio` segue eager porque é a pantalla de arranque; todo o que se
// alcanza premendo unha área xa é lazy() nesta app —é o mesmo criterio
// que xa levaban Admin, Plano, Son, Manual e Estatísticas—.
const TabGenerar  = lazy(() => import('./tabs/TabGenerar.jsx').then(m => ({ default: m.TabGenerar })));
const TabSesiones = lazy(() => import('./tabs/TabSesiones.jsx').then(m => ({ default: m.TabSesiones })));
const TabGuia     = lazy(() => import('./tabs/TabGuia.jsx').then(m => ({ default: m.TabGuia })));
const TabGrupos   = lazy(() => import('./tabs/TabGrupos.jsx').then(m => ({ default: m.TabGrupos })));
const TabQR       = lazy(() => import('./tabs/TabQR.jsx').then(m => ({ default: m.TabQR })));
const TabAjustes  = lazy(() => import('./tabs/TabAjustes.jsx').then(m => ({ default: m.TabAjustes })));
const TabUniverso = lazy(() => import('./tabs/TabUniverso.jsx').then(m => ({ default: m.TabUniverso })));
const TabAxenda   = lazy(() => import('./tabs/TabAxenda.jsx').then(m => ({ default: m.TabAxenda })));

// Mentres chega o anaco. Non é un spinner animado a propósito: aparece
// e desaparece nun intre, e un spinner que parpadea molesta máis que
// unha liña de texto.
function Cargando({ T, lang }) {
  return (
    <p style={{ color: T.text4, fontSize: '0.85rem', padding: '2rem 0', textAlign: 'center' }}>
      {t(lang,"comun.cargando")}
    </p>
  );
}

// ⚠️ R10a · «reto» xa non está aquí. Reto é un modo dentro de Xerar, non
// unha pestana: telo nos dous sitios volvía deixar dúas portas ao mesmo
// (B16). Se algún día volve, ten que entrar tamén en UI_STRINGS.
export const TABS=[
  {id:"generar",label:"Generar",icona:"generar"},
  {id:"sesiones",label:"Sesiones",icona:"sesiones"},
  {id:"guia",label:"Guía",icona:"guia"},
  {id:"plano",label:"Plano",icona:"plano"},
  {id:"sonido",label:"Sonido",icona:"sonido"},
  {id:"grupos",label:"Grupos",icona:"grupos"},
  {id:"qr",label:"QR",icona:"qr"},
  {id:"admin",label:"Admin",icona:"admin"},
  {id:"ajustes",label:"Ajustes",icona:"ajustes"},
  {id:"manual",label:"Manual",icona:"manual"},
  {id:"universo",label:"Universo",icona:"universo"},
  {id:"axenda",label:"Axenda",icona:"axenda"},
  {id:"estatisticas",label:"Estatísticas",icona:"estatisticas"},
];

function AppInner({perfil,publico}={}){
  // Modo función de Sonido: a mesa pide a pantalla enteira. Avísao por
  // un evento e non por props porque Sonido vai baixo demanda e está
  // tres niveis por debaixo; menos cableado que un contexto novo para
  // un só booleano.
  const [pantallaChea,setPantallaChea]=useState(false);
  useEffect(()=>{
    const f=e=>setPantallaChea(!!(e&&e.detail));
    window.addEventListener("impro:pantallaChea",f);
    // Se se sae da pestana sen apagalo, a cabeceira volve igual.
    return()=>{window.removeEventListener("impro:pantallaChea",f);};
  },[]);
  const {dark,toggle,T}=useTheme();
  const {logueado,pedirLogin,esAdmin,migrando}=useAuth();
  // ⚠️ Só para quen administra, e sen bloquear nada. Se falla, queda a
  // cero e a cabeceira segue igual: isto é un aviso, non unha función.
  const [pendentes,setPendentes]=useState(0);
  useEffect(()=>{
    if(!esAdmin){setPendentes(0);return undefined;}
    let vivo=true;
    const mirar=()=>contarPendentes().then(r=>{ if(vivo) setPendentes(r.total); });
    mirar();
    const id=setInterval(mirar,120000);
    return ()=>{ vivo=false; clearInterval(id); };
  },[esAdmin]);
  const {esMovil,esTablet,esPC}=useViewport();
  const [tab,setTab]=useState("inicio");
  const [animating,setAnimating]=useState(false);
  const [pubStimulus,setPubStimulus]=useState(null);
  const [pubOpen,setPubOpen]=useState(false);
  const [menuAberto,setMenuAberto]=useState(false);
  const [langAberto,setLangAberto]=useState(false);
  // IM-M03: o temporizador xa non está sempre montado. Só cando se pide.
  const [timerAberto,setTimerAberto]=useState(false);
  const [pubTimerDisplay,setPubTimerDisplay]=useState(0);
  const [pubTimerRunning,setPubTimerRunning]=useState(false);
  const [pubRundown,setPubRundown]=useState([]);
  // Pantalla Pública en ventá aparte: emítese o mesmo estado que recibe
  // a proxección de enriba, para que a segunda ventá o pinte igual.
  const estadoPubRef=useRef({});
  estadoPubRef.current={stimulus:pubStimulus,timerDisplay:pubTimerDisplay,timerRunning:pubTimerRunning,rundown:pubRundown};
  const emisorRef=useRef(null);
  useEffect(()=>{emisorRef.current=crearEmisor(()=>estadoPubRef.current);return()=>emisorRef.current?.pechar();},[]);
  useEffect(()=>{emisorRef.current?.emitir(estadoPubRef.current);},[pubStimulus,pubTimerDisplay,pubTimerRunning,pubRundown]);
  const abrirVentaAparte=()=>{abrirVentaProxeccion();setPubOpen(false);};
  const [modoShow,setModoShow]=useState(false);
  // Unha escaleta pide ir ao directo desde tres niveis por debaixo: por
  // evento, como a pantalla chea de Sonido.
  const [showNovo,setShowNovo]=useState(null);
  useEffect(()=>{
    const f=e=>{const d=e.detail||{};setPubRundown(d.rundown||[]);setShowNovo({nome:d.nome||""});setModoShow(true);};
    window.addEventListener("impro:directo",f);
    return()=>window.removeEventListener("impro:directo",f);
  },[]);
  const {lang,setLang}=useLang();
  const [grupoActivo,setGrupoActivo]=useState(()=>ls.get("impro_grupo_activo",null));
  const setGrupo=g=>{setGrupoActivo(g);ls.set("impro_grupo_activo",g);};
  const timerLaunchRef=useRef(null);
  // Sesións chama a isto. Como o temporizador pode estar pechado, ábreo
  // primeiro e lanza no seguinte tick, cando launchRef xa está asignado.
  const launchTimer=useCallback((mins)=>{
    setTimerAberto(true);
    if(timerLaunchRef.current)timerLaunchRef.current(mins*60);
    else setTimeout(()=>{if(timerLaunchRef.current)timerLaunchRef.current(mins*60);},0);
  },[]);
  const audio=useAudio();
  useEffect(()=>{const params=new URLSearchParams(window.location.search);if(params.get("sala"))setTab("qr");},[]);
  // Vense de Son do xou coa ligazón para que os sons salten sós.
  const [sonNovo,setSonNovo]=useState(false);
  useEffect(()=>{
    if(!recollerLigazonSon())return undefined;
    setSonNovo(true);const r=setTimeout(()=>setSonNovo(false),9000);return()=>clearTimeout(r);
  },[]);
  // Ir a outra área desde dentro dunha (Grupos → Axenda, p. ex.).
  const tabRef=useRef(null);
  useEffect(()=>{const f=e=>tabRef.current?.(e.detail?.tab);window.addEventListener('impro:ir',f);return()=>window.removeEventListener('impro:ir',f);},[]);
  const changeTab=newTab=>{if(newTab===tab||animating)return;setAnimating(true);setTab(newTab);setTimeout(()=>setAnimating(false),280);};
  tabRef.current=x=>{if(x){setTab(x);window.scrollTo?.(0,0);}};
  return(<div style={{minHeight:"100vh",background:T.bg,color:T.text,fontFamily:FONT_UI,transition:"background 0.3s,color 0.3s"}}>
    {sonNovo&&<button role="status" onClick={()=>setSonNovo(false)} style={{position:"fixed",left:12,right:12,bottom:"calc(14px + env(safe-area-inset-bottom))",zIndex:950,background:T.ok,color:"#000",border:"none",borderRadius:12,padding:"0.7rem 1rem",fontFamily:"inherit",fontWeight:700,fontSize:"0.9rem",minHeight:48}}>{t(lang,"show.sonEnlazado")}</button>}
    <style>{`
      @keyframes fadeIn{from{opacity:0}to{opacity:1}}
      @keyframes slideUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
      @keyframes spotlightIn{from{transform:scale(0.7);opacity:0}to{transform:scale(1);opacity:1}}
      @keyframes pubIn{from{transform:scale(0.85) translateY(20px);opacity:0}to{transform:scale(1) translateY(0);opacity:1}}
      @keyframes urgentPulse{from{opacity:1}to{opacity:0.4}}
      .tab-content{animation:slideUp 0.28s ease}
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;600;700&display=swap');
      *{box-sizing:border-box;outline:none;-webkit-tap-highlight-color:transparent}
      html,body{margin:0;padding:0;border:none;outline:none;background:#0d0d0d;
        font-family:${FONT_UI};-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;
        text-rendering:optimizeLegibility;font-size:16px}
      #root{margin:0;padding:0;border:none;outline:none;font-family:${FONT_UI}}
      input,textarea,select,button{font-family:${FONT_UI}}
      h1,h2,h3,h4{font-family:${FONT_UI};letter-spacing:-0.02em}
      /* Evita o zoom automático de iOS ao enfocar campos */
      @media (max-width:820px){input,textarea,select{font-size:16px}}
      ::-webkit-scrollbar{width:5px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:#2a2a2a;border-radius:3px}
      button{outline:none}
      button:hover{opacity:0.84}
      button:focus-visible{outline:2px solid ${T.accent};outline-offset:2px}
      input:focus,textarea:focus,select:focus{outline:none;box-shadow:none}
      input[type=range]{height:4px;outline:none;border:none;background:transparent}
      textarea{resize:vertical;border:none}
      select{appearance:none;-webkit-appearance:none;border:none;outline:none}
      nav::-webkit-scrollbar{display:none}
      details summary{cursor:pointer;list-style:none}
      details summary::-webkit-details-marker{display:none}
      @media (prefers-color-scheme:dark){html,body{background:#0d0d0d}}
    `}</style>
    {/* ⚠️ Suspense propio: estas dúas van FÓRA do que envolve as
        pestanas, e sen el a app quedaría en branco mentres baixa o
        anaco. O `fallback` é a mesma pantalla de carga de sempre. */}
    {modoShow&&<Suspense fallback={<Cargando T={T} lang={lang}/>}><ModoShow audio={audio} onClose={()=>{setModoShow(false);setShowNovo(null);setPubTimerRunning(false);}} onTimer={(d,r)=>{setPubTimerDisplay(d);setPubTimerRunning(r);}} nome={showNovo?.nome} novo={!!showNovo} onStimulus={s=>setPubStimulus(s)} rundown={pubRundown} setRundown={setPubRundown}/></Suspense>}
    {pubOpen&&<Suspense fallback={<Cargando T={T} lang={lang}/>}><PantallaPublica stimulus={pubStimulus} timerDisplay={pubTimerDisplay} timerRunning={pubTimerRunning} rundown={pubRundown} onClose={()=>setPubOpen(false)} onVentaAparte={proxeccionDisponible()?abrirVentaAparte:null}/></Suspense>}
    {!pantallaChea&&<header style={{borderBottom:`1px solid ${T.navBorder}`,padding:"0.8rem 1rem 0",background:T.nav,position:"sticky",top:0,zIndex:100,transition:"background 0.3s,border-color 0.3s"}}>
      <div style={{maxWidth:960,margin:"0 auto"}}>
        {/* IM-B02 / IM-M01. A fila anterior era un flex space-between sen
            flexWrap nin minWidth:0, con logo + selector de idioma (3 botóns)
            + tema + 🎬 + 📺 + Entrar. Nun móbil de 360px o contido mínimo
            medía uns 440px e desbordaba a páxina enteira.
            Agora en móbil só quedan á vista as accións primarias e o resto
            móvese a un menú. Non se oculta o overflow: elimínase a causa. */}
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"0.55rem",gap:"0.5rem",minWidth:0}}>
          <button onClick={()=>{setMenuAberto(false);changeTab("inicio");}} title="Inicio" style={{display:"flex",alignItems:"center",gap:"0.45rem",minWidth:0,overflow:"hidden",background:"none",border:"none",padding:0,cursor:"pointer",color:"inherit",fontFamily:"inherit"}}>
            <span style={{fontWeight:800,fontSize:esMovil?"0.98rem":"1.08rem",letterSpacing:"-0.03em",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>impro<span style={{color:T.accent}}>App</span></span>
            {/* ⚠️ O grupo activo era invisible: só se sabía entrando en
                Grupos. Se non se ve, ninguén sabe por que a lista de
                escaletas aparece filtrada. */}
            {grupoActivo&&<button onClick={()=>changeTab("grupos")}
              title={t(lang,"comun.grupoActivo",{nome:grupoActivo.nombre})}
              style={{background:(grupoActivo.color||T.accent)+"1A",borderStyle:"solid",borderWidth:1,
                borderColor:(grupoActivo.color||T.accent)+"66",borderRadius:20,padding:"0.15rem 0.6rem",
                color:grupoActivo.color||T.accent,fontSize:"0.7rem",fontWeight:700,cursor:"pointer",
                fontFamily:"inherit",maxWidth:140,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
              {grupoActivo.nombre}
            </button>}
            {!esMovil&&<span style={{background:T.accent+"22",color:T.accent,borderRadius:4,padding:"0.06rem 0.38rem",fontSize:"0.62rem",fontWeight:700,flexShrink:0}}>v10</span>}
          </button>
          <div style={{display:"flex",gap:"0.4rem",alignItems:"center",flexShrink:0}}>
            {!esMovil&&<div style={{position:"relative"}}>
              <button onClick={()=>setLangAberto(v=>!v)} title={t(lang,"comun.idioma")} style={{background:"none",border:"none",borderRadius:8,padding:"0.3rem 0.45rem",cursor:"pointer",fontSize:"0.78rem",color:T.text3,fontFamily:"inherit",display:"flex",alignItems:"center",gap:"0.25rem"}}>
                <Bandeira id={lang} size={20}/>
              </button>
              {langAberto&&<>
                <div onClick={()=>setLangAberto(false)} style={{position:"fixed",inset:0,zIndex:150}}/>
                <div style={{position:"absolute",right:0,top:"calc(100% + 6px)",zIndex:151,background:T.bg2,border:`1px solid ${T.border}`,borderRadius:10,padding:"0.3rem",minWidth:170,boxShadow:"0 8px 24px rgba(0,0,0,0.35)"}}>
                  {LANGS.map(L=><button key={L.id} onClick={()=>{setLang(L.id);setLangAberto(false);}} style={{display:"flex",alignItems:"center",gap:"0.5rem",width:"100%",background:lang===L.id?T.accent+"22":"none",border:"none",borderRadius:7,padding:"0.45rem 0.55rem",cursor:"pointer",color:lang===L.id?T.accent:T.text2,fontSize:"0.8rem",fontFamily:"inherit",textAlign:"left"}}>
                    <Bandeira id={L.id} size={20}/>
                    <span style={{flex:1}}>{L.nativo}</span>
                    {!L.uiCompleta&&<span style={{fontSize:"0.6rem",color:T.text4,whiteSpace:"nowrap"}}>só contido</span>}
                  </button>)}
                </div>
              </>}
            </div>}
            {/* Secundarios: icona soa, sen recadro. Antes tiñan o mesmo peso
                visual có botón de Modo Show, que si é a acción principal. */}
            {!esMovil&&<button onClick={toggle} title={dark?"Tema claro":"Tema escuro"} style={{background:"none",border:"none",borderRadius:8,padding:"0.3rem 0.35rem",cursor:"pointer",fontSize:"0.9rem",opacity:0.65,transition:"opacity 0.2s",fontFamily:"inherit"}} onMouseEnter={e=>e.currentTarget.style.opacity=1} onMouseLeave={e=>e.currentTarget.style.opacity=0.65}><Icona nome="tema" size={18}/></button>}
            {!esMovil&&<button onClick={()=>setTimerAberto(v=>!v)} title={t(lang,"comun.temporizador")} style={{background:"none",border:"none",borderRadius:8,padding:"0.3rem 0.35rem",cursor:"pointer",fontSize:"0.9rem",opacity:timerAberto?1:0.65,filter:timerAberto?"none":"grayscale(0.4)",transition:"opacity 0.2s"}} onMouseEnter={e=>e.currentTarget.style.opacity=1} onMouseLeave={e=>e.currentTarget.style.opacity=timerAberto?1:0.65}><Icona nome="temporizador" size={18}/></button>}
            {/* V05 · As dúas levaban só a icona, e `title` non existe nun
                móbil nin nunha tableta táctil: eran dous debuxos sen nome.
                A etiqueta só aparece en escritorio (esPC, non !esMovil): en
                tableta a fila medía máis do ancho dispoñible, que é a causa
                exacta de B22. */}
            {!esMovil&&<button onClick={()=>setPubOpen(p=>!p)} title={t(lang,"proxeccion.titulo")} style={{background:"none",border:"none",borderRadius:8,padding:"0.3rem 0.45rem",cursor:"pointer",fontSize:"0.9rem",opacity:pubOpen?1:0.65,filter:pubOpen?"none":"grayscale(0.4)",transition:"opacity 0.2s",display:"flex",alignItems:"center",gap:"0.3rem",color:T.text2,fontFamily:"inherit"}} onMouseEnter={e=>e.currentTarget.style.opacity=1} onMouseLeave={e=>e.currentTarget.style.opacity=pubOpen?1:0.65}>
              <Icona nome="proxeccion" size={18}/>{esPC&&<span style={{fontSize:"0.72rem",fontWeight:600,whiteSpace:"nowrap"}}>{t(lang,"proxeccion.titulo")}</span>}
            </button>}
            {/* No inicio xa está o botón grande: aquí só nas demais pantallas. */}
            {tab!=="inicio"&&<button onClick={()=>setModoShow(true)} title={t(lang,"show.enDirecto")} style={{background:T.info,border:"none",borderRadius:8,padding:"0.35rem 0.7rem",cursor:"pointer",fontSize:"0.75rem",color:"#000",fontWeight:700,fontFamily:"inherit",flexShrink:0,display:"flex",alignItems:"center",gap:"0.3rem"}}>
              <Icona nome="endirecto" size={18}/>{esPC&&<span style={{whiteSpace:"nowrap"}}>{t(lang,"show.enDirecto")}</span>}
            </button>}
            {/* V01 · Admin sae da botonera e sobe aquí. Só para admins. */}
            {!esMovil&&esAdmin&&<button onClick={()=>{setMenuAberto(false);changeTab("admin");}} title="Admin" style={{background:tab==="admin"?T.danger+"22":"none",border:`1px solid ${tab==="admin"?T.danger:"transparent"}`,borderRadius:8,padding:"0.3rem 0.45rem",cursor:"pointer",fontSize:"0.9rem",opacity:tab==="admin"?1:0.65,transition:"opacity 0.2s",flexShrink:0,fontFamily:"inherit",position:"relative"}} onMouseEnter={e=>e.currentTarget.style.opacity=1} onMouseLeave={e=>e.currentTarget.style.opacity=tab==="admin"?1:0.65}><Icona nome="admin" size={18}/>
              {/* ⚠️ O número e non un punto: «hai algo» e «hai 14
                  cousas» piden urxencias distintas. E sen texto ao lado,
                  que na cabeceira non hai sitio. */}
              {pendentes>0&&<span style={{position:"absolute",top:-3,right:-3,background:T.danger,color:T.bg,borderRadius:9,minWidth:15,padding:"0 3px",fontSize:"0.6rem",fontWeight:900,lineHeight:"15px"}}>{pendentes>99?"99+":pendentes}</span>}
            </button>}
            {/* ⚠️ O idioma sobe á cabeceira en MÓBIL. Estaba só dentro
                do menú de «…», así que cambiar de idioma eran tres
                toques: abrir o menú, despregar e escoller. É das cousas
                que máis se tocan nunha app en seis idiomas. */}
            {esMovil&&<button onClick={()=>{setMenuAberto(false);setLangAberto(v=>!v);}} title={t(lang,"comun.idioma")}
              style={{background:langAberto?T.accent+"22":T.bg3,borderStyle:"solid",borderWidth:1,
                borderColor:langAberto?T.accent:T.border,borderRadius:8,padding:"0.3rem 0.45rem",
                cursor:"pointer",color:langAberto?T.accent:T.text2,fontFamily:"inherit",
                display:"flex",alignItems:"center",gap:"0.25rem",minHeight:34,flexShrink:0}}>
              <Icona nome="idioma" size={18}/>
            </button>}
            {esMovil&&<button onClick={()=>{setLangAberto(false);setMenuAberto(v=>!v);}} title={t(lang,"comun.mais")} style={{background:menuAberto?T.accent+"22":T.bg3,border:`1px solid ${menuAberto?T.accent:T.border}`,borderRadius:8,padding:"0.35rem 0.6rem",cursor:"pointer",fontSize:"0.85rem",color:menuAberto?T.accent:T.text3,flexShrink:0,lineHeight:1}}>⋯</button>}
            {logueado?<button onClick={()=>{if(confirm(t(lang,"comun.pecharSesion")))signOut();}} title={perfil?.email} style={{background:T.bg3,border:`1px solid ${T.border}`,borderRadius:8,padding:"0.35rem 0.6rem",cursor:"pointer",fontSize:"0.75rem",color:T.text3,flexShrink:0}}><Icona nome="salir" size={16}/></button>:<button onClick={pedirLogin} style={{background:T.accent,border:"none",borderRadius:8,padding:"0.35rem 0.7rem",cursor:"pointer",fontSize:"0.75rem",color:"#fff",fontWeight:700,fontFamily:"inherit",flexShrink:0,whiteSpace:"nowrap"}}>{t(lang,"auth.entrar")}</button>}
          </div>
        </div>

        {/* ⚠️ O selector de idioma en móbil sae AQUÍ, colgando da
            cabeceira, e non dentro do menú de «…»: é o mesmo panel para
            os dous botóns, así que non hai dúas listas que manter. */}
        {esMovil&&langAberto&&<div style={{marginTop:"0.5rem"}}>
          <div style={{background:T.bg3,border:`1px solid ${T.border}`,borderRadius:10,padding:"0.4rem",
            display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:"0.3rem"}}>
            {LANGS.map(L=><button key={L.id} onClick={()=>{setLang(L.id);setLangAberto(false);}}
              style={{display:"flex",alignItems:"center",gap:"0.35rem",
                background:lang===L.id?T.accent+"22":T.bg2,borderStyle:"solid",borderWidth:1,
                borderColor:lang===L.id?T.accent:T.border,borderRadius:7,padding:"0.4rem 0.45rem",
                cursor:"pointer",color:lang===L.id?T.accent:T.text2,fontSize:"0.75rem",
                fontFamily:"inherit",textAlign:"left",minHeight:38}}>
              <Bandeira id={L.id} size={16}/>
              <span style={{flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{L.nativo}</span>
            </button>)}
          </div>
        </div>}

        {/* Menú de desbordamento: só móbil. Recolle o que se retirou da fila. */}
        {esMovil&&menuAberto&&<div style={{paddingBottom:"0.6rem",animation:"slideUp 0.2s ease"}}>
          {/* ⚠️ Compactado. Tres botóns de 56 px de alto cun icono pequeno
              no medio deixaban máis oco baleiro que contido, e o menú
              ocupaba media pantalla para tres interruptores. Agora van
              en fila, coa icona e a etiqueta ao carón. */}
          <div style={{background:T.bg3,border:`1px solid ${T.border}`,borderRadius:10,padding:"0.4rem"}}>
            {/* V03 · Antes era `auth-fit` con minmax(100px): nun móbil de 360
                non chegaban os 100 px por columna e caía a dúas, coas
                etiquetas partidas en dúas liñas. Agora son tres columnas
                fixas con icona arriba e etiqueta pequena debaixo, que é o
                único que cabe ben nun ancho de teléfono. */}
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:"0.4rem"}}>
              {[
                {k:"tema",  icona:"tema",         etiqueta:t(lang,dark?"comun.temaClaro":"comun.temaEscuro"), activo:false,       onClick:toggle},
                {k:"timer", icona:"temporizador", etiqueta:t(lang,"comun.temporizador"), activo:timerAberto, onClick:()=>{setTimerAberto(v=>!v);setMenuAberto(false);}},
                {k:"pub",   icona:"proxeccion",   etiqueta:t(lang,"proxeccion.titulo"), activo:pubOpen,     onClick:()=>{setPubOpen(p=>!p);setMenuAberto(false);}},
              ].map(b=>(
                <button key={b.k} onClick={b.onClick} style={{background:b.activo?T.accent+"22":T.bg2,borderStyle:"solid",borderWidth:1,borderColor:b.activo?T.accent:T.border,borderRadius:8,padding:"0.35rem 0.4rem",cursor:"pointer",color:b.activo?T.accent:T.text2,fontFamily:"inherit",minHeight:38,display:"flex",alignItems:"center",justifyContent:"center",gap:"0.35rem"}}>
                  <Icona nome={b.icona} size={17}/>
                  <span style={{fontSize:"0.7rem",lineHeight:1.15,textAlign:"center",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",maxWidth:"100%"}}>{b.etiqueta}</span>
                </button>
              ))}
            </div>
            {/* V01 · Admin en móbil. Vai fóra da reixa a propósito: os tres de
                arriba son interruptores e este leva a outra pantalla. */}
            {esAdmin&&<button onClick={()=>{setMenuAberto(false);changeTab("admin");}} style={{display:"flex",alignItems:"center",gap:"0.5rem",width:"100%",marginTop:"0.35rem",background:T.bg2,border:`1px solid ${T.border}`,borderRadius:8,padding:"0.55rem",cursor:"pointer",color:T.text2,fontSize:"0.78rem",fontFamily:"inherit",minHeight:38}}>
              <Icona nome="admin" size={19}/>
              <span style={{flex:1,textAlign:"left"}}>{t(lang,"admin")}</span>
              {/* En móbil hai sitio para o texto, así que dise enteiro:
                  o número solo, aquí, non se sabe de que é. */}
              {pendentes>0&&<span style={{background:T.danger,color:T.bg,borderRadius:9,padding:"0 7px",fontSize:"0.68rem",fontWeight:900,lineHeight:"18px"}}>
                {t(lang,"admin.pendentes",{n:pendentes})}
              </span>}
              <span style={{color:T.text4,fontSize:"0.8rem"}}>›</span>
            </button>}
          </div>
        </div>}

        {tab!=="inicio"&&<nav style={{display:"flex",gap:0,overflowX:"auto",scrollbarWidth:"none"}}>
          {TABS.filter(t=>t.id!=="admin"||esAdmin).map(t=>(<button key={t.id} onClick={()=>{setMenuAberto(false);changeTab(t.id);}} style={{background:"none",border:"none",cursor:"pointer",color:tab===t.id?T.text:T.text3,padding:esMovil?"0.55rem 0.7rem":"0.45rem 0.8rem",fontSize:esMovil?"0.78rem":"0.82rem",fontWeight:tab===t.id?700:400,borderBottom:tab===t.id?`2px solid ${T.accent}`:"2px solid transparent",transition:"all 0.2s",display:"flex",alignItems:"center",gap:"0.3rem",whiteSpace:"nowrap",flexShrink:0,fontFamily:"inherit"}}>
            <Icona nome={t.icona} size={17}/><span>{TAB_LABELS[lang]?.[t.id]||t.label}</span>
          </button>))}
        </nav>}
      </div>
    </header>}
    {!supabaseConfigured&&<div style={{background:T.danger+"22",borderBottom:`1px solid ${T.danger}55`,padding:"0.55rem 1rem",textAlign:"center"}}>
      <span style={{color:T.danger,fontSize:"0.82rem",fontWeight:700}}>⚠️ Sen conexión a Supabase — faltan as credenciais (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY). Login e datos en tempo real non funcionarán.</span>
    </div>}
    {migrando&&<div style={{background:T.ok+"15",borderBottom:`1px solid ${T.ok}33`,padding:"0.5rem 1rem",textAlign:"center"}}>
      <span style={{color:T.ok,fontSize:"0.82rem"}}>↻ Sincronizando os teus datos coa conta...</span>
    </div>}
    {/* ⚠️ En pantalla chea o escenario non pode topar en 1100 px. */}
    <main style={{maxWidth:pantallaChea?"none":1100,margin:"0 auto",padding:esMovil?`0.9rem 0.75rem ${timerAberto?"6.5rem":"1.5rem"}`:`1.4rem 1.25rem ${timerAberto?"6rem":"2rem"}`}}>
      <div className="tab-content" key={tab}>
        <LimiteErro onde={tab} T={T}>
        <Suspense fallback={<Cargando T={T} lang={lang}/>}>
        {tab==="inicio"&&<Inicio lang={lang} onIr={id=>changeTab(id)} onDirecto={()=>setModoShow(true)}/>}
        {tab==="generar"&&<TabGenerar onStimulus={s=>setPubStimulus(s)}/>}
        {tab==="sesiones"&&<TabSesiones onLaunchTimer={launchTimer} grupoActivo={grupoActivo}/>}
        {tab==="guia"&&<TabGuia/>}
        {tab==="plano"&&<TabPlano/>}
        {tab==="sonido"&&<TabSonido grupoActivo={grupoActivo}/>}
        {tab==="grupos"&&<LoginGate titulo={t(lang,"loginGate.grupos.titulo")} descricion={t(lang,"loginGate.grupos.desc")}><TabGrupos grupoActivo={grupoActivo} setGrupoActivo={setGrupo}/></LoginGate>}
        {tab==="qr"&&<TabQR/>}
        {tab==="admin"&&<TabAdmin/>}
        {tab==="ajustes"&&<TabAjustes/>}
        {tab==="manual"&&<TabManual/>}
        {tab==="universo"&&<TabUniverso/>}
        {tab==="axenda"&&<TabAxenda/>}
        {tab==="estatisticas"&&<TabEstatisticas/>}
        </Suspense>
        </LimiteErro>
      </div>
    </main>
    <BotonReporte onde={tab}/>
    {timerAberto&&<TimerBar audio={audio} launchRef={timerLaunchRef} onClose={()=>setTimerAberto(false)} onTimerChange={(d,r,p)=>{setPubTimerDisplay(d);setPubTimerRunning(r);}} />}
  </div>);
}

function AuthGate(){
  const {T}=useTheme();
  const [session,setSession]=useState(undefined);
  const [perfil,setPerfil]=useState(null);
  const [showLogin,setShowLogin]=useState(false);
  const [migrando,setMigrando]=useState(false);
  const [lang,setLangState]=useState(idiomaGardado);
  // ⚠️ `listo` non é un detalle: as cadeas do idioma escollido cárganse
  // aparte (ver textos.js), e ata que chegan `t()` cae ao galego. Se se
  // pintase antes, alguén en italiano vería medio segundo de galego en
  // cada arranque. Como xa hai pantalla de carga mentres se resolve a
  // sesión, agárdase alí e non se ve nada.
  const [textosListos,setTextosListos]=useState(()=>idiomaGardado()==="gl");
  useEffect(()=>{
    let vivo=true;
    activarIdioma(lang).then(()=>{ if(vivo) setTextosListos(true); });
    return ()=>{ vivo=false; };
  },[lang]);
  // ⚠️ Sen `invalidarCache()`: a caché de estímulos vai POR IDIOMA
  // (trampa 6 do documento), así que volver a un idioma xa visto
  // funciona sen rede. Baleirala forzaría unha descarga cada vez que
  // alguén cambia de idioma, tamén para ir e volver.
  //
  // ⚠️ E o cambio aplícase JA, sen agardar á descarga: as áreas e o
  // menú xa están en memoria, e o resto chega nun intre. Bloquear a
  // pantalla ao cambiar de idioma sería peor cá medio segundo de
  // galego que evita.
  const setLang=l=>{setLangState(l);ls.set("impro_lang",l);activarIdioma(l);};
  // Chegou pola ligazón de recuperación: hai que pedir contrasinal novo.
  const [recuperando,setRecuperando]=useState(false);
  const [avisoUrl,setAvisoUrl]=useState(null);

  useEffect(()=>{
    getSession().then(s=>setSession(s));
    // ⚠️ Cando a ligazón do correo caduca NON hai evento ningún: Supabase
    // só deixa `#error=…` na URL. Sen mirar isto, unha ligazón vella
    // parece que non fai nada, que é exactamente o que se contaba.
    if(voltaDeCagando())rematarCagando().then(ok=>{if(!ok){setAvisoUrl("auth.erroSesion");setShowLogin(true);}});
    const a=avisoDaUrl();
    if(a){setAvisoUrl(a);limparUrl();}
    const unsub=onAuthChange((s,evento)=>{
      setSession(s);
      if(!s)setPerfil(null);
      // ⚠️ AQUÍ ESTABA O FURADO. `PASSWORD_RECOVERY` chega cunha sesión
      // válida, así que sen mirar o evento a app dá por feito que
      // entraches e xa está: quedabas dentro co contrasinal VELLO e
      // ninguén che pedía un novo nunca.
      if(evento==="PASSWORD_RECOVERY"){setRecuperando(true);setShowLogin(false);limparUrl();}
    });
    return unsub;
  },[]);

  useEffect(()=>{
    if(!session?.user?.id){setPerfil(null);return;}
    getPerfil(session.user.id).then(async p=>{
      // Conta doutra app do mesmo proxecto (Xōgun…): fóra, con aviso.
      if(!p&&(await contaDeImproApp(session.user.id))===false){
        await signOut();
        setAvisoUrl("auth.contaDoutraApp");
        setShowLogin(true);
        return;
      }
      setPerfil(p);
      // Migrar datos locais á conta a primeira vez
      if(p&&!ls.get("impro_migrado_"+p.id,false)){
        setMigrando(true);
        await migrarDatosLocais(p.id);
        ls.set("impro_migrado_"+p.id,true);
        setMigrando(false);
      }
    });
  },[session?.user?.id]);

  const loading=session===undefined||!textosListos;

  if(loading)return(<div style={{minHeight:"100vh",background:T.bg,display:"flex",alignItems:"center",justifyContent:"center"}}>
    <div style={{textAlign:"center"}}>
      <div style={{fontWeight:800,fontSize:"1.6rem",letterSpacing:"-0.03em",marginBottom:"0.5rem",color:T.text}}>impro<span style={{color:T.accent}}>App</span></div>
      <p style={{color:T.text4,fontSize:"0.85rem"}}>{t(lang,"comun.cargando")}</p>
    </div>
  </div>);

  const authValue={
    session,perfil,user:session?.user||null,
    logueado:!!session,
    aprobado:perfil?.aprobado||perfil?.rol==="admin",
    esAdmin:perfil?.rol==="admin",
    pedirLogin:()=>setShowLogin(true),
    migrando,
  };

  return(<AuthCtx.Provider value={authValue}>
    {/* ⚠️ O IDIOMA VIVE AQUÍ, POR RIBA DE `EstimulosProvider`.
        Antes o estado estaba dentro de `AppInner` e a este provedor
        pasábaselle `idiomaGardado()`, lido UNHA VEZ. Cambiar de idioma
        actualizaba as etiquetas da interface pero non este `lang`, así
        que os estímulos e as categorías seguían no idioma vello ata
        recargar a páxina. Non era o menú: era que o provedor non se
        enteraba.
        `EstimulosProvider` xa recarga só cando lle cambia `lang`; o que
        faltaba era que lle cambiase. */}
    <LangCtx.Provider value={{lang,setLang}}>
    <EstimulosProvider lang={lang}>
      <AppInner perfil={perfil}/>
      {showLogin&&!recuperando&&<LoginModal aviso={avisoUrl} onClose={()=>setShowLogin(false)}/>}
      {/* ⚠️ Sen `onCancelar`: non se pode saír de aquí sen poñer un
          contrasinal. Se se puidese, quedarías dentro co vello e a
          recuperación seguiría sen servir para nada. */}
      {recuperando&&<NovoContrasinal modal onFeito={()=>setRecuperando(false)}/>}
    </EstimulosProvider>
    </LangCtx.Provider>
  </AuthCtx.Provider>);
}


// Migra datos de localStorage á conta ao entrar por primeira vez
async function migrarDatosLocais(userId){
  try{
    const dins=ls.get("impro_dinamicas_v2",[]).filter(d=>!d.es_base);
    for(const d of dins)await saveDinamica(d);
    // ⚠️ Os grupos vellos tiñan ids de 8 letras e a táboa agora usa
    // uuid: dánselles un novo ao subilos, ou o insert fallaría sempre.
    const esUuid=x=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(x||""));
    const grupos=ls.get("impro_grupos",[]).filter(g=>g&&g.nombre&&!g.rol);
    for(const g of grupos)await saveGrupo(esUuid(g.id)?g:{...g,id:novoIdGrupo()});
    const sesiones=ls.get("impro_sesiones",[]);
    for(const s of sesiones)await saveSesion(s);
  }catch(e){console.warn("Migración parcial:",e);}
}

// Ventá aparte da Proxección (`?proxeccion=1`). Non monta a app enteira:
// nin sesión, nin menú, nin estímulos. Só escoita á ventá principal.
function VentaProxeccion(){
  const [lang]=useState(idiomaGardado);
  const [listo,setListo]=useState(()=>idiomaGardado()==="gl");
  const [estado,setEstado]=useState({});
  useEffect(()=>{let vivo=true;activarIdioma(lang).then(()=>{if(vivo)setListo(true);});return()=>{vivo=false;};},[lang]);
  useEffect(()=>escoitarProxeccion(setEstado),[]);
  // Que o proxector non se apague a media función.
  useEffect(()=>{
    let bloqueo=null;
    const pedir=()=>{if(navigator.wakeLock&&document.visibilityState==="visible")navigator.wakeLock.request("screen").then(b=>{bloqueo=b;}).catch(()=>{});};
    pedir();document.addEventListener("visibilitychange",pedir);
    return()=>{document.removeEventListener("visibilitychange",pedir);bloqueo?.release?.();};
  },[]);
  const pantallaCompleta=()=>{try{document.documentElement.requestFullscreen?.();}catch{/* ignórase */}};
  if(!listo)return null;
  return(<LangCtx.Provider value={{lang,setLang:()=>{}}}>
    <Suspense fallback={null}>
      <PantallaPublica stimulus={estado.stimulus} timerDisplay={estado.timerDisplay} timerRunning={estado.timerRunning} rundown={estado.rundown||[]} onClose={()=>window.close()} onPantallaCompleta={pantallaCompleta}/>
    </Suspense>
  </LangCtx.Provider>);
}

// `?directo=` e `?mando=`: o móbil dalguén do equipo. Como a proxección,
// sen sesión nin menú nin nada que poida fallar por riba.
function VentaDirecto({sala}){
  const [lang]=useState(idiomaGardado);
  const [listo,setListo]=useState(()=>idiomaGardado()==="gl");
  useEffect(()=>{let vivo=true;activarIdioma(lang).then(()=>{if(vivo)setListo(true);});return()=>{vivo=false;};},[lang]);
  if(!listo)return null;
  return(<LangCtx.Provider value={{lang,setLang:()=>{}}}><Suspense fallback={null}><PantallaDirecto sala={sala}/></Suspense></LangCtx.Provider>);
}
const SALA_DIRECTO=rutaDirecto();

export default function ImproApp(){
  // Repinta a árbore enteira cando se cambia o estilo dos iconos.
  useEstiloIconos();

  const theme=useThemeProvider();
  // Límite de erro na raíz: aínda que falle a cabeceira ou o propio AuthGate,
  // nunca se ve unha pantalla en branco sen explicación. O límite de dentro
  // (por pestana) segue capturando primeiro os fallos de sección.
  if(esVentaProxeccion())return (
    <ThemeCtx.Provider value={theme}>
      <LimiteErro onde="proxección" T={theme.T}>
        <VentaProxeccion/>
      </LimiteErro>
    </ThemeCtx.Provider>
  );
  if(SALA_DIRECTO)return (
    <ThemeCtx.Provider value={theme}>
      <LimiteErro onde="directo" T={theme.T}>
        <VentaDirecto sala={SALA_DIRECTO}/>
      </LimiteErro>
    </ThemeCtx.Provider>
  );
  return (
    <ThemeCtx.Provider value={theme}>
      <LimiteErro onde="raíz" T={theme.T}>
        <AuthGate/>
      </LimiteErro>
    </ThemeCtx.Provider>
  );
}
