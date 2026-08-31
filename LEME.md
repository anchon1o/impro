# ImproApp · idioma, cabeceira móbil, romanos e un bug do metrónomo

Entrega completa e acumulativa. **Fusionar, nunca substituír.**

⚠️ Se aínda non o fixeches: **`supabase_estatisticas.sql`** antes de
subir o código. Vai no zip.

---

## 1 · ⚠️ O idioma non cambiaba ata recargar. Non era o menú

O estado do idioma vivía **dentro de `AppInner`**, e a
`EstimulosProvider` —que está por riba— pasábaselle `idiomaGardado()`,
lido **unha soa vez**. Ao cambiar de idioma actualizábanse as etiquetas
da interface, pero ese `lang` non, así que **os estímulos e as
categorías seguían no idioma vello** ata recargar a páxina.

`EstimulosProvider` xa recargaba só cando lle cambiaba `lang`. O que
faltaba era que lle cambiase.

O idioma sobe agora por riba do provedor. Efecto lateral bo: o modal de
acceso xa está dentro do contexto de idioma, así que deixa de depender
do apaño de ler o idioma de `localStorage`.

E quitei o `invalidarCache()` que había no cambio: a caché de estímulos
vai **por idioma** (trampa 6 do teu documento), así que volver a un
idioma xa visto agora funciona **sen rede**. Antes forzaba unha
descarga cada vez, tamén para ir e volver.

---

## 2 · A cabeceira en móbil

⚠️ **O 🌐 sobe á cabeceira**, ao carón dos «…». O selector de idioma
estaba só dentro do menú, así que cambiar de idioma eran tres toques —
abrir, despregar, escoller. É das cousas que máis se tocan nunha app en
seis idiomas.

O panel de idiomas sae colgando da cabeceira, en **tres columnas**, e é
o mesmo panel para os dous sitios: non hai dúas listas que manter.

**E o menú dos «…» queda compactado.** Tres botóns de 56 px de alto cun
icono pequeno no medio deixaban máis oco baleiro que contido: o menú
ocupaba media pantalla para tres interruptores. Agora van en fila, coa
icona e a etiqueta ao carón, a 38 px. O selector de idioma sae de aí,
que era o que máis ocupaba.

---

## 3 · Números romanos no plano

`I · II · III …` por defecto na reixa cenital.

⚠️ **Os planos que xa dicían «arabiga» no seu JSON séguense
respectando.** Cambiar a reserva non pode reescribir o que alguén xa
tiña: o plano é del. Se algún che sae aínda en 1-9, é iso — pásoche a
consulta para velos e o `update` para pasalos, e vai comentado a
propósito.

Hai proba de que a reixa nova sae en romanos **e** de que un plano que
xa dicía arábiga non se toca.

---

## 4 · ⚠️ O fallo intermitente era un bug do metrónomo

Hai dúas entregas díxenche que unha corrida das probas fallara unha vez
e non se repetía. Apareceu outra vez e xa a collín:
`test_metronomo`, co erro máximo en **0,030 s exactos**. Ese número non
é ruído de medición: é un `+ 0.03` no planificador.

Cando o planificador queda atrás —pestana en segundo plano, aparello
cargado— facía `seguinte = agora + 0.03`. Recupera, si, pero **despraza
a reixa enteira**: todos os pulsos seguintes quedan 30 ms fóra do sitio
ata que alguén pare e arranque o metrónomo. Nun ensaio con música por
riba, iso óese.

Agora avánzase por **pulsos enteiros** ata alcanzar o presente. Os
perdidos pérdense —non se poden tocar no pasado— pero o seguinte cae
exactamente onde tiña que caer.

Caso novo que **forza o salto** en vez de agardar a que pase só: un
salto de 1,7 s e comprobar que todo o de despois segue na mesma reixa.
Coa versión vella marca (`1.7050 2.2050 2.7050`). Corrido oito veces
seguidas: erro 0,000000 sempre.

---

## Apuntado para máis adiante

**Euskera** como sétimo idioma. Cando o queiras: son 571 cadeas, e o
detector de mestura de idiomas hai que ensinarlle as palabras
exclusivas do éuscaro ou marcará todo.

---

## Verificación

- `npx eslint src` → **0**
- **51 ficheiros · 2.107 casos · 0 con fallos** (catro corridas seguidas)
