# BACKLOG — ImproApp

> Rexistro de bugs, melloras e ideas. Actualízao ao final de cada sesión.
> **Última actualización:** 8 decembro 2026

Hai tamén un **rexistro en vivo** dentro da app: botón 🐛 en calquera pantalla, triaxe en **Admin → 🐛 Reportes**. Este ficheiro é o plan de fondo.

---

## 🔥 ABERTO AGORA

| ID | Descrición | Prio | Estado | Notas |
|---|---|---|---|---|
| A06 | Aprobar `supabase_seguridade_2026_12.sql` | **P0** | 🔴 | RLS de `stats_global`, táboa `favoritos`, límites de propostas. Sen isto o contador e os favoritos na conta non gardan |
| A07 | Activar «Leaked password protection» | P1 | 🔴 | Supabase → Authentication → Sign In / Providers → Email. É un interruptor; non se pode facer por SQL |
| A08 | Decidir que facer con Grupos | P1 | 🔴 | Ver reporte «grupos» abaixo. Proposta: grupo = equipo que comparte escaletas, mesas de son e estatísticas; ou quitalo |
| A01–A05 | Sementeira de 247 dinámicas, `DINAMICAS_BASE` fóra, `UniversoAxenda.jsx` borrado | — | 🟢 | Comprobado o 7/12 |

---

## 📋 REPORTES ABERTOS (desde a app)

Revisados o 8/12. Os resoltos xa están marcados en Admin → Reportes coa nota de que se fixo.

| Área | Que pide | Tamaño | Estado |
|---|---|---|---|
| 🔊 Son | Faders verticais e master; modo función a pantalla enteira; efectos normalizados e curtos, ambientes en bucle; botonera configurable (20–30 efectos con páxinas); premer de novo detén; *ducking* opcional; metrónomo máis pequeno e con puntos grandes | Grande, sesión propia | 🔴 |
| 🔊 Son | Non se entende «gardar mesa» / «preparar mesa»; a primeira pantalla é estraña | Medio | 🔴 |
| 🔊 Son | Música de YouTube creada en Admin non carga en Música | Pequeno, investigar | 🔴 |
| 📋 Sesións | Sesións **por estrutura**: estrutura con categorías da Guía → escoller dinámicas en cada unha → escaleta de show ou adestramento → cargala en Son. Ver a descrición das dinámicas desde a sesión | Grande | 🟡 Parte feita (escoller da Guía, liña de tempo) |
| 👥 Grupos | Públicos/privados con contrasinal; crear ata 10, estar en 100; admin entra en todos; para que serven? | Grande + decisión | 🔴 A08 |
| 📖 Guía | Hashtags filtrables e traducidos; dinámicas e categorías traducidas | Grande (contido) | 🔴 |
| 🗺 Plano | Solápase co menú lateral nalgunhas resolucións; números romanos ao centro; cotas ocultas por defecto; iconas mellores; parede do fondo do ancho do chan | Medio | 🔴 |
| 🗺 Plano | A transición entre momentos só se ve en cenital, non na vista de público | Medio | 🟡 |
| 🧭 Cabeceira | En móbil: globo para o idioma, menú ⋯ compacto, Proxección e En directo ao menú | Medio | 🟡 Vai con V01–V05 |

---

## 🎨 REVISIÓN VISUAL

| ID | Descrición | Prio | Estado | Notas |
|---|---|---|---|---|
| V01 | Admin sobe á cabeceira; botonera a 11 áreas | P1 | 🔴 | |
| V02 | Tarxetas máis baixas: 148→~110 px, móbil 116→~96 | P1 | 🔴 | |
| V03 | Menú `⋯` en reixa de 3 columnas, icona + etiqueta pequena | P1 | 🔴 | |
| V04 | Unificar 40 tamaños de fonte soltos nos 9 de `TYPE` | P2 | 🔴 | |
| V05 | Cabeceira: `🎬 En directo` e `📺 Proxección` con texto en escritorio | P2 | 🔴 | |
| V07 | Revisión gráfica completa con ChatGPT | P1 | 🟡 | Prompt preparado (`PROMPT_REVISION_GRAFICA.md`, fóra do repo). Saída: tokens, compoñentes, pantallas |
| V08 | Escoller unha das catro propostas de iconas de marca | P1 | 🔴 | `iconos.jsx` |

---

## 🐛 BUGS (histórico)

| ID | Descrición | Prio | Estado | Notas |
|---|---|---|---|---|
| B01–B37 | *(ver historial do repo)* | — | 🟢 | |
| B91 | Probas de GitHub en vermello desde o 23/08 | **P0** | 🟢 | Faltaba `eslint-plugin-react` no workflow: ESLint petaba e nin probas nin build corrían |
| B92 | 32 copias vellas soltas en `src/` | P2 | 🟢 | Duplicados de `src/tabs/`; ningún import as usaba |
| B93 | Contador global de estatísticas sempre en 0 | P1 | 🟢 | `rpc().catch()` nunca salta: supabase-js devolve `{error}`. A función non existía |
| B94 | Modo Show podía abrir salas fantasma | **P0** | 🟢 | Código con `Math.random`, sen comprobar o insert. Agora `abrirSalaNova()` común con QR |
| B95 | Entrega do 5/09 sen subir a `main` | P1 | 🟢 | Subida o 7/12 |

