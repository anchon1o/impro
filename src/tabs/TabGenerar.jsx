// ============================================================
// tabs/TabGenerar.jsx — Xerar: palabras, escena, reto e favoritos
// ============================================================

import { useState, useEffect, useRef } from 'react';
import { useAuth, t, useLang, useTheme, useEstimulos, UID, pick, ls, trackGen, mkS, Spotlight, useViewport, FONT_UI} from '../core.jsx';
import { trackGenSupa, saveFavoritos, sincronizarFavoritos } from '../db.js';
import { listaNivel } from '../estimulos.js';
import { IconaCat, Ic, corCat } from '../iconosCat.jsx';
import { XeradorEscena } from './XeradorEscena.jsx';
// R10a · Reto xa non é unha área: é un modo máis desta pantalla.
import { ModoReto } from './ModoReto.jsx';
// R10b · A Wikipedia como categoría. Ver `src/wiki.js`: NON se pode
// usar `Especial:Aleatoria` —é HTML e sen CORS— e non se pide na rede
// ao premer, senón dunha reserva local, para que funcione nun local
// con mal wifi.
import * as wiki from '../wiki.js';

// ⚠️ O nivel lémbrase: quen xoga en «enrevesado» non quere escollelo
// cada vez que entra. Compárteno Xerar, Escena, Reto e En directo.
export const nivelGardado=()=>ls.get("impro_nivel","simple")==="plus"?"plus":"simple";
export const gardarNivel=v=>ls.set("impro_nivel",v);

export function SelectorNivel({nivel,setNivel,T,lang}){
  return(<div role="group" aria-label={t(lang,"xerar.nivel.titulo")} style={{display:"flex",background:T.bg3,borderRadius:10,padding:3,gap:2}}>
    {["simple","plus"].map(v=>(
      <button key={v} onClick={()=>{setNivel(v);gardarNivel(v);}} aria-pressed={nivel===v} style={{background:nivel===v?T.bg2:"transparent",color:nivel===v?T.text:T.text3,border:"none",borderRadius:8,padding:"0 0.8rem",minHeight:36,fontSize:"0.8rem",fontWeight:650,fontFamily:FONT_UI,cursor:"pointer",boxShadow:nivel===v?"0 1px 4px rgba(0,0,0,0.15)":"none",whiteSpace:"nowrap"}}>{t(lang,`xerar.nivel.${v}`)}</button>
    ))}
  </div>);
}

// Os estímulos dunha categoría co que a persoa engadiu, cambiou ou
// borrou. ⚠️ Os cambios gárdanse polo ÍNDICE na lista completa do nivel,
// así que primeiro aplícanse sobre ela e só despois se filtra ás
// rebuscadas; ao revés, os índices apuntarían a outra palabra.
export function estimulosDe(ESTIMULOS,cat,nivel){
  const d=ESTIMULOS[cat]||{simple:[],plus:[]};
  const base=nivel==="plus"&&d.plus?.length>0?d.plus:(d.simple||[]);
  const meus=ls.get("impro_user_stimuli",{});
  const edits=meus[`${cat}_edits`]?.[nivel]||{};
  const fóra=new Set(meus[`${cat}_deleted`]?.[nivel]||[]);
  const valen=new Set(listaNivel(d,nivel));
  return [...base.map((x,i)=>fóra.has(i)||!valen.has(x)?null:(edits[i]||x)).filter(Boolean),...(meus[cat]?.[nivel]||[])];
}

// Saca unha palabra sen repetir as últimas: con 120 palabras ao chou puro
// sae repetida unha de cada doce nunha función, e na sala nótase.
const recentes={};
export function sacarEstimulo(lista,cat){
  if(!lista.length)return null;
  const r=recentes[cat]||(recentes[cat]=[]);
  const libres=lista.filter(x=>!r.includes(x));
  const raw=pick(libres.length?libres:lista);
  r.push(raw);while(r.length>Math.min(25,Math.floor(lista.length/2)))r.shift();
  const isIdea=raw.endsWith("👥");
  return {word:(isIdea?raw.slice(0,-2):raw).trim(),isIdea};
}

