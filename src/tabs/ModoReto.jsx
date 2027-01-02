// ============================================================
// tabs/ModoReto.jsx
// R10a · Antes era `tabs/TabReto.jsx`, unha área propia da botonera.
//
// ⚠️ Reto e Xerar eran a mesma cousa por dúas portas: os dous escollen
// estímulos ao chou e os dous teñen o seu selector de nivel. É
// exactamente o erro de B16 (Reto e Guía discrepando sobre que
// dinámicas existían) e o de Sesións/escaletas editables en dous
// sitios. Agora Reto é un MODO dentro de Xerar e xa non existe como
// área: unha soa porta.
//
// O que se perdeu a propósito:
//   · o selector de nivel propio → vén de Xerar por `nivel`
//   · a súa lista de estímulos propia → vén de Xerar por `getList`
//
// Ese segundo cambio arranxa unha discrepancia real: Reto lía o
// catálogo pelado e ignoraba os estímulos engadidos, editados ou
// borrados polo usuario, así que Xerar e Reto podían sortear listas
// distintas. Agora sortean a mesma.
// ============================================================

import { useState } from 'react';
import { orixinal, clavePersoas } from '../dinamicasIdioma.js';
import { useTheme, useLang, t, pick, trackDin, mkS, colorTipo, useDinamicas, AvisoDinamicas } from '../core.jsx';
import { IconaCat, Ic, corCat } from '../iconosCat.jsx';
import { LevarAEscaleta } from './LevarAEscaleta.jsx';

// Normaliza pasos/variantes: no editor gárdanse como array, pero filas
// antigas ou importadas poden vir como texto con saltos de liña.
const comoLista=v=>Array.isArray(v)?v:(typeof v==='string'&&v.trim()?v.split('\n').map(s=>s.trim()).filter(Boolean):[]);

// ¿Ten esta dinámica algo que amosar máis alá do nome e a descrición?
const hayInstrucciones=d=>!!d&&(comoLista(d.pasos).length>0||!!d.objetivo||comoLista(d.variantes).length>0||!!d.notas||!!d.participantes);

