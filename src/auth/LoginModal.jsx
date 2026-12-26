// ============================================================
// auth/LoginModal.jsx
// Xerado automaticamente na división de ImproApp.jsx (T04)
// ============================================================

import { useState, useEffect } from 'react';
import { t, useLang, idiomaGardado, useTheme, mkS, FONT_UI, TYPE } from '../core.jsx';
import { signUp, signIn, resetPassword, usuarioLibre, normalizarUsuario } from '../auth.js';
import { cagandoVisible, entrarConCagando, TEXTO_CAGANDO } from '../cagando.js';

// ⚠️ O IDIOMA NON VÉN DO CONTEXTO. Este modal móntase desde `AuthGate`,
// que envolve a app e queda FÓRA de `LangCtx`. `useLang()` aquí é
// `undefined`, e ese é o motivo real de que o ficheiro estivese sen
// traducir: non había de onde sacar o idioma. Sáese de `idiomaGardado()`.
export function LoginModal({onClose,aviso}){
  const {T}=useTheme();const S=mkS(T);
  const ctx=useLang();
  const lang=ctx?.lang||idiomaGardado();
  const [mode,setMode]=useState("login");
  const [email,setEmail]=useState("");
  const [pass,setPass]=useState("");
  const [nome,setNome]=useState("");
  const [usuario,setUsuario]=useState("");
  // ⚠️ Se se chegou cunha ligazón caducada, o aviso vén de fóra e ten que
  // verse ao abrir: senón non hai forma de saber por que non pasou nada.
  const [msg,setMsg]=useState(aviso?{t:"err",m:aviso}:null);
  const [loading,setLoading]=useState(false);
  const [cagando,setCagando]=useState(false);
  useEffect(()=>{let vivo=true;cagandoVisible().then(v=>{if(vivo)setCagando(v);});return()=>{vivo=false;};},[]);

  const submit=async()=>{
    if(!email.trim()){setMsg({t:"err",m:mode==="login"?"auth.introduceEmailOuUsuario":"auth.introduceEmail"});return;}
    // Para crear conta e recuperar fai falta o correo de verdade.
    if(mode!=="login"&&!email.includes("@")){setMsg({t:"err",m:"auth.erroEmail"});return;}
    setLoading(true);setMsg(null);
    if(mode==="reset"){
      const r=await resetPassword(email.trim());
      setMsg(r.ok?{t:"ok",m:"auth.emailEnviado"}:{t:"err",m:r.error});
      setLoading(false);return;
    }
    if(!pass||pass.length<6){setMsg({t:"err",m:"auth.erroCurto"});setLoading(false);return;}
    if(mode==="signup"){
      const l=await usuarioLibre(usuario);
      if(!l.ok){setMsg({t:"err",m:l.erro});setLoading(false);return;}
      const r=await signUp(email.trim(),pass,nome.trim()||normalizarUsuario(usuario),usuario);
      if(r.ok)setMsg({t:"ok",m:"auth.contaCreada"});
      else setMsg({t:"err",m:r.error});
    }else{
      const r=await signIn(email.trim(),pass);
      if(r.ok)onClose();
      else setMsg({t:"err",m:r.error});
    }
    setLoading(false);
  };

  return(<div onClick={onClose} style={{position:"fixed",inset:0,zIndex:3000,background:`${T.bg}bf`,display:"flex",alignItems:"center",justifyContent:"center",padding:"1.25rem",backdropFilter:"blur(6px)",animation:"fadeIn 0.2s ease",fontFamily:FONT_UI}}>
    <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:380,background:T.bg2,borderRadius:16,padding:"1.5rem",border:`1.5px solid ${T.border}`,animation:"pubIn 0.3s cubic-bezier(0.34,1.56,0.64,1)",maxHeight:"90vh",overflowY:"auto"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:"1.25rem"}}>
        <div>
          <div style={{fontSize:"2rem",marginBottom:"0.2rem"}}>🎭</div>
          <h2 style={{...TYPE.h1,color:T.text,margin:0}}>{t(lang,mode==="signup"?"auth.crearConta":mode==="reset"?"auth.recuperarAcceso":"auth.entrar")}</h2>
          <p style={{...TYPE.bodySm,color:T.text3,margin:"0.3rem 0 0"}}>{t(lang,"auth.subtitulo")}</p>
        </div>
        <button onClick={onClose} style={{background:"none",border:"none",color:T.text4,cursor:"pointer",fontSize:"1.2rem",padding:0,lineHeight:1}}>×</button>
      </div>

      <div style={{display:"flex",flexDirection:"column",gap:"0.7rem"}}>
        {mode!=="reset"&&<div style={{display:"flex",gap:2,background:T.bg3,borderRadius:10,padding:3}}>
          {[["login","auth.entrar"],["signup","auth.crearConta"]].map(([id,label])=>
            <button key={id} onClick={()=>{setMode(id);setMsg(null);}} style={{...S.btn(mode===id?T.bg2:"transparent",mode===id?T.text:T.text3),flex:1,borderRadius:8,fontSize:"0.82rem",boxShadow:mode===id?"0 1px 4px rgba(0,0,0,0.2)":"none"}}>{t(lang,label)}</button>
          )}
        </div>}

        {mode==="signup"&&<input value={nome} onChange={e=>setNome(e.target.value)} placeholder={t(lang,"auth.teuNome")} aria-label={t(lang,"auth.teuNome")} style={S.input}/>}
        {mode==="signup"&&<div>
          <input value={usuario} onChange={e=>setUsuario(e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g,""))} maxLength={24}
            placeholder={t(lang,"auth.nomeUsuario")} aria-label={t(lang,"auth.nomeUsuario")} style={S.input} autoComplete="username" autoCapitalize="none"/>
          <p style={{...TYPE.caption,color:T.text4,margin:"0.25rem 0 0"}}>{t(lang,"auth.usuarioAxuda")}</p>
        </div>}
        {/* Ao entrar vale o correo OU o nome de usuario: se leva @ é o correo. */}
        <input type={mode==="login"?"text":"email"} value={email} onChange={e=>setEmail(e.target.value)} onKeyDown={e=>e.key==="Enter"&&submit()}
          placeholder={t(lang,mode==="login"?"auth.emailOuUsuario":"auth.email")} aria-label={t(lang,mode==="login"?"auth.emailOuUsuario":"auth.email")}
          style={S.input} autoComplete={mode==="login"?"username":"email"} autoCapitalize="none"/>
        {mode!=="reset"&&<input type="password" value={pass} onChange={e=>setPass(e.target.value)} onKeyDown={e=>e.key==="Enter"&&submit()} placeholder={t(lang,"auth.contrasinalMin")} style={S.input} autoComplete={mode==="signup"?"new-password":"current-password"}/>}

        {msg&&<div style={{background:msg.t==="ok"?`${T.ok}15`:`${T.danger}15`,border:`1px solid ${msg.t==="ok"?`${T.ok}44`:`${T.danger}44`}`,borderRadius:9,padding:"0.6rem 0.8rem"}}>
          <p style={{color:msg.t==="ok"?`${T.ok}`:`${T.danger}`,fontSize:"0.82rem",margin:0,lineHeight:1.5}}>{t(lang,msg.m)}</p>
        </div>}

        <button onClick={submit} disabled={loading} style={{...S.btn(T.accent),width:"100%",padding:"0.7rem",opacity:loading?0.6:1}}>
          {loading?"…":t(lang,mode==="signup"?"auth.crearConta":mode==="reset"?"auth.enviarEmail":"auth.entrar")}
        </button>

        {cagando&&mode!=="reset"&&<button onClick={()=>entrarConCagando().catch(()=>setMsg({t:"err",m:"auth.erroSesion"}))} style={{...S.btn(T.bg3,T.text),width:"100%",padding:"0.7rem"}}>{TEXTO_CAGANDO[lang]||TEXTO_CAGANDO.gl}</button>}

        <button onClick={()=>{setMode(mode==="reset"?"login":"reset");setMsg(null);}} style={{background:"none",border:"none",color:T.text3,fontSize:"0.78rem",cursor:"pointer",fontFamily:"inherit"}}>
          {t(lang,mode==="reset"?"auth.volver":"auth.esquecin")}
        </button>
        <button onClick={onClose} style={{background:"none",border:"none",color:T.text4,fontSize:"0.78rem",cursor:"pointer",fontFamily:"inherit"}}>{t(lang,"auth.seguirSenConta")}</button>
      </div>
    </div>
  </div>);
}
