import { useState } from 'react';
import { useTheme, mkS, useLang, t, TEMAS, TOKENS_EDITABLES, completarTema, contraste, avisosContraste } from '../core.jsx';

// Selector de temas + editor de tema propio.
//
// A personalización libre pode dar unha app ilexible, así que cada cor
// contrástase contra o seu fondo segundo WCAG 2.1: 4.5 para texto normal,
// 3 para elementos de interface. Non se bloquea gardar — avísase.

function Mostra({tema,nome,emoji,activo,onClick,lang}){
  return(
    <button onClick={onClick} title={nome} style={{
      background:tema.bg,borderStyle:"solid",borderWidth:activo?"2px":"1px",
      borderColor:activo?tema.accent:tema.border,borderRadius:12,
      padding:"0.7rem",cursor:"pointer",fontFamily:"inherit",textAlign:"left",
      display:"flex",flexDirection:"column",gap:"0.45rem",minHeight:92,
    }}>
      <div style={{display:"flex",alignItems:"center",gap:"0.35rem"}}>
        <span style={{fontSize:"0.9rem"}}>{emoji}</span>
        <span style={{color:tema.text,fontWeight:800,fontSize:"0.8rem"}}>{nome}</span>
        {activo&&<span style={{marginLeft:"auto",color:tema.accent,fontSize:"0.7rem"}}>✓</span>}
      </div>
      <div style={{background:tema.bg2,borderRadius:6,padding:"0.35rem 0.45rem"}}>
        <span style={{color:tema.text2,fontSize:"0.66rem"}}>{t(lang,"axustes.tema.panelExemplo")}</span>
      </div>
      <div style={{display:"flex",gap:3}}>
        {["accent","ok","warn","info","danger"].map(k=>
          <span key={k} style={{width:14,height:8,borderRadius:2,background:tema[k]}}/>)}
      </div>
    </button>
  );
}