export function TabGenerar({onStimulus}){
  const {T}=useTheme();const S=mkS(T);
  const {data:ESTIMULOS,cats:CATS_DB}=useEstimulos();
  // ⚠️ Só categorías CON palabras: unha baleira sería un botón mudo.
  const CATS=(CATS_DB.length?CATS_DB.map(c=>c.id):Object.keys(ESTIMULOS)).filter(c=>ESTIMULOS[c]);
  // ⚠️ Vai ao final e distínguese: non é unha categoría do corpus, é
  // unha fonte externa que pode estar baleira. Mesturala como unha máis
  // faría que un fallo de rede parecese que se perderon estímulos.
  const WIKI="WIKIPEDIA";
  const CATS_TODAS=[...CATS,WIKI];
  const nomeDe=id=>id===WIKI?"Wikipedia":(CATS_DB.find(c=>c.id===id)?.nome||id);
  const [nivel,setNivel]=useState(nivelGardado);
  const [sel,setSel]=useState(null);
  const [spotlight,setSpotlight]=useState(null);
  const [favoritos,setFavoritos]=useState(()=>ls.get("impro_favoritos",[]));
  const [view,setView]=useState("cats");
  const [gardado,setGardado]=useState(false);
  const {logueado,user}=useAuth();
  // Ao entrar coa conta, fúndense os favoritos deste dispositivo cos da nube.
  useEffect(()=>{if(!logueado)return;let vivo=true;sincronizarFavoritos().then(r=>{if(vivo)setFavoritos(r.estimulos);});return()=>{vivo=false;};},[logueado,user?.id]);
  const {lang}=useLang()||{};
  const [wikiN,setWikiN]=useState(()=>wiki.cantos(lang));
  // ⚠️ Repóñese ao abrir, non ao premer: cando alguén preme o botón
  // está diante do público e non pode esperar a unha petición.
  useEffect(()=>{let vivo=true;wiki.repoñer(lang).then(()=>{if(vivo)setWikiN(wiki.cantos(lang));});return()=>{vivo=false;};},[lang]);

  // As categorías caben nunha pantalla sen desprazar, igual que a
  // botonera de inicio. `h||800` porque `innerHeight` pode ser undefined
  // nalgunhas webviews e daría NaN.
  const {w:anchoG,h:altoG,esMovil}=useViewport();
  const colsCat=anchoG<340?2:anchoG<560?3:anchoG<900?4:5;
  const filasCat=Math.ceil((CATS_TODAS.length||1)/colsCat);
  const GAPC=esMovil?7:10;
  const RESERVAC=esMovil?225:250;      // cabeceira + controis de arriba
  const libreCat=Math.max(200,(altoG||800)-RESERVAC-GAPC*(filasCat-1));
  const altoCat=Math.max(76,Math.min(190,libreCat/filasCat));
  const szCat=Math.round(Math.max(24,Math.min(46,altoCat*0.36)));

  const getList=cat=>estimulosDe(ESTIMULOS,cat,nivel);
  const sacar=cat=>sacarEstimulo(getList(cat),cat);
  const generate=cat=>{
    setGardado(false);
    if(cat===WIKI){
      // ⚠️ Sácase da reserva, non da rede. Se está baleira dise, en vez
      // de deixar o botón sen facer nada.
      const w=wiki.tomar(lang);
      setWikiN(wiki.cantos(lang));
      if(!w){setSel({cat,word:null,isIdea:false,baleiro:true});setSpotlight(null);return;}
      // ⚠️ `w` xa non é unha cadea: é {t,l,d,url}. `word` segue sendo o
      // título limpo —o que se di en voz alta— e a ficha vai aparte.
      const s={cat,word:w.l,isIdea:false,wiki:w};
      setSel(s);setSpotlight(s);onStimulus?.({word:w.l,category:nomeDe(cat)});trackGen(cat);trackGenSupa(cat);
      return;
    }
    const r=sacar(cat);if(!r)return;
    const s={cat,...r};setSel(s);setSpotlight(s);onStimulus?.({word:r.word,category:nomeDe(cat)});trackGen(cat);trackGenSupa(cat);};
  // ⚠️ «Ao chou» só conta coa Wikipedia se hai reserva: senón, unha de
  // cada quince pulsacións non faría nada.
  const generateRandom=()=>generate(pick(wikiN>0?CATS_TODAS:CATS));
  // Favoritos: localStorage xa, e na conta se hai sesión (ver db.js).
  const saveFav=item=>setFavoritos(prev=>{const u=[{...item,id:UID(),nivel,ts:Date.now()},...prev];saveFavoritos(u);return u;});
  const removeFav=id=>{const u=favoritos.filter(f=>f.id!==id);setFavoritos(u);saveFavoritos(u);};
  // ⚠️ «Borrar todos» non se pode desfacer e agora tamén borra na conta.
  const borrarTodosFav=()=>{if(!window.confirm(t(lang,"xerar.confirmarBorrarFavs")))return;setFavoritos([]);saveFavoritos([]);};
  const MODOS=[["cats","dado",t(lang,"xerar.categorias")],["scene","persoas",t(lang,"xerar.escena")],["reto","raio",t(lang,"reto")],["favs","corazon",String(favoritos.length)]];

  return(<div>
    {spotlight&&<Spotlight word={spotlight.word} category={nomeDe(spotlight.cat)} onClose={()=>setSpotlight(null)}/>}
    {/* R10a · Catro modos: unha palabra → unha escena → un exercicio. */}
    <div style={{display:"flex",background:T.bg3,borderRadius:12,padding:3,gap:2,marginBottom:"0.6rem"}}>
      {MODOS.map(([v,ic,l])=>(
        <button key={v} onClick={()=>setView(v)} aria-pressed={view===v} aria-label={v==="favs"?`${t(lang,"xerar.favoritos")} (${l})`:undefined} style={{flex:v==="favs"?"0 0 auto":1,background:view===v?T.bg2:"transparent",color:view===v?T.text:T.text3,border:"none",borderRadius:10,minHeight:42,padding:"0 0.7rem",fontSize:"0.84rem",fontWeight:700,fontFamily:FONT_UI,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:"0.35rem",boxShadow:view===v?"0 1px 4px rgba(0,0,0,0.15)":"none",whiteSpace:"nowrap"}}><Ic n={ic} size={17} cor={view===v?T.accent:undefined}/><span>{l}</span></button>
      ))}
    </div>
    {view!=="favs"&&<div style={{display:"flex",gap:"0.5rem",marginBottom:"0.75rem",alignItems:"center"}}>
      <SelectorNivel nivel={nivel} setNivel={setNivel} T={T} lang={lang}/>
      <div style={{flex:1}}/>
      {view==="cats"&&<button onClick={generateRandom} style={{...S.btn(T.accent),minHeight:42,display:"flex",alignItems:"center",gap:"0.4rem"}}><Ic n="dado"/>{t(lang,"xerar.aoChou")}</button>}
    </div>}

    {/* R10a · O nivel e a lista de estímulos veñen de aquí: Reto tiña os
        seus e podían discrepar cos de Xerar (os engadidos polo usuario
        non chegaban ao sorteo). */}
    {view==="reto"&&<ModoReto getList={getList} nomeDe={nomeDe}/>}
    {view==="scene"&&<XeradorEscena sacar={sacar} cats={CATS} nomeDe={nomeDe} nivel={nivel} onEstimulo={onStimulus} onFav={saveFav}/>}

    {view==="favs"&&(<div>
      {favoritos.length===0?<div style={{...S.panel,textAlign:"center",padding:"2rem"}}><p style={{color:T.text3,margin:0}}>{t(lang,"xerar.senFavoritos")}</p></div>
      :<div style={{display:"flex",flexDirection:"column",gap:"0.45rem"}}>
        {favoritos.map(f=>(<div key={f.id} style={{...S.panel,padding:"0.5rem 0.4rem 0.5rem 0.8rem",display:"flex",alignItems:"center",gap:"0.75rem"}}>
          <IconaCat cat={f.cat} size={22} cor={corCat(T,f.cat)}/>
          <button onClick={()=>setSpotlight(f)} style={{flex:1,minWidth:0,background:"none",border:"none",padding:0,textAlign:"left",cursor:"pointer",fontFamily:FONT_UI}}><span style={{display:"block",color:T.text3,fontSize:"0.72rem"}}>{nomeDe(f.cat)}</span><span style={{color:T.text,fontWeight:700,fontSize:"0.95rem"}}>{f.word}</span></button>
          <button onClick={()=>removeFav(f.id)} aria-label={t(lang,"xerar.quitarPeza",{n:f.word})} style={{background:"none",border:"none",color:T.text3,cursor:"pointer",width:40,height:40}}><Ic n="x"/></button>
        </div>))}
        <button onClick={borrarTodosFav} style={{...S.btn(T.bg3,T.text3),fontSize:"0.8rem",minHeight:38}}>{t(lang,"xerar.borrarTodos")}</button>
      </div>}
    </div>)}

    {view==="cats"&&(<>
      {/* R10 · Mesma idea que a botonera de inicio: o icono é o que se
          recoñece de lonxe, e a reixa reparte o alto dispoñible. */}
      <div style={{display:"grid",gridTemplateColumns:`repeat(${colsCat},minmax(0,1fr))`,gap:GAPC}}>
        {CATS_TODAS.map(cat=>{const cor=corCat(T,cat);const seca=cat===WIKI&&wikiN===0;return(
          <button key={cat} onClick={()=>generate(cat)} style={{background:sel?.cat===cat?cor+"1F":T.bg2,borderStyle:"solid",borderWidth:1.5,borderColor:sel?.cat===cat?cor:T.border,borderRadius:14,padding:"0.4rem 0.3rem",color:T.text,cursor:"pointer",textAlign:"center",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"0.4rem",height:altoCat,opacity:seca?0.55:1,transition:"background 0.15s, border-color 0.15s",fontFamily:FONT_UI}}>
            <IconaCat cat={cat} size={szCat} cor={cor}/>
            <span style={{fontWeight:700,fontSize:altoCat>110?"0.88rem":"0.78rem",lineHeight:1.15,maxWidth:"100%",overflow:"hidden",textOverflow:"ellipsis"}}>{nomeDe(cat)}</span>
          </button>
        );})}
      </div>
      {/* ⚠️ Reserva baleira: dise o que pasa e ofrécese reintentar, en
          vez de deixar un botón que non fai nada. É o único caso en que
          unha categoría pode non ter contido. */}
      {sel&&sel.baleiro&&(<div style={{marginTop:"1.25rem",...S.panel,borderStyle:"solid",borderWidth:1.5,borderColor:T.danger+"44",textAlign:"center"}}>
        <p style={{color:T.text2,fontSize:"0.86rem",margin:"0 0 0.6rem",lineHeight:1.5}}>
          {t(lang,"xerar.senReserva")}
        </p>
        <button onClick={async()=>{await wiki.repoñer(lang,{forzar:true});setWikiN(wiki.cantos(lang));setSel(null);}} style={{...S.btn(T.accent),minHeight:38}}>↻ {t(lang,"comun.reintentar")}</button>
      </div>)}
      {sel&&!sel.baleiro&&!spotlight&&(<div style={{marginTop:"1.25rem",...S.panel,borderStyle:"solid",borderWidth:1.5,borderColor:T.accent+"22",textAlign:"center"}}>
        <div style={{display:"flex",justifyContent:"center",gap:"0.5rem",marginBottom:"0.4rem",alignItems:"center"}}>
          <p style={{color:T.accent,fontSize:"0.8rem",fontWeight:700,margin:0}}>{nomeDe(sel.cat)}</p>
          {sel.isIdea&&<span style={S.tag(T.ok)}>{t(lang,"xerar.grupo")}</span>}
        </div>
        <p style={{color:T.text,fontSize:"1.8rem",fontWeight:800,margin:sel.wiki?"0 0 0.35rem":"0 0 0.75rem",cursor:"pointer"}} onClick={()=>setSpotlight(sel)}>{sel.word}</p>
        {/* ⚠️ A ficha só para a Wikipedia, e debaixo da palabra, non no
            canto dela: o estímulo segue sendo a palabra. A descrición
            falta a miúdo na Wikipedia galega, e cando falta non se pon
            nada: unha liña baleira di menos ca ningunha liña. */}
        {sel.wiki&&<>
          {sel.wiki.d&&<p style={{color:T.text3,fontSize:"0.84rem",lineHeight:1.5,margin:"0 0 0.75rem",fontStyle:"italic"}}>{sel.wiki.d}</p>}
          {!sel.wiki.d&&<div style={{height:"0.4rem"}}/>}
        </>}
        <div style={{display:"flex",gap:"0.5rem",justifyContent:"center",flexWrap:"wrap"}}>
          {sel.wiki&&<a href={sel.wiki.url} target="_blank" rel="noopener noreferrer"
            style={{...S.btn(T.accent),textDecoration:"none",display:"inline-block",minHeight:38,lineHeight:"1.4rem"}}>
            {t(lang,"xerar.lerNaWikipedia")}</a>}
          <button onClick={()=>generate(sel.cat)} style={{...S.btn(T.accent),minHeight:42}}><Ic n="dado"/> {t(lang,"xerar.outra")}</button>
          <button onClick={()=>setSpotlight(sel)} style={{...S.btn(T.bg3,T.text2),minHeight:42}}><Ic n="ampliar"/> {t(lang,"xerar.pantallaChea")}</button>
          <button onClick={()=>{if(!gardado){saveFav(sel);setGardado(true);}}} style={{...S.btn(T.bg3,gardado?T.ok:T.text2),minHeight:42}}><Ic n={gardado?"tic":"corazon"}/> {t(lang,gardado?"comun.gardado":"xerar.gardarFav")}</button>
        </div>
      </div>)}
    </>)}
  </div>);
}
