// ============================================================
// ModoShow.jsx — En directo: quen leva o show
// ============================================================
// Pensado para UN MÓBIL NA MAN, ás escuras e con présa: arriba o paso e
// o tempo, abaixo catro botóns grandes que non se moven nunca, e no
// medio o que se precise (escaleta, estímulos, público, equipo). En
// pantalla ancha o medio pasa á dereita.
//
// ⚠️ O estado gárdase en cada cambio. Se o móbil se reinicia, chega unha
// chamada ou se pecha a app, ao volver o reloxo segue onde debe.
// ============================================================

import { useState, useEffect, useRef } from 'react';
import { useAuth, useTheme, useEstimulos, pick, trackGen, mkS, QRCode, FONT_UI, FONT_MONO, useLang, t, useViewport} from './core.jsx';
import { EFECTOS_DEFAULT } from './datos.js';
import { abrirSalaNova, cerrarSala, getPropostas, subscribeToPropostas, trackGenSupa, descartarProposta } from './db.js';
import { SelectorEscaleta, aRundown } from './tabs/SelectorEscaleta.jsx';
import { SelectorNivel, nivelGardado, estimulosDe, sacarEstimulo } from './tabs/TabGenerar.jsx';
import { RELOXO0, ordenar, marcar, pasoDe, restante, pasado, paquete, lerDirecto, gardarDirecto, novaSala, abrirAnfitrion } from './directo.js';
import { Tempo, Avisos, Botons, useTic, useSenApagar, reloxoTexto } from './directoUI.jsx';
import { conectarGoboteca, codigoGoboteca, gardarCodigoGoboteca, limparGoboteca, conectarSon, enlaceSon, gardarEnlaceSon, APPS } from './pontes.js';
import { IconaCat, Ic, corCat } from './iconosCat.jsx';
import { crearPaso } from './escaleta.js';

const base=()=>{try{return `${window.location.origin}${window.location.pathname}`;}catch{return "";}};

