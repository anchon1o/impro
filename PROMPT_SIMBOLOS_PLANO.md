# Prompt para redeseñar os símbolos do Plano

Copia todo o que hai entre as liñas e pégallo a ChatGPT. Está escrito
para que o que devolva entre no proxecto sen tocar nada: se lle quitas
as restricións técnicas, o que volva será bonito e non se poderá usar.

---

```
Necesito que redeseñes un conxunto de símbolos SVG para un plano de
escenario de teatro de improvisación. Vanse ver nunha app, sobre un
plano en planta, tanto nun móbil como proxectados nunha parede.

## O formato de saída, que é innegociable

Devólveme un único bloque de código JavaScript coa forma exacta que che
poño abaixo. Nada de explicacións arredor, nada de ficheiros SVG
soltos, nada de <svg> nin de viewBox.

Cada símbolo é SÓ o contido interior, en JSX de React:

  export const SIMBOLOS_ESCENICOS = {
    cadeira: {
      nome: 'Cadeira',
      d: (<><rect x="24" y="30" width="52" height="52" rx="6" {...tr} /><path d="M24 30 h52" stroke="currentColor" strokeWidth="14" strokeLinecap="round" fill="none" /></>),
    },
    mesa: { nome: 'Mesa', d: (<rect x="14" y="30" width="72" height="40" rx="5" {...tr} />) },
  };

Regras do formato:

1. Sistema de coordenadas 100×100. Todo o debuxo dentro desa caixa, e
   deixando marxe: nada debe tocar os bordos, porque o renderizador
   escala e recorta.
2. É JSX, non HTML. Os atributos van en camelCase:
   strokeWidth, strokeLinecap, strokeLinejoin, strokeDasharray,
   fillOpacity, clipPath. Se me devolves stroke-width, non compila.
3. Varios elementos van dentro dun fragmento: <>…</>. Un só elemento
   pode ir solto.
4. COR: só `currentColor`. Nada de #hex, nada de rgb, nada de
   gradientes, nada de filtros, nada de <defs>. O símbolo herda a cor
   do actor ou do obxecto ao que pertence, e unha cor fixa rompería
   iso.
5. Podes usar o obxecto `{...tr}`, que xa existe e vale:
   { fill:'none', stroke:'currentColor', strokeWidth:7,
     strokeLinecap:'round', strokeLinejoin:'round' }
   e `{...cheo}`, que é { fill:'currentColor' }.
   Para trazos secundarios usa strokeWidth 4 ou 5 e opacity entre 0.5 e
   0.7, que é o que xa fai o resto do conxunto.
6. Nada de texto, nada de <text>, nada de emojis dentro do SVG. Os
   emojis xa se poden poñer por outro camiño; isto é debuxo.
7. `nome` en galego, curto, que é o que se le no selector.

## O que ten que cumprir o debuxo

⚠️ VISTA CENITAL, MIRADO DESDE ARRIBA. É un plano de planta. Unha
cadeira de perfil parece máis bonita e é un erro: nun plano non se
entende cara a onde está mirando quen se senta nela.

⚠️ TEN QUE LERSE A 28 PÍXELES. Ese é o tamaño real nun móbil. Un
símbolo con seis detalles finos convértese nunha mancha. Poucas liñas,
grosas, e a forma recoñecible pola silueta, non polo detalle interior.

⚠️ E TEN QUE INDICAR A ORIENTACIÓN cando o obxecto a teña. Unha cadeira
cenital sen respaldo é un cadrado e non di nada; cun respaldo groso
nun lado, dise soa. O mesmo cun sofá, unha cama ou un piano.

⚠️ Distinguibles ENTRE SI dun golpe de vista. Mesa e praticable son os
dous rectángulos: teñen que diferenciarse sen ler a etiqueta. Se dous
símbolos che quedan parecidos, cambia un.

Non son iconos de interface: son pezas dun debuxo técnico que ten que
entender alguén de lonxe, nun ensaio, cun iPad enriba dunha mesa.

## Os símbolos que quero

Capa escénica:

  cadeira · mesa · mesaRedonda · sofá · banco · caixa · praticable ·
  porta · escaleira · planta · marca

Se cres que falta algún obxecto habitual nun escenario de impro,
proponmo aparte, ao final, fóra do bloque de código.

## Como quero que traballes

Primeiro descríbeme en dúas liñas por símbolo como o vas resolver
—que silueta, que indica a orientación—, e espera a que cho aprobe.
Despois dáme o código.

Non me devolvas os once de golpe sen ese paso: se o criterio de vista
cenital non está entendido, os once están mal e hai que repetilos.
```

---

## Cando che devolva o código

Pásamo tal cal. Eu:

- compróboo contra as regras de arriba antes de metelo, que é onde
  isto adoita romper;
- píntoos aos tamaños reais —28 px, 60 px e proxectado— para ver cales
  non se len;
- e engado unha proba que falle se algún símbolo trae unha cor a man,
  usa atributos en HTML en vez de JSX, ou se sae da caixa de 100×100.

⚠️ **Non toques `iconosPlano.jsx` ti directamente.** Se algo vén mal
formado, o `build` pasa igual e o que se ve é un símbolo baleiro, que
non dá erro en ningures.

## Os técnicos non entran nisto

Micro, monitor, amplificador, caixa DI, teclado, foco, proxector,
pantalla e enchufe seguen unha convención de rider técnico que xa
existe fóra da app. Eses non os inventamos: se hai que cambialos, é
para achegalos ao estándar, non para que sexan máis bonitos. Se
tamén os queres tocar, dimo e escribo un prompt distinto.
