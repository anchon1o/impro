// ============================================================
// ModoShow.jsx
// Xerado automaticamente na división de ImproApp.jsx (T04)
// ============================================================

import { useState, useEffect, useRef } from 'react';
import { useAuth, useTheme, useEstimulos, CAT_ICONS, FMT, pick, ls, trackGen, mkS, QRCode, FONT_UI, FONT_MONO, useLang, t} from './core.jsx';
import { EFECTOS_DEFAULT } from './datos.js';
import { abrirSalaNova, cerrarSala, getPropostas, subscribeToPropostas, trackGenSupa, descartarProposta } from './db.js';
import { SelectorEscaleta, aRundown } from './tabs/SelectorEscaleta.jsx';

export function ModoShow({audio,onClose,onStimulus,rundown,setRundown}){
  const {T}=useTheme();
  const {lang}=useLang()||{};const S=mkS(T);
  const {data:ESTIMULOS,cats:CATS_DB}=useEstimulos();
  const {logueado,pedirLogin}=useAuth();
  const CATS=CATS_DB.length?CATS_DB.map(c=>c.id):Object.keys(ESTIMULOS);
  const iconOf=id=>CATS_DB.find(c=>c.id===id)?.icona||CAT_ICONS[id]||"◆";

  const [nivel,setNivel]=useState("plus");
  const [estimulo,setEstimulo]=useState(null);
  const [panel,setPanel]=useState("rundown"); // rundown | qr

  // Timer
  const [seg,setSeg]=useState(180);
  const [restante,setRestante]=useState(180);
  const [corre,setCorre]=useState(false);
  const tRef=useRef(null);

  // Audio
  const [pistas,setPistas]=useState([]);
  // ⚠️ Os efectos rápidos son SINTETIZADOS (aplausos, campá, buzzer):
  // non precisan ficheiro nin rede, e por iso funcionan sempre nun
  // local sen cobertura. Veñen da constante, non da base de datos.
  //
  // Antes leríanse de `playlists` e `efectos` en Supabase, e iso tiña
  // dous problemas: a consulta non filtraba por usuario, e se a táboa
  // estaba baleira CADA usuario escribía 16 filas sen `user_id` só por
  // abrir esta pantalla. Como as URLs por defecto están todas baleiras,
  // aquelas táboas non aportaban nada. A música e os efectos con
  // ficheiro viven agora en Sonido.
  const efectos = EFECTOS_DEFAULT;
  const pistaId=useRef(0);

  // QR
  const [salaCode,setSalaCode]=useState("");
  const [erroSala,setErroSala]=useState("");
  const [propostas,setPropostas]=useState([]);
  const unsubRef=useRef(null);


  useEffect(()=>{
    if(corre&&restante>0){tRef.current=setInterval(()=>setRestante(r=>{
      if(r<=1){setCorre(false);audio.playBell?.();return 0;}
      if(r===31||r===11)audio.tone?.(660,0.12,"sine",0.25);
      return r-1;
    }),1000);}
    else clearInterval(tRef.current);
    return()=>clearInterval(tRef.current);
  },[corre,restante]);

  useEffect(()=>()=>{
    pistas.forEach(p=>{try{p.audioEl?.pause();}catch{}});
    if(unsubRef.current)unsubRef.current();
  },[]);

  const xerar=cat=>{
    const d=ESTIMULOS[cat]||{simple:[],plus:[]};
    const lista=nivel==="plus"&&d.plus.length?d.plus:d.simple;
    if(!lista.length)return;
    const raw=pick(lista);
    const word=raw.endsWith("👥")?raw.slice(0,-2):raw;
    setEstimulo({cat,word});onStimulus?.({word,category:cat});
    trackGen(cat);trackGenSupa(cat);
  };
  const xerarAleatorio=()=>CATS.length&&xerar(CATS[Math.floor(Math.random()*CATS.length)]);

  const addPista=(pl,idx)=>{
    const u=pl.urls[idx];if(!u?.url)return;
    const isYt=u.url.includes("youtube.com")||u.url.includes("youtu.be");
    const id=`ms_${pistaId.current++}`;
    const nova={id,label:`${pl.emoji} ${u.label||pl.nombre}`,url:u.url,vol:0.7,playing:true,isYt,color:pl.color,audioEl:null};
    if(!isYt){try{const a=new Audio(u.url);a.loop=true;a.volume=0.7;a.play();nova.audioEl=a;}catch{}}
    setPistas(p=>[...p,nova]);
  };
  const volPista=(id,v)=>setPistas(p=>p.map(x=>{if(x.id!==id)return x;if(x.audioEl){try{x.audioEl.volume=v;}catch{}}return{...x,vol:v};}));
  const togglePista=id=>setPistas(p=>p.map(x=>{if(x.id!==id)return x;if(x.audioEl){try{x.playing?x.audioEl.pause():x.audioEl.play();}catch{}}return{...x,playing:!x.playing};}));
  const quitarPista=id=>setPistas(p=>{const x=p.find(y=>y.id===id);if(x?.audioEl){try{x.audioEl.pause();}catch{}}return p.filter(y=>y.id!==id);});
  const pararTodo=()=>setPistas(p=>{p.forEach(x=>{try{x.audioEl?.pause();}catch{}});return[];});

  const efecto=ef=>{
    if(ef.url){try{new Audio(ef.url).play();}catch{}return;}
    switch(ef.id){
      case"aplausos":for(let i=0;i<25;i++)setTimeout(()=>audio.tone(200+Math.random()*600,0.12,"sawtooth",0.04),i*25);break;
      case"campana":audio.playBell();break;
      case"bien":[523,659,784,1047].forEach((f,i)=>audio.tone(f,0.18,"sine",0.3,i*0.07));break;
      case"buzzer":audio.tone(150,0.6,"sawtooth",0.5);break;
      case"risas":for(let i=0;i<10;i++)setTimeout(()=>audio.tone(300+Math.random()*200,0.1,"sine",0.15),i*80);break;
      case"drum":audio.tone(80,0.4,"sine",0.7);audio.tone(160,0.15,"sawtooth",0.3);break;
      case"fanfare":[523,659,784,1047,1319].forEach((f,i)=>audio.tone(f,0.3,"sawtooth",0.3,i*0.08));break;
      case"error":[300,200,150].forEach((f,i)=>audio.tone(f,0.25,"sawtooth",0.4,i*0.12));break;
      default:audio.tone(440,0.3);
    }
  };

  const abrir=async()=>{
    if(!logueado){pedirLogin();return;}
    setErroSala("");
    // ⚠️ Antes o código saía de Math.random() e o insert non se
    // comprobaba: se fallaba, víase o QR igual e o público atopaba
    // «Sala non atopada». Agora é a mesma función que usa QR.
    const {code,erro}=await abrirSalaNova();
    if(erro){setErroSala(t(lang,erro));return;}
    setSalaCode(code);setPropostas([]);
    const prev=await getPropostas(code);setPropostas(prev);
    unsubRef.current=subscribeToPropostas(code,n=>setPropostas(p=>[...p,n]));
  };
  const pechar=async()=>{
    if(unsubRef.current){unsubRef.current();unsubRef.current=null;}
    await cerrarSala(salaCode,propostas);
    setSalaCode("");setPropostas([]);
  };

  const activa=rundown?.find(a=>a.activa);
  const seguinte=(()=>{const i=rundown?.findIndex(a=>a.activa)??-1;return rundown?.[i+1]||rundown?.find(a=>!a.hecho&&!a.activa);})();
  const avanzar=()=>{
    if(!rundown?.length)return;
    const i=rundown.findIndex(a=>a.activa);
    setRundown(rundown.map((a,k)=>k===i?{...a,activa:false,hecho:true}:k===i+1?{...a,activa:true}:a));
    setRestante(seg);setCorre(false);
  };
  const activar=id=>setRundown(rundown.map(a=>({...a,activa:a.id===id})));

  // ── EDICIÓN DA ESCALETA ──
  // Antes editábase na Cabina e aquí só se activaba. Ao soltar a Cabina
  // baixa aquí enteira: é onde se usa, e así non hai que saír do directo
  // para engadir unha actuación que faltaba.
  const [novaAct,setNovaAct]=useState("");
  const [editando,setEditando]=useState(false);
  const [importando,setImportando]=useState(false);
  const engadirAct=()=>{
    const nome=novaAct.trim(); if(!nome)return;
    setRundown([...(rundown||[]),{id:Date.now()+Math.random(),nombre:nome,activa:false,hecho:false}]);
    setNovaAct("");
  };
  const quitarAct=id=>setRundown((rundown||[]).filter(a=>a.id!==id));
  const moverAct=(id,dir)=>{
    const r=[...(rundown||[])];const i=r.findIndex(a=>a.id===id);const j=i+dir;
    if(i<0||j<0||j>=r.length)return;
    [r[i],r[j]]=[r[j],r[i]];setRundown(r);
  };

  const urx=restante>0&&restante<10, avi=restante>0&&restante<30;
  const colT=urx?T.danger:avi?T.warn:T.accent;

  return(<div style={{position:"fixed",inset:0,zIndex:1500,background:T.bg,display:"flex",flexDirection:"column",fontFamily:FONT_UI,overflow:"hidden"}}>

    {/* Cabeceira */}
    <div style={{background:T.bg2,borderBottom:`1px solid ${T.border}`,padding:"0.5rem 0.9rem",display:"flex",alignItems:"center",gap:"0.75rem",flexShrink:0}}>
      <span style={{fontWeight:900,fontSize:"0.9rem",color:T.text}}>{t(lang,"show.enDirecto")}</span>
      {activa&&<span style={{color:T.info,fontWeight:700,fontSize:"0.85rem",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",flex:1}}>▶ {activa.nombre}</span>}
      {!activa&&<span style={{flex:1}}/>}
      <button onClick={onClose} style={{...S.btn(T.bg3,T.text3),fontSize:"0.78rem",padding:"0.3rem 0.7rem"}}>{t(lang,"show.sair")}</button>
    </div>

    <div style={{flex:1,display:"grid",gridTemplateColumns:"minmax(0,1.6fr) minmax(0,1fr)",gap:"0.6rem",padding:"0.6rem",overflow:"hidden"}}>

      {/* ESQUERDA */}
      <div style={{display:"flex",flexDirection:"column",gap:"0.6rem",minHeight:0,overflowY:"auto"}}>

        {/* Estímulo */}
        <div style={{background:T.bg2,border:`1.5px solid ${T.border}`,borderRadius:12,padding:"0.9rem",textAlign:"center"}}>
          {estimulo?(<>
            <p style={{color:T.accent,fontSize:"0.68rem",letterSpacing:"0.2em",margin:"0 0 0.3rem",fontFamily:FONT_MONO,fontVariantNumeric:"tabular-nums"}}>{iconOf(estimulo.cat)} {estimulo.cat}</p>
            <p style={{color:T.text,fontWeight:900,fontSize:"clamp(1.3rem,3.4vw,2.1rem)",margin:0,lineHeight:1.15}}>{estimulo.word}</p>
          </>):(<p style={{color:T.text4,fontSize:"0.85rem",margin:"0.8rem 0"}}>{t(lang,"show.xeraEstimulo")}</p>)}
        </div>

        {/* Categorías */}
        <div style={{background:T.bg2,border:`1.5px solid ${T.border}`,borderRadius:12,padding:"0.7rem"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"0.5rem"}}>
            <button onClick={xerarAleatorio} style={{...S.btn(T.accent),fontSize:"0.78rem",padding:"0.3rem 0.75rem"}}>{t(lang,'comun.aleatorio')}</button>
            <div style={{display:"flex",background:T.bg3,borderRadius:8,padding:2,gap:2}}>
              {[["simple","◆"],["plus","⭐"]].map(([v,l])=>
                <button key={v} onClick={()=>setNivel(v)} style={{...S.btn(nivel===v?T.accent:"transparent",nivel===v?"#fff":T.text3),borderRadius:6,padding:"0.2rem 0.5rem",fontSize:"0.75rem"}}>{l}</button>)}
            </div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(78px,100%),1fr))",gap:"0.3rem"}}>
            {CATS.map(cat=>(<button key={cat} onClick={()=>xerar(cat)} style={{background:T.bg3,border:`1px solid ${T.border}`,borderRadius:8,padding:"0.4rem 0.2rem",cursor:"pointer",color:T.text2,fontSize:"0.68rem",fontFamily:"inherit",display:"flex",flexDirection:"column",alignItems:"center",gap:"0.1rem"}}>
              <span style={{fontSize:"0.95rem"}}>{iconOf(cat)}</span>
              <span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:"100%"}}>{cat}</span>
            </button>))}
          </div>
        </div>

        {/* Timer */}
        <div style={{background:T.bg2,border:`1.5px solid ${urx?T.danger+"55":T.border}`,borderRadius:12,padding:"0.7rem",display:"flex",alignItems:"center",gap:"0.85rem",flexWrap:"wrap"}}>
          <div style={{fontFamily:FONT_MONO,fontVariantNumeric:"tabular-nums",fontWeight:900,fontSize:"2.1rem",color:colT,lineHeight:1,minWidth:"3.6ch",textShadow:urx?`0 0 20px ${colT}`:"none",animation:urx&&corre?"urgentPulse 0.5s ease infinite alternate":"none"}}>{FMT(restante)}</div>
          <button onClick={()=>setCorre(v=>!v)} style={{...S.btn(corre?T.danger:T.ok,"#000"),padding:"0.4rem 0.9rem"}}>{corre?"⏸":"▶"}</button>
          <button onClick={()=>{setRestante(seg);setCorre(false);}} style={{...S.btn(T.bg3,T.text3),padding:"0.4rem 0.7rem",fontSize:"0.78rem"}}>↺</button>
          <div style={{display:"flex",gap:"0.25rem",flexWrap:"wrap"}}>
            {[60,120,180,300].map(s=>(<button key={s} onClick={()=>{setSeg(s);setRestante(s);setCorre(false);}} style={{background:seg===s?T.accent+"22":T.bg3,border:`1px solid ${seg===s?T.accent:T.border}`,color:seg===s?T.accent:T.text3,borderRadius:6,padding:"0.2rem 0.45rem",fontSize:"0.72rem",cursor:"pointer",fontFamily:"inherit"}}>{s/60}′</button>))}
          </div>
        </div>

        {/* Efectos */}
        <div style={{background:T.bg2,border:`1.5px solid ${T.border}`,borderRadius:12,padding:"0.7rem"}}>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(66px,100%),1fr))",gap:"0.35rem"}}>
            {efectos.map(ef=>(<button key={ef.id} onClick={()=>efecto(ef)} style={{background:T.bg3,border:`1px solid ${T.border}`,borderRadius:9,padding:"0.55rem 0.2rem",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:"0.15rem"}}>
              <span style={{fontSize:"1.3rem",lineHeight:1}}>{ef.emoji}</span>
              <span style={{fontSize:"0.64rem",color:T.text3,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:"100%"}}>{ef.nombre}</span>
            </button>))}
          </div>
        </div>

        {/* Audio */}
        <div style={{background:T.bg2,border:`1.5px solid ${T.border}`,borderRadius:12,padding:"0.7rem"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"0.5rem"}}>
            <span style={{color:T.text3,fontSize:"0.7rem",letterSpacing:"0.1em",fontFamily:FONT_MONO,fontVariantNumeric:"tabular-nums"}}>{t(lang,"show.audio")}</span>
            {pistas.length>0&&<button onClick={pararTodo} style={{...S.btn(T.bg3,T.danger),fontSize:"0.72rem",padding:"0.2rem 0.5rem"}}>{t(lang,"show.todas")}</button>}
          </div>
          {pistas.map(p=>(<div key={p.id} style={{background:T.bg3,borderRadius:8,padding:"0.45rem 0.6rem",marginBottom:"0.35rem"}}>
            <div style={{display:"flex",alignItems:"center",gap:"0.45rem"}}>
              <div style={{width:7,height:7,borderRadius:"50%",background:p.playing?p.color:"#444",flexShrink:0,boxShadow:p.playing?`0 0 6px ${p.color}`:"none"}}/>
              <span style={{flex:1,color:T.text2,fontSize:"0.76rem",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.label}</span>
              {!p.isYt&&<input type="range" min={0} max={1} step={0.05} value={p.vol} onChange={e=>volPista(p.id,Number(e.target.value))} style={{width:64,accentColor:p.color}}/>}
              <button onClick={()=>togglePista(p.id)} style={{background:"none",border:"none",color:T.text3,cursor:"pointer",fontSize:"0.78rem"}}>{p.playing?"⏸":"▶"}</button>
              <button onClick={()=>quitarPista(p.id)} style={{background:"none",border:"none",color:T.text4,cursor:"pointer"}}>×</button>
            </div>
            {p.isYt&&<iframe src={p.url} width="100%" height="40" frameBorder="0" allow="autoplay; encrypted-media" style={{borderRadius:5,marginTop:"0.3rem",display:"block"}} title={p.label}/>}
          </div>))}
        </div>
      </div>

      {/* DEREITA */}
      <div style={{display:"flex",flexDirection:"column",gap:"0.6rem",minHeight:0}}>
        <div style={{display:"flex",gap:2,background:T.bg3,borderRadius:9,padding:3,flexShrink:0}}>
          {[["rundown",t(lang,"show.rundown")],["qr",propostas.length?t(lang,"show.publicoN",{n:propostas.length}):t(lang,"show.publico")]].map(([id,l])=>
            <button key={id} onClick={()=>setPanel(id)} style={{...S.btn(panel===id?T.bg2:"transparent",panel===id?T.text:T.text3),flex:1,borderRadius:7,fontSize:"0.76rem",padding:"0.32rem"}}>{l}</button>)}
        </div>

        {panel==="rundown"&&<div style={{background:T.bg2,border:`1.5px solid ${T.border}`,borderRadius:12,padding:"0.7rem",flex:1,overflowY:"auto",minHeight:0}}>
          {seguinte&&!editando&&<button onClick={avanzar} style={{...S.btn(T.info,"#000"),width:"100%",marginBottom:"0.6rem",padding:"0.5rem"}}>{t(lang,"show.seguinte",{n:seguinte.nombre})}</button>}

          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"0.5rem",gap:"0.4rem",flexWrap:"wrap"}}>
            <span style={{color:T.text4,fontSize:"0.7rem",fontFamily:FONT_MONO,letterSpacing:"0.06em",textTransform:"uppercase"}}>{t(lang,"show.escaleta")}</span>
            <div style={{flex:1}}/>
            <button onClick={()=>{setImportando(v=>!v);setEditando(false);}} style={{...S.btn(importando?T.accent:T.bg3,importando?"#fff":T.text3),fontSize:"0.72rem",padding:"0.28rem 0.7rem",minHeight:32}}>
              {t(lang,"show.importar")}
            </button>
            <button onClick={()=>{setEditando(e=>!e);setImportando(false);}} style={{...S.btn(editando?T.accent:T.bg3,editando?"#fff":T.text3),fontSize:"0.72rem",padding:"0.28rem 0.7rem",minHeight:32}}>
              {t(lang,editando?"show.feito":"show.editar")}
            </button>
          </div>

          {importando&&<div style={{marginBottom:"0.6rem"}}>
            <SelectorEscaleta compacto onPechar={()=>setImportando(false)}
              onEscoller={(e,plano)=>{
                // ⚠️ Substitúe: mesturar dúas escaletas nunha función é
                // peor que empezar de novo, e desfacelo no directo non
                // hai como.
                setRundown(aRundown(plano));
                setImportando(false);
              }}/>
          </div>}

          {editando&&<div style={{display:"flex",gap:"0.35rem",marginBottom:"0.6rem"}}>
            <input value={novaAct} onChange={e=>setNovaAct(e.target.value)}
              onKeyDown={e=>{if(e.key==="Enter")engadirAct();}}
              placeholder={t(lang,"show.novaActuacion")} aria-label={t(lang,"show.novaActuacion")}
              style={{...S.input,flex:1,minHeight:38,padding:"0.4rem 0.6rem"}}/>
            <button onClick={engadirAct} style={{...S.btn(T.accent),minHeight:38,padding:"0.35rem 0.8rem"}}>＋</button>
          </div>}

          {(!rundown||rundown.length===0)&&<p style={{color:T.text4,fontSize:"0.8rem",textAlign:"center",padding:"1.5rem 0"}}>
            {t(lang,editando?"show.primeiraActuacion":"show.senEscaleta")}
          </p>}

          <div style={{display:"flex",flexDirection:"column",gap:"0.3rem"}}>
            {(rundown||[]).map((a,i)=>(<div key={a.id} style={{background:a.activa?T.info+"18":T.bg3,borderStyle:"solid",borderWidth:1,borderColor:a.activa?T.info:T.border,borderRadius:8,padding:"0.45rem 0.6rem",display:"flex",gap:"0.45rem",alignItems:"center"}}>
              <span style={{color:T.text4,fontSize:"0.7rem",fontFamily:FONT_MONO,fontVariantNumeric:"tabular-nums",flexShrink:0}}>{i+1}</span>
              <button onClick={()=>!editando&&activar(a.id)} disabled={editando}
                style={{flex:1,background:"none",border:"none",padding:0,textAlign:"left",cursor:editando?"default":"pointer",color:a.hecho?T.text4:a.activa?T.info:T.text2,fontSize:"0.8rem",fontFamily:"inherit",textDecoration:a.hecho?"line-through":"none",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                {a.nombre}
              </button>
              {!editando&&a.activa&&<span style={{color:T.info,fontSize:"0.7rem"}}>▶</span>}
              {editando&&<span style={{display:"flex",gap:"0.15rem",flexShrink:0}}>
                <button onClick={()=>moverAct(a.id,-1)} disabled={i===0} aria-label={t(lang,"show.subir")}
                  style={{background:"none",border:"none",color:i===0?T.text4:T.text3,cursor:i===0?"default":"pointer",fontSize:"0.8rem",padding:"0.15rem 0.25rem"}}>▲</button>
                <button onClick={()=>moverAct(a.id,1)} disabled={i===(rundown||[]).length-1} aria-label={t(lang,"show.baixar")}
                  style={{background:"none",border:"none",color:i===(rundown||[]).length-1?T.text4:T.text3,cursor:i===(rundown||[]).length-1?"default":"pointer",fontSize:"0.8rem",padding:"0.15rem 0.25rem"}}>▼</button>
                <button onClick={()=>quitarAct(a.id)} aria-label={t(lang,"show.eliminar")}
                  style={{background:"none",border:"none",color:T.danger,cursor:"pointer",fontSize:"0.8rem",padding:"0.15rem 0.25rem"}}>✕</button>
              </span>}
            </div>))}
          </div>
        </div>}

        {panel==="qr"&&<div style={{background:T.bg2,border:`1.5px solid ${T.border}`,borderRadius:12,padding:"0.7rem",flex:1,overflowY:"auto",minHeight:0}}>
          {!salaCode?(<div style={{textAlign:"center",padding:"1.2rem 0"}}>
            <p style={{fontSize:"2rem",margin:"0 0 0.5rem"}}>📱</p>
            <p style={{color:T.text3,fontSize:"0.8rem",marginBottom:"0.85rem",lineHeight:1.5}}>{t(lang,"show.abreSalaAxuda")}</p>
            <button onClick={abrir} style={{...S.btn(T.accent),padding:"0.45rem 1.1rem"}}>{t(lang,"show.abrirSala")}</button>
            {erroSala&&<p style={{color:T.danger,fontSize:"0.78rem",marginTop:"0.5rem"}}>{erroSala}</p>}
          </div>):(<>
            <div style={{textAlign:"center",marginBottom:"0.7rem"}}>
              <p style={{color:T.accent,fontFamily:FONT_MONO,fontVariantNumeric:"tabular-nums",fontWeight:900,fontSize:"1.5rem",letterSpacing:"0.2em",margin:"0 0 0.4rem"}}>{salaCode}</p>
              <QRCode value={`${window.location.href.split("?")[0]}?sala=${salaCode}`} size={110}/>
              <button onClick={pechar} style={{...S.btn(T.bg3,T.danger),fontSize:"0.74rem",padding:"0.25rem 0.7rem",marginTop:"0.5rem"}}>{t(lang,"show.pechar")}</button>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:"0.3rem"}}>
              {[...propostas].reverse().map((p,i)=>(<div key={p.id||i} style={{display:"flex",gap:"0.3rem",alignItems:"stretch"}}>
                <button onClick={()=>setEstimulo({cat:p.cat||t(lang,"show.catPublico"),word:p.texto})} style={{flex:1,background:T.bg3,border:`1px solid ${T.border}`,borderRadius:8,padding:"0.4rem 0.6rem",cursor:"pointer",textAlign:"left",fontFamily:"inherit"}}>
                  <span style={{color:T.text,fontSize:"0.79rem"}}>{p.texto}</span>
                </button>
                <button onClick={()=>{setPropostas(prev=>prev.filter(x=>x!==p));if(p.id)descartarProposta(p.id);}} title={t(lang,"qr.descartar")} aria-label={t(lang,"qr.descartar")} style={{background:T.bg3,border:`1px solid ${T.border}`,borderRadius:8,color:T.text3,cursor:"pointer",minWidth:34,fontFamily:"inherit"}}>✕</button>
              </div>))}
              {propostas.length===0&&<p style={{color:T.text4,fontSize:"0.78rem",textAlign:"center",padding:"0.8rem 0"}}>{t(lang,"show.agardandoPropostas")}</p>}
            </div>
          </>)}
        </div>}
      </div>
    </div>
  </div>);
}
