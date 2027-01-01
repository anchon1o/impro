import { useState } from 'react';
import { useTheme, mkS, useLang, t, useViewport} from '../core.jsx';
import { Ic } from '../iconosCat.jsx';
import { TIPOS_REPORTE, contextoActual, enviarReporte } from '../reportes.js';

// 🐛 Botón flotante de reporte.
//
// Funciona con conta e sen ela. Captura sen preguntar o contexto técnico
// (pestana, navegador, tamaño de pantalla, tema), que é o que sempre
// falta despois nun reporte e xa non hai forma de recuperar.

// ⚠️ No móbil só frota no inicio: nas demais pantallas tapaba o último
// botón de cada unha, así que vai ao final da páxina.
export function BotonReporte({onde}){
  const {esMovil}=useViewport();
  const solto=!esMovil||onde==="inicio";
  const {lang}=useLang()||{};
  const {T}=useTheme();const S=mkS(T);
  const [aberto,setAberto]=useState(false);
  const [tipo,setTipo]=useState('bug');
  const [titulo,setTitulo]=useState('');
  const [detalle,setDetalle]=useState('');
  const [contacto,setContacto]=useState('');
  const [enviando,setEnviando]=useState(false);
  const [feito,setFeito]=useState(false);
  const [erro,setErro]=useState('');

  const ctx=contextoActual(onde);

  const enviar=async()=>{
    if(!titulo.trim()){setErro(t(lang,'reporte.faltaTitulo'));return;}
    setEnviando(true);setErro('');
    const r=await enviarReporte({tipo,titulo,detalle,contacto,ctx});
    setEnviando(false);
    if(r.ok){setFeito(true);setTitulo('');setDetalle('');}
    else setErro(r.erro?.includes('Demasiados')?r.erro:t(lang,'reporte.nonSePuido'));
  };

  const pechar=()=>{setAberto(false);setFeito(false);setErro('');};

  return(<>
    <button onClick={()=>setAberto(true)} title={t(lang,"reporte.titulo")}
      style={{...(solto?{position:"fixed",right:14,bottom:14,zIndex:190,boxShadow:"0 2px 10px rgba(0,0,0,0.25)"}:{margin:"0 1rem 1.2rem auto"}),width:44,height:44,borderRadius:22,
        background:T.bg2,borderStyle:"solid",borderWidth:1,borderColor:T.border,color:T.text2,
        fontSize:"1.15rem",cursor:"pointer",
        display:"flex",alignItems:"center",justifyContent:"center",padding:0}} aria-label={t(lang,"reporte.titulo")}><Ic n="bicho" size={20}/></button>

    {aberto&&<div onClick={pechar} style={{position:"fixed",inset:0,zIndex:300,background:"rgba(0,0,0,0.6)",
      display:"flex",alignItems:"center",justifyContent:"center",padding:"1rem"}}>
      <div onClick={e=>e.stopPropagation()} style={{...S.panel,maxWidth:460,width:"100%",maxHeight:"90vh",overflowY:"auto"}}>

        {feito?<div style={{textAlign:"center",padding:"1rem 0"}}>
          <p style={{fontSize:"2rem",margin:"0 0 0.4rem"}}>✓</p>
          <p style={{color:T.ok,fontWeight:700,margin:"0 0 0.3rem"}}>{t(lang,"reporte.recibido")}</p>
          <p style={{...S.caption,margin:"0 0 1rem"}}>{t(lang,"reporte.quedaNoRexistro")}</p>
          <div style={{display:"flex",gap:"0.4rem",justifyContent:"center",flexWrap:"wrap"}}>
            <button onClick={()=>setFeito(false)} style={S.btn(T.bg3,T.text2)}>{t(lang,"reporte.enviarOutro")}</button>
            <button onClick={pechar} style={S.btn(T.accent)}>{t(lang,"comun.pechar")}</button>
          </div>
        </div>:<>

        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"0.8rem"}}>
          <p style={{...S.ptitle(T.accent),margin:0}}>{t(lang,"reporte.titulo")}</p>
          <button onClick={pechar} style={{background:"none",border:"none",color:T.text4,cursor:"pointer",fontSize:"1.1rem"}}>✕</button>
        </div>

        <div style={{display:"flex",gap:"0.35rem",marginBottom:"0.7rem"}}>
          {TIPOS_REPORTE.map(t=>(
            <button key={t.id} onClick={()=>setTipo(t.id)} style={{flex:1,background:tipo===t.id?T.accent+"22":T.bg3,
              borderStyle:"solid",borderWidth:1,borderColor:tipo===t.id?T.accent:T.border,
              color:tipo===t.id?T.accent:T.text3,borderRadius:9,padding:"0.5rem 0.3rem",cursor:"pointer",
              fontSize:"0.76rem",fontFamily:"inherit",minHeight:38}}>{t.emoji} {t.label}</button>))}
        </div>
        <p style={{...S.caption,marginBottom:"0.7rem"}}>{TIPOS_REPORTE.find(t=>t.id===tipo)?.axuda}</p>

        <input value={titulo} onChange={e=>setTitulo(e.target.value)} maxLength={120}
          placeholder={t(lang,"reporte.queSePasa")} style={{...S.input,marginBottom:"0.5rem"}}/>
        <textarea value={detalle} onChange={e=>setDetalle(e.target.value)}
          placeholder={tipo==='bug'?t(lang,"reporte.detalleFallo"):t(lang,"reporte.detalleIdea")}
          style={{...S.input,minHeight:96,resize:"vertical",marginBottom:"0.5rem"}}/>
        <input value={contacto} onChange={e=>setContacto(e.target.value)}
          placeholder={t(lang,"reporte.correo")} style={{...S.input,marginBottom:"0.7rem"}}/>

        <details style={{marginBottom:"0.8rem"}}>
          <summary style={{color:T.text4,fontSize:"0.74rem",cursor:"pointer"}}>{t(lang,"reporte.queSeEnvia")}</summary>
          <p style={{color:T.text4,fontSize:"0.72rem",margin:"0.4rem 0 0",fontFamily:"monospace",lineHeight:1.6}}>
            onde: {ctx.onde||"—"}<br/>pantalla: {ctx.pantalla}<br/>tema: {ctx.tema}<br/>
            navegador: {(ctx.navegador||"").slice(0,60)}…
          </p>
        </details>

        {erro&&<p style={{color:T.danger,fontSize:"0.8rem",margin:"0 0 0.6rem"}}>{erro}</p>}

        <div style={{display:"flex",gap:"0.4rem"}}>
          <button onClick={enviar} disabled={enviando} style={{...S.btn(T.accent),opacity:enviando?0.6:1}}>
            {enviando?t(lang,"reporte.enviando"):t(lang,"reporte.enviar")}</button>
          <button onClick={pechar} style={S.btn(T.bg3,T.text2)}>{t(lang,"comun.cancelar")}</button>
        </div>
        </>}
      </div>
    </div>}
  </>);
}
