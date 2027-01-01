# BACKLOG — ImproApp

## 01/01/2027 · O gran empurrón

**Feito**
- Xerar: nivel Sinxelo/Enrevesado (sen estrela), iconas debuxadas, sen repetir, categorías RELACIÓN, OBJETIVO e ÉPOCA. Escena por pezas (`XeradorEscena.jsx`).
- Escaleta: pasos libres, avisos por paso (elenco, son, luz, acordes, estímulo), tres estruturas novas. **Arranxado**: con conta, as escaletas novas non subían á nube.
- En directo refeito (`ModoShow.jsx` + `directo.js` + `directoUI.jsx` + `PantallaDirecto.jsx`): `?directo=CODIGO` para ver, `?mando=CODIGO-SEGREDO` para mandar.
- Pontes (`pontes.js`): Goboteca por código. Son do xou e Acordarche, de momento, aviso escrito e ligazón.
- Rede (`rede.js`): mapa por cidade, conexións entre fichas, datas ao calendario (.ics). Grupos ligados a unha compañía (`grupos.universo_id`).
- O QR faise na app (`qrcode-generator`), xa non nun servizo de fóra.

**Pendente**
- Son do xou: o código é dun só uso, así que ImproApp non pode gastalo; fai falta unha entrada propia alí para disparar sons ao cambiar de paso.
- Acordarche: non admite ligazón directa a unha progresión.
- Carteis por compañía. Guía en máis idiomas.

> Rexistro de bugs, melloras e ideas. Actualízao ao final de cada sesión.
> **Última actualización:** 10 decembro 2026

Hai tamén un **rexistro en vivo** dentro da app: botón 🐛 en calquera pantalla, triaxe en **Admin → 🐛 Reportes**. Este ficheiro é o plan de fondo.

---

## 🔥 ABERTO AGORA

| ID | Descrición | Prio | Estado | Notas |
|---|---|---|---|---|
| A06 | Aprobar `supabase_seguridade_2026_12.sql` | **P0** | 🟢 | Aplicada o 8/12 e comprobada co rol `anon` |
| A09 | Aviso ao móbil cando alguén se rexistra e agarda aprobación | P1 | 🟡 | `supabase_avisos_2026_12.sql` (ntfy.sh + pg_net, gratis). A canle real NON vai no repo (é público) |
| A10 | Entrar co correo ou co nome de usuario | P1 | 🟡 | `perfis.usuario` + función `entrar-usuario` (servidor, non revela o correo). PR #6 |
| A07 | Activar «Leaked password protection» | P1 | 🔴 | Supabase → Authentication → Sign In / Providers → Email. É un interruptor; non se pode facer por SQL |
| A08 | Grupos de verdade | P1 | 🟡 | Decidido o 10/12: grupo = equipo con membros con conta, público ou privado con contrasinal, que comparte escaletas, planos e seleccións de son. Código feito (PR #6); falta aplicar `supabase_grupos_2026_12.sql` e fusionar |
| A01–A05 | Sementeira de 247 dinámicas, `DINAMICAS_BASE` fóra, `UniversoAxenda.jsx` borrado | — | 🟢 | Comprobado o 7/12 |

---

## 📋 REPORTES ABERTOS (desde a app)

Revisados o 8/12. Os resoltos xa están marcados en Admin → Reportes coa nota de que se fixo.

| Área | Que pide | Tamaño | Estado |
|---|---|---|---|
| 🔊 Son | Contido: efectos máis curtos e ambientes que fagan bucle limpo | Contido, non código | 🔴 |
| 📋 Sesións | Sesións **por estrutura** | — | 🟡 PR #6: estruturas predefinidas e propias (★), ficha da dinámica (ⓘ) dentro da escaleta |
| 📖 Guía | Hashtags filtrables e traducidos; dinámicas e categorías traducidas | Grande (contido) | 🔴 |
| 🧭 Cabeceira | En móbil: globo para o idioma, menú ⋯ compacto | — | 🟢 Xa estaba; textos fixos traducidos o 10/12 (R02) |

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
| B96 | Asignar unha escaleta a un grupo fallaba sempre | P1 | 🟡 | Ids de grupo de 8 letras contra columnas uuid. Arranxado en PR #6 |
| B98 | Calquera podía aprobarse a si mesma (`perfis.aprobado`) | **P0** | 🟡 | A política de UPDATE só protexía `rol`. Arranxado en `supabase_grupos_2026_12.sql` §8 |
| B97 | Plano: a vista de público non amosaba a transición | P2 | 🟢 | Repinta a ~30 fps mentres se ve (PR #4) |

---

## ⚙️ TÉCNICO

| ID | Descrición | Prio | Estado | Notas |
|---|---|---|---|---|
| T05 | Favoritos na conta | P2 | 🟢 | Xerar e Guía, fusión ao entrar |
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
| S07 | RLS en `stats_global`, `stats_grupos`, `ideas_grupo` | **P0** | 🟢 | |
| S08 | Freo de avalanchas nas propostas (40/min por sala) | P1 | 🟢 | |
| S09 | Contrasinais filtrados | P1 | 🔴 | A07 |

---

## 🎯 PRÓXIMOS PASOS

1. **Aplicar `supabase_grupos_2026_12.sql`** (aceptar o aviso de Supabase) e fusionar PR #6
2. **A07**: interruptor de contrasinais filtrados (só o pode facer ancho)
3. Son en grupo: que as seleccións de son do grupo aparezan en Son (hoxe `cargarMesas` só le as propias)
4. Guía: etiquetas e traducións das dinámicas
5. Revisión gráfica (V01–V08) coa resposta de ChatGPT

---

*Engade aquí calquera idea ou bug que detectes. Non filtres.*

## Integración das apps soltas (22/12/2026)

Decisión: unha soa app cunha **sala compartida** e papeis por aparato (mando,
elenco, son, luces, público). As apps soltas seguen vivas para quen as queira
usar fóra da impro. Deseño: **proposta D** (botonera de iconos debuxados).

- [x] **F1 · Deseño e inicio.** Iconos debuxados por defecto, botón «En directo», Sesións → Escaleta, áreas-ponte Música (Acordarche) e Luces (Goboteca).
- [ ] **F2 · Sala única** con papeis e o directo de `escaletasimpro` no canto de ModoShow, coa barra de pasos.
- [ ] **F3 · Son na escaleta**: motor de `sondoxou`; cada paso leva os seus sons.
- [ ] **F4 · Música** (`acordarche`) dentro; unha base asignable a un paso.
- [ ] **F5 · Luces** (`goboteca`) como papel da sala; un gobo por paso.
- [ ] **F6 · Carteis** por compañía (Grupos), publicación e historia.
- Toxo: fóra por agora; trátase na súa propia conversa.
