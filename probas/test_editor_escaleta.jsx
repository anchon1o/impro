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

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { EditorEscaleta } from '../src/tabs/EditorEscaleta.jsx';
import { ThemeCtx, AuthCtx, LangCtx, TEMAS, completarTema } from '../src/core.jsx';
import { escenario } from './supabase_stub_son.js';


let f=0; const ok=(t,c,e='')=>{console.log((c?'✓ ':'✗ ')+t+(c?'':' — '+e)); if(!c)f++;};
const T = completarTema(TEMAS[0].escuro,'escuro');
function texto(j){const o=[];(function w(n){if(n==null)return;if(typeof n==='string'||typeof n==='number'){o.push(String(n));return;}if(Array.isArray(n))return n.forEach(w);if(n.children)w(n.children);})(j);return o.join(' ').replace(/\s+/g,' ');}
function todos(j,p,a=[]){if(!j||typeof j!=='object')return a;if(Array.isArray(j)){j.forEach(n=>todos(n,p,a));return a;}if(p(j))a.push(j);(j.children||[]).forEach(n=>todos(n,p,a));return a;}
const bots=j=>todos(j,n=>n.type==='button');
const porEt=(j,t)=>bots(j).find(b=>(b.props['aria-label']||'')===t);
const cadro=()=>act(async()=>{await new Promise(r=>setTimeout(r,40));});

const TIPOS=[{id:'calentamiento',nome:'Quecemento',emoji:'🔥',activo:true,orde:10},
             {id:'juego',nome:'Xogo',emoji:'🎲',activo:true,orde:20}];
const DINS=[{id:'d1',nombre:'Círculo de nomes',tipo:'calentamiento',duracion:8,descripcion:'',pasos:[]},
            {id:'d2',nombre:'Estatuas',tipo:'juego',duracion:5,descripcion:'',pasos:[]},
            {id:'d3',nombre:'Freeze',tipo:'juego',duracion:12,descripcion:'',pasos:[]}];

function marco(ch){return (
  <ThemeCtx.Provider value={{T,dark:true,toggle(){},tema:TEMAS[0],setTema(){},setDark(){}}}>
    <AuthCtx.Provider value={{perfil:null,logueado:false,esAdmin:false,session:null,pedirLogin(){},migrando:false}}>
      <LangCtx.Provider value={{lang:'gl',setLang(){}}}>{ch}</LangCtx.Provider>
    </AuthCtx.Provider></ThemeCtx.Provider>);}

escenario.set({dinamicas_tipos:TIPOS, dinamicas:DINS});
localStorage.clear();
let r=null;
await act(async()=>{ r=TestRenderer.create(marco(<EditorEscaleta/>)); });
await cadro();
let t=texto(r.toJSON());
ok('sen escaletas explica que é unha', t.includes('Aínda non hai escaletas') && t.includes('bloques por tipo'));
ok('e ofrece crear unha', !!bots(r.toJSON()).find(b=>texto(b).includes('Nova escaleta')));
ok('avisa de que sen conta quedan no dispositivo', t.includes('neste dispositivo'));

await act(async()=>{ bots(r.toJSON()).find(b=>texto(b).includes('Nova escaleta')).props.onClick(); });
await act(async()=>{ bots(r.toJSON()).find(b=>texto(b).includes('En branco')).props.onClick(); });
await cadro();
t=texto(r.toJSON());
ok('ábrese o editor', t.includes('Gardar') && t.includes('Engadir bloque'));
ok('⚠️ hai campo de notas para data e lugar',
   !!todos(r.toJSON(),n=>n.type==='input'&&n.props['aria-label']==='Notas'));
ok('e selector de tipo de escaleta',
   !!todos(r.toJSON(),n=>n.type==='select'&&n.props['aria-label']==='Tipo de escaleta'));
ok('marca que está sen gardar', t.includes('Sen gardar'));

