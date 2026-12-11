# PROJECT_CONTEXT.md — ImproApp

> Pega este documento ao inicio de cada conversación con Claude para retomar o proxecto sen explicacións previas.
> Acompáñao sempre de **BACKLOG.md**.
> **Última actualización:** decembro 2026 · 145 ficheiros en `src/`, 62 de probas

---

## ⚠️ 0. ESTADO EXACTO AGORA MESMO

- **`main` está ao día e en verde.** A entrega «temas e escaletas en seis idiomas» (5/09) quedara sen subir; subiuse o 7/12 (PR #1).
- **As probas de GitHub volven funcionar.** Desde o 23/08 fallaban todas no paso ESLint porque faltaba `eslint-plugin-react` no workflow; nin as probas nin o build chegaban a correr.
- **Claude xa traballa directamente no repo** (ramas + PR), sen zips. Vercel crea unha vista previa de cada rama.
- **Reportes da app:** revisados o 8/12. Quedan abertos os grandes (Son, Sesións por estrutura, Grupos, Plano, etiquetas da Guía). Ver BACKLOG → «Reportes abertos».
- **Supabase:** `supabase_seguridade_2026_12.sql` aplicada o 8/12. O panel xa non dá erros de seguridade de ImproApp; os que quedan son doutras apps do proxecto `cousas`. Falta só activar «leaked password protection» (A07).

---

## 1. Qué é ImproApp

Ferramenta integral para facilitadores de teatro de improvisación: xerador de estímulos, planificación de sesións, biblioteca de 247 dinámicas, control de show en directo, directorio colaborativo con mapa, axenda de eventos e recollida de propostas do público via QR.

**Autor:** ancho (`anchon1o`).

---

## 2. Infraestrutura

| Servizo | Valor |
|---|---|
| Repo | `anchon1o/impro` |
| Deploy | `improapp.vercel.app` |
| Backend | Supabase, proxecto **`cousas`** (`ofupwqrzbtzykvnyocue`, antes `impro`). Compártese con outras apps: as de ImproApp son as táboas sen prefixo |
| Local | GitHub Desktop no Mac, **sen terminal**. Facer *Fetch* + *Pull* antes de tocar nada: Claude tamén sube cambios |
| Probas | GitHub Actions (`.github/workflows/probas.yml`): ESLint + 62 ficheiros de probas + build en cada push |

### ⚠️ Credenciais

Viven en variables de contorno, nunca en ficheiros do repo:

```
VITE_SUPABASE_URL=https://....supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

Local: `impro/.env.local` · Produción: Vercel → Settings → Environment Variables.

**`src/supabase.js` NUNCA se inclúe nas entregas de Claude.** É o ficheiro que unha vez sobrescribiu as credenciais reais e tirou a app.

---

## 3. Stack

React 18 + Vite · CSS inline en obxectos JS · Inter + JetBrains Mono · Supabase (Auth, PostgreSQL con RLS, Realtime) · Vercel · Web Audio API.

Dependencias non-React: **`@supabase/supabase-js`** só. Leaflet cárgase baixo demanda desde CDN para os mapas, non como dependencia do proxecto.

---

## 4. Estrutura

```
impro/
  .github/workflows/probas.yml ← ESLint + probas + build en cada push
  eslint.config.js             ← identificadores non definidos
  probas/                      ← 62 ficheiros (node probas/correr.mjs)
  src/
    ImproApp.jsx               ← navegación, cabeceira, AuthGate, ventá de proxección
    Inicio.jsx                 ← botonera (orde editable en Admin)
    core.jsx                   ← contextos, TEMAS, hooks, sistema de deseño
    textos.js + textos/        ← t(); gl estático (reserva) + es/en/pt/it/ca baixo demanda
    supabase.js                ← NUNCA se entrega nin se substitúe
    db.js · auth.js · estimulos.js · universo*.js · eventos.js · escaleta.js · reportes.js
    proxeccionCanle.js         ← Pantalla Pública noutra ventá (BroadcastChannel)
    PantallaPublica.jsx · ModoShow.jsx
    tabs/                      ← 37 ficheiros (unha área ou sección de Admin cada un)
    sonido/ · audio/           ← mesa de son, motor, metrónomo
    plano/                     ← editor de plano de escena
    auth/
  supabase_*.sql               ← migracións
```

⚠️ **Todo o que é dunha pestana vai en `src/tabs/`.** Había 32 copias vellas soltas en `src/` (borradas o 7/12): ningún ficheiro as importaba e confundían.

---

## 5. Temas e sistema de deseño

**4 presets** con par día/noite: ImproApp (magenta), FIT (azul `#0199DC` / amarelo `#FEFB4E`), aescoladeimpro (verde `#3A8C86`), Escenario (alto contraste). Máis tema propio con **validación de contraste WCAG 2.1**. Os 8 pasan a validación.

### Tokens

```
bg bg2 bg3 bg4 · border border2 · text text2 text3 text4
nav navBorder · input inputBorder · accent
ok warn info danger alt muted        ← semánticos
```

⚠️ **Non escribir cores a man.** Todo por `T.<token>`. Para categorías: `colorTipo(T,tipo)`, `bcol(T,k)`, `teamCol(T,i)`.

⚠️ **Non mesturar `border` con `borderTop/Left/...`.** React só reescribe o que mudou; a abreviatura reinicia os catro lados e a franxa de cor desaparece ao cambiar de tema. Usar só propiedades longas (`borderStyle`, `borderWidth`, `border*Color`).

`mkS(T)` → `panel`, `btn()`, `input`, `ptitle()`, `tag()`, `h1/h2/h3`, `body`, `caption`, `num()`, `grid()`.
`useViewport()` → `{w, esMovil, esTablet, esPC}`. Cortes: 520 e 900.

Campos a 16px (iOS fai zoom por baixo), botóns `minHeight:38`, reixas con `minmax(min(Npx,100%),1fr)`.

---

## 6. Módulos (13 áreas)

Abre na **botonera de inicio**. O logo 🎭 volve alí.

| Área | Notas |
|---|---|
| 🎲 Xerar | 1.658 estímulos, 11 categorías + Wikipedia, simple/plus, escenas, plantillas, Reto. Favoritos tamén na conta |
| 🔊 Son | Mesa de son (música, ambientes, efectos), metrónomo, modo función, playlists |
| 🗺 Plano | Editor de plano de escena: vista cenital e desde o público, momentos animados |
| 📊 Estatísticas | Rexistro de partidos/observación (táboas `obs_*`) |
| 📖 Guía | 247 dinámicas con pasos, obxectivo, variantes, autoría |
| 📋 Sesións | Bloques, plantillas, Pomodoro. Require conta |
| 👥 Grupos | Require conta |
| 📱 QR | Salas en tempo real, caducidade 12 h. Quen abre pode descartar propostas; máx. 200 caracteres |
| 🌍 Universo | Fichas · 🗺 Mapa. Categorías configurables |
| 📅 Axenda | Lista · 🗓 Calendario. Eventos vinculados a Universo |
| 📘 Manual | 13 seccións, 50 apartados |
| ⚙️ Axustes | Tema, idioma, backup, estatísticas |
| 🔐 Admin | 9 seccións |

**Fóra da botonera:** 🎬 En directo · 📺 Proxección (tamén en **ventá aparte** para o proxector) · 🐛 Reportar (botón flotante).

**Nomenclatura:** Cabina = onde PREPARAS · En directo = o que manexas DURANTE · Proxección = o que ve a sala.

---

## 7. Panel de Admin (9 seccións)

👤 Usuarios · ✦ Estímulos · 🌐 Idiomas · 📖 Dinámicas *(lista · 🧮 Táboa · 🎯 Tipos)* · 🌍 Universo *(Pendentes · Fichas · Táboa · 🏷 Categorías)* · 📅 Axenda · 🐛 Reportes · 👥 Grupos · 📊 Stats · ⚙️ Config

**Limitación:** non se poden crear contas con contrasinal desde o panel (requiriría service role key nun backend). Fluxo: auto-rexistro + aprobación.

---

## 8. Base de datos

**Táboas de ImproApp:** `perfis`, `favoritos`, `escaletas`, `planos`, `axustes_globais`, `son_*` (7), `obs_*` (9), `estimulos`, `categorias`, `user_stimuli`, `dinamicas`, `dinamicas_tipos`, `sesiones`, `grupos`, `plantillas_escena`, `playlists`, `efectos`, `salas`, `propostas`, `historial_salas`, `universo`, `universo_categorias`, `universo_rate`, `eventos`, `reportes`, `stats_global`, `progreso_traducion`.

**Migracións, en orde:**
```
supabase_schema.sql · supabase_auth.sql · supabase_anon.sql
supabase_estimulos.sql · supabase_estimulos_data.sql
supabase_universo.sql · _patch.sql · _seed.sql
supabase_salas_fix.sql
supabase_universo_modelo.sql
supabase_universo_grants.sql       ← ⚠️ permisos de táboa
supabase_reportes.sql
supabase_universo_mapa.sql         ← coordenadas + categoría Garito
supabase_dinamicas_tipos.sql
supabase_eventos.sql
supabase_eventos_moderacion.sql
supabase_dinamicas_seed.sql        ← ✅ 247 dinámicas
supabase_sonido*.sql · _planos · _escaletas · _axustes · _estatisticas · _peche_playlists
supabase_universo_taxonomia.sql · _restaurar.sql
supabase_seguridade_2026_12.sql    ← ✅ aplicada 8/12
```

### ⚠️ Catro trampas documentadas

**1. RLS ≠ GRANT.** `GRANT` decide se un rol pode *tocar* a táboa; a RLS decide *que filas* ve. Postgres comproba o permiso ANTES da política e responde «permission denied». **Toda táboa nova precisa as dúas cousas.**

**2. Joins con `perfis` non funcionan.** As columnas `user_id` referencian `auth.users`, non `perfis`. `.select('*, perfis(nome)')` devolve lista baleira *sen erro aparente*. Consultar `perfis` á parte con `.in('id', ids)` e xuntar en memoria.

**3. `universo.verificado` é columna XERADA** de `estado = 'publicada'`. Lese con normalidade; **escribir nela falla**. Usar `moderarUniverso(id, estado)`.

**4. Non supoñer que existe unha columna.** A táboa `dinamicas` creouse hai tempo e non tiña `participantes`; o insert fallou enteiro. Nos `alter table`, listar **todas** as columnas con `if not exists`.

**5. `supabase.rpc()` NON lanza erro.** Devolve `{error}`. Un `.catch()` detrás nunca salta: así estivo o contador global en 0 desde o principio.

**7. Contas compartidas.** Todas as apps de `cousas` usan o mesmo sistema de contas. ImproApp marca os seus rexistros (`app: 'improapp'`), só eses teñen fila en `perfis`, e a app pecha a sesión de calquera conta sen perfil. Unha app nova no mesmo proxecto ten que facer o mesmo coa súa marca (`app_metadata.apps`).

**6. Proxecto compartido.** En `cousas` hai táboas doutras apps (`ofino_`, `porra_`, `pc_`, `fx_`, `toca_`, esquema `xogun`). Os avisos do panel de Supabase sobre elas non son de ImproApp.

### Patrón de compatibilidade

Varias funcións de carga devolven un **array que ademais leva propiedades**:

```js
const c = await cargarCategorias();        // c.filter(...)  ✔
const {cats, erro} = await cargarCategorias();  // cats       ✔
```

Faise así porque cambiar a forma de retorno rompeu a app cando un ficheiro se actualizou e outro non. Aplícase a `cargarCategorias`, `cargarTiposDinamica`, `listarEventos` e `getDinamicas`.

---

## 9. Permisos por perfil

| Acción | Sen conta | Con conta | Admin |
|---|---|---|---|
| Xerar, Guía, Cabina, En directo, Proxección | ✓ | ✓ | ✓ |
| Ver Universo e Axenda | ✓ | ✓ | ✓ |
| Enviar propostas por QR | ✓ | ✓ | ✓ |
| Propoñer entradas a Universo | ✓ | ✓ | ✓ |
| Reportar fallos | ✓ | ✓ | ✓ |
| Dinámicas propias, sesións, grupos, salas QR | — | ✓ | ✓ |
| Suxerir eventos (quedan **pendentes**) | — | ✓ | ✓ |
| Publicar, moderar, editar corpus, categorías | — | — | ✓ |

```sql
update perfis set rol = 'admin' where email = 'o_teu@email.com';
```

---

## 10. Contido

**247 dinámicas** — 67 entrenamiento, 66 juego, 55 calentamiento, 29 formato, 16 musical, 10 cierre, 4 pausa. Media 14,1 min e 4,6 pasos.

⚠️ **Autoría.** 146 catalogadas de improvgames.com e improvencyclopedia.org, **coas instrucións redactadas de cero**: non se reproduce texto das fontes. 9 levan autoría e 4 aviso de licenza: **Theatresports™, Maestro Impro™ e Gorilla Theatre™** son marcas rexistradas do International Theatresports Institute (3 % da recadación bruta; **existe acordo educativo para centros de ensino**, relevante para o conservatorio). «Trilogía del error» (Improvisual Project) leva ficha descritiva, non receita de montaxe.

**1.658 estímulos** en 11 categorías, niveis simple/plus, columna por idioma (es/gl/en/pt/it), caché local de 24 h.

**56 entradas de Universo.** Categorías configurables con 4 plantillas: entidade, proxecto, evento, lugar.

**Idioma:** 6 idiomas de interface (gl, es, en, pt, it, ca), **741 claves**. Quedan ~147 cadeas fixas en 31 ficheiros, case todas en Admin. O galego vai sempre cargado: é a reserva de `t()`. Os estímulos teñen columna por idioma; as dinámicas aínda non se traducen.

---

## 11. Normas de traballo con Claude

1. **Ver o ficheiro real antes de modificar.** Nunca desde memoria nin desde resumo.
2. **`npm run build` NON abonda.** Non detecta identificadores non importados, recursións nin código morto. Para iso está ESLint.
3. **A verificación é o workflow de GitHub:** ESLint → probas → build. Ten que estar en verde antes de fusionar.
4. **Probar o PEOR CASO do esquema.** Se non se sabe que columnas ten unha táboa, declaralas todas.
5. **Coidado coas substitucións globais.** Un `replace` creou unha recursión infinita → pantalla branca. Comprobar que cada substitución se aplicou.
6. **Traballar por ramas e PR.** Nunca directo en `main`: Vercel crea vista previa de cada rama.
7. **Sen tocar `src/supabase.js` nin credenciais.**
8. **Migracións SQL en ficheiro no repo** (`supabase_*.sql`) e aplicadas en Supabase **antes** de fusionar o código que as usa.
9. **Datos reais.** Verificar por busca web antes de engadir contido. Respectar a autoría.
10. **Textos novos nos seis idiomas** (`src/textos/*.js`, mesmas claves en todos: hai unha proba que o comproba).

---

## 12. Fluxo

1. Abrir conversa no proxecto ImproApp (este documento + BACKLOG.md están no coñecemento)
2. Indicar a tarefa
3. Claude: rama nova → cambios → push → probas de GitHub en verde → vista previa de Vercel
4. Probar a vista previa → fusionar o PR (botón *Merge* en GitHub, ou pedirllo a Claude)
5. Vercel desprega `main` en 1-2 min
6. Na app: Admin → 🐛 Reportes para o que se atope

**Se algo rompe:** Vercel → Deployments → o anterior que funcionaba → `⋯` → Promote to Production.

---

*Fin do documento de contexto.*
