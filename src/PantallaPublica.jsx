// ============================================================
// PantallaPublica.jsx
// Xerado automaticamente na división de ImproApp.jsx (T04)
// ============================================================

import { useState, useEffect } from 'react';
import { useTheme, t, useLang } from './core.jsx';
import { FMT, FONT_UI, FONT_MONO } from './core.jsx';

export function PantallaPublica({stimulus,timerDisplay,timerRunning,rundown,onClose,onVentaAparte,onPantallaCompleta}){
  // A proxección tamén segue o tema activo: antes tiña a súa paleta fixa,
  // así que un tema FIT ou aescoladeimpro non chegaba ao proxector.
  const {T}=useTheme();
  // ⚠️ Isto proxéctase: o idioma que se ve aquí é o de quen dirixe, non
  // o de ninguén do público. Vén do contexto porque a pantalla móntase
  // desde dentro da app.
  const {lang}=useLang()||{};
  const [td,setTd]=useState(timerDisplay||0);
  const [notif,setNotif]=useState(null);
  const [prevActive,setPrevActive]=useState(null);
  const [showTimer,setShowTimer]=useState(true);
  // ⚠️ Antes había aquí un segundo setInterval que decrementaba `td` pola súa
  // conta, ademais desta sincronización por props. Dous intervalos de 1s
  // independentes sobre o mesmo valor: a conta saltaba números e as
  // notificacións de td===30 e td===10 podían dispararse dúas veces ou
  // perderse. O TimerBar xa emite o valor cada segundo, así que esta pantalla
  // só ten que reflectilo.
  useEffect(()=>setTd(timerDisplay||0),[timerDisplay]);

  useEffect(()=>{
    if(!timerRunning)return;
    // ⚠️ «Tiempo agotado» estaba en castelán, e non nunha pantalla
    // calquera: nesta, que é a que ve a sala enteira.
    if(td===30)showNotif(t(lang,"proxeccion.trintaSegundos"),T.warn);
    else if(td===10)showNotif(t(lang,"proxeccion.dezSegundos"),T.danger);
    else if(td===0&&timerDisplay>0)showNotif(t(lang,"proxeccion.tempoEsgotado"),T.danger);
  },[td,timerRunning]);

  const activeAct=rundown?.find(a=>a.activa);
  useEffect(()=>{
    if(activeAct?.id!==prevActive){
      if(activeAct)showNotif(`▶ ${activeAct.nombre}`,T.accent);
      setPrevActive(activeAct?.id||null);
    }
  },[activeAct?.id]);

  const showNotif=(msg,col)=>{
    setNotif({msg,col,id:Date.now()});
    setTimeout(()=>setNotif(null),3500);
  };

  const urgent=td>0&&td<10,warning=td>0&&td<30;
  const timerColor=urgent?T.danger:warning?T.warn:T.accent;

  // ⚠️ Os grises de aquí van a man A PROPÓSITO, e é a única pantalla
  // onde iso é correcto: isto PROXÉCTASE nunha sala a escuras. Un tema
  // claro convertiría a pantalla nunha lámpada apuntando ao público.
  return(<div style={{position:"fixed",inset:0,zIndex:2000,background:"#050505",display:"flex",flexDirection:"column",fontFamily:FONT_UI}}>
    {/* Botóns discretos: isto vese desde o patio de butacas. */}
    <div style={{position:"absolute",top:12,right:16,display:"flex",gap:"0.4rem",zIndex:10}}>
      {onVentaAparte&&<button onClick={onVentaAparte} title={t(lang,"proxeccion.ventaAparteAxuda")} style={{background:"#1a1a1a",border:"1px solid #333",color:"#777",borderRadius:8,padding:"0.3rem 0.7rem",cursor:"pointer",fontSize:"0.75rem"}}>⧉ {t(lang,"proxeccion.ventaAparte")}</button>}
      {onPantallaCompleta&&<button onClick={onPantallaCompleta} style={{background:"#1a1a1a",border:"1px solid #333",color:"#777",borderRadius:8,padding:"0.3rem 0.7rem",cursor:"pointer",fontSize:"0.75rem"}}>⛶ {t(lang,"proxeccion.pantallaCompleta")}</button>}
      <button onClick={onClose} style={{background:"#1a1a1a",border:"1px solid #333",color:"#555",borderRadius:8,padding:"0.3rem 0.7rem",cursor:"pointer",fontSize:"0.75rem"}}>{t(lang,"proxeccion.pechar")}</button>
    </div>

    {/* Notificación flotante */}
    {notif&&<div key={notif.id} style={{position:"absolute",top:60,left:"50%",transform:"translateX(-50%)",background:notif.col+"22",border:`1.5px solid ${notif.col}`,borderRadius:12,padding:"0.65rem 1.5rem",zIndex:20,animation:"pubIn 0.35s cubic-bezier(0.34,1.56,0.64,1)",backdropFilter:"blur(12px)",whiteSpace:"nowrap"}}>
      <span style={{color:notif.col,fontWeight:700,fontSize:"0.95rem"}}>{notif.msg}</span>
    </div>}

    {/* Área principal: estímulo */}
    <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"2rem",gap:"1.5rem"}}>
      {stimulus?(
        <>
          <p style={{color:T.accent,fontFamily:FONT_MONO,fontVariantNumeric:"tabular-nums",fontSize:"clamp(0.8rem,2vw,1rem)",letterSpacing:"0.3em",margin:0,textTransform:"uppercase",opacity:0.8}}>{stimulus.category}</p>
          <h1 style={{fontSize:"clamp(3rem,10vw,8rem)",fontWeight:900,color:"#fff",textShadow:`0 0 80px ${T.accent}80`,lineHeight:1.05,maxWidth:"85vw",textAlign:"center",margin:0,animation:"pubIn 0.4s cubic-bezier(0.34,1.56,0.64,1)"}}>{stimulus.word}</h1>
        </>
      ):(
        <div style={{textAlign:"center"}}>
          <p style={{fontSize:"5rem",margin:"0 0 1rem"}}>🎭</p>
          <p style={{color:"#333",fontSize:"1.2rem",fontWeight:700}}>improApp</p>
          <p style={{color:"#222",fontSize:"0.85rem"}}>{t(lang,"proxeccion.titulo")}</p>
        </div>
      )}
    </div>

    {/* Barra inferior */}
    <div style={{background:"#0a0a0a",borderTop:"1px solid #1a1a1a",padding:"0.85rem 1.5rem",display:"flex",alignItems:"center",gap:"1.5rem",flexWrap:"wrap"}}>

      {/* Timer */}
      <div style={{display:"flex",alignItems:"center",gap:"0.85rem",cursor:"pointer"}} onClick={()=>setShowTimer(!showTimer)}>
        {showTimer&&<div style={{fontFamily:FONT_MONO,fontVariantNumeric:"tabular-nums",fontWeight:900,fontSize:"clamp(1.8rem,5vw,3rem)",color:timerColor,textShadow:urgent?`0 0 30px ${timerColor}`:"none",animation:urgent?"urgentPulse 0.5s ease infinite alternate":"none",lineHeight:1,minWidth:"4ch"}}>{FMT(td)}</div>}
        {timerRunning&&<div style={{width:8,height:8,borderRadius:"50%",background:timerColor,boxShadow:`0 0 12px ${timerColor}`,animation:"urgentPulse 1s ease infinite alternate"}}/>}
      </div>

      {/* Actuación activa */}
      {activeAct&&<div style={{flex:1}}>
        <p style={{color:"#555",fontSize:"0.65rem",letterSpacing:"0.15em",margin:"0 0 0.15rem",fontFamily:FONT_MONO,fontVariantNumeric:"tabular-nums"}}>{t(lang,"proxeccion.enEscena")}</p>
        <p style={{color:T.info,fontWeight:900,fontSize:"clamp(0.9rem,2.5vw,1.3rem)",margin:0}}>{activeAct.nombre}{activeAct.formato&&<span style={{color:T.info+"88",fontWeight:400,fontSize:"0.8em",marginLeft:"0.5rem"}}>{activeAct.formato}</span>}</p>
      </div>}

      {/* Rundown mini */}
      {rundown&&rundown.length>0&&<div style={{display:"flex",gap:"0.4rem",flexWrap:"wrap",maxWidth:"40vw"}}>
        {rundown.map((act,i)=><div key={act.id} style={{background:act.activa?T.info+"22":act.hecho?"#1a1a1a":"#111",border:`1px solid ${act.activa?T.info:act.hecho?"#222":"#1a1a1a"}`,borderRadius:6,padding:"0.2rem 0.55rem",fontSize:"0.7rem",color:act.activa?T.info:act.hecho?"#333":"#444",textDecoration:act.hecho?"line-through":"none",transition:"all 0.3s"}}>{i+1}. {act.nombre.slice(0,12)}{act.nombre.length>12?"...":""}</div>)}
      </div>}
    </div>
  </div>);
}
