# ImproApp · `src/` completo — R10b: a Wikipedia como categoría

Entrega completa. **Fusionar, nunca substituír.** Sen SQL novo e sen
nada que borrar. Leva tamén a carpeta **`.github/`**.

---

## Tiñas razón na idea, pero non nese enderezo

`https://es.wikipedia.org/wiki/Especial:Aleatoria` funciona
perfectamente... **escribíndoo na barra de enderezos**. Desde a app non,
por dúas razóns:

1. Devolve unha **páxina HTML**, non datos. Habería que raspala.
2. E sobre todo: as páxinas de artigo **non levan cabeceiras CORS**, así
   que o navegador bloquea a resposta antes de que a app poida lela. Nin
   sequera dá un erro claro — dá un `TypeError` seco de «Failed to
   fetch», exactamente o mesmo que dá non ter rede.

O que si funciona é a **API**, que admite CORS de forma explícita
engadindo `origin=*`. Comprobeino na documentación de MediaWiki antes de
escribir nada. De paso dá vinte artigos nun tiro en vez dun, que é o
que fai posible o de abaixo.

---

## E resolve o teu propio reparo do backlog

Escribiches ti: *«nun local con mal wifi falla»*. Tíñalo razón, e un
xerador que depende da rede é un que **che deixa tirado diante do
público**, que é o único momento no que se usa.

Así que **non se pide un artigo ao premer o botón**. Gárdase unha
reserva de 60 no dispositivo e cónsomese de aí; reponse soa en segundo
plano cando hai rede e cando baixa de 12. Sen rede segue funcionando ata
esgotala, e se se esgota dise e ofrece reintentar, en vez de deixar un
botón que non fai nada.

Isto **pecha a decisión que bloqueaba R10b**: non é «API en vivo» nin
«lista precargada». É as dúas.

---

## O erro que máis importaba, e que atopou a proba

Un artigo ao chou da Wikipedia **non é un bo estímulo de impro** na
maioría dos casos: sae moitísimo «Anexo:Lista de...», moita
desambiguación, moitos anos soltos e moitísima especie con nome latino.
Diante do público non se pode descartar á man: ou o filtro fai o
traballo, ou a categoría non serve.

A miña primeira versión detectaba as especies pola **forma** do título
—dous termos, o segundo en minúscula, sen acentos— e a proba
descubriuna botando:

> **«Traxedia grega» · «Casa branca» · «Illa deserta»**

...que son exactamente os bos. ⚠️ **Un filtro que quita o ruído e tamén
o bo é peor que non filtrar.**

A forma dun título non di o que é. **A descrición si.** A mesma petición
pode traer a descrición curta de Wikidata —«especie de insecto»,
«páxina de desambiguación», «ano»— e iso non se confunde con nada.
Custa o mesmo: unha soa chamada.

⚠️ E se non hai descrición —na Wikipedia galega faltan moitas— **non se
descarta**. Ante a dúbida, pasa: un estímulo raro de cando en vez é
moito menos malo que quedar sen categoría.

---

## Detalles

- A wiki segue o **idioma activo**: non ten sentido dar estímulos en
  castelán a alguén coa app en galego, porque o estímulo dise en voz
  alta nun escenario.
- «Mercurio (planeta)» dise **«Mercurio»**: o estímulo é a palabra, non
  a ficha.
- O título consúmese ao saír. Se quedase, repetiríase en canto se
  esgotase a variedade, e a gracia da categoría é que non se repita
  nunca.
- **«Ao chou» só conta coa Wikipedia se hai reserva**: senón, unha de
  cada doce pulsacións non faría nada.
- A tarxeta amosa cantos quedan, e ponse en vermello se está a cero.

---

## Verificación

- `npx eslint src` → **0**
- **1.634 casos** en 31 ficheiros · **0 con fallos**
- Entre eles: que funciona **sen rede** coa reserva chea, que un fallo
  de rede non lanza nunca, que unha resposta co formato cambiado non
  peta, e que un `localStorage` estragado dá 0 en vez de tirar o
  xerador.

---

Con isto, **R10 queda pechado enteiro** (R10a + R10b).
