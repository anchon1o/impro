# ImproApp · `src/` completo — Plano PL2f: figura modular

Entrega completa. **Fusionar, nunca substituír** (ou volve marchar
`src/supabase.js`). Sen SQL novo e sen nada que borrar.

---

## A figura de corpo enteiro

Na vista de público, os actores deixan de ser unha silueta. No
inspector, cada persoa ten agora: **pelo** (5), **roupa de arriba** (4),
**roupa de abaixo** (3), **ton de pel** (5) e **cor de pelo** (7), cunha
mostra en vivo ao lado.

---

## A decisión que manda sobre todas as demais

⚠️ **O torso leva SEMPRE a cor do elemento. Non hai selector de cor de
roupa, e non é por non ter rematado.**

A cor nun plano non é decoración, é a **identidade**. Toda a lectura
—«o dous cruza por detrás do un»— depende de recoñecer a cada un dun
golpe de vista, e a lenda da tarxeta impresa asocia cor con nome. Se a
roupa fose libre, dous actores poderían acabar vestidos igual e o plano
deixaría de dicir nada.

Pelo e pel **si** son libres: axudan a distinguir sen competir coa cor.

E a roupa de abaixo é a mesma cor **escurecida**, non unha allea: hai
contraste entre arriba e abaixo sen romper a identidade. Segue sendo «o
azul», pero non é unha mancha uniforme.

---

## Dous límites postos a propósito

⚠️ **Só hai pezas para a figura de pé.** Sentado, agachado ou deitado
seguen sendo silueta. Facer cada peza en cada postura son cinco veces o
traballo de debuxo para que un plano de movemento escénico non gañe
absolutamente nada: nesas posturas o que importa é a silueta, non se
leva camisa ou camiseta. O inspector dío cando escolles unha delas.

⚠️ **Co vestido desaparece a fila de «abaixo»**: pintar o pantalón
faríao asomar por debaixo da saia como se fose un pantalón curto.

E sen figura definida, ou en postura non estándar, **sempre hai
silueta, nunca un oco**: un actor que non se ve é un actor que non se
pode mover.

---

## Un fallo intermitente que cazaron as probas

**Dous símbolos gardados no mesmo milisegundo compartían id**, así que
borrar un borraba os dous. É exactamente o mesmo patrón que xa apareceu
coa marca de tempo dos planos (B59), e aquí manifestábase de forma
**intermitente**: segundo o que tardase a máquina, ás veces pasaba e ás
veces non. Pasou nunha das corridas e non na anterior — que é a peor
forma de ter un bug.

Corrixido cun contador, e con proba explícita de unicidade.

---

## Verificación

- `npx eslint src` → **0**
- **1.428 casos** en 28 ficheiros
- 26 dos 28 en verde; os dous de audio de sempre, idénticos.

---

## Fase 2 case rematada

Queda só **arrastrar momentos** en vez dos botóns de frecha, que é
polimento.

Se queres máis pezas de roupa ou de pelo, o sistema xa está: cada peza é
unha función de cores en `plano/figura.jsx`, na caixa de 100×200 cos pés
en (50,200). Podes xerar as que queiras por fóra e eu enchúfoas — só hai
que respectar que **o torso pinta coa cor que se lle pasa**, non cunha
propia.