---

## ⚙️ TÉCNICO

| ID | Descrición | Prio | Estado | Notas |
|---|---|---|---|---|
| T05 | Favoritos na conta | P2 | 🟡 | Código feito (Xerar e Guía, fusión ao entrar). Falta A06 |
| T10 | Reducir bundle | P1 | 🟡 | `DINAMICAS_BASE` xa fóra; textos por idioma baixo demanda |
| T13 | Dividir `TabAdmin.jsx` | P2 | 🔴 | |
| T14 | Un só hook de temporizador | P2 | 🔴 | Lóxica en 5 ficheiros |
| T15 | Probas automatizadas no repo | P1 | 🟢 | GitHub Actions, 62 ficheiros |
| T16 | Dividir `plano/EditorPlano.jsx` (59 kB) | P2 | 🔴 | O ficheiro máis grande |
| T17 | QR xerado dentro da app | P2 | 🔴 | Hoxe `api.qrserver.com`: sen rede non hai QR |
| T18 | Pomodoro: reutilizar un `AudioContext` | P2 | 🔴 | Crea un por campá; en iOS deixa de soar |
| T19 | Proxección desde outro dispositivo | P3 | 🔴 | A ventá aparte vai por `BroadcastChannel` (mesmo ordenador). Outro dispositivo = Realtime |

---

## 🧹 HIXIENE

| ID | Descrición | Estado |
|---|---|---|
| H01 | Borrar `supabase.js` e `main.jsx` da raíz | 🟢 |
| H02 | `.env.local` fóra do control de versións | 🟢 |
| H03 | Borrar os `.DS_Store` rastrexados | 🟢 |

---

## ✨ FUNCIONALIDADES

| ID | Descrición | Prio | Estado |
|---|---|---|---|
| F01–F34 | *(base histórica)* | — | 🟢 |
| F35 | Axenda no mapa | P2 | 🔴 |
| F36 | Notificacións de eventos próximos | P3 | 🔴 |
| F37 | Exportar escaleta a PDF / imprimir | P2 | 🔴 |
| F38 | PWA instalable e sen rede | P2 | 🔴 |
| F39 | Pantalla Pública en ventá aparte + pantalla completa + pantalla acesa | P1 | 🟢 |
| F40 | Descartar propostas do público (QR e En directo) e máx. 200 caracteres | P1 | 🟢 |
| F41 | Escenas con varios elementos da mesma categoría (varias profesións, viaxe por tres lugares) | P2 | 🔵 |
| F42 | Modo «sen repetir» estímulos nunha sesión | P2 | 🔵 |
| F43 | Compartir escaletas entre facilitadores | P2 | 🔵 |

---

## 🌍 IDIOMAS

| ID | Descrición | Prio | Estado | Notas |
|---|---|---|---|---|
| I02 | Extraer cadeas a `t()` | P1 | 🟡 | 741 claves en 6 idiomas. Quedan ~147 fixas en 31 ficheiros, case todas Admin |
| I04 | Traducir os estímulos a GL/EN/PT/IT/CA | P2 | 🔴 | O fluxo existe (Admin → Idiomas) |
| I07 | Traducir dinámicas e categorías da Guía | P2 | 🔴 | Pedido nun reporte |

---

## 🔒 SEGURIDADE

| ID | Descrición | Prio | Estado | Notas |
|---|---|---|---|---|
| S01–S03 | RLS de propostas e universo, GRANT | P0 | 🟢 | |
| S04 | Código de sala secreto | P2 | 🔴 | Coa clave pública pódense listar as salas abertas |
| S05 | CAPTCHA real | P3 | 🔴 | |
| S07 | RLS en `stats_global`, `stats_grupos`, `ideas_grupo` | **P0** | 🟡 | En A06 |
| S08 | Freo de avalanchas nas propostas (40/min por sala) | P1 | 🟡 | En A06 |
| S09 | Contrasinais filtrados | P1 | 🔴 | A07 |

---

## 🎯 PRÓXIMOS PASOS

1. **A06** (aprobar SQL) e **A07** (interruptor de contrasinais)
2. **Son**: sesión propia cos reportes de Son
3. **A08**: decidir Grupos → logo Sesións por estrutura (comparten modelo)
4. **Revisión gráfica** (V01–V08) coa resposta de ChatGPT
5. Plano: os catro arranxos pequenos do reporte

---

*Engade aquí calquera idea ou bug que detectes. Non filtres.*