// Engadir un bloque
await act(async()=>{ bots(r.toJSON()).find(b=>texto(b).includes('Engadir bloque')).props.onClick(); });
await cadro();
const selTipo=todos(r.toJSON(),n=>n.type==='select'&&/Tipo do bloque/.test(n.props['aria-label']||''))[0];
ok('o bloque ten selector de tipo REAL de dinámica', !!selTipo);
ok('⚠️ e as opcións son os tipos da base, non etiquetas soltas',
   texto(r.toJSON()).includes('Quecemento') && texto(r.toJSON()).includes('Xogo'));

// Escoller dinámicas: só as do tipo do bloque
await act(async()=>{ selTipo.props.onChange({target:{value:'juego'}}); });
await cadro();
await act(async()=>{ bots(r.toJSON()).find(b=>texto(b).includes('Engadir dinámica')).props.onClick(); });
await cadro();
t=texto(r.toJSON());
ok('⚠️ só ofrece dinámicas DESE tipo', t.includes('Estatuas') && t.includes('Freeze'));
ok('⚠️ e NON as doutros tipos', !t.includes('Círculo de nomes'), t.slice(0,400));

await act(async()=>{ bots(r.toJSON()).find(b=>texto(b).includes('Estatuas')).props.onClick(); });
await cadro();
t=texto(r.toJSON());
ok('engádese a dinámica ao bloque', t.includes('Estatuas'));
ok('⚠️ e o total colle a súa duración', t.includes('5 min'), t.slice(0,300));

// Un segundo item suma
await act(async()=>{ bots(r.toJSON()).find(b=>texto(b).includes('Freeze')).props.onClick(); });
await cadro();
ok('⚠️ dous itens suman 17 min', texto(r.toJSON()).includes('17 min'), texto(r.toJSON()).slice(0,300));
ok('e dise cantas dinámicas hai', texto(r.toJSON()).includes('2 pasos'));

// Reordenar e quitar: dentro do paso, que se abre ao tocalo
const abrir=async(nome)=>{await act(async()=>{ porEt(r.toJSON(),'Detalles de '+nome).props.onClick(); });await cadro();};
await abrir('Estatuas');
ok('cada item ten subir, baixar e quitar',
   !!porEt(r.toJSON(),'Subir') && !!porEt(r.toJSON(),'Quitar Estatuas'));
await act(async()=>{ porEt(r.toJSON(),'Quitar Estatuas').props.onClick(); });
await cadro();
ok('quitar un item recalcula o total', texto(r.toJSON()).includes('12 min'));

// Un paso libre, que non sae da Guía
await act(async()=>{ bots(r.toJSON()).find(b=>texto(b).includes('Paso libre')).props.onClick(); });
await cadro();
await act(async()=>{ bots(r.toJSON()).find(b=>texto(b).trim()==='Narración').props.onClick(); });
await cadro();
ok('⚠️ un paso libre entra e suma', texto(r.toJSON()).includes('14 min') && !!porEt(r.toJSON(),'Detalles de Narración'), texto(r.toJSON()).slice(0,300));
await abrir('Narración');
ok('⚠️ e cada paso leva avisos de son, luz e elenco', ['Son','Luz','Quen sae','Acordes'].every(x=>texto(r.toJSON()).includes(x)));
await act(async()=>{ porEt(r.toJSON(),'Quitar Narración').props.onClick(); });
await cadro();

// Gardar e volver
await act(async()=>{ bots(r.toJSON()).find(b=>texto(b).includes('Gardar')).props.onClick(); });
await cadro();
ok('ao gardar desaparece o aviso de sen gardar', !texto(r.toJSON()).includes('Sen gardar'));
await act(async()=>{ porEt(r.toJSON(),'Escaletas').props.onClick(); });
await cadro();
t=texto(r.toJSON());
ok('⚠️ a escaleta aparece na lista', t.includes('Escaleta nova'));
ok('  co seu resumo', t.includes('12 min') && t.includes('1 pasos'));
await act(async()=>{ r.unmount(); });

