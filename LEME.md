# ImproApp · `src/` completo — Plano PL3a: o modo técnico de verdade

Entrega completa. **Fusionar, nunca substituír** (ou volve marchar
`src/supabase.js`). Sen SQL novo e sen nada que borrar.

**Este é o zip que podes subir.**

---

## Un plano técnico non é un debuxo bonito

⚠️ **O que se manda a unha sala non é o debuxo: é a LISTA.** Que entra
por que canle, que leva phantom, que pé fai falta. O debuxo serve para
situar; a lista é a que se imprime e se pega na mesa de son.

De aí sae todo o módulo.

### Campos, non un cadro de notas

Cada elemento técnico ten agora campos **segundo a súa subcapa**: o
micro pide canle, modelo, pé e +48V; o foco pide circuíto, aparello,
vatios e filtro.

⚠️ Se fose un campo de notas libre, cada un escribiría «SM58», «sm 58»
ou «dinámico Shure», e **non habería forma de xerar unha lista ordenada
por canle**, que é o único que a sala quere ver.

⚠️ Os campos son **por subcapa**, non un saco común: un foco non ten
phantom e un micro non ten vatios. Ofrecer os dous en todo enche o panel
de ocos que nunca se completan, e un formulario cheo de ocos deixa de
encherse.

⚠️ E as notas libres existen, pero **despois** dos campos. Se van
primeiro, énchense elas e os campos quedan baleiros.

### Canles repetidos

⚠️ **Dous micros no canle 4 é peor que non mandar rider**: o técnico
monta segundo o papel, non segundo o que ti tiñas na cabeza.

Detéctase e dise en **dous sitios**: no propio elemento —que é onde se
pode arranxar— e arriba de todo na lista exportada, en vermello. Se o
aviso fose unha nota ao pé, ninguén o vería.

E márcanse **as dúas filas**, non só a segunda: non hai unha «correcta».

### A lista de canles, exportable

Terceira opción no panel de exportar, **só no modo técnico** —no
escénico non hai nada que listar e sería unha opción que dá un folio
baleiro—. Vai a PNG e SVG coma todo o demais, e ademais hai **Copiar
como texto**: non todo o mundo abre un PNG nun teatro, e moitas salas
piden o input list no corpo do correo.

⚠️ O alto do lenzo **medra coas filas**. Un lenzo fixo ou corta a lista
por abaixo ou deixa medio folio baleiro cando hai tres micros.

⚠️ Quen non ten canle vai **ao final cun guión**, non se descarta nin se
lle inventa un número: descartalo agocharía traballo por facer,
inventalo sería mentirlle á sala. E o guión lese como «falta poñelo»;
un oco lese como «esta fila está mal copiada».

### Detalles que aforran traballo

- Ao engadir un micro, **ponse o primeiro canle libre**, e enche ocos:
  se borras o 3 de cinco, o novo é o 3.
- Filtro por subcapa na barra, só cando hai máis dunha con algo.
  ⚠️ **Agocha, pero non desactiva**: o elemento segue no documento e
  segue na lista. Se filtrar borrase, alguén perdería medio rider por
  poñer un filtro e esquecelo.
- O resumo non di «Vídeo: 0» nin «0 W»: unha subcapa baleira é ruído, e
  un «0 W» nun rider lese como «non consome», que é falso.

---

## Verificación

- `npx eslint src` → **0**
- **1.485 casos** en 29 ficheiros
- 27 dos 29 en verde; os dous de audio de sempre, idénticos.

---

## Queda da Fase 3

Cableado e patch · rider completo en PDF · exportar a secuencia como GIF
ou WebM · arrastrar momentos.

E segue pendente probalo todo nun iPad. Cando o fagas, o meu orde de
sospeita segue sendo: arrastrar → debuxar → animación → exportar.
