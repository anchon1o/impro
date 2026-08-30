# ImproApp · moderación, liña de tempo, parellas e exportación

Entrega completa e acumulativa. **Fusionar, nunca substituír.**

---

## Que facer, por orde

1. **SQL Editor** → `supabase_estatisticas.sql` (vai no zip). Non toca
   ningunha táboa das que xa tes.
2. Arrastrar o zip sobre o repo e **FUSIONAR**. `src/supabase.js` non en
   vermello, `.github/` na raíz.
3. Commit → Push. Mirar **Actions**.
4. Abrir a app: **Inicio → 📊 Estatísticas**, e o número vermello no
   icono de Admin se hai cousas por revisar.

Ficheiros novos: `src/pendentes.js`, `src/tabs/ObsLiñaTempo.jsx`,
`src/tabs/ObsParellas.jsx`, `src/estatisticasExportar.js`.

---

## 1 · Avisos do que hai por moderar

Catro colas sen contador. Agora: número sobre o icono de Admin, texto
enteiro no menú de móbil, e o número **sobre cada pestana** dentro de
Admin.

⚠️ Se unha táboa falla, esa cola queda en `null` e **o total non a conta
como cero**: un contador que di cero cando hai catorce propostas
agardando fai que decidas non entrar a mirar.

---

## 2 · Liña de tempo da impro

Unha fila por persoa, cada evento no seu minuto, debaixo da botonera.
SVG a man. Marcador = **emoji da métrica**, non cor. A fila de quen
xogou e non fixo nada **non se oculta**. Sen ▶ Comezar **non se debuxa
e dise**.

---

## 3 · Quen xoga con quen

Matriz no Resumo. **Non precisa ningunha métrica**: sae da aliñación.
O dato accionable **non é a cela máis escura, é a baleira** — debaixo
lístanse as parellas que nunca coincidiron.

---

## 4 · Exportación *(o novo)*

No Resumo: **CSV · eventos**, **CSV · aliñacións** e **JSON · todo**.

⚠️ **Saen DÚAS táboas e non é un descoido.** O ficheiro de eventos por
si só non abonda: sen as aliñacións non se sabe cantas impros xogou
cadaquén, e daquela «23 propostas» non se pode dividir por nada.
Quedaría un total absoluto, que é xusto o número que engana. Se
exportase só o log, estaría desfacendo fóra o que dentro se protexe
obrigando a anotar a aliñación.

Dous detalles:

- **Van os nomes, non os uuid.** Un CSV que hai que cruzar con outros
  catro para saber quen é `9f3a…` non o abre ninguén nunha folla de
  cálculo, que é para o que se exporta.
- ⚠️ **O minuto queda BALEIRO se a impro non se empezou con ▶**, non a
  cero. Cero é un dato; «non se sabe» é outro.

E o JSON leva dentro unha liña que explica que é, porque un ficheiro
solto acaba nun cartafol seis meses despois sen que ninguén lembre nada.

### E hai unha razón concreta para facer isto agora

Levo tres entregas dicíndoche que os demais gráficos precisan **datos
reais**. Con isto, despois da sesión de Feña podes baixarme os dous CSV
e xa deseño os que teñan contido de verdade en vez de dez que enchan a
pantalla.

---

## Probas

`test_pendentes.mjs` (13), `test_obs_liña.jsx` (14),
`test_obs_exportar.mjs` (18) e sete casos novos das parellas.

⚠️ **Un CSV mal formado non peta: ábrese.** Unha coma sen escapar non dá
erro; a folla de cálculo corre unha columna e queda unha táboa que
parece correcta cos datos desprazados. Hai un caso cun nome que leva
coma —«Souto, Brais», que pasa en canto alguén escribe «Apelido,
Nome»— e outro que conta os separadores de cada fila para detectar
exactamente iso.

| Sabotaxe | Que marcou |
|---|---|
| Non escapar o CSV | *un nome con coma vai entre comiñas* · *ningunha fila corre de columna* · e o das aliñacións |
| Minuto a cero sen comezo | *queda baleiro se a impro non se empezou* |
| Contar como cero a cola que falla | *queda en null* · *dise cal foi* |
| Non filtrar eventos pola impro | *un marcador por evento desta impro* e as tres posicións |
| Marcar «nunca xuntos» a quen non xogou | *quen non xogou non conta como parella perdida* |

---

## Verificación

- `npx eslint src` → **0**
- **50 ficheiros · 2.094 casos · 0 con fallos** (tres corridas seguidas)