export function ModoShow({audio,onClose,onStimulus,onTimer,rundown,setRundown,nome:nomeInicial,novo}){
  const {T}=useTheme();const S=mkS(T);
  const {lang}=useLang()||{};
  const {w}=useViewport();
  const ancho=(w||0)>=860;
  const {data:ESTIMULOS,cats:CATS_DB}=useEstimulos();
  const {logueado,pedirLogin}=useAuth();
  const CATS=(CATS_DB.length?CATS_DB.map(c=>c.id):Object.keys(ESTIMULOS)).filter(c=>ESTIMULOS[c]);
  const nomeDe=id=>CATS_DB.find(c=>c.id===id)?.nome||id;

  // ⚠️ Se se chega desde «En directo» dunha escaleta (`novo`), é un show
  // novo; se non, recupérase o que estaba a medias.
  const [previo]=useState(()=>lerDirecto());
  const gardado=novo?null:previo;
  const [reloxo,setReloxo]=useState(()=>gardado?{...RELOXO0,...gardado.reloxo}:RELOXO0);
  const [nome,setNome]=useState(nomeInicial||gardado?.nome||"");
  const [sala,setSala]=useState(previo?.sala||null);
  const [tab,setTab]=useState("rundown");
  const [nivel,setNivel]=useState(nivelGardado);
  const [estimulo,setEstimulo]=useState(null);
  const [aviso,setAviso]=useState(null);
  const [equipo,setEquipo]=useState([]);
  const [rede,setRede]=useState(true);
  useEffect(()=>{if(!rundown?.length&&gardado?.rundown?.length)setRundown?.(gardado.rundown);},[]);
  useSenApagar();

  const l=rundown||[];
  const agora=useTic(reloxo.on||reloxo.sh>0);
  const i=l.findIndex(p=>p.id===reloxo.id);
  const paso=pasoDe(reloxo,l);
  const seg=l[i+1];
  const totalMin=l.reduce((a,p)=>a+(Number(p.minutos)||0),0);

  // Todo o que manda —estes botóns ou un mando de fóra— pasa por aquí.
  const ref=useRef({});
  ref.current={rundown:l,reloxo,nome,estimulo,aviso};
  const mandar=o=>{
    const r=ordenar(ref.current.reloxo,ref.current.rundown,o,Date.now());
    if(r===ref.current.reloxo)return;
    ref.current.reloxo=r;setReloxo(r);
    if(r.id!==paso?.id)setRundown?.(marcar(ref.current.rundown,r.id));
  };
  const mandarRef=useRef(mandar);mandarRef.current=mandar;

  useEffect(()=>{if(l.length||reloxo.sh||sala)gardarDirecto({rundown:l,reloxo,nome,sala});},[rundown,reloxo,nome,sala]);

  // ── Dispositivos ──
  const anf=useRef(null);
  useEffect(()=>{
    if(!sala)return undefined;
    anf.current=abrirAnfitrion({...sala,ler:()=>paquete(ref.current,Date.now()),aoMandar:o=>mandarRef.current(o),aoEquipo:setEquipo,aoEstado:setRede});
    return()=>{anf.current?.pechar();anf.current=null;setEquipo([]);setRede(true);};
  },[sala?.code]);
  useEffect(()=>{anf.current?.emitir();},[rundown,reloxo,estimulo,aviso,nome]);

  // ── A Proxección e o aviso de tempo ──
  const resta=restante(reloxo,paso,agora);
  const segs=resta===null?Math.floor(pasado(reloxo,agora)/1000):Math.max(0,resta);
  useEffect(()=>{onTimer?.(segs,reloxo.on);},[segs,reloxo.on]);
  // ⚠️ Vibra, non soa: isto lévao alguén á beira do escenario.
  useEffect(()=>{if(reloxo.on&&(resta===30||resta===0)){try{navigator.vibrate?.(resta?80:[120,80,120]);}catch{/* non hai */}}},[resta,reloxo.on]);

  // ── Goboteca ──
  const [gobo,setGobo]=useState(codigoGoboteca);
  const [goboOn,setGoboOn]=useState(()=>codigoGoboteca().length>=4);
  const [goboVivo,setGoboVivo]=useState(false);
  const goboRef=useRef(null);
  useEffect(()=>{
    if(!goboOn||gobo.length<4)return undefined;
    goboRef.current=conectarGoboteca(gobo,setGoboVivo);
    return()=>{goboRef.current?.pechar();goboRef.current=null;setGoboVivo(false);};
  },[goboOn]);
  useEffect(()=>{if(paso?.luzSt)goboRef.current?.enviar(paso.luzSt);},[reloxo.id]);

  // ── Son do xou ──
  const [sonEn,setSonEn]=useState(enlaceSon);
  const [sonVivo,setSonVivo]=useState(false);
  const sonRef=useRef(null);
  useEffect(()=>{
    if(!sonEn?.segredo)return undefined;
    sonRef.current=conectarSon(sonEn.segredo,setSonVivo);
    return()=>{sonRef.current?.pechar();sonRef.current=null;setSonVivo(false);};
  },[sonEn]);
  useEffect(()=>{if(paso?.sonId)sonRef.current?.poñer(paso.sonId);},[reloxo.id]);
  const soltarSon=()=>{gardarEnlaceSon(null);setSonEn(null);};

  // ── Estímulos ──
  const lanzar=(cat,word,etiqueta)=>{const e={cat,word,category:etiqueta};setEstimulo(e);onStimulus?.({word,category:etiqueta});};
  const xerar=cat=>{const r=sacarEstimulo(estimulosDe(ESTIMULOS,cat,nivel),cat);if(!r)return;lanzar(cat,r.word,nomeDe(cat));trackGen(cat);trackGenSupa(cat);};

  // ── Público ──
  const [salaCode,setSalaCode]=useState("");
  const [erroSala,setErroSala]=useState("");
  const [propostas,setPropostas]=useState([]);
  const unsubRef=useRef(null);
  useEffect(()=>()=>{unsubRef.current?.();},[]);
  const abrir=async()=>{
    if(!logueado){pedirLogin?.();return;}
    setErroSala("");
    const {code,erro}=await abrirSalaNova();
    if(erro){setErroSala(t(lang,erro));return;}
    setSalaCode(code);setPropostas([]);
    setPropostas(await getPropostas(code));
    unsubRef.current=subscribeToPropostas(code,n=>setPropostas(p=>[...p,n]));
  };
  const pechar=async()=>{unsubRef.current?.();unsubRef.current=null;await cerrarSala(salaCode,propostas);setSalaCode("");setPropostas([]);};

  // Os efectos rápidos son SINTETIZADOS: funcionan sen ficheiros nin rede.
  const efecto=id=>{
    const tn=audio?.tone;if(!tn)return;
    switch(id){
      case"aplausos":for(let k=0;k<25;k++)setTimeout(()=>tn(200+Math.random()*600,0.12,"sawtooth",0.04),k*25);break;
      case"campana":audio.playBell?.();break;
      case"bien":[523,659,784,1047].forEach((f,k)=>tn(f,0.18,"sine",0.3,k*0.07));break;
      case"buzzer":tn(150,0.6,"sawtooth",0.5);break;
      case"risas":for(let k=0;k<10;k++)setTimeout(()=>tn(300+Math.random()*200,0.1,"sine",0.15),k*80);break;
      case"drum":tn(80,0.4,"sine",0.7);tn(160,0.15,"sawtooth",0.3);break;
      case"fanfare":[523,659,784,1047,1319].forEach((f,k)=>tn(f,0.3,"sawtooth",0.3,k*0.08));break;
      default:[300,200,150].forEach((f,k)=>tn(f,0.25,"sawtooth",0.4,k*0.12));
    }
  };

  // ── Retocar a escaleta sen saír do directo ──
  const [editando,setEditando]=useState(false);
  const [importando,setImportando]=useState(false);
  const [novaAct,setNovaAct]=useState("");
  const engadirAct=()=>{const n=novaAct.trim();if(!n)return;const p=crearPaso({nome:n,minutos:5});setRundown([...l,{id:p.id,nombre:n,minutos:5,activa:false,hecho:false}]);setNovaAct("");};
  const moverAct=(k,d)=>{const r=[...l];const j=k+d;if(j<0||j>=r.length)return;[r[k],r[j]]=[r[j],r[k]];setRundown(marcar(r,reloxo.id));};
  const quitarAct=p=>{const r=l.filter(x=>x.id!==p.id);if(p.id===reloxo.id)setReloxo({...reloxo,id:null,on:false,acc:0,extra:0});setRundown(marcar(r,p.id===reloxo.id?null:reloxo.id));};
  const importar=(e,plano)=>{setRundown(aRundown(plano));setNome(e.nome);setReloxo({...RELOXO0});setImportando(false);setEditando(false);};
  const aCero=()=>{if(!window.confirm(t(lang,"show.todoCeroSegura")))return;const r=ordenar(reloxo,l,{a:"todo"},Date.now());setReloxo(r);setRundown(marcar(l,null));};

  const caixa={background:T.bg2,borderRadius:16,padding:"0.9rem"};
  const bp={...S.btn(T.bg3,T.text2),minHeight:42};
  const TABS=[["rundown","lista",t(lang,"show.rundown")],["estimulos","dado",t(lang,"show.estimulos")],["publico","compartir",propostas.length?t(lang,"show.publicoN",{n:propostas.length}):t(lang,"show.publico")],["equipo","mando",t(lang,"show.equipo")]];

  const cabeza=(
    <div style={{display:"flex",flexDirection:"column",gap:"0.7rem"}}>
      <div>
        {paso?.bloqueNome&&<div style={{color:T.text3,fontSize:"0.88rem",fontWeight:650}}>{paso.bloqueNome}</div>}
        <div style={{color:T.text,fontWeight:850,letterSpacing:"-0.02em",lineHeight:1.1,fontSize:ancho?"2.6rem":"1.55rem",overflowWrap:"anywhere"}}>{paso?paso.nombre:l.length?(l[0].nombre):t(lang,"show.reloxoLibre")}</div>
      </div>
      <div style={{display:"flex",alignItems:"flex-end",gap:"0.6rem"}}>
        <div style={{flex:1}}><Tempo reloxo={paso||!l.length?reloxo:{...reloxo,id:l[0]?.id}} rundown={l} agora={agora} tamano={ancho?"clamp(6rem,13vw,10rem)":"clamp(3.9rem,21vw,5.6rem)"}/></div>
        <button onClick={()=>mandar({a:"cero"})} aria-label={t(lang,"show.reiniciar")} title={t(lang,"show.reiniciar")} style={{...bp,width:44,padding:0,background:"transparent",color:T.text3}}><Ic n="reiniciar" size={20}/></button>
      </div>
      {!l.length&&<div style={{display:"flex",gap:"0.35rem"}}>{[60,120,180,300,600].map(s=><button key={s} onClick={()=>mandar({a:"libre",s})} aria-pressed={reloxo.libre===s} style={{...bp,flex:1,padding:0,background:reloxo.libre===s?T.info+"26":T.bg3,color:reloxo.libre===s?T.info:T.text2}}>{s/60}′</button>)}</div>}
      <Avisos paso={paso||l[0]} grande={false}/>
      {l.length>0&&<div style={{color:T.text3,fontSize:"0.92rem"}}>{seg?<>{t(lang,"show.despois")}: <strong style={{color:T.text2}}>{seg.nombre}</strong>{seg.minutos?` · ${seg.minutos}′`:""}</>:t(lang,"show.ultimo")}</div>}
    </div>
  );

  const pEscaleta=(<div>
    {(!l.length||importando)?<>
      {!l.length&&<p style={{color:T.text3,fontSize:"0.92rem",margin:"0 0 0.6rem"}}>{t(lang,"show.senEscaleta")}</p>}
      <SelectorEscaleta compacto onPechar={importando?()=>setImportando(false):undefined} onEscoller={importar}/>
    </>:null}
    {!importando&&<>
      <div style={{display:"grid",gap:"0.3rem",marginTop:l.length?0:"0.6rem"}}>
        {l.map((p,k)=>{const act=p.id===reloxo.id,feito=i>=0&&k<i;return(
          <div key={p.id} style={{display:"flex",alignItems:"center",background:act?T.info+"22":T.bg3,borderRadius:11,minHeight:48}}>
            <button onClick={()=>!editando&&mandar({a:"ir",id:p.id})} disabled={editando} aria-current={act?"step":undefined} style={{flex:1,minWidth:0,display:"flex",alignItems:"center",gap:"0.6rem",background:"none",border:"none",padding:"0.5rem 0.75rem",textAlign:"left",cursor:editando?"default":"pointer",fontFamily:FONT_UI,color:act?T.info:feito?T.text3:T.text,fontWeight:act?750:600,fontSize:"0.94rem"}}>
              <span style={{width:20,flexShrink:0,color:act?T.info:T.text3,fontVariantNumeric:"tabular-nums",fontSize:"0.82rem"}}>{feito?<Ic n="tic" size={16}/>:k+1}</span>
              <span style={{flex:1,minWidth:0,overflowWrap:"anywhere",lineHeight:1.25}}>{p.nombre}</span>
              {!editando&&p.minutos>0&&<span style={{color:T.text3,fontSize:"0.82rem",fontWeight:500}}>{p.minutos}′</span>}
            </button>
            {editando&&<>
              <button onClick={()=>moverAct(k,-1)} disabled={!k} aria-label={t(lang,"show.subir")} style={{...bp,background:"none",width:40,padding:0,opacity:k?1:0.3}}><Ic n="arriba"/></button>
              <button onClick={()=>moverAct(k,1)} disabled={k===l.length-1} aria-label={t(lang,"show.baixar")} style={{...bp,background:"none",width:40,padding:0,opacity:k===l.length-1?0.3:1}}><Ic n="abaixo"/></button>
              <button onClick={()=>quitarAct(p)} aria-label={t(lang,"show.eliminar")} style={{...bp,background:"none",width:40,padding:0,color:T.danger}}><Ic n="x"/></button>
            </>}
          </div>);})}
      </div>
      {(editando||!l.length)&&<div style={{display:"flex",gap:"0.4rem",marginTop:"0.5rem"}}>
        <input value={novaAct} onChange={e=>setNovaAct(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")engadirAct();}} placeholder={t(lang,"show.novaActuacion")} aria-label={t(lang,"show.novaActuacion")} style={{...S.input,flex:1}}/>
        <button onClick={engadirAct} aria-label={t(lang,"xerar.engadirPeza")} style={{...S.btn(T.accent),minWidth:46,padding:0}}><Ic n="mais"/></button>
      </div>}
      {l.length>0&&<div style={{display:"flex",gap:"0.4rem",marginTop:"0.7rem",flexWrap:"wrap"}}>
        <button onClick={()=>setEditando(v=>!v)} style={editando?{...bp,background:T.accent,color:"#fff"}:bp}>{t(lang,editando?"show.feito":"show.editar")}</button>
        <button onClick={()=>{setImportando(true);setEditando(false);}} style={bp}>{t(lang,"show.importar")}</button>
        <button onClick={aCero} style={{...bp,color:T.text3}}>{t(lang,"show.todoCero")}</button>
      </div>}
    </>}
  </div>);

  const pEstimulos=(<div>
    {estimulo&&<div aria-live="polite" style={{...caixa,background:T.bg3,marginBottom:"0.6rem"}}>
      <div style={{color:estimulo.cat?corCat(T,estimulo.cat):T.text3,fontSize:"0.84rem",fontWeight:700}}>{estimulo.category}</div>
      <div style={{color:T.text,fontWeight:850,fontSize:"1.6rem",lineHeight:1.15}}>{estimulo.word}</div>
    </div>}
    <div style={{display:"flex",gap:"0.4rem",marginBottom:"0.55rem"}}>
      <SelectorNivel nivel={nivel} setNivel={setNivel} T={T} lang={lang}/><span style={{flex:1}}/>
      <button onClick={()=>CATS.length&&xerar(pick(CATS))} aria-label={t(lang,"xerar.aoChou")} style={{...S.btn(T.accent),minHeight:42,minWidth:48,padding:0}}><Ic n="dado" size={20}/></button>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(92px,1fr))",gap:"0.35rem"}}>
      {CATS.map(c=><button key={c} onClick={()=>xerar(c)} style={{background:T.bg3,border:"none",borderRadius:11,minHeight:62,padding:"0.4rem 0.2rem",cursor:"pointer",color:T.text2,fontSize:"0.76rem",fontWeight:650,fontFamily:FONT_UI,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"0.25rem"}}><IconaCat cat={c} size={22} cor={corCat(T,c)}/><span style={{maxWidth:"100%",overflow:"hidden",textOverflow:"ellipsis"}}>{nomeDe(c)}</span></button>)}
    </div>
    <p style={{color:T.text3,fontSize:"0.84rem",fontWeight:700,margin:"1rem 0 0.4rem"}}>{t(lang,"show.efectos")}</p>
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:"0.35rem"}}>
      {EFECTOS_DEFAULT.map(ef=><button key={ef.id} onClick={()=>efecto(ef.id)} style={{...bp,padding:"0 0.2rem",fontSize:"0.76rem",overflow:"hidden",textOverflow:"ellipsis"}}>{t(lang,`show.ef.${ef.id}`)}</button>)}
    </div>
  </div>);

  const pPublico=(<div>
    {!salaCode?<>
      <p style={{color:T.text2,fontSize:"0.95rem",lineHeight:1.5,margin:"0 0 0.8rem"}}>{t(lang,"show.abreSalaAxuda")}</p>
      <button onClick={abrir} style={{...S.btn(T.accent),minHeight:46,width:"100%"}}>{t(lang,"show.abrirSala")}</button>
      {erroSala&&<p role="alert" style={{color:T.danger,fontSize:"0.86rem",margin:"0.5rem 0 0"}}>{erroSala}</p>}
    </>:<>
      <div style={{display:"flex",gap:"0.9rem",alignItems:"center",marginBottom:"0.8rem"}}>
        <QRCode value={`${base()}?sala=${salaCode}`} size={112}/>
        <div><div style={{color:T.accent,fontFamily:FONT_MONO,fontWeight:900,fontSize:"1.6rem",letterSpacing:"0.14em"}}>{salaCode}</div>
          <button onClick={pechar} style={{...bp,color:T.danger,marginTop:"0.5rem"}}>{t(lang,"show.pechar")}</button></div>
      </div>
      <div style={{display:"grid",gap:"0.35rem"}}>
        {[...propostas].reverse().map((p,k)=>(<div key={p.id||k} style={{display:"flex",background:T.bg3,borderRadius:11}}>
          <button onClick={()=>lanzar(null,p.texto,t(lang,"show.catPublico"))} style={{flex:1,minWidth:0,background:"none",border:"none",minHeight:46,padding:"0.5rem 0.75rem",cursor:"pointer",textAlign:"left",fontFamily:FONT_UI,color:T.text,fontSize:"0.94rem",overflowWrap:"anywhere"}}>{p.texto}</button>
          <button onClick={()=>{setPropostas(prev=>prev.filter(x=>x!==p));if(p.id)descartarProposta(p.id);}} aria-label={t(lang,"qr.descartar")} style={{...bp,background:"none",width:44,padding:0,color:T.text3}}><Ic n="x"/></button>
        </div>))}
        {!propostas.length&&<p style={{color:T.text3,fontSize:"0.9rem",margin:0}}>{t(lang,"show.agardandoPropostas")}</p>}
      </div>
    </>}
  </div>);

  const pEquipo=<Equipo {...{T,S,lang,sala,setSala,equipo,rede,caixa,bp,gobo,setGobo,goboOn,setGoboOn,goboVivo,sonEn,sonVivo,soltarSon}} avisar={texto=>setAviso({id:`${Date.now()}`,texto})}/>;
  const contido={rundown:pEscaleta,estimulos:pEstimulos,publico:pPublico,equipo:pEquipo}[tab];

  return(<div style={{position:"fixed",inset:0,zIndex:1500,background:T.bg,color:T.text,display:"flex",flexDirection:"column",fontFamily:FONT_UI,paddingTop:"env(safe-area-inset-top)"}}>
    <div style={{display:"flex",alignItems:"center",gap:"0.6rem",padding:"0.45rem 0.5rem 0.45rem 0.9rem",flexShrink:0}}>
      <strong style={{flex:1,minWidth:0,fontSize:"0.95rem",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{nome||t(lang,"show.enDirecto")}</strong>
      {reloxo.sh>0&&<span style={{color:T.text3,fontSize:"0.84rem",fontVariantNumeric:"tabular-nums",whiteSpace:"nowrap"}}>{reloxoTexto((agora-reloxo.sh)/1000)}{totalMin>0?` ${t(lang,"show.previsto",{n:totalMin})}`:""}</span>}
      {sala&&<span title={t(lang,"show.conectados",{n:equipo.length})} aria-label={t(lang,"show.conectados",{n:equipo.length})} style={{color:rede?T.ok:T.warn,fontSize:"0.84rem",fontWeight:700}}><Ic n="persoas" size={16}/> {equipo.length}</span>}
      <button onClick={onClose} style={{...bp,color:T.text3}}>{t(lang,"show.sair")}</button>
    </div>
    <div style={{flex:1,minHeight:0,display:ancho?"grid":"flex",flexDirection:"column",gridTemplateColumns:"minmax(0,1.25fr) minmax(320px,1fr)",gap:ancho?"1rem":0,padding:ancho?"0.4rem 1rem 0.6rem":0}}>
      <div style={{padding:ancho?"0.5rem 0.4rem":"0.1rem 0.9rem 0.8rem",flexShrink:0,overflowY:ancho?"auto":"visible",maxHeight:ancho?"none":"52vh",...(ancho?{}:{overflow:"auto"})}}>{cabeza}</div>
      <div style={{flex:1,minHeight:0,display:"flex",flexDirection:"column",background:T.bg2,borderRadius:ancho?16:"16px 16px 0 0"}}>
        <div role="tablist" style={{display:"flex",padding:"0.35rem 0.35rem 0",flexShrink:0}}>
          {TABS.map(([id,ic,et])=><button key={id} role="tab" aria-selected={tab===id} onClick={()=>setTab(id)} style={{flex:1,minWidth:0,minHeight:48,background:tab===id?T.bg3:"none",border:"none",borderRadius:12,cursor:"pointer",color:tab===id?T.text:T.text3,fontFamily:FONT_UI,fontSize:"0.74rem",fontWeight:700,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:2}}><Ic n={ic} size={18} cor={tab===id?T.info:undefined}/><span style={{maxWidth:"100%",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{et}</span></button>)}
        </div>
        <div style={{flex:1,minHeight:0,overflowY:"auto",padding:"0.7rem"}}>{contido}</div>
      </div>
    </div>
    <div style={{padding:"0.55rem 0.7rem calc(0.6rem + env(safe-area-inset-bottom))",background:ancho?T.bg:T.bg2,flexShrink:0}}>
      <Botons mandar={mandar} on={reloxo.on} T={T} lang={lang} hai={l.length>0}/>
    </div>
  </div>);
}

function Equipo({T,S,lang,sala,setSala,equipo,rede,caixa,bp,gobo,setGobo,goboOn,setGoboOn,goboVivo,sonEn,sonVivo,soltarSon,avisar}){
  const [copiada,setCopiada]=useState(null);
  const [verMando,setVerMando]=useState(false);
  const [texto,setTexto]=useState("");
  const copiar=async(k,u)=>{try{await navigator.clipboard.writeText(u);setCopiada(k);setTimeout(()=>setCopiada(null),1800);}catch{window.prompt(t(lang,"show.copiar"),u);}};
  const h={color:T.text,fontSize:"1rem",fontWeight:750,margin:"0 0 0.35rem"};
  const p={color:T.text3,fontSize:"0.88rem",lineHeight:1.45,margin:"0 0 0.7rem"};
  const sec={...caixa,background:T.bg3,marginBottom:"0.6rem"};
  const b={...bp,background:T.bg4};
  const uVer=sala?`${base()}?directo=${sala.code}`:"",uMando=sala?`${base()}?mando=${sala.code}-${sala.segredo}`:"";
  const mandarAviso=x=>{if(x.trim())avisar(x.trim().slice(0,90));};
  return(<div>
    <div style={sec}>
      <h3 style={h}>{t(lang,"show.conectar")}</h3>
      {!sala?<><p style={p}>{t(lang,"show.conectarAxuda")}</p>
        <button onClick={()=>setSala(novaSala())} style={{...S.btn(T.accent),minHeight:46,width:"100%"}}>{t(lang,"show.conectar")}</button></>
      :<>
        {!rede&&<p role="status" style={{...p,color:T.warn}}>{t(lang,"show.senRede")}</p>}
        <div style={{display:"flex",gap:"0.9rem",alignItems:"center"}}>
          <QRCode value={uVer} size={112}/>
          <div style={{minWidth:0}}>
            <div style={{color:T.text2,fontSize:"0.88rem",lineHeight:1.35}}>{t(lang,"show.verQR")}</div>
            <div style={{fontFamily:FONT_MONO,fontWeight:900,fontSize:"1.4rem",letterSpacing:"0.12em",color:T.info}}>{sala.code}</div>
            <div style={{color:T.text3,fontSize:"0.84rem"}}>{t(lang,"show.conectados",{n:equipo.length})}</div>
          </div>
        </div>
        <div style={{display:"flex",gap:"0.4rem",flexWrap:"wrap",marginTop:"0.7rem"}}>
          <button onClick={()=>copiar("ver",uVer)} style={b}><Ic n="ligazon" size={16}/> {t(lang,copiada==="ver"?"show.copiada":"show.copiar")}</button>
          <button onClick={()=>setVerMando(v=>!v)} aria-expanded={verMando} style={b}><Ic n="mando" size={16}/> {t(lang,"show.mostrarMando")}</button>
          <button onClick={()=>{setSala(null);setVerMando(false);}} style={{...b,color:T.danger}}>{t(lang,"show.desconectar")}</button>
        </div>
        {verMando&&<div style={{marginTop:"0.8rem"}}>
          <p style={{...p,color:T.warn}}>{t(lang,"show.mandoAviso")}</p>
          <div style={{display:"flex",gap:"0.9rem",alignItems:"center"}}><QRCode value={uMando} size={112}/>
            <div><div style={{color:T.text2,fontSize:"0.88rem",marginBottom:"0.5rem"}}>{t(lang,"show.mandoQR")}</div><button onClick={()=>copiar("mando",uMando)} style={b}>{t(lang,copiada==="mando"?"show.copiada":"show.copiar")}</button></div></div>
        </div>}
      </>}
    </div>
    {sala&&<div style={sec}>
      <h3 style={h}>{t(lang,"show.avisar")}</h3>
      <div style={{display:"flex",flexWrap:"wrap",gap:"0.35rem",marginBottom:"0.5rem"}}>{[1,2,3,4].map(n=><button key={n} onClick={()=>mandarAviso(t(lang,`show.av${n}`))} style={b}>{t(lang,`show.av${n}`)}</button>)}</div>
      <form onSubmit={e=>{e.preventDefault();mandarAviso(texto);setTexto("");}} style={{display:"flex",gap:"0.4rem"}}><input value={texto} maxLength={90} onChange={e=>setTexto(e.target.value)} placeholder={t(lang,"show.avisoLibre")} aria-label={t(lang,"show.avisoLibre")} style={{...S.input,flex:1}}/><button type="submit" style={S.btn(T.accent)}>{t(lang,"show.enviar")}</button></form>
    </div>}
    <div style={sec}>
      <h3 style={h}>{t(lang,"show.goboteca")}</h3>
      {goboOn?<div style={{display:"flex",alignItems:"center",gap:"0.6rem"}}><span role="status" style={{flex:1,color:goboVivo?T.ok:T.warn,fontSize:"0.92rem",fontWeight:650}}>{t(lang,goboVivo?"show.gobotecaSi":"show.gobotecaNon")} ({gobo})</span><button onClick={()=>{setGoboOn(false);gardarCodigoGoboteca("");}} style={b}>{t(lang,"show.soltar")}</button></div>
      :<><p style={p}>{t(lang,"show.gobotecaAxuda")}</p>
        <form onSubmit={e=>{e.preventDefault();if(gobo.length<4)return;gardarCodigoGoboteca(gobo);setGoboOn(true);}} style={{display:"flex",gap:"0.4rem"}}><input value={gobo} onChange={e=>setGobo(limparGoboteca(e.target.value))} placeholder={t(lang,"escaleta.codigoGoboteca")} aria-label={t(lang,"escaleta.codigoGoboteca")} autoCapitalize="characters" style={{...S.input,flex:1,letterSpacing:"0.1em"}}/><button type="submit" disabled={gobo.length<4} style={{...S.btn(T.accent),opacity:gobo.length<4?0.4:1}}>{t(lang,"show.conectarBoton")}</button></form></>}
    </div>
    <div style={sec}>
      <h3 style={h}>{t(lang,"show.sonTitulo")}</h3>
      {sonEn?<div style={{display:"flex",alignItems:"center",gap:"0.6rem"}}><span role="status" style={{flex:1,color:sonVivo?T.ok:T.warn,fontSize:"0.92rem",fontWeight:650}}>{t(lang,sonVivo?"show.sonSi":"show.sonNon")}{sonEn.codigo?` (${sonEn.codigo})`:""}</span><button onClick={soltarSon} style={b}>{t(lang,"show.soltar")}</button></div>
      :<p style={{...p,margin:0}}>{t(lang,"show.sonAxuda")}</p>}
    </div>
    <div style={sec}>
      <h3 style={h}>{t(lang,"show.outrasApps")}</h3>
      <div style={{display:"flex",flexWrap:"wrap",gap:"0.4rem"}}>{[["son","son","Son do xou"],["goboteca","luz","Goboteca"],["acordes","acordes","Acordarche"]].map(([k,ic,n])=><a key={k} href={APPS[k]} target="_blank" rel="noopener noreferrer" style={{...b,textDecoration:"none",display:"inline-flex",alignItems:"center",gap:"0.35rem"}}><Ic n={ic} size={16}/>{n}</a>)}</div>
    </div>
  </div>);
}
