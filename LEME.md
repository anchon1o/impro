# ImproApp · o sistema de temas e as escaletas, en seis idiomas

Entrega completa e acumulativa. **Fusionar, nunca substituír.**
**Sen SQL novo.**

---

## O que atopei

Buscando o que quedaba sen traducir, atopei que **o sistema de temas
nunca estivera conectado a idiomas**. Nin un só `t()` nin `useLang()`
en `SelectorTemas.jsx`, e as táboas de datos das que tira —`TEMAS` e
`TOKENS_EDITABLES` en `core.jsx`— tiñan o texto escrito a fío. Tirando
do fío atopei o mesmo problema en tres ficheiros máis, todos da mesma
área de Sesións: `EditorEscaleta.jsx`, `SelectorEscaleta.jsx` e a táboa
`TIPOS_ESCALETA`.

---

## 1 · O sistema de temas

**36 claves novas.** Convertín a claves:

- As catro descricións dos temas de serie (`TEMAS[*].desc`)
- O nome de «Escenario» — trádúcese porque é palabra común («stage»);
  **«ImproApp», «FIT» e «aescoladeimpro» quedan literais**, por seren
  marcas e non palabras
- As nove etiquetas do editor de tema propio (Fondo, Panel, Texto,
  Acento, Éxito, Aviso, Erro…)

E traducín `SelectorTemas.jsx` enteiro: título, intro, vista previa,
avisos de contraste, botóns de gardar/cancelar/borrar.

⚠️ Isto obrigou a engadir unha excepción no detector de mestura de
idiomas: o nome da organización «Formación Específica en Improvisación
Teatral» ten que quedar igual en inglés, coa razón escrita no propio
ficheiro de probas.

---

## 2 · O editor de escaletas

**39 claves novas** en `EditorEscaleta.jsx` — o ÚNICO sitio onde se
edita unha escaleta, segundo o propio aviso que xa levaba escrito o
ficheiro. Reutilicei dúas claves que xa existían en `sesions.*` e
ninguén usaba (`sesions.volverEscaletas`, `sesions.engadirBloque`), en
vez de duplicalas.

⚠️ **E arranxei un bug real de paso**: unha sesión nova en
`TabSesiones.jsx` creábase co nome `"Mi sesión"` **en castelán**, fixo
no código. Non era texto de interface: é o dato que se garda e que ve
o usuario ata que o cambie.

---

## 3 · A táboa compartida `TIPOS_ESCALETA`, e o segundo ficheiro

Mentres traducía `EditorEscaleta.jsx` atopei que os catro tipos de
escaleta (Ensaio, Espectáculo, Clase, Obradoiro) viñan dunha táboa en
`escaleta.js` con `nome` fixo en galego — **e que esa táboa a usa
tamén `SelectorEscaleta.jsx`**, que non tiña nin un `t()`.

Convertida a táboa a claves e traducido `SelectorEscaleta.jsx` enteiro
(**9 claves novas**). Se só arranxase un dos dous consumidores, a
metade da app quedaría traducida e a outra metade non, sen que ningún
erro o dixese — é o mesmo patrón que xa vin coas categorías de
Universo e os tipos de evento da Axenda.

---

## Probas

Tres ficheiros novos, mesmo criterio de sempre: que o texto CAMBIE
entre idiomas, non que "conteña" o agardado; que non queden claves
crúas; e sabotaxe confirmado en cada un.

- `test_selector_temas.jsx` — inclúe o caso ao revés das demais probas
  de idioma: que **"ImproApp" e "FIT" queden IGUAIS** en calquera
  idioma, porque son marcas.
- `test_editor_escaleta_idiomas.jsx` — proba de idioma aparte da
  funcional existente (`test_editor_escaleta.jsx`, que segue pasando
  sen tocar: o galego é a reserva estática, así que o texto que
  comproba non cambiou).
- `test_selector_escaleta_idiomas.jsx` — comproba explicitamente que a
  táboa compartida `TIPOS_ESCALETA` se traduce igual nos dous
  consumidores.

| Sabotaxe | Que marcou |
|---|---|
| Etiquetas dos tokens sen resolver | *as etiquetas dos tokens tamén cambian* · *sen claves crúas* |
| Traducir "ImproApp" por erro | *"ImproApp" queda igual nos tres idiomas* |
| Un campo do editor de escaletas sen resolver | *o editor ábrese e está en inglés* |
| `TIPOS_ESCALETA` sen resolver en `SelectorEscaleta` | *o tipo da escaleta tamén cambia* |

---

## Verificación

- `npx eslint src` → **0**
- **57 ficheiros · 2.223 casos · 0 con fallos** (catro corridas
  seguidas, sobre unha copia illada e independente do repo de traballo)

I02 total: **736 cadeas** (era 651). Quedan **147 cadeas a fío en 31
ficheiros**, case todas en paneis de Admin (era 177 en 33).