// Persiste ao recargar
await act(async()=>{ r=TestRenderer.create(marco(<EditorEscaleta/>)); });
await cadro();
ok('⚠️ e sobrevive a recargar', texto(r.toJSON()).includes('Escaleta nova'));
await act(async()=>{ r.unmount(); });

// Sen Guía cargada
escenario.set({dinamicas_tipos:TIPOS, dinamicas:[]});
localStorage.clear();
await act(async()=>{ r=TestRenderer.create(marco(<EditorEscaleta/>)); });
await cadro();
await act(async()=>{ bots(r.toJSON()).find(b=>texto(b).includes('Nova escaleta')).props.onClick(); });
await act(async()=>{ bots(r.toJSON()).find(b=>texto(b).includes('En branco')).props.onClick(); });
await cadro();
await act(async()=>{ bots(r.toJSON()).find(b=>texto(b).includes('Engadir bloque')).props.onClick(); });
await cadro();
await act(async()=>{ bots(r.toJSON()).find(b=>texto(b).includes('Engadir dinámica')).props.onClick(); });
await cadro();
ok('⚠️ sen Guía dío en vez de amosar unha lista baleira muda',
   texto(r.toJSON()).includes('non cargou'), texto(r.toJSON()).slice(0,300));
await act(async()=>{ r.unmount(); });

// ── A liña de tempo na cabeceira ──────────────────────────────────
// ⚠️ Usa o MESMO módulo cá barra do modo ensaio. Se cada unha fixese as
// súas contas, a mesma escaleta tería unha forma no editor e outra no
// ensaio, e ninguén sabería cal crer.
import { tramos } from '../src/lineaTempo.js';
import { minutosBloque } from '../src/escaleta.js';

{
  const bloques = [
    { id: 'a', tipoId: 't1', itens: [{ minutos: 10 }] },
    { id: 'b', tipoId: 't2', itens: [{ minutos: 30 }] },
    { id: 'c', tipoId: 't3', itens: [] },
  ];
  const liña = tramos(bloques.map((b) => ({ ...b, m: minutosBloque(b) })));
  ok('a escaleta xera tres tramos', liña.tramos.length === 3, liña.tramos.length);
  ok('coas proporcións reais', liña.tramos[1].pct > liña.tramos[0].pct * 2,
    `${liña.tramos[0].pct.toFixed(1)} / ${liña.tramos[1].pct.toFixed(1)}`);
  // ⚠️ Un bloque sen dinámicas aínda non ten tempo: ten que verse igual,
  // porque é un bloque a medio montar, non un oco.
  ok('⚠️ un bloque baleiro segue véndose', liña.tramos[2].pct > 0 && liña.tramos[2].senTempo === true);
  ok('e a barra chega a 100', liña.tramos[2].ata === 100, liña.tramos[2].ata);
}

// ── Estruturas: empezar pola forma ──────────────────────────────────
escenario.set({dinamicas_tipos:TIPOS, dinamicas:[]});
localStorage.clear();
await act(async()=>{ r=TestRenderer.create(marco(<EditorEscaleta/>)); });
await cadro();
await act(async()=>{ bots(r.toJSON()).find(b=>texto(b).includes('Nova escaleta')).props.onClick(); });
await cadro();
t=texto(r.toJSON());
ok('⚠️ «Nova escaleta» ofrece estruturas', t.includes('En branco') && t.includes('Ensaio'), t.slice(0,300));
ok('⚠️ e os modelos rápidos de Sesións', ['Quecemento rápido','Sesión musical','Show Harold'].every((x) => t.includes(x)), t.slice(0,400));
await act(async()=>{ bots(r.toJSON()).find(b=>texto(b).includes('Ensaio') && !texto(b).includes('En branco')).props.onClick(); });
await cadro();
t=texto(r.toJSON());
ok('⚠️ unha estrutura abre o editor xa con bloques', t.includes('Engadir bloque') && /5 bloques/.test(t), t.slice(0,400));
await act(async()=>{ r.unmount(); });

console.log(f?`\n${f} FALLOS`:'\n✓ Os 22 casos do editor pasan');
process.exit(f?1:0);