export function ModoReto({getList,nomeDe}){
  const {T}=useTheme();const S=mkS(T);
  const {lang}=useLang()||{};
  const [reto,setReto]=useState(null);
  const [ver,setVer]=useState(false);
  const [levar,setLevar]=useState(false);
  // Mesma fonte que a Guía, literalmente o mesmo hook. Antes lía só de
  // localStorage, polo que Reto e Guía discrepaban sobre que existía (B16).
  const {dinamicas,cargando,motivo,recargar}=useDinamicas();
  const genReto=()=>{
    const din=pick(dinamicas);
    if(!din)return;
    trackDin(orixinal(din).nombre);
    const opts=[["RELACIÓN","LUGAR","EMOCIÓN"],["ACCIÓN","ESTILO"],["OBJETO","EMOCIÓN","FRASE"],["PROFESIÓN","OBJETIVO"],["LUGAR","DUDA"],["SUPERPODER","PROFESIÓN"],["ÉPOCA","RELACIÓN"]];
    // ⚠️ Unha categoría do sorteo pode non existir no idioma activo: aí
    // `getList` devolve [] e `pick` daría undefined. Fíltranse en vez de
    // amosar un estímulo baleiro.
    const estimulos=(pick(opts.filter(o=>o.some(c=>getList(c)?.length)))||[]).map(cat=>({cat,word:pick(getList(cat))})).filter(e=>!!e.word).map(e=>({...e,word:e.word.replace("👥","").trim()}));
    setVer(false);
    setReto({din,estimulos});
  };
  const sen=!cargando&&dinamicas.length===0;
  const parado=sen||cargando;
  const d=reto?.din;
  const cor=d?(colorTipo(T,d.tipo)||T.accent):T.accent;
  const botonXerar=(k)=><button onClick={genReto} disabled={parado} style={{...S.btn(T.accent),flex:1,minHeight:50,fontSize:"1rem",opacity:parado?0.4:1,display:"flex",alignItems:"center",justifyContent:"center",gap:"0.5rem"}}><Ic n="raio" size={19}/>{t(lang,k)}</button>;
  const titulo=x=><p style={{color:T.text3,fontSize:"0.8rem",fontWeight:700,margin:"1rem 0 0.4rem"}}>{x}</p>;
  return(<div>
    <AvisoDinamicas motivo={cargando?null:motivo} baleiro={sen} onRecargar={recargar}/>
    {!reto&&<div style={S.panel}>
      <p style={{color:T.text2,lineHeight:1.55,margin:"0 0 1rem",fontSize:"0.95rem"}}>{t(lang,"reto.intro")}</p>
      {/* Sen catálogo non hai nada que sortear: mellor desactivar que
          deixar un botón que non fai nada ao premelo. */}
      <div style={{display:"flex"}}>{botonXerar("reto.xerar")}</div>
    </div>}
    {reto&&(<div style={{animation:"fadeIn 0.35s ease"}}>
      <div style={{...S.panel,borderStyle:"solid",borderWidth:1.5,borderColor:cor+"66"}}>
        <div style={{display:"flex",gap:"0.5rem",alignItems:"center",marginBottom:"0.45rem"}}>
          <span style={S.tag(cor)}>{d.tipo}</span>
          <span style={{color:T.text3,fontSize:"0.84rem"}}><Ic n="reloxo" size={15}/> {d.duracion} min</span>
        </div>
        <p style={{color:T.text,fontWeight:850,fontSize:"1.4rem",lineHeight:1.15,margin:"0 0 0.4rem"}}>{d.nombre}</p>
        {d.descripcion&&<p style={{color:T.text2,fontSize:"0.9rem",margin:0,lineHeight:1.5}}>{d.descripcion}</p>}
        {reto.estimulos.length>0&&<>
          {titulo(t(lang,"reto.estimulos"))}
          <div style={{display:"grid",gap:"0.4rem"}}>
            {reto.estimulos.map((e,i)=>(<div key={i} style={{display:"flex",gap:"0.65rem",alignItems:"center",background:T.bg3,borderRadius:10,padding:"0.5rem 0.75rem"}}>
              <IconaCat cat={e.cat} size={22} cor={corCat(T,e.cat)}/>
              <span><span style={{display:"block",color:T.text3,fontSize:"0.72rem"}}>{nomeDe?nomeDe(e.cat):e.cat}</span><span style={{color:T.text,fontWeight:700,fontSize:"1rem"}}>{e.word}</span></span>
            </div>))}
          </div>
        </>}
        {hayInstrucciones(d)&&<button onClick={()=>setVer(v=>!v)} aria-expanded={ver} style={{background:"none",border:"none",padding:0,marginTop:"0.6rem",minHeight:40,cursor:"pointer",color:cor,fontSize:"0.88rem",fontWeight:700,fontFamily:"inherit"}}><Ic n={ver?"arriba":"abaixo"} size={16}/> {t(lang,ver?"reto.ocultar":"reto.ver")}</button>}
        {ver&&<div style={{animation:"slideUp 0.25s ease"}}>
          {d.participantes&&<p style={{color:T.text3,fontSize:"0.84rem",margin:"0 0 0.5rem"}}><Ic n="persoas" size={15}/> {clavePersoas(d.participantes)?t(lang,clavePersoas(d.participantes)):d.participantes}</p>}
          {comoLista(d.pasos).length>0&&<>{titulo(t(lang,"reto.pasos"))}<ol style={{margin:0,paddingLeft:"1.25rem",color:T.text2,fontSize:"0.9rem",lineHeight:1.5}}>{comoLista(d.pasos).map((p,i)=><li key={i} style={{marginBottom:"0.3rem"}}>{p}</li>)}</ol></>}
          {d.objetivo&&<>{titulo(t(lang,"reto.obxectivo"))}<p style={{color:T.text2,fontSize:"0.9rem",margin:0,lineHeight:1.5}}>{d.objetivo}</p></>}
          {comoLista(d.variantes).length>0&&<>{titulo(t(lang,"reto.variantes"))}<ul style={{margin:0,paddingLeft:"1.1rem",color:T.text2,fontSize:"0.88rem",lineHeight:1.5}}>{comoLista(d.variantes).map((v,i)=><li key={i}>{v}</li>)}</ul></>}
          {d.notas&&<p style={{color:T.text3,fontSize:"0.86rem",margin:"1rem 0 0",lineHeight:1.5}}>{d.notas}</p>}
          {d.licencia&&<p style={{background:T.danger+"1A",borderRadius:10,padding:"0.7rem",color:T.danger,fontSize:"0.84rem",margin:"1rem 0 0",lineHeight:1.5}}>{d.licencia}</p>}
          {d.autoria&&<p style={{color:T.text3,fontSize:"0.8rem",margin:"1rem 0 0"}}><strong>{t(lang,"reto.autoria")}:</strong> {d.autoria}</p>}
          {d.fuente&&<p style={{color:T.text4,fontSize:"0.76rem",margin:"0.3rem 0 0"}}>{t(lang,"reto.fonte",{n:d.fuente})}</p>}
        </div>}
      </div>
      <div style={{display:"flex",gap:"0.45rem",marginTop:"0.6rem"}}>
        {botonXerar("reto.outro")}
        <button onClick={()=>setLevar(true)} aria-label={t(lang,"escena.levar")} title={t(lang,"escena.levar")} style={{...S.btn(T.bg3,T.text2),width:50,minHeight:50,padding:0,display:"grid",placeItems:"center"}}><Ic n="lista" size={20}/></button>
      </div>
    </div>)}
    {levar&&<LevarAEscaleta dinamica={d} estimulo={reto.estimulos.map(e=>e.word).join(" · ")} onPechar={()=>setLevar(false)}/>}
  </div>);
}
