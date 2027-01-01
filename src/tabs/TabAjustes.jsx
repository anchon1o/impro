// ============================================================
// tabs/TabAjustes.jsx
// Xerado automaticamente na división de ImproApp.jsx (T04)
// ============================================================

import { useState } from 'react';
import { useLang, useTheme, useAuth, CAT_ICONS, ls, mkS, LANGS, t } from '../core.jsx';
import { NovoContrasinal } from '../auth/NovoContrasinal.jsx';
import { cambiarUsuario, FORMATO_USUARIO, normalizarUsuario } from '../auth.js';
import { SelectorTemas } from './SelectorTemas.jsx';
import { Bandeira } from '../bandeiras.jsx';
import { SelectorIconos } from './SelectorIconos.jsx';

export function TabAjustes(){
  const {T}=useTheme();
  const {lang}=useLang()||{};const S=mkS(T);
  const {logueado,user,perfil}=useAuth()||{};
  const [usuarioNovo,setUsuarioNovo]=useState(null);
  const [avisoUsuario,setAvisoUsuario]=useState(null);
  const [msg,setMsg]=useState("");
  const [stats,setStats]=useState(()=>ls.get("impro_stats",{cats:{},dins:{},total:0,mins:0}));
  const [view,setView]=useState("tema");
  const exportAll=()=>{
    const keys=["impro_dinamicas_v2","impro_sesiones","impro_grupos","impro_ideas_v2","impro_favoritos","impro_playlists_v2","impro_efectos_v2","impro_stats","impro_historial","impro_grupo_activo","impro_theme"];
    const data={version:"v7",fecha:new Date().toISOString()};
    keys.forEach(k=>{const v=ls.get(k,null);if(v!==null)data[k]=v;});
    const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;
    a.download=`improapp_${new Date().toLocaleDateString("es-ES").replace(/\//g,"-")}.json`;a.click();URL.revokeObjectURL(url);
    setMsg("✓ "+t(lang,"axustes.cp.exportado"));setTimeout(()=>setMsg(""),3000);
  };
  const importAll=(e)=>{
    const file=e.target.files?.[0];if(!file)return;
    const reader=new FileReader();
    reader.onload=ev=>{try{
      const data=JSON.parse(ev.target.result);if(!data.version){setMsg(t(lang,"axustes.cp.malo"));return;}
      const keys=["impro_dinamicas_v2","impro_sesiones","impro_grupos","impro_ideas_v2","impro_favoritos","impro_playlists_v2","impro_efectos_v2","impro_stats","impro_historial","impro_grupo_activo"];
      let count=0;keys.forEach(k=>{if(data[k]!==undefined){ls.set(k,data[k]);count++;}});
      setMsg("✓ "+t(lang,"axustes.cp.importado",{n:count}));
      setStats(ls.get("impro_stats",{cats:{},dins:{},total:0,mins:0}));
    }catch{setMsg(t(lang,"axustes.cp.malo"));}};
    reader.readAsText(file);e.target.value="";
  };
  const resetStats=()=>{if(!confirm(t(lang,"axustes.st.confirmar")))return;ls.set("impro_stats",{cats:{},dins:{},total:0,mins:0});setStats({cats:{},dins:{},total:0,mins:0});};
  const topCats=Object.entries(stats.cats||{}).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const topDins=Object.entries(stats.dins||{}).sort((a,b)=>b[1]-a[1]).slice(0,6);
  const maxCat=topCats[0]?.[1]||1;const maxDin=topDins[0]?.[1]||1;
  return(<div>
    <div style={{display:"flex",flexWrap:"wrap",gap:"0.4rem",marginBottom:"1rem"}}>
      {[["tema",t(lang,"axustes.tema.titulo")],["iconos",t(lang,"axustes.v.iconos")],["stats",t(lang,"estatisticas")],["backup",t(lang,"axustes.v.copia")],["idioma",t(lang,"axustes.v.idioma")],["conta",t(lang,"axustes.conta")]].map(([v,l])=>(<button key={v} onClick={()=>setView(v)} style={{...S.btn(view===v?T.accent:T.bg3,view===v?"#fff":T.text2),flex:1,fontSize:"0.8rem"}}>{l}</button>))}
    </div>
    {view==="tema"&&<SelectorTemas/>}
    {view==="iconos"&&<SelectorIconos/>}
    {view==="stats"&&<div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"0.5rem",marginBottom:"1.25rem"}}>
        {[{label:t(lang,"axustes.st.xerados"),val:stats.total||0,col:T.accent},{label:t(lang,"axustes.st.minutos"),val:stats.mins||0,col:T.info},{label:t(lang,"axustes.st.guia"),val:(ls.get("impro_dinamicas_v2",[])||[]).length,col:T.ok}].map((s,i)=>(
          <div key={i} style={{...S.panel,textAlign:"center",border:`1.5px solid ${s.col}44`}}><div style={{color:s.col,fontWeight:900,fontSize:"1.6rem",lineHeight:1}}>{s.val}</div><div style={{color:T.text3,fontSize:"0.7rem",marginTop:"0.25rem"}}>{s.label}</div></div>
        ))}
      </div>
      {(stats.total||0)===0&&<div style={{...S.panel,textAlign:"center",padding:"2rem",color:T.text4}}><p style={{fontSize:"1.5rem",margin:"0 0 0.5rem"}}>📊</p><p style={{margin:0}}>{t(lang,"axustes.st.baleiro")}</p></div>}
      {topCats.length>0&&<><p style={S.ptitle(T.accent)}>{t(lang,"axustes.catsMaisXeradas")}</p><div style={{display:"flex",flexDirection:"column",gap:"0.45rem",marginBottom:"1.25rem"}}>
        {topCats.map(([cat,n])=>(<div key={cat} style={{display:"flex",alignItems:"center",gap:"0.65rem"}}><span style={{color:T.text2,fontSize:"0.8rem",width:90,flexShrink:0}}>{CAT_ICONS[cat]||"◆"} {cat}</span><div style={{flex:1,height:8,background:T.bg3,borderRadius:4,overflow:"hidden"}}><div style={{height:"100%",width:`${(n/maxCat)*100}%`,background:T.accent,borderRadius:4,transition:"width 0.5s"}}/></div><span style={{color:T.accent,fontWeight:700,fontSize:"0.8rem",width:22,textAlign:"right",flexShrink:0}}>{n}</span></div>))}
      </div></>}
      {topDins.length>0&&<><p style={S.ptitle(T.warn)}>{t(lang,"axustes.dinsMaisUsadas")}</p><div style={{display:"flex",flexDirection:"column",gap:"0.45rem",marginBottom:"1rem"}}>
        {topDins.map(([din,n])=>(<div key={din} style={{display:"flex",alignItems:"center",gap:"0.65rem"}}><span style={{color:T.text2,fontSize:"0.8rem",flex:1,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{din}</span><div style={{width:80,height:8,background:T.bg3,borderRadius:4,overflow:"hidden",flexShrink:0}}><div style={{height:"100%",width:`${(n/maxDin)*100}%`,background:T.warn,borderRadius:4}}/></div><span style={{color:T.warn,fontWeight:700,fontSize:"0.8rem",width:22,textAlign:"right",flexShrink:0}}>{n}</span></div>))}
      </div></>}
      {(stats.total||0)>0&&<button onClick={resetStats} style={{...S.btn(T.bg3,T.text4),fontSize:"0.75rem"}}>{t(lang,"axustes.borrarEstatisticas")}</button>}
    </div>}
    {view==="idioma"&&<TabIdioma/>}
    {/* ⚠️ Estando dentro tamén se pode cambiar, sen pasar polo correo.
        É a mesma chamada que a da recuperación —`updateUser()`—, e sen
        isto a única forma de mudalo era o correo... que era xusto o que
        estaba roto. */}
    {view==="conta"&&<div style={{...S.panel}}>
      <p style={S.ptitle(T.accent)}>{t(lang,"axustes.contrasinal")}</p>
      {logueado
        ?<>
          <p style={{color:T.text3,fontSize:"0.78rem",margin:"0 0 0.6rem"}}>{user?.email}</p>
          {/* Nome de usuario: serve para entrar sen escribir o correo. */}
          <label style={{display:"block",color:T.text3,fontSize:"0.75rem",marginBottom:"0.25rem"}}>{t(lang,"auth.nomeUsuario")}</label>
          <div style={{display:"flex",gap:"0.4rem",marginBottom:"0.3rem"}}>
            <input value={usuarioNovo??(perfil?.usuario||"")} maxLength={24} autoCapitalize="none"
              onChange={e=>{setUsuarioNovo(e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g,""));setAvisoUsuario(null);}}
              aria-label={t(lang,"auth.nomeUsuario")} style={{...S.input,flex:1}}/>
            <button disabled={usuarioNovo===null||!FORMATO_USUARIO.test(normalizarUsuario(usuarioNovo))||usuarioNovo===perfil?.usuario}
              onClick={async()=>{const r=await cambiarUsuario(user.id,usuarioNovo);setAvisoUsuario(r.ok?{ok:true,m:"auth.usuarioGardado"}:{ok:false,m:r.erro});if(r.ok&&perfil)perfil.usuario=r.usuario;}}
              style={S.btn(T.accent)}>{t(lang,"grupos.gardar")}</button>
          </div>
          <p style={{color:avisoUsuario?(avisoUsuario.ok?T.ok:T.danger):T.text4,fontSize:"0.72rem",margin:"0 0 0.85rem"}}>
            {t(lang,avisoUsuario?avisoUsuario.m:"auth.usuarioAxudaEntrar")}
          </p>
          <NovoContrasinal/>
        </>
        :<p style={{color:T.text3,fontSize:"0.85rem",margin:0}}>{t(lang,"axustes.senConta")}</p>}
    </div>}
    {view==="backup"&&<div>
      <div style={{...S.panel,marginBottom:"0.75rem",border:`1.5px solid ${T.ok}33`}}><p style={S.ptitle(T.ok)}>{t(lang,"axustes.exportar")}</p><p style={{color:T.text2,fontSize:"0.85rem",lineHeight:1.6,marginBottom:"0.85rem"}}>{t(lang,"axustes.cp.exportarTxt")}</p><button onClick={exportAll} style={{...S.btn(T.ok,"#000"),width:"100%"}}>{t(lang,"axustes.exportarTodo")}</button></div>
      <div style={{...S.panel,marginBottom:"0.75rem",border:`1.5px solid ${T.info}33`}}><p style={S.ptitle(T.info)}>{t(lang,"axustes.importar")}</p><p style={{color:T.text2,fontSize:"0.85rem",lineHeight:1.6,marginBottom:"0.85rem"}}>{t(lang,"axustes.cp.importarTxt")}</p><label style={{...S.btn(T.info,"#000"),display:"block",textAlign:"center",cursor:"pointer",width:"100%",boxSizing:"border-box"}}>{t(lang,"axustes.importarJson")}<input type="file" accept=".json" onChange={importAll} style={{display:"none"}}/></label></div>
      {msg&&<div style={{...S.panel,background:msg.startsWith("✓")?T.ok+"1F":T.danger+"1F",border:`1px solid ${msg.startsWith("✓")?T.ok+"44":T.danger+"44"}`,color:msg.startsWith("✓")?T.ok:T.danger,fontSize:"0.85rem",marginBottom:"0.75rem"}}>{msg}</div>}

    </div>}
  </div>);
}

