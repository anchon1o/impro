// ⚠️ ARRIBA DO TODO, ANTES DOS IMPORTS. Os idiomas cárganse baixo
// demanda e só o galego vén de serie; sen isto, unha comparación
// entre idiomas estaría comparando o galego consigo mesmo e pasaría
// sen probar nada. Vai aquí porque os `import` estáticos avalíanse
// igual —están izados—, pero as SENTENZAS execútanse en orde, e esta
// ten que ser a primeira.
const { cargarTodosOsTextos } = await import('../src/textos.js');
const { activarIdioma } = await import('../src/core.jsx');
await cargarTodosOsTextos();
for (const l of ['es', 'en', 'pt', 'it', 'ca', 'eu']) await activarIdioma(l);

// Comproba a conexión: a área nova está na botonera e na tira de
// pestanas, chega ao compoñente, e non rompeu nada do que xa había.
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Inicio, AREAS, DESCS } from '../src/Inicio.jsx';
import { ThemeCtx, AuthCtx, LangCtx, TEMAS, completarTema, UI_STRINGS, t as trad } from '../src/core.jsx';
import { TABS } from '../src/ImproApp.jsx';


let f=0; const ok=(t,c,e='')=>{console.log((c?'✓ ':'✗ ')+t+(c?'':' — '+e)); if(!c)f++;};
const T = completarTema(TEMAS[0].escuro,'escuro');
function texto(j){const o=[];(function w(n){if(n==null)return;if(typeof n==='string'||typeof n==='number'){o.push(String(n));return;}if(Array.isArray(n))return n.forEach(w);if(n.children)w(n.children);})(j);return o.join(' ');}

ok('sonido está en AREAS', AREAS.some(a=>a.id==='sonido'));

// ⚠️ A PROBA QUE FALTABA.
// As etiquetas non saen de AREAS, saen de UI_STRINGS. Engadir a área sen
// tocar UI_STRINGS non peta: `t()` devolve a clave crúa e a botonera
// amosaba "sonido" en minúscula. Isto compróbao para TODAS as áreas.
const senEtiqueta = [];
for (const a of AREAS) for (const l of ['es','gl','en']) {
  const et = trad(l, a.id);
  if (!UI_STRINGS[l][a.id]) senEtiqueta.push(`${a.id}/${l}: falta`);
  else if (et === a.id) senEtiqueta.push(`${a.id}/${l}: devolve a clave`);
  else if (et === et.toLowerCase() && /^[a-z]/.test(et)) senEtiqueta.push(`${a.id}/${l}: "${et}" en minúscula`);
}
ok('toda área ten etiqueta real nos tres idiomas, e ningunha empeza en minúscula',
   senEtiqueta.length===0, senEtiqueta.join(' · '));
ok('a etiqueta de sonido é a correcta',
   trad('gl','sonido')==='Son' && trad('es','sonido')==='Sonido' && trad('en','sonido')==='Sound',
   [trad('gl','sonido'),trad('es','sonido'),trad('en','sonido')].join('/'));
