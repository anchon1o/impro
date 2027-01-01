// ============================================================
// tabs/TabUniverso.jsx
// Universo Impro: directorio real de compañías, festivais, escolas
// e persoas. Respaldado por Supabase, con formulario de achega.
// ============================================================

import { useState, useEffect, useMemo } from 'react';
import { useTheme, mkS, useAuth, UID, ls, t, useLang } from '../core.jsx';
import { UNIVERSO_TIPOS } from '../datos.js';
import { LIGAZONS, camposDeCategoria, urlLigazon, etiquetaLigazon } from '../universoModelo.js';
import { UniversoForm } from './UniversoForm.jsx';
import { UniversoMapa } from './UniversoMapa.jsx';
import { cargarUniverso, engadirUniverso, cargarCategorias, buscarCoordenadas } from '../universo.js';
import { conexions, eventosDe, situar, situarEvento } from '../rede.js';
import { listarEventos, formatarData, hoxeISO } from '../eventos.js';

export function TabUniverso(){
  const {T}=useTheme();const S=mkS(T);
  const {lang}=useLang()||{};
  const {logueado,pedirLogin,user}=useAuth();
  const [filtro,setFiltro]=useState("todos");
  const [modo,setModo]=useState("lista");   // lista | mapa
  const [search,setSearch]=useState("");
  const [sel,setSel]=useState(null);
  // Categorías desde BD (M07); se aínda non hai táboa, cae á constante do código.
  const [cats,setCats]=useState(()=>UNIVERSO_TIPOS.filter(x=>x.id!=="todos").map(x=>({id:x.id,nome:x.label,emoji:x.emoji,plantilla:"entidade"})));
  useEffect(()=>{cargarCategorias().then(r=>{const c=Array.isArray(r)?r:(r?.cats||[]);if(c.length)setCats(c.filter(x=>x.activa!==false));});},[]);
  const [datos,setDatos]=useState([]);
  const [motivo,setMotivo]=useState(null);
  const [eventos,setEventos]=useState([]);
  const [cargando,setCargando]=useState(true);
  const [showForm,setShowForm]=useState(false);
  const [enviado,setEnviado]=useState(false);
  const [erroEnvio,setErroEnvio]=useState("");


  useEffect(()=>{
    cargarUniverso().then(r=>{setDatos(r.entradas);setMotivo(r.motivo);setCargando(false);});
    listarEventos().then(r=>setEventos(Array.isArray(r)?r:[])).catch(()=>{});
  },[]);

  const lista=datos.filter(x=>(filtro==="todos"||x.tipo===filtro)&&(!search||x.nome.toLowerCase().includes(search.toLowerCase())||x.desc.toLowerCase().includes(search.toLowerCase())||(x.tags||[]).some(g=>g.toLowerCase().includes(search.toLowerCase()))));

  // As próximas funcións, no mesmo mapa. Só sen filtrar: con «Persoas»
  // escollido, un show non é o que se está a buscar.
  const puntosEv=useMemo(()=>filtro!=="todos"||search?[]:eventos.map(ev=>({...situarEvento(ev,datos),ev,cando:formatarData(ev.dataInicio,ev.dataFin,lang)})),[eventos,datos,filtro,search,lang]);
  // Outra pantalla pode pedir abrir unha ficha concreta (Grupos).
  useEffect(()=>{const id=ls.get("impro_abrir_ficha",null);if(!id||!datos.length)return;ls.set("impro_abrir_ficha",null);const f=datos.find(x=>x.id===id);if(f)setSel(f);},[datos]);

  const TIPO_COL={"compañía":T.accent,festival:T.warn,escola:T.info,persoa:T.ok,proxecto:T.danger};

  // M08: xa non se esixe conta. A política RLS acepta propostas anónimas
  // e forza estado='pendente' en todos os casos.
  const abrirForm=()=>{setShowForm(true);setEnviado(false);};

  const enviarEntrada=async(ficha)=>{
    // Se puxo cidade e a cidade non é das coñecidas, búscase unha vez: sen
    // isto a ficha nunca sairía no mapa. Se falla, envíase igual.
    let f=ficha;
    if(ficha.cidade&&!situar(ficha)){const b=await buscarCoordenadas(ficha.cidade);const p=b.resultados?.[0];if(p)f={...ficha,lat:p.lat,lon:p.lon};}
    const nova=await engadirUniverso(f,user?.id);
    if(!nova){setErroEnvio("universo.erroEnviar");return;}
    setErroEnvio("");
    // Non se engade á lista: queda pendente e non debe verse como publicada.
    // A quen ten conta si lla mostra a política RLS ao recargar.
    setEnviado(true);setShowForm(false);
  };

  // ── Ficha rica (M06) ──
  // Só se pintan os campos que teñan contido. Como `datos` e `ligazons` só
  // gardan o que ten valor, a regra sae soa dos datos.
  if(sel){
    const cor=TIPO_COL[sel.tipo]||T.accent;
    const cat=cats.find(c=>c.id===sel.tipo);
    const {opcionais}=camposDeCategoria(cat);
    const lig=sel.ligazons||{};
    const dat=sel.datos||{};
    const conValor=opcionais.filter(c=>{
      const v=c.columna?sel[c.id==="data_inicio"?"dataInicio":c.id==="data_fin"?"dataFin":c.id]:dat[c.id];
      // ⚠️ Un `false` non é un dato: é a ausencia dun. «accesible: non»
      // enche a ficha de negacións que ninguén preguntou. Só se pintan
      // as marcas que están postas.
      if(v===false) return false;
      return !(v===undefined||v===null||v===""||(Array.isArray(v)&&!v.length));
    });
    const valor=c=>c.columna?sel[c.id==="data_inicio"?"dataInicio":c.id==="data_fin"?"dataFin":c.id]:dat[c.id];

    return(<div>
      <button onClick={()=>setSel(null)} style={{...S.btn(T.bg3,T.text2),marginBottom:"1rem"}}>{t(lang,"universo.volver")}</button>
      <div style={{...S.panel,border:`1.5px solid ${cor}33`,borderTop:`4px solid ${cor}`}}>

        <div style={{display:"flex",gap:"1rem",alignItems:"flex-start",marginBottom:"1rem",flexWrap:"wrap"}}>
          {/* Identidade visual: imaxe se a hai, emoji se non */}
          {sel.logoUrl
            ?<img src={sel.logoUrl} alt="" onError={e=>{e.currentTarget.style.display="none";}} style={{width:64,height:64,borderRadius:12,objectFit:"contain",background:T.bg3,flexShrink:0}}/>
            :<div style={{fontSize:"3rem",lineHeight:1,flexShrink:0}}>{sel.logo}</div>}
          <div style={{flex:1,minWidth:0}}>
            <div style={{display:"flex",gap:"0.5rem",alignItems:"center",flexWrap:"wrap",marginBottom:"0.3rem"}}>
              <span style={S.tag(cor)}>{cat?`${cat.emoji} ${cat.nome}`:sel.tipo}</span>
              {(sel.pais||sel.cidade)&&<span style={{color:T.text3,fontSize:"0.82rem"}}>{sel.pais} {sel.cidade}</span>}
              {sel.estado==="pendente"&&<span style={S.tag(T.warn)}>{t(lang,"universo.pendente")}</span>}
              {sel.estado==="rexeitada"&&<span style={S.tag(T.danger)}>{t(lang,"universo.rexeitada")}</span>}
              {sel.activo===false&&<span style={{...S.tag(T.text4),background:T.bg3}}>{t(lang,"universo.inactiva")}</span>}
            </div>
            <h2 style={{color:T.text,fontWeight:900,fontSize:"1.3rem",margin:"0 0 0.5rem"}}>{sel.nome}</h2>
            <p style={{color:T.text2,fontSize:"0.88rem",lineHeight:1.6,margin:0}}>{sel.desc}</p>
          </div>
        </div>

        {(sel.dataInicio||sel.dataFin)&&<p style={{color:T.text3,fontSize:"0.8rem",margin:"0 0 0.8rem"}}>
          🗓 {sel.dataInicio||"?"}{sel.dataFin?` — ${sel.dataFin}`:` — ${t(lang,"universo.enActivo")}`}
        </p>}

        {(sel.tags||[]).length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:"0.3rem",marginBottom:"1rem"}}>
          {sel.tags.map(tag=><span key={tag} style={{...S.tag(T.text4),background:T.bg3}}>#{tag}</span>)}
        </div>}

        {/* Campos opcionais da plantilla da categoría */}
        {conValor.length>0&&<div style={{borderTop:`1px solid ${T.border}`,paddingTop:"0.9rem",marginBottom:"1rem",display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(220px,100%),1fr))",gap:"0.75rem"}}>
          {conValor.map(c=>{
            const v=valor(c);
            return(<div key={c.id}>
              <p style={{color:T.text4,fontSize:"0.68rem",fontWeight:700,letterSpacing:"0.06em",textTransform:"uppercase",margin:"0 0 0.2rem"}}>{t(lang,c.etiqueta)}</p>
              {/* ⚠️ Un booleano NON se imprime tal cal. Saía «estado
                  true» na ficha: `String(true)` é «true», que non é
                  unha palabra que lle diga nada a ninguén. Unha marca
                  posta dise cun ✓ e o seu nome, que xa está enriba. */}
              {Array.isArray(v)
                ?<p style={{color:T.text2,fontSize:"0.83rem",margin:0,lineHeight:1.5}}>{v.join(" · ")}</p>
                :typeof v==="boolean"
                  ?<p style={{color:T.ok,fontSize:"0.83rem",margin:0,lineHeight:1.5}}>✓</p>
                  :<p style={{color:T.text2,fontSize:"0.83rem",margin:0,lineHeight:1.5}}>{String(v)}</p>}
            </div>);
          })}
        </div>}

        {/* Con quen traballa: sae dos nomes que xa están nas fichas */}
        {(()=>{const con=conexions(sel,datos);const evs=eventosDe(sel,eventos,hoxeISO());const tit=x=><p style={{color:T.text3,fontSize:"0.86rem",fontWeight:700,margin:"0 0 0.45rem"}}>{x}</p>;return <>
          {evs.length>0&&<div style={{borderTop:`1px solid ${T.border}`,padding:"0.9rem 0"}}>{tit(t(lang,"universo.proximas"))}{evs.map(e=><p key={e.id} style={{color:T.text2,fontSize:"0.9rem",margin:"0.2rem 0"}}><strong style={{color:T.info}}>{formatarData(e.dataInicio,e.dataFin,lang)}</strong> · {e.titulo}{e.cidade?` · ${e.cidade}`:""}</p>)}</div>}
          {con.length>0&&<div style={{borderTop:`1px solid ${T.border}`,padding:"0.9rem 0"}}>{tit(t(lang,"universo.conexions"))}
            <div style={{display:"grid",gap:"0.35rem"}}>{con.map(c=><button key={c.entrada.id} onClick={()=>{setSel(c.entrada);window.scrollTo?.(0,0);}} style={{...S.btn(T.bg3,T.text),textAlign:"left",minHeight:46,whiteSpace:"normal",display:"block"}}>
              <span style={{display:"block",fontWeight:700}}>{c.entrada.nome}</span>
              <span style={{color:T.text3,fontWeight:500,fontSize:"0.8rem"}}>{c.como.length?c.como.map(k=>t(lang,`universo.campo.${k}`)).join(" · "):t(lang,"universo.comparten",{n:c.persoas.join(", ")})}</span>
            </button>)}</div></div>}
        </>;})()}

        {/* Ligazóns clicables */}
        {(LIGAZONS.some(L=>lig[L.id])||(lig.outras||[]).length>0)&&<div style={{display:"flex",flexWrap:"wrap",gap:"0.4rem",borderTop:`1px solid ${T.border}`,paddingTop:"0.9rem"}}>
          {LIGAZONS.filter(L=>lig[L.id]).map(L=>(
            <a key={L.id} href={urlLigazon(L.id,lig[L.id])} target="_blank" rel="noopener noreferrer" style={{display:"inline-flex",alignItems:"center",gap:"0.35rem",background:T.bg3,border:`1px solid ${T.border}`,borderRadius:8,padding:"0.4rem 0.7rem",fontSize:"0.8rem",color:T.text2,textDecoration:"none",minHeight:38,boxSizing:"border-box"}}>
              <span>{L.emoji}</span><span>{etiquetaLigazon(L.id,lig[L.id])}</span>
            </a>))}
          {(lig.outras||[]).map((o,i)=>(
            <a key={i} href={urlLigazon("web",o.url)} target="_blank" rel="noopener noreferrer" style={{display:"inline-flex",alignItems:"center",gap:"0.35rem",background:T.bg3,border:`1px solid ${T.border}`,borderRadius:8,padding:"0.4rem 0.7rem",fontSize:"0.8rem",color:T.text2,textDecoration:"none",minHeight:38,boxSizing:"border-box"}}>
              <span>🔗</span><span>{o.etiqueta||o.url}</span>
            </a>))}
        </div>}
      </div>
    </div>);
  }

  return(<div>
    <div style={{...S.panel,marginBottom:"1rem",background:T.accent+"08",border:`1.5px solid ${T.accent}22`}}>
      <p style={{color:T.text,fontWeight:700,margin:"0 0 0.2rem",fontSize:"0.95rem"}}>{t(lang,"universo.titulo")}</p>
      <p style={{color:T.text3,fontSize:"0.82rem",margin:0}}>{t(lang,"universo.intro")}</p>
    </div>

    <div style={{display:"flex",gap:"0.5rem",marginBottom:"0.85rem",flexWrap:"wrap"}}>
      <input value={search} onChange={e=>setSearch(e.target.value)} placeholder={t(lang,"universo.buscar")} style={{...S.input,flex:1,minWidth:160}}/>
      <button onClick={abrirForm} style={{...S.btn(T.accent),flexShrink:0}}>{"+ "+t(lang,"universo.engadir")}</button>
    </div>

    {enviado&&!showForm&&<div style={{...S.panel,marginBottom:"1rem",border:`1.5px solid ${T.ok}44`,textAlign:"center",padding:"1.1rem"}}>
      <p style={{fontSize:"1.8rem",margin:"0 0 0.35rem"}}>✓</p>
      <p style={{color:T.ok,fontWeight:700,margin:0}}>{t(lang,"universo.grazas")}</p>
      <button onClick={()=>setEnviado(false)} style={{...S.btn(T.bg3,T.text2),marginTop:"0.8rem"}}>{t(lang,"comun.pechar")}</button>
    </div>}

    {erroEnvio&&<p style={{color:T.danger,fontSize:"0.83rem",marginBottom:"0.8rem"}}>{t(lang,erroEnvio)}</p>}

    {showForm&&<UniversoForm cats={cats} logueado={logueado} onEnviar={enviarEntrada} onCancelar={()=>{setShowForm(false);setErroEnvio("");}}/>}

    <div style={{display:"flex",gap:2,background:T.bg3,borderRadius:10,padding:3,marginBottom:"0.7rem",width:"fit-content"}}>
      {[["lista",t(lang,"universo.fichas")],["mapa",t(lang,"universo.mapa")]].map(([id,lab])=>(
        <button key={id} onClick={()=>setModo(id)} style={{...S.btn(modo===id?T.bg2:"transparent",modo===id?T.text:T.text3),borderRadius:8,padding:"0.32rem 0.8rem",fontSize:"0.78rem"}}>{lab}</button>))}
    </div>

    <div style={{display:"flex",gap:"0.3rem",marginBottom:"1rem",flexWrap:"wrap"}}>
      {[{id:"todos",emoji:"🌍",nome:t(lang,"universo.todo")},...cats].map(c=><button key={c.id} onClick={()=>setFiltro(c.id)} style={{background:filtro===c.id?(TIPO_COL[c.id]||T.accent):T.bg3,color:filtro===c.id?"#000":T.text3,border:"none",borderRadius:20,padding:"0.28rem 0.75rem",fontSize:"0.74rem",fontWeight:filtro===c.id?700:400,cursor:"pointer",fontFamily:"inherit"}}>{c.emoji} {c.nome}</button>)}
      <span style={{color:T.text4,fontSize:"0.75rem",alignSelf:"center",marginLeft:"auto"}}>{cargando?t(lang,"comun.cargando"):t(lang,"universo.entradas",{n:lista.length})}</span>
    </div>

    {modo==="mapa"&&<UniversoMapa entradas={lista} cats={cats} onAbrir={e=>{setSel(e);window.scrollTo?.(0,0);}} eventos={puntosEv} onEvento={()=>window.dispatchEvent(new CustomEvent("impro:ir",{detail:{tab:"axenda"}}))}/>}

    {modo==="lista"&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(260px,100%),1fr))",gap:"0.6rem"}}>
      {lista.map(item=>(<button key={item.id} onClick={()=>setSel(item)} style={{...S.panel,cursor:"pointer",textAlign:"left",width:"100%",borderStyle:"solid",borderWidth:"3px 1.5px 1.5px 1.5px",borderTopColor:TIPO_COL[item.tipo]||T.accent,borderRightColor:T.border,borderBottomColor:T.border,borderLeftColor:T.border,transition:"all 0.15s"}}>
        <div style={{display:"flex",gap:"0.65rem",alignItems:"flex-start"}}>
          <span style={{fontSize:"1.6rem",lineHeight:1,flexShrink:0}}>{item.logo}</span>
          <div style={{flex:1,minWidth:0}}>
            <div style={{display:"flex",gap:"0.4rem",alignItems:"center",marginBottom:"0.2rem",flexWrap:"wrap"}}>
              <span style={S.tag(TIPO_COL[item.tipo]||T.accent)}>{item.tipo}</span>
              <span style={{color:T.text3,fontSize:"0.72rem"}}>{item.pais}</span>
              {item.verificado===false&&<span style={S.tag(T.warn)}>{t(lang,"universo.senVerificar")}</span>}
            </div>
            <p style={{color:T.text,fontWeight:700,margin:"0 0 0.2rem",fontSize:"0.9rem",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{item.nome}</p>
            <p style={{color:T.text3,fontSize:"0.78rem",margin:0,lineHeight:1.4,display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{item.desc}</p>
          </div>
        </div>
      </button>))}
    </div>}
    {/* ⚠️ Tres estados distintos, non un. «Non hai resultados para o que
        buscaches», «non hai ningunha ficha aínda» e «non se puido
        consultar» din cousas moi diferentes, e amosar sempre a mesma
        cara de busca baleira foi o que fixo que un catálogo que deixou
        de substituírse parecese un catálogo borrado. */}
    {modo==="lista"&&lista.length===0&&!cargando&&<div style={{...S.panel,textAlign:"center",padding:"2.5rem 1rem"}}>
      {search
        ?<><p style={{fontSize:"2rem",margin:"0 0 0.5rem"}}>🔍</p>
           <p style={{color:T.text4}}>{t(lang,"universo.senResultados",{q:search})}</p></>
        :motivo==="sen-rede"
          ?<><p style={{fontSize:"2rem",margin:"0 0 0.5rem"}}>📡</p>
             <p style={{color:T.text4}}>{t(lang,"universo.senConexion")}</p></>
          :<><p style={{fontSize:"2rem",margin:"0 0 0.5rem"}}>🌍</p>
             <p style={{color:T.text4}}>{t(lang,"universo.aíndaBaleiro")}</p></>}
    </div>}
    {motivo==="cache"&&<p style={{color:T.text4,fontSize:"0.74rem",textAlign:"center",marginTop:"0.8rem"}}>{t(lang,"universo.desdeCache")}</p>}
  </div>);
}