export function SelectorTemas(){
  const {T,dark,temaId,escollerTema,propio,gardarPropio}=useTheme();
  const {lang}=useLang()||{};
  const S=mkS(T);
  const modo=dark?"escuro":"claro";
  const [editando,setEditando]=useState(false);
  const [borrador,setBorrador]=useState(()=>{
    const base=propio?.[modo]||TEMAS[0][modo];
    return Object.fromEntries(TOKENS_EDITABLES.map(tok=>[tok.id,base[tok.id]]));
  });

  const previa=completarTema(borrador,modo);
  const avisos=avisosContraste(previa);

  const gardar=()=>{
    gardarPropio({...(propio||{}),[modo]:borrador});
    escollerTema("propio");
    setEditando(false);
  };

  const cargarDe=tm=>{
    const base=tm[modo];
    setBorrador(Object.fromEntries(TOKENS_EDITABLES.map(x=>[x.id,base[x.id]])));
  };

  return(<div>
    <p style={S.ptitle(T.accent)}>{t(lang,"axustes.tema.titulo")}</p>
    <p style={{...S.caption,marginBottom:"0.75rem"}}>
      {t(lang,"axustes.tema.intro")}
    </p>

    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(150px,100%),1fr))",gap:"0.5rem",marginBottom:"0.8rem"}}>
      {TEMAS.map(tm=>
        <Mostra key={tm.id} tema={tm[modo]} nome={t(lang,tm.nome)} emoji={tm.emoji} lang={lang}
          activo={temaId===tm.id} onClick={()=>escollerTema(tm.id)}/>)}
      {propio&&propio[modo]&&
        <Mostra tema={completarTema(propio[modo],modo)} nome={t(lang,"axustes.tema.omeu")} emoji="🎨" lang={lang}
          activo={temaId==="propio"} onClick={()=>escollerTema("propio")}/>}
    </div>

    <p style={{...S.caption,marginBottom:"0.8rem"}}>
      {t(lang,TEMAS.find(tm=>tm.id===temaId)?.desc||"axustes.tema.personalizado")}
    </p>

    {!editando&&<button onClick={()=>setEditando(true)} style={S.btn(T.bg3,T.text2)}>🎨 {t(lang,"axustes.tema.crearOuEditar")}</button>}

    {editando&&<div style={{...S.panel,marginTop:"0.8rem",borderStyle:"solid",borderWidth:1,borderColor:T.accent+"44"}}>
      <p style={S.ptitle(T.accent)}>{t(lang,"axustes.tema.omeuVersion",{modo:t(lang,modo==="escuro"?"axustes.tema.noite":"axustes.tema.dia")})}</p>
      <p style={{...S.caption,marginBottom:"0.7rem"}}>
        {t(lang,"axustes.tema.editaAviso")}
      </p>

      <div style={{display:"flex",gap:"0.3rem",flexWrap:"wrap",marginBottom:"0.9rem"}}>
        <span style={{color:T.text4,fontSize:"0.72rem",alignSelf:"center"}}>{t(lang,"axustes.tema.partirDe")}</span>
        {TEMAS.map(tm=><button key={tm.id} onClick={()=>cargarDe(tm)} style={{...S.btn(T.bg3,T.text3),fontSize:"0.72rem",padding:"0.25rem 0.5rem"}}>{tm.emoji} {t(lang,tm.nome)}</button>)}
      </div>

      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(160px,100%),1fr))",gap:"0.5rem",marginBottom:"0.9rem"}}>
        {TOKENS_EDITABLES.map(tok=>{
          const aviso=avisos.find(a=>a.id===tok.id);
          return(<div key={tok.id}>
            <p style={{color:T.text3,fontSize:"0.72rem",margin:"0 0 0.2rem"}}>{t(lang,tok.label)}</p>
            <div style={{display:"flex",gap:"0.3rem",alignItems:"center"}}>
              <input type="color" value={borrador[tok.id]||"#000000"}
                onChange={e=>setBorrador(b=>({...b,[tok.id]:e.target.value}))}
                style={{width:34,height:34,padding:0,border:`1px solid ${T.border}`,borderRadius:6,background:"none",cursor:"pointer",flexShrink:0}}/>
              <input value={borrador[tok.id]||""}
                onChange={e=>setBorrador(b=>({...b,[tok.id]:e.target.value}))}
                style={{...S.input,marginBottom:0,fontFamily:"monospace",fontSize:"0.76rem"}}/>
            </div>
            {aviso&&<p style={{color:T.warn,fontSize:"0.68rem",margin:"0.2rem 0 0",lineHeight:1.35}}>
              {t(lang,"axustes.tema.contraste",{ratio:aviso.ratio.toFixed(1),min:aviso.min})}
            </p>}
          </div>);
        })}
      </div>

      {/* Vista previa real, coa paleta do borrador */}
      <div style={{background:previa.bg,borderRadius:12,padding:"0.9rem",marginBottom:"0.9rem",borderStyle:"solid",borderWidth:1,borderColor:previa.border}}>
        <p style={{color:previa.text,fontWeight:800,fontSize:"0.95rem",margin:"0 0 0.5rem"}}>{t(lang,"axustes.tema.vistaPrevia")}</p>
        <div style={{background:previa.bg2,borderRadius:8,padding:"0.7rem",marginBottom:"0.5rem"}}>
          <p style={{color:previa.text2,fontSize:"0.8rem",margin:"0 0 0.5rem"}}>{t(lang,"axustes.tema.textoNormal")}</p>
          <div style={{display:"flex",gap:"0.3rem",flexWrap:"wrap"}}>
            <span style={{background:previa.accent,color:previa.bg,borderRadius:6,padding:"0.25rem 0.5rem",fontSize:"0.72rem",fontWeight:700}}>{t(lang,"axustes.tema.accion")}</span>
            <span style={{background:previa.ok+"22",color:previa.ok,borderRadius:6,padding:"0.25rem 0.5rem",fontSize:"0.72rem"}}>{t(lang,"axustes.tema.token.ok")}</span>
            <span style={{background:previa.warn+"22",color:previa.warn,borderRadius:6,padding:"0.25rem 0.5rem",fontSize:"0.72rem"}}>{t(lang,"axustes.tema.token.warn")}</span>
            <span style={{background:previa.danger+"22",color:previa.danger,borderRadius:6,padding:"0.25rem 0.5rem",fontSize:"0.72rem"}}>{t(lang,"axustes.tema.token.danger")}</span>
          </div>
        </div>
        <p style={{color:previa.text3,fontSize:"0.72rem",margin:0}}>{t(lang,"axustes.tema.textoSecundario")}</p>
      </div>

      {avisos.length>0&&<div style={{background:T.warn+"12",borderStyle:"solid",borderWidth:1,borderColor:T.warn+"44",borderRadius:8,padding:"0.7rem",marginBottom:"0.8rem"}}>
        <p style={{color:T.warn,fontSize:"0.78rem",fontWeight:700,margin:"0 0 0.25rem"}}>{t(lang,avisos.length===1?"axustes.tema.corPoucoLexible":"axustes.tema.coresPoucoLexibles",{n:avisos.length})}</p>
        <p style={{color:T.text3,fontSize:"0.73rem",margin:0,lineHeight:1.45}}>
          {t(lang,"axustes.tema.avisoLista",{lista:avisos.map(a=>t(lang,a.label)).join(", ")})}
        </p>
      </div>}

      <div style={{display:"flex",gap:"0.4rem",flexWrap:"wrap"}}>
        <button onClick={gardar} style={S.btn(T.ok,"#000")}>{t(lang,"axustes.tema.gardarAplicar")}</button>
        <button onClick={()=>setEditando(false)} style={S.btn(T.bg3,T.text2)}>{t(lang,"comun.cancelar")}</button>
        {propio&&<button onClick={()=>{if(confirm(t(lang,"axustes.tema.confirmarBorrar"))){gardarPropio(null);escollerTema("impro");setEditando(false);}}} style={{...S.btn(T.bg3,T.danger),marginLeft:"auto"}}>{t(lang,"axustes.tema.borrarOMeu")}</button>}
      </div>
    </div>}
  </div>);
}