ok('non quedou etiqueta de Cabina', ['es','gl','en'].every(l=>!UI_STRINGS[l].show));
// ⚠️ O número non se escribe a man: o límite real é canto cabe cunha
// tarxeta usable, e iso compróbao `test_invariantes`. Aquí só se fixa
// que non medre sen que ninguén se decate.
ok('a botonera vai en 14 áreas: entran Música e Luces', AREAS.length===14, AREAS.length);
// ⚠️ Unha área que non abre outra app ten que ter pestana: se non, premela
// deixaría a pantalla baleira.
ok('⚠️ toda área ten pestana ou ligazón', AREAS.every(a=>a.ligazon?/^https:\/\//.test(a.ligazon):TABS.some(t=>t.id===a.id)),
   AREAS.filter(a=>!a.ligazon&&!TABS.some(t=>t.id===a.id)).map(a=>a.id).join());
// ⚠️ R10a · Reto era o mesmo que Xerar por outra porta. Non pode quedar
// nas dúas: se volve á botonera, volve o erro de B16.
ok('⚠️ Reto xa non é área', !AREAS.some(a=>a.id==='reto'));
ok('⚠️ e tampouco pestana', !TABS.some(t=>t.id==='reto'));
ok('⚠️ e non quedou descrición orfa de Reto',
   ['es','gl','en'].every(l=>!DESCS[l].reto), 'quedou reto en DESCS');
// A etiqueta SI queda: agora é o nome do modo dentro de Xerar.
ok('pero a etiqueta de Reto segue en UI_STRINGS, que é o modo de Xerar',
   ['es','gl','en'].every(l=>!!UI_STRINGS[l].reto));

// PL1a · Plano entra como área propia.
ok('Plano é área', AREAS.some(a=>a.id==='plano'));
ok('e pestana', TABS.some(t=>t.id==='plano'));
// ⚠️ Toda área nova ten que entrar en UI_STRINGS: `t()` remata en
// `|| key`, así que unha clave que falta non peta, amosa o id cru.
ok('⚠️ e ten etiqueta nos tres idiomas',
   ['es','gl','en'].every(l=>!!UI_STRINGS[l].plano));
ok('e descrición nos tres idiomas',
   ['es','gl','en'].every(l=>!!DESCS[l].plano));
ok('a Cabina xa non está', !AREAS.some(a=>a.id==='show'));
ok('e non quedou descrición orfa de Cabina',
   ['es','gl','en'].every(l=>!DESCS[l].show), 'quedou show en DESCS');
ok('admin segue fóra da botonera (V01)', !AREAS.some(a=>a.id==='admin'));
for (const l of ['es','gl','en']) {
  ok(`hai descrición de sonido en ${l}`, !!DESCS[l].sonido, Object.keys(DESCS[l]).join(','));
}
// Toda área da botonera necesita descrición nos tres idiomas
const sen = [];
for (const a of AREAS) for (const l of ['es','gl','en']) if (!DESCS[l][a.id] && !a.desc) sen.push(`${a.id}/${l}`);
ok('todas as áreas teñen descrición nos tres idiomas', sen.length===0, sen.join(' '));

let ido=null, r=null;
const marco = (ch)=>(
  <ThemeCtx.Provider value={{T,dark:true,toggle(){},tema:TEMAS[0],setTema(){},setDark(){}}}>
    <AuthCtx.Provider value={{logueado:false,esAdmin:false,pedirLogin(){},perfil:null,session:null,migrando:false}}>
      <LangCtx.Provider value={{lang:'gl',setLang(){}}}>{ch}</LangCtx.Provider>
    </AuthCtx.Provider>
  </ThemeCtx.Provider>);
await act(async()=>{ r=TestRenderer.create(marco(<Inicio lang="gl" onIr={id=>{ido=id;}}/>)); });
const t = texto(r.toJSON());
// Xa non se busca pola descrición: as tarxetas levan só o nome.
ok('a botonera amosa Son', t.includes('Son'));
const bs = [];
(function w(n){ if(!n||typeof n!=='object')return; if(Array.isArray(n))return n.forEach(w);
  if(n.type==='button')bs.push(n); (n.children||[]).forEach(w); })(r.toJSON());
// Coas descricións acesas o texto da tarxeta empeza polo nome pero
// segue coa descrición: búscase polo nome exacto entre os nodos.
const bSon = bs.find(b=>{
  const partes=[]; (function w(n){ if(n==null)return;
    if(typeof n==='string'){partes.push(n.trim());return;}
    if(Array.isArray(n))return n.forEach(w); if(n.children)w(n.children); })(b);
  return partes.includes('Son');
});
ok('a tarxeta de Sonido é premible', !!bSon);
await act(async()=>{ bSon.props.onClick(); });
ok('e leva a "sonido"', ido==='sonido', ido);
// ── Botonera nova: iconos grandes, sen descrición ────────────────
let r2=null;
await act(async()=>{ r2=TestRenderer.create(marco(<Inicio lang="gl" onIr={()=>{}}/>)); });
let j=r2.toJSON();
const grandes = iconosDe(j).filter(n=>n>=28);
ok(`⚠️ os 11 iconos das áreas van grandes (${grandes.length} a 28px ou máis)`,
   grandes.length>=11, grandes.length);
// ⚠️ Proposta D: veñen APAGADAS por defecto. O botón `?` acéndeas.
ok('⚠️ as descricións veñen apagadas de saída',
   !texto(j).includes('Estímulos por categoría,'), texto(j).slice(0,200));
const premer = async (etq) => {
  const b=[];(function w(n){if(!n||typeof n!=='object')return;
    if(Array.isArray(n))return n.forEach(w); if(n.type==='button')b.push(n);
    (n.children||[]).forEach(w);})(r2.toJSON());
  await act(async()=>{ b.find(x=>(x.props['aria-label']||'').includes(etq)).props.onClick(); });
  j=r2.toJSON();
};
await premer('Que fai cada área');
ok('e co botón acéndense', texto(j).includes('Estímulos por categoría,'));
ok('pero os nomes si', texto(j).includes('Xerar') && texto(j).includes('Guía'));

// O botón de axuda amosa e agocha
const bots2=[]; (function w(n){if(!n||typeof n!=='object')return;
  if(Array.isArray(n))return n.forEach(w); if(n.type==='button')bots2.push(n);
  (n.children||[]).forEach(w);})(j);
const bAxuda = bots2.find(b=>(b.props['aria-label']||'').includes('Agochar'));
ok('hai un botón para agochalas', !!bAxuda);
await act(async()=>{ bAxuda.props.onClick(); });
j=r2.toJSON();
ok('⚠️ ao premelo agóchanse', !texto(j).includes('Estímulos por categoría,'));
// ⚠️ E os separadores de cor vanse con elas: sen descrición non separan
// nada e só ocupan sitio.
const raias=[];(function w(n){if(!n||typeof n!=='object')return;
  if(Array.isArray(n))return n.forEach(w);
  const st=n.props&&n.props.style;
  if(st&&st.height===3&&st.width===24)raias.push(n);
  (n.children||[]).forEach(w);})(j);
ok('⚠️ e as raíñas de cor tamén desaparecen', raias.length===0, raias.length);
const bVolver = (()=>{const b=[];(function w(n){if(!n||typeof n!=='object')return;
  if(Array.isArray(n))return n.forEach(w); if(n.type==='button')b.push(n);
  (n.children||[]).forEach(w);})(j); return b.find(x=>(x.props['aria-label']||'').includes('Que fai cada área'));})();
ok('e o botón cambia de etiqueta', !!bVolver);
await act(async()=>{ bVolver.props.onClick(); });
ok('e volven aparecer', texto(r2.toJSON()).includes('Estímulos por categoría,'));

// B24: ningún estilo mestura `border` con `border*Color`
const malos=[];(function w(n){if(!n||typeof n!=='object')return;
  if(Array.isArray(n))return n.forEach(w);
  const st=n.props&&n.props.style;
  if(st&&st.border!==undefined&&['borderColor','borderTopColor','borderLeftColor'].some(k=>st[k]!==undefined))malos.push(n);
  (n.children||[]).forEach(w);})(r2.toJSON());
ok('ningún estilo mestura `border` con `border*Color` (B24)', malos.length===0, malos.length);
await act(async()=>{ r2.unmount(); });

// ── A reixa enche a pantalla ─────────────────────────────────────
// Só as tarxetas de área: o botón de axuda tamén ten `height`, así que
// se filtra polo borderRadius de 16 que só levan elas.
function tarxetas(j){const a=[];(function w(n){if(!n||typeof n!=='object')return;
 if(Array.isArray(n))return n.forEach(w);
 const st=n.props&&n.props.style;
 if(n.type==='button'&&st&&typeof st.height==='number'&&st.borderRadius===16)a.push(n);
 (n.children||[]).forEach(w);})(j);return a;}
// ⚠️ O icono pode ser un <svg> ou un <span> con emoji, segundo o estilo
// activo. A proba non pode depender diso: búscase o ancho, veña de onde
// veña.
function iconosDe(j){const a=[];(function w(n){if(!n||typeof n!=='object')return;
 if(Array.isArray(n))return n.forEach(w);
 const st=n.props&&n.props.style;
 if(n.type==='svg'&&n.props.width) a.push(Number(n.props.width));
 else if(n.type==='span'&&st&&typeof st.width==='number'&&st.fontSize) a.push(st.width);
 (n.children||[]).forEach(w);})(j);return a;}

const RESERVA={movil:150,pc:178};
for (const [w,h,nome,cols] of [[390,844,'iPhone',3],[768,1024,'iPad V',4],
                               [1024,768,'iPad H',5],[1440,900,'Escritorio',5],[375,667,'Móbil baixo',3]]) {
  localStorage.clear();
  window.innerWidth=w; window.innerHeight=h;
  let rv=null;
  await act(async()=>{ rv=TestRenderer.create(marco(<Inicio lang="gl" onIr={()=>{}} onDirecto={()=>{}}/>)); });
  const j=rv.toJSON();
  const t=tarxetas(j), sv=iconosDe(j).filter(x=>x>=28);
  const filas=Math.ceil(AREAS.length/cols);
  const alto=t[0]?t[0].props.style.height:0;
  const total=alto*filas+(w<560?9:12)*(filas-1)+(w<560?RESERVA.movil+69+38:RESERVA.pc+80);
  ok(`${nome} · as ${AREAS.length} tarxetas teñen alto calculado (${Math.round(alto)}px)`, t.length===AREAS.length, t.length);
  ok(`  e caben na pantalla sen desprazar (${Math.round(total)} de ${h}px)`, total<=h+2, `${Math.round(total)}>${h}`);
  const ic=sv[0]||0;
  ok(`  co icono a ${ic}px`, ic>=28&&ic<=84, ic);
  await act(async()=>{ rv.unmount(); });
}

// ⚠️ A última fila incompleta céntrase.
//
// Este caso estaba atado a un ancho fixo —768 px, catro columnas— e
// funcionaba porque 11 áreas deixan 4+4+3. Ao pasar a 12 (4+4+4) non
// quedaba fila incompleta e o caso rompía sen que houbese ningún erro
// no código: probaba un ancho, non unha regra.
//
// Agora escóllese o ancho que DEIXA resto co número de áreas que haxa.
const ANCHOS = [[390, 3], [768, 4], [1024, 5]];
const conResto = ANCHOS.find(([, cols]) => AREAS.length % cols !== 0);
if (conResto) {
  const [ancho, cols] = conResto;
  window.innerWidth=ancho; window.innerHeight=1024;
  let rc=null;
  await act(async()=>{ rc=TestRenderer.create(marco(<Inicio lang="gl" onIr={()=>{}}/>)); });
  const cen=tarxetas(rc.toJSON()).filter(x=>x.props.style.gridColumn);
  // Céntrase movendo a PRIMEIRA tarxeta da fila incompleta: as demais
  // van detrás soas. Por iso é unha, non unha por tarxeta.
  ok(`⚠️ a última fila incompleta céntrase (${ancho}px, ${cols} col, resto ${AREAS.length % cols})`,
     cen.length===1, cen.map(x=>x.props.style.gridColumn).join(',') || 'ningunha desprazada');
  await act(async()=>{ rc.unmount(); });
} else {
  ok('⚠️ a última fila incompleta céntrase', false,
     `ningún dos anchos deixa resto con ${AREAS.length} áreas: o caso quedaría sen probar`);
}
window.innerWidth=1280; window.innerHeight=900;

// ── A orde da botonera, fixada por Admin ──────────────────────────
// ⚠️ O que se comproba aquí é que unha orde gardada NON pode facer
// desaparecer unha área. É o caso que vai pasar de verdade: gárdase
// unha orde hoxe, engádese unha área dentro de tres meses, e esa área
// non está na lista. Se se filtrase, desaparecería da botonera e
// ninguén o relacionaría cunha orde gardada hai meses.
import { aplicarOrde } from '../src/axustesGlobais.js';
import { AdminAreas } from '../src/tabs/AdminAreas.jsx';

localStorage.clear();
const ordeVella = AREAS.slice(0, 3).map(a=>a.id).reverse();   // só 3 das 11
const rr = aplicarOrde(AREAS, ordeVella);
ok('⚠️ unha orde parcial non perde ningunha área', rr.length === AREAS.length, `${rr.length} de ${AREAS.length}`);
ok('as nomeadas van primeiro e na súa orde',
  rr.slice(0,3).map(a=>a.id).join() === ordeVella.join(), rr.slice(0,3).map(a=>a.id).join());
ok('e as demais conservan a orde do código',
  rr.slice(3).map(a=>a.id).join() === AREAS.filter(a=>!ordeVella.includes(a.id)).map(a=>a.id).join());

// O panel de admin renderiza e lista todas.
let ra=null;
await act(async()=>{ ra=TestRenderer.create(marco(<AdminAreas/>)); });
await act(async()=>{ await new Promise(r=>setTimeout(r,30)); });
const txtA = (function w(n,o=[]){ if(n==null)return o;
  if(typeof n==='string'||typeof n==='number'){o.push(String(n));return o;}
  if(Array.isArray(n))return n.forEach(x=>w(x,o)),o; if(n.children)w(n.children,o); return o;})(ra.toJSON()).join(' ');
ok('o panel de Admin lista as áreas', AREAS.every(a=>txtA.includes(String(UI_STRINGS.gl[a.id]))),
  AREAS.filter(a=>!txtA.includes(String(UI_STRINGS.gl[a.id]))).map(a=>a.id).join(' '));
// ⚠️ Sen cambios, o botón de gardar está apagado: gardar unha orde
// idéntica escribiría na táboa que ve todo o mundo sen motivo.
const bots=(function w(n,o=[]){ if(!n||typeof n!=='object')return o;
  if(Array.isArray(n))return n.forEach(x=>w(x,o)),o;
  if(n.type==='button')o.push(n); if(n.children)w(n.children,o); return o;})(ra.toJSON());
ok('⚠️ sen cambios non se pode gardar', bots.some(b=>b.props.disabled===true));
await act(async()=>{ ra.unmount(); });

console.log(f?`\n${f} FALLOS`:'\n✓ A conexión está ben');
process.exit(f?1:0);
