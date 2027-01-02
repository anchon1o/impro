import { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { useTheme, useAuth, mkS, ls, useLang, t} from '../core.jsx';
import { TIPOS_EVENTO, tipoEvento, listarEventos, gardarEvento, borrarEvento,
         formatarData, agruparPorMes, hoxeISO,
         semanasDoMes, eventosDoDia, meses as nomesMes, diasSemana } from '../eventos.js';
import { cargarUniverso } from '../universo.js';
import { UniversoMapa } from './UniversoMapa.jsx';
import { situarEvento, ics } from '../rede.js';
import { Ic } from '../iconosCat.jsx';
import { datosDeEvento } from '../cartel.js';

const CrearCartel = lazy(() => import('./CrearCartel.jsx'));

// Axenda de eventos. Área propia no menú principal.
//
// Tres niveis de acceso:
//   · sen conta  → ver o calendario
//   · con conta  → suxerir eventos, que quedan pendentes de revisión
//   · admin      → publicar directo e moderar (en Admin → Axenda)
//
// Os eventos vincúlanse a entradas de Universo (quen organiza e onde), que
// é o que fai que a axenda non sexa unha lista solta.

const SEN=[];

export function TabAxenda({ entradas: entradasProp }) {
  const {T}=useTheme(); const S=mkS(T);
  const {logueado,esAdmin,user}=useAuth();
  const [eventos,setEventos]=useState([]);
  const [cargando,setCargando]=useState(true);
  const [erro,setErro]=useState('');
  const [filtro,setFiltro]=useState('todos');
  const [pasados,setPasados]=useState(false);
  const {lang}=useLang();
  const [edit,setEdit]=useState(null);
  const [msg,setMsg]=useState('');
  const [entradas,setEntradas]=useState(entradasProp||[]);
  // ⚠️ O calendario é a vista por defecto. A lista só compensa cando
  // hai moitas cousas cargadas; para ver «que hai este mes», o
  // calendario responde dun golpe de vista.
  const [vista,setVista]=useState('calendario');       // calendario | lista
  const hoxe=new Date();
  const [mes,setMes]=useState({ano:hoxe.getFullYear(),mes:hoxe.getMonth()});
  const [diaSel,setDiaSel]=useState(null);

  // Se non veñen por prop, cárganse: a pestana é independente de Universo.
  useEffect(()=>{
    if(entradasProp&&entradasProp.length)return;
    cargarUniverso().then(r=>setEntradas(r?.entradas||[]));
  },[entradasProp]);

  const cargar=()=>{
    setCargando(true);
    // ⚠️ Cárganse sempre TODOS. O calendario ten que amosar os pasados
    // —  un mes con ocos onde houbo cousas non ten sentido—  e a lista
    // filtra despois. Antes a consulta xa viña filtrada e por iso un
    // evento pasado non aparecía en ningures.
    listarEventos({incluirPasados:true}).then(r=>{
      setEventos(Array.isArray(r)?r:(r?.eventos||[]));
      setErro(r?.erro||'');
      setCargando(false);
    });
  };
  useEffect(cargar,[]);

  const ficha=id=>(entradas||[]).find(e=>e.id===id);
  const porTipo=eventos.filter(e=>filtro==='todos'||e.tipo===filtro);
  // ⚠️ O COMENTARIO DE AQUÍ DICÍA UNHA COUSA E O CÓDIGO FACÍA OUTRA.
  //
  // Dicía «o calendario amosa sempre todos», e a nota da pantalla
  // repetíao. Pero o calendario usaba a MESMA lista filtrada cá lista,
  // así que cos pasados sen marcar desaparecían tamén do calendario. E
  // a casa para marcalos só se vía na vista de lista, así que desde o
  // calendario —que é a vista por defecto— non había forma nin de velos
  // nin de saber que existía a opción.
  //
  // Agora:
  //   · o CALENDARIO amosa sempre todos; os pasados van atenuados se a
  //     casa está sen marcar. Un mes con ocos onde houbo cousas segue
  //     sen ter sentido, que era o argumento bo do comentario vello.
  //   · a LISTA si os agocha, porque unha lista de cousas que xa
  //     pasaron non é o que se vai mirar.
  //   · e a casa vese nas DÚAS vistas.
  //
  // ⚠️ `hoxeISO` xa vén de eventos.js e é unha FUNCIÓN. Declarar aquí
  // unha constante co mesmo nome tapábaa e rompía o resto do ficheiro.
  const dataDe=e=>e.dataInicio||e.data_inicio||e.data||e.fecha||'';
  // ⚠️ Sen data NON conta como pasado. Unha cadea baleira é menor que
  // calquera data, así que `''<hoxe` daba `true` e un evento ao que lle
  // faltase a data desaparecía da lista **en silencio**: nin erro, nin
  // aviso, nin forma de atopalo. Mellor que se vexa e se note que lle
  // falta algo.
  const xaPasou=e=>{const d=dataDe(e);return !!d&&d<hoxeISO();};
  const lista=pasados?porTipo:porTipo.filter(e=>!xaPasou(e));
  // O calendario non filtra nunca.
  const listaCal=porTipo;
  const meses=agruparPorMes(vista==='calendario'?listaCal:lista,lang);
  const puntos=useMemo(()=>lista.map(ev=>({...situarEvento(ev,entradas),ev,cando:formatarData(ev.dataInicio,ev.dataFin,lang)})),[eventos,entradas,filtro,pasados,lang]);
  const aoCalendario=e=>{
    const lug=ficha(e.lugarId);
    const u=URL.createObjectURL(new Blob([ics(e,[lug?.nome,lug?.enderezo||lug?.datos?.enderezo,e.cidade].filter(Boolean).join(', '))],{type:'text/calendar'}));
    const a=document.createElement('a');a.href=u;a.download=`${e.titulo.replace(/[^\p{L}\p{N} _-]/gu,'').trim()||'evento'}.ics`;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);
  };
  const [cartel,setCartel]=useState(null);
  const botonCal=e=><div style={{display:'flex',gap:'0.35rem',flexWrap:'wrap'}}><button onClick={()=>aoCalendario(e)} style={{...S.btn(T.bg3,T.text2),minHeight:38,fontSize:'0.8rem',marginTop:'0.45rem'}}><Ic n="calendario" size={16}/> {t(lang,'axenda.aoCalendario')}</button>
    <button onClick={()=>setCartel(datosDeEvento(e,{compania:ficha(e.organizaId),lugar:ficha(e.lugarId)},lang))} style={{...S.btn(T.bg3,T.text2),minHeight:38,fontSize:'0.8rem',marginTop:'0.45rem'}}><Ic n="lapis" size={16}/> {t(lang,'cartel.boton')}</button></div>;
  // Grupos pode mandar aquí para engadir unha data da compañía.
  useEffect(()=>{const d=ls.get('impro_novo_evento',null);if(!d)return;ls.set('impro_novo_evento',null);if(logueado)setEdit({...BALEIRO,tipo:'show',...d});},[]);
  const podeEditar=e=>esAdmin||(user&&e.userId===user.id);

  const BALEIRO={titulo:'',tipo:'obradoiro',desc:'',dataInicio:hoxeISO(),dataFin:'',
    hora:'',organizaId:'',lugarId:'',cidade:'',url:'',prezo:'',estado:'publicado'};

  const gardar=async()=>{
    if(!edit.titulo.trim()){setMsg(t(lang,'axenda.faltaTitulo'));return;}
    if(!edit.dataInicio){setMsg(t(lang,'axenda.faltaData'));return;}
    const r=await gardarEvento(edit,{admin:esAdmin});
    if(r.ok){
      setEdit(null);
      setMsg(esAdmin?'':t(lang,'axenda.recibido'));
      setTimeout(()=>setMsg(''),5000);
      cargar();
    }
    else setMsg(r.erro||t(lang,'axenda.erroGardar'));
  };

  const eliminar=async e=>{
    if(!confirm(t(lang,'axenda.confirmarBorrar',{titulo:e.titulo})))return;
    if(await borrarEvento(e.id))cargar();
  };

  const inp={...S.input,marginBottom:0};
  const fila=(min=130)=>({display:'grid',gridTemplateColumns:`repeat(auto-fit,minmax(min(${min}px,100%),1fr))`,gap:'0.4rem'});

  return(<div>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:'0.5rem',flexWrap:'wrap',marginBottom:'0.7rem'}}>
      <div style={{display:'flex',gap:'0.3rem',flexWrap:'wrap'}}>
        {[{id:'todos',emoji:'📅',etiqueta:'axenda.todo'},...TIPOS_EVENTO].map(tp=>(
          <button key={tp.id} onClick={()=>setFiltro(tp.id)} style={{
            background:filtro===tp.id?T.accent:T.bg3,color:filtro===tp.id?'#000':T.text3,
            border:'none',borderRadius:20,padding:'0 0.8rem',minHeight:34,fontSize:'0.8rem',
            fontWeight:filtro===tp.id?700:400,cursor:'pointer',fontFamily:'inherit'}}>
            {t(lang,tp.etiqueta)}</button>))}
      </div>
      {logueado&&!edit&&<button onClick={()=>setEdit({...BALEIRO})} style={S.btn(T.accent)}>
        {'+ '+t(lang,esAdmin?'axenda.novoEvento':'axenda.suxerirEvento')}</button>}
    </div>

    <div style={{display:'flex',gap:2,background:T.bg3,borderRadius:10,padding:3,marginBottom:'0.7rem',width:'fit-content'}}>
      {[['calendario',t(lang,'axenda.calendario')],['lista',t(lang,'axenda.lista')],['mapa',t(lang,'axenda.mapa')]].map(([id,lab])=>(
        <button key={id} onClick={()=>setVista(id)} style={{...S.btn(vista===id?T.bg2:'transparent',vista===id?T.text:T.text3),borderRadius:8,padding:'0 0.9rem',minHeight:38,fontSize:'0.84rem'}}>{lab}</button>))}
    </div>

    {/* ⚠️ A casa vai nas DÚAS vistas. Estando só na lista, desde o
        calendario —que é a vista por defecto— non había forma de saber
        que existía a opción. */}
    <label style={{display:'flex',alignItems:'center',gap:'0.4rem',color:T.text4,fontSize:'0.76rem',marginBottom:'0.8rem',cursor:'pointer'}}>
      <input type="checkbox" checked={pasados} onChange={e=>setPasados(e.target.checked)}/>
      {t(lang,'axenda.amosarPasados')}
      {vista==='calendario'&&<span style={{opacity:0.7}}> · {t(lang,'axenda.noCalendarioAtenuados')}</span>}
    </label>

    {erro&&<div style={{background:T.danger+'12',borderStyle:'solid',borderWidth:1,borderColor:T.danger+'44',borderRadius:8,padding:'0.8rem',marginBottom:'0.8rem'}}>
      <p style={{color:T.danger,fontWeight:700,fontSize:'0.82rem',margin:'0 0 0.25rem'}}>{t(lang,'axenda.erroCargar')}</p>
      <p style={{color:T.text3,fontSize:'0.76rem',margin:0,fontFamily:'monospace'}}>{erro}</p>
      <p style={{color:T.text3,fontSize:'0.76rem',margin:'0.5rem 0 0'}}>{t(lang,'axenda.erroDetalle')} <code>supabase_eventos.sql</code></p>
    </div>}

    {/* Editor */}
    {edit&&<div style={{...S.panel,marginBottom:'1rem',borderStyle:'solid',borderWidth:1,borderColor:T.accent+'44'}}>
      <p style={S.ptitle(T.accent)}>{t(lang,edit.id?'axenda.editarEvento':(esAdmin?'axenda.novoEvento':'axenda.suxerirUnEvento'))}</p>
      {!esAdmin&&<p style={{...S.caption,marginBottom:'0.7rem'}}>
        {t(lang,'axenda.revisarase')}
      </p>}

      <div style={{display:'grid',gridTemplateColumns:'1fr 130px',gap:'0.4rem',marginBottom:'0.4rem'}}>
        <input value={edit.titulo} onChange={e=>setEdit(x=>({...x,titulo:e.target.value}))} placeholder={t(lang,"axenda.titulo")} style={inp}/>
        <select value={edit.tipo} onChange={e=>setEdit(x=>({...x,tipo:e.target.value}))} style={inp}>
          {TIPOS_EVENTO.map(tp=><option key={tp.id} value={tp.id}>{tp.emoji} {t(lang,tp.etiqueta)}</option>)}
        </select>
      </div>

      <div style={{...fila(120),marginBottom:'0.4rem'}}>
        <div><p style={{color:T.text4,fontSize:'0.68rem',margin:'0 0 0.15rem'}}>{t(lang,'axenda.comeza')}</p>
          <input type="date" value={edit.dataInicio} onChange={e=>setEdit(x=>({...x,dataInicio:e.target.value}))} style={inp}/></div>
        <div><p style={{color:T.text4,fontSize:'0.68rem',margin:'0 0 0.15rem'}}>{t(lang,'axenda.remata')}</p>
          <input type="date" value={edit.dataFin||''} onChange={e=>setEdit(x=>({...x,dataFin:e.target.value}))} style={inp}/></div>
        <div><p style={{color:T.text4,fontSize:'0.68rem',margin:'0 0 0.15rem'}}>{t(lang,'axenda.hora')}</p>
          <input value={edit.hora} onChange={e=>setEdit(x=>({...x,hora:e.target.value}))} placeholder="20:30" style={inp}/></div>
      </div>

      <textarea value={edit.desc} onChange={e=>setEdit(x=>({...x,desc:e.target.value}))}
        placeholder={t(lang,"axenda.descricion")} style={{...inp,minHeight:52,resize:'vertical',marginBottom:'0.4rem'}}/>

      {/* Vínculos con Universo: é o que fai que a axenda non sexa unha lista solta */}
      <div style={{...fila(150),marginBottom:'0.4rem'}}>
        <div><p style={{color:T.text4,fontSize:'0.68rem',margin:'0 0 0.15rem'}}>{t(lang,'axenda.organiza')}</p>
          <select value={edit.organizaId||''} onChange={e=>setEdit(x=>({...x,organizaId:e.target.value}))} style={inp}>
            <option value="">{t(lang,'axenda.senEspecificar')}</option>
            {(entradas||[]).map(u=><option key={u.id} value={u.id}>{u.logo} {u.nome}</option>)}
          </select></div>
        <div><p style={{color:T.text4,fontSize:'0.68rem',margin:'0 0 0.15rem'}}>{t(lang,'axenda.onde')}</p>
          <select value={edit.lugarId||''} onChange={e=>setEdit(x=>({...x,lugarId:e.target.value}))} style={inp}>
            <option value="">{t(lang,'axenda.senEspecificar')}</option>
            {(entradas||[]).map(u=><option key={u.id} value={u.id}>{u.logo} {u.nome}</option>)}
          </select></div>
      </div>

      <div style={{...fila(130),marginBottom:'0.4rem'}}>
        <input value={edit.cidade} onChange={e=>setEdit(x=>({...x,cidade:e.target.value}))} placeholder={t(lang,"axenda.cidade")} style={inp}/>
        <input value={edit.prezo} onChange={e=>setEdit(x=>({...x,prezo:e.target.value}))} placeholder={t(lang,"axenda.prezo")} style={inp}/>
      </div>
      <input value={edit.url} onChange={e=>setEdit(x=>({...x,url:e.target.value}))} placeholder={t(lang,"axenda.ligazon")} style={{...inp,marginBottom:'0.4rem'}}/>

      {esAdmin&&<div style={{display:'flex',gap:'0.25rem',marginBottom:'0.6rem'}}>
        {[['publicado','axenda.estado.publicado'],['borrador','axenda.estado.borrador'],['cancelado','axenda.estado.cancelado']].map(([id,lab])=>(
          <button key={id} onClick={()=>setEdit(x=>({...x,estado:id}))} style={{
            background:edit.estado===id?T.accent+'22':T.bg3,borderStyle:'solid',borderWidth:1,
            borderColor:edit.estado===id?T.accent:T.border,color:edit.estado===id?T.accent:T.text4,
            borderRadius:20,padding:'0.2rem 0.55rem',fontSize:'0.7rem',cursor:'pointer',fontFamily:'inherit'}}>{t(lang,lab)}</button>))}
      </div>}

      {msg&&<p style={{color:T.danger,fontSize:'0.78rem',margin:'0 0 0.5rem'}}>{msg}</p>}
      <div style={{display:'flex',gap:'0.4rem',flexWrap:'wrap'}}>
        <button onClick={gardar} style={S.btn(T.accent)}>{t(lang,edit.id?'axenda.gardarCambios':'axenda.crearEvento')}</button>
        <button onClick={()=>{setEdit(null);setMsg('');}} style={S.btn(T.bg3,T.text2)}>{t(lang,'comun.cancelar')}</button>
      </div>
    </div>}

    {cargando&&<p style={S.caption}>{t(lang,'axenda.cargando')}</p>}
    {!cargando&&!erro&&lista.length===0&&<div style={{...S.panel,textAlign:'center',padding:'2rem'}}>
      <p style={{fontSize:'1.8rem',margin:'0 0 0.4rem'}}>📅</p>
      <p style={{color:T.text4,fontSize:'0.86rem',margin:0}}>
        {t(lang,pasados?'axenda.senEventosVista':'axenda.senProximos')}
      </p>
      {!logueado&&<p style={{...S.caption,marginTop:'0.5rem'}}>{t(lang,'axenda.iniciaSesion')}</p>}
    </div>}

    {/* Vista de calendario: unha grella mensual. Os eventos de varios días
        aparecen en todos os días que ocupan. */}
    {vista==='calendario'&&<div style={{marginBottom:'1.2rem'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'0.6rem'}}>
        <button onClick={()=>setMes(m=>m.mes===0?{ano:m.ano-1,mes:11}:{ano:m.ano,mes:m.mes-1})}
          style={{...S.btn(T.bg3,T.text2),padding:'0.3rem 0.7rem'}}>‹</button>
        <p style={{color:T.text,fontWeight:800,fontSize:'0.95rem',margin:0}}>{nomesMes(lang)[mes.mes]} {mes.ano}</p>
        <button onClick={()=>setMes(m=>m.mes===11?{ano:m.ano+1,mes:0}:{ano:m.ano,mes:m.mes+1})}
          style={{...S.btn(T.bg3,T.text2),padding:'0.3rem 0.7rem'}}>›</button>
      </div>

      <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:2,marginBottom:2}}>
        {diasSemana(lang).map((d,i)=><div key={i} style={{textAlign:'center',color:T.text4,fontSize:'0.68rem',fontWeight:700,padding:'0.3rem 0'}}>{d}</div>)}
      </div>

      <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:2}}>
        {semanasDoMes(mes.ano,mes.mes).flat().map(d=>{
          const evs=eventosDoDia(vista==='calendario'?listaCal:lista,d.iso);
          // ⚠️ Atenuado, non agochado: o día segue tendo marca, así que
          // vese que alí houbo algo aínda sen marcar a casa.
          const pasadoAtenuado=vista==='calendario'&&!pasados&&d.iso<hoxeISO();
          const esHoxe=d.iso===hoxeISO();
          const sel=diaSel===d.iso;
          return(
            <button key={d.iso} onClick={()=>setDiaSel(sel?null:d.iso)} style={{
              background:sel?T.accent+'22':(esHoxe?T.bg4:T.bg2),
              borderStyle:'solid',borderWidth:1,
              borderColor:sel?T.accent:(esHoxe?T.accent+'55':T.border),
              borderRadius:8,padding:'0.3rem 0.2rem',minHeight:52,cursor:'pointer',
              fontFamily:'inherit',display:'flex',flexDirection:'column',
              alignItems:'center',gap:2,opacity:!d.doMes?0.35:pasadoAtenuado?0.6:1}}>
              <span style={{color:esHoxe?T.accent:T.text2,fontSize:'0.76rem',fontWeight:esHoxe?800:400}}>{d.dia}</span>
              <span style={{display:'flex',gap:2,flexWrap:'wrap',justifyContent:'center'}}>
                {evs.slice(0,3).map((e,i)=>(
                  <span key={i} style={{width:8,height:8,borderRadius:4,background:T[tipoEvento(e.tipo).cor]||T.accent}}/>))}
                {evs.length>3&&<span style={{color:T.text4,fontSize:'0.6rem',lineHeight:1}}>+{evs.length-3}</span>}
              </span>
            </button>);
        })}
      </div>

      {/* Sen día escollido, o que vén: abrir a axenda e ter que ir día por
          día buscando puntos non era mirar unha axenda. */}
      {!diaSel&&!edit&&(()=>{const px=porTipo.filter(e=>!xaPasou(e)||(e.dataFin&&e.dataFin>=hoxeISO())).slice(0,6);return px.length>0&&<div style={{marginTop:'1rem'}}>
        <p style={{color:T.text3,fontSize:'0.86rem',fontWeight:700,margin:'0 0 0.4rem'}}>{t(lang,'axenda.proximos')}</p>
        <div style={{display:'grid',gap:'0.35rem'}}>{px.map(e=><button key={e.id} onClick={()=>{const d=new Date(e.dataInicio+'T12:00:00');setMes({ano:d.getFullYear(),mes:d.getMonth()});setDiaSel(e.dataInicio);}} style={{...S.panel,padding:'0.6rem 0.8rem',minHeight:48,textAlign:'left',cursor:'pointer'}}>
          <span style={{display:'block',color:T.text,fontWeight:700,fontSize:'0.94rem'}}>{e.titulo}</span>
          <span style={{color:T.text3,fontSize:'0.84rem'}}><strong style={{color:T[tipoEvento(e.tipo).cor]||T.accent}}>{formatarData(e.dataInicio,e.dataFin,lang)}</strong>{e.hora?` · ${e.hora}`:''}{e.cidade?` · ${e.cidade}`:''}</span>
        </button>)}</div></div>;})()}

      {/* Detalle do día escollido */}
      {diaSel&&<div style={{marginTop:'0.8rem'}}>
        <p style={{color:T.text4,fontSize:'0.72rem',fontWeight:700,letterSpacing:'0.06em',
          textTransform:'uppercase',margin:'0 0 0.4rem'}}>{formatarData(diaSel,null,lang)}</p>
        {eventosDoDia(vista==='calendario'?listaCal:lista,diaSel).length===0
          ?<p style={{...S.caption,margin:0}}>{t(lang,'axenda.senEventos')}</p>
          :<div style={{display:'flex',flexDirection:'column',gap:'0.35rem'}}>
            {eventosDoDia(vista==='calendario'?listaCal:lista,diaSel).map(e=>{
              const tp=tipoEvento(e.tipo); const org=ficha(e.organizaId), lug=ficha(e.lugarId);
              return(<div key={e.id} style={{...S.panel,padding:'0.6rem 0.7rem',
                borderStyle:'solid',borderWidth:'1px 1px 1px 3px',borderColor:T.border,
                borderLeftColor:T[tp.cor]||T.accent}}>
                <div style={{display:'flex',gap:'0.4rem',alignItems:'center',flexWrap:'wrap'}}>
                  <span style={{...S.tag(T[tp.cor]||T.accent),fontSize:'0.64rem'}}>{tp.emoji} {t(lang,tp.etiqueta)}</span>
                  {e.hora&&<span style={{color:T.text4,fontSize:'0.72rem',fontFamily:'monospace'}}>{e.hora}</span>}
                </div>
                <p style={{color:T.text,fontWeight:700,fontSize:'0.86rem',margin:'0.2rem 0 0'}}>{e.titulo}</p>
                <p style={{color:T.text4,fontSize:'0.72rem',margin:'0.15rem 0 0'}}>
                  {org&&<span>{org.logo} {org.nome}</span>}{org&&(lug||e.cidade)&&' · '}
                  {lug?<span>📍 {lug.nome}</span>:(e.cidade&&<span>📍 {e.cidade}</span>)}
                </p>
                {botonCal(e)}
              </div>);
            })}
          </div>}
      </div>}
    </div>}

    {vista==='mapa'&&<UniversoMapa entradas={SEN} eventos={puntos} onEvento={()=>setVista('lista')}/>}

    {/* Agrupados por mes */}
    {vista==='lista'&&meses.map(m=>(<div key={m.chave} style={{marginBottom:'1.2rem'}}>
      <p style={{color:T.text4,fontSize:'0.72rem',fontWeight:700,letterSpacing:'0.06em',
        textTransform:'uppercase',margin:'0 0 0.5rem',paddingBottom:'0.3rem',
        borderBottomStyle:'solid',borderBottomWidth:1,borderBottomColor:T.border}}>{m.label}</p>

      <div style={{display:'flex',flexDirection:'column',gap:'0.45rem'}}>
        {m.eventos.map(e=>{
          const tp=tipoEvento(e.tipo);
          const org=ficha(e.organizaId), lug=ficha(e.lugarId);
          return(<div key={e.id} style={{...S.panel,padding:'0.8rem',
            borderStyle:'solid',borderWidth:'1px 1px 1px 3px',borderColor:T.border,
            borderLeftColor:T[tp.cor]||T.accent,opacity:e.estado==='cancelado'?0.55:1}}>

            <div style={{display:'flex',gap:'0.6rem',alignItems:'flex-start',flexWrap:'wrap'}}>
              <div style={{minWidth:70}}>
                <p style={{color:T[tp.cor]||T.accent,fontWeight:800,fontSize:'0.82rem',margin:0,fontFamily:'monospace'}}>
                  {formatarData(e.dataInicio,e.dataFin,lang)}</p>
                {e.hora&&<p style={{color:T.text4,fontSize:'0.74rem',margin:'0.1rem 0 0',fontFamily:'monospace'}}>{e.hora}</p>}
              </div>

              <div style={{flex:1,minWidth:160}}>
                <div style={{display:'flex',gap:'0.4rem',alignItems:'center',flexWrap:'wrap'}}>
                  <span style={{...S.tag(T[tp.cor]||T.accent),fontSize:'0.66rem'}}>{tp.emoji} {t(lang,tp.etiqueta)}</span>
                  {e.estado==='cancelado'&&<span style={{...S.tag(T.danger),fontSize:'0.66rem'}}>{t(lang,'axenda.cancelado')}</span>}
                  {e.estado==='borrador'&&<span style={{...S.tag(T.muted),fontSize:'0.66rem'}}>{t(lang,'axenda.borrador')}</span>}
                  {e.estado==='pendente'&&<span style={{...S.tag(T.warn),fontSize:'0.66rem'}}>{t(lang,'axenda.agardaRevision')}</span>}
                  {e.estado==='rexeitado'&&<span style={{...S.tag(T.danger),fontSize:'0.66rem'}}>{t(lang,'axenda.nonAceptado')}</span>}
                </div>
                <p style={{color:T.text,fontWeight:700,fontSize:'0.92rem',margin:'0.25rem 0 0'}}>{e.titulo}</p>
                {e.desc&&<p style={{color:T.text3,fontSize:'0.8rem',margin:'0.2rem 0 0',lineHeight:1.5}}>{e.desc}</p>}

                <p style={{color:T.text4,fontSize:'0.74rem',margin:'0.35rem 0 0',lineHeight:1.6}}>
                  {org&&<span>{org.logo} {org.nome}</span>}
                  {org&&(lug||e.cidade)&&' · '}
                  {lug?<span>📍 {lug.logo} {lug.nome}</span>:(e.cidade&&<span>📍 {e.cidade}</span>)}
                  {e.prezo&&<span> · {e.prezo}</span>}
                </p>

                {e.url&&<a href={e.url.startsWith('http')?e.url:`https://${e.url}`} target="_blank" rel="noopener noreferrer"
                  style={{color:T.info,fontSize:'0.78rem',display:'inline-block',marginTop:'0.3rem'}}>{t(lang,'axenda.maisInfo')}</a>}
                {!xaPasou(e)&&<div>{botonCal(e)}</div>}
              </div>

              {podeEditar(e)&&<div style={{display:'flex',gap:'0.2rem',flexShrink:0}}>
                <button onClick={()=>setEdit({...e,dataFin:e.dataFin||''})} style={{...S.btn(T.bg3,T.text3),fontSize:'0.72rem',padding:'0.25rem 0.5rem'}}>{t(lang,'axenda.editar')}</button>
                <button onClick={()=>eliminar(e)} style={{background:'none',border:'none',color:T.danger,cursor:'pointer',fontSize:'0.85rem',padding:'0.25rem'}}>🗑</button>
              </div>}
            </div>
          </div>);
        })}
      </div>
    </div>))}
    {cartel&&<Suspense fallback={null}><CrearCartel inicial={cartel} onPechar={()=>setCartel(null)}/></Suspense>}
  </div>);
}