// Selector de idioma da interface.
//
// ⚠️ Aquí había tamén un bloque de exportar/importar traducións que chamaba
// a tres funcións inexistentes (buildTranslationExport, importTranslations,
// loadTranslations): restos dunha versión anterior. Non compilaba mal, pero
// tumbaba a app ao premer o botón. Ademais duplicaba o que xa fai
// Admin → Idiomas, que si funciona e é onde corresponde.
export function TabIdioma(){
  const {T}=useTheme();const S=mkS(T);
  const {lang,setLang}=useLang();

  return(<div>
    <p style={S.ptitle(T.accent)}>{t(lang,"axustes.idioma")}</p>
    <p style={{...S.caption,marginBottom:"0.9rem"}}>
      Os idiomas marcados como «só contido» aínda non teñen a interface
      traducida: verás os menús en castelán, pero os estímulos si na lingua
      escollida.
    </p>

    <div style={{display:"flex",flexDirection:"column",gap:"0.35rem"}}>
      {LANGS.map(L=>(
        <button key={L.id} onClick={()=>setLang(L.id)} style={{
          display:"flex",alignItems:"center",gap:"0.6rem",
          background:lang===L.id?T.accent+"22":T.bg3,
          borderStyle:"solid",borderWidth:1,
          borderColor:lang===L.id?T.accent:T.border,
          borderRadius:10,padding:"0.7rem 0.8rem",cursor:"pointer",
          color:lang===L.id?T.accent:T.text2,fontSize:"0.86rem",
          fontFamily:"inherit",textAlign:"left",minHeight:38}}>
          <Bandeira id={L.id} size={24}/>
          <span style={{flex:1}}>{L.nativo}</span>
          {!L.uiCompleta&&<span style={{fontSize:"0.68rem",color:T.text4}}>{t(lang,"axustes.soContido")}</span>}
          {lang===L.id&&<span style={{color:T.accent}}>✓</span>}
        </button>))}
    </div>

    <p style={{...S.caption,marginTop:"1rem"}}>
      Para traducir os estímulos ou a interface, vai a <strong>Admin → Idiomas</strong>.
    </p>
  </div>);
}
