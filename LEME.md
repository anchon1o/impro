# ImproApp · probas portables + Universo e Axenda traducidos

Entrega completa. **Fusionar, nunca substituír.** Sen SQL novo.

⚠️ **Esta entrega substitúe as dúas anteriores.** É acumulativa: leva
dentro o arranxo das rutas e Universo. Se aínda non fixeches ningún
Push, arrastra só este zip e esquece os outros.

---

## Que facer

1. Arrastra o contido sobre o repo e **FUSIONA**.
2. Antes do commit: que **`src/supabase.js` non estea en vermello** e que
   **`.github/`** siga na raíz.
3. Commit → Push.
4. Mira a pestana _Actions_. Esa marca verde é a comprobación de que o
   arranxo das rutas funcionou de verdade.

**Non hai migracións novas** e non hai nada que borrar.

---

## 1 · As rutas das probas

Os 36 ficheiros de `probas/` importaban por ruta absoluta ao cartafol
dun contedor (96 veces). Fóra desa máquina petaban con
`ERR_MODULE_NOT_FOUND` antes de correr un só caso, e nada máis podía
avisar: `eslint` só mira `src/**` e o `build` non toca `probas/`.

Agora van relativas, coas rutas de disco derivadas de `import.meta.url`.
Invariante **10** para que non volva, comprobado sabotando
`test_wiki.mjs`.

---

## 2 · I02 · Universo

Área enteira: `TabUniverso`, `UniversoForm`, `UniversoMapa` e
`SelectorUbicacion`, **116 claves × 6 idiomas**.

O difícil non era o JSX, eran os arrays de datos. `universoModelo.js`
gardaba as etiquetas dos campos como texto e `validarFicha()` devolvía
frases feitas desde un módulo puro que non sabe o idioma. Agora as dúas
cousas gardan **claves** e resólvense ao pintar, e o campo pasa a
chamarse `etiqueta` para que un consumidor sen actualizar non pinte
nada en vez de pintar a clave crúa.

Probas novas: `test_universo.jsx`, 23 casos.

---

## 3 · I02 · Axenda *(o novo desta entrega)*

`TabAxenda` enteira, **35 claves novas × 6 idiomas**. Axenda pasa de 17
cadeas a 52; o total de `textos.js`, de 424 a **459**.

Tres cousas que non se ven desde fóra e que eran o traballo real:

### As 17 claves que xa existían e ninguén usaba

`axenda.comeza`, `axenda.onde`, `axenda.editar`, `axenda.maisInfo`…
estaban escritas en `textos.js` nos seis idiomas desde unha sesión
anterior, e **o compoñente non chamaba a ningunha**: o texto seguía a
fío no JSX. ⚠️ Non fallaba nada, e o medidor de I02 contábaas como
feitas. Unha clave sen usar non aparece como pendente en ningures.

### As táboas de datas estaban en tres idiomas

`DIAS_SEMANA_LANG` e `MESES_LANG` tiñan `gl`, `es` e `en`. A interface
vai por seis desde hai tempo, así que **o calendario en catalán,
portugués ou italiano amosaba os meses en galego** — e non fallaba,
porque caer ao galego é o comportamento correcto de `meses()` e nada
distinguía «este idioma non existe» de «este idioma non está posto».

Engadidos os tres que faltaban. En portugués os días levan o ordinal
(`2ª 3ª 4ª 5ª 6ª Sá Do`): traducir «Lu Ma Mé» palabra por palabra daría
«Se Te Qa Qi», que non escribe ninguén.

E `formatarData()` tiña as abreviaturas dos meses a fío en galego, así
que unha ficha de evento en italiano dicía «12 xuñ 2026». Agora leva
`lang`, coma `agruparPorMes()`.

### Os tipos e os estados de evento

`TIPOS_EVENTO` e `ESTADOS_EVENTO` gardaban o texto en `label`. Mesmo
tratamento ca en Universo: **claves en `etiqueta`**, resoltas ao
pintar. `AdminAxenda` queda tocada só nas liñas que as pintaban; non
está traducida, iso vai na súa quenda.

---

## 4 · Probas novas · `test_axenda_render.jsx`

15 casos, e `test_axenda.mjs` pasa de tres idiomas a seis.

⚠️ **E aquí equivoqueime primeiro, así que queda escrito no ficheiro.**
A primeira versión comprobaba que os meses cataláns estivesen en
catalán collendo a lista de `meses('ca')`. Quitei a táboa catalá para
ver se o caso fallaba e **non fallou**: `meses('ca')` caía ao galego, o
valor esperado caía con ela, e o caso comparaba o galego consigo mesmo.
Unha proba que colle o esperado do que está a probar non pode fallar
nunca. Agora os nomes esperados van **escritos a man** no ficheiro de
probas, e coa mesma sabotaxe marca.

O segundo tropezo, tamén corrixido: o formulario só existe **despois**
de premer o botón, así que unha cadea sen traducir aí dentro non a vía
ningunha proba. Sabotei o desplegable de tipos, non marcou, e engadín
un caso que abre o editor antes de mirar. Agora marca.

| Sabotaxe | Que marcou |
|---|---|
| Quitar `MESES_LANG.ca` | *cada idioma ten o SEU xaneiro* e *non queda NINGÚN mes galego* |
| Pintar `tp.etiqueta` sen resolver | *o desplegable de tipos non ten claves crúas* |

---

## Verificación

- `npx eslint src` → **0**
- **38 ficheiros · 1.845 casos · 0 con fallos**
- Corrido desde tres camiños distintos, un coa forma de GitHub Actions.

---

## Para o BACKLOG

> **B82** · As 36 probas importaban por ruta absoluta ao cartafol dun
> contedor · 🟢 · A verificación automática non podía estar en verde en
> GitHub. Invariante 10.

> **B83** · As táboas de meses e días da semana quedaran en tres
> idiomas cando a interface xa ía por seis · 🟢 · O calendario en
> catalán, portugués e italiano saía en galego **sen dar erro**: caer ao
> galego é o comportamento correcto de `meses()`, e nada distinguía o
> idioma que falta do idioma descoñecido. `formatarData()` tiña ademais
> as abreviaturas a fío.

> **B84** · 17 claves de `axenda.*` existían en `textos.js` e o
> compoñente non chamaba a ningunha · 🟢 · O medidor de I02
> contábaas como feitas.

> **I02** · **Universo** (116 cadeas) e **Axenda** (35) traducidos
> enteiros. Total: **459 cadeas**. Etiquetas e validacións pasan a
> claves resoltas ao pintar en `universoModelo.js` e `eventos.js`;
> `label` → `etiqueta` nos dous. Probas novas: `test_universo.jsx` (23)
> e `test_axenda_render.jsx` (15); `test_axenda.mjs` estendido aos seis
> idiomas.

De I02 quedan `TabQR`, `ModoShow`, `TabManual`, `PantallaPublica` e os
paneis de Admin.
