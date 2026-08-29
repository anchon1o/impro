# ImproApp · `src/` completo — o esquema da escaleta

Entrega completa. **Fusionar, nunca substituír.** Sen SQL novo.

---

## Que facer

1. Arrastra o contido sobre o repo e **FUSIONA**.
2. Antes do commit: que **`src/supabase.js` non estea en vermello** e que
   **`.github/`** siga na raíz.
3. Commit → Push.

**Non hai migracións novas** e non hai nada que borrar.

---

## O esquema resumido, á dereita

Do teu listado: *«á dereita de toda esta páxina estaría ben poder
despregar o esquema resumido… faino como vexas para que non quede
redundante»*.

Está feito co coidado que pedías de que non fose redundante:

- **Non repite os controis**, só os nomes e os minutos. Repetir a mesma
  cousa dúas veces na mesma pantalla é o que fai que ningunha das dúas
  se lea.
- **Non se move** (`position: sticky`). Iso é o que aporta de verdade:
  editando o bloque sete segues vendo a forma enteira sen subir.
- ⚠️ **Só en pantalla ancha.** En estreito a liña de tempo da cabeceira
  xa dá esa información, e un panel máis sería quitarlle sitio ao que
  estás editando.
- ⚠️ Un bloque sen minutos dise **cun guión, non cun 0**: «0 min» lese
  como «dura cero», e o que pasa é que aínda non se decidiu.

### E un erro meu que colleu a proba

Ao engadilo puxen `useViewport()` **despois dun `return` anticipado**
que hai no medio do compoñente. Iso é un hook que só se executa ás
veces, e React esixe que a orde sexa sempre a mesma: rompía o editor
enteiro. Movido ao principio.

---

## Verificación

- `npx eslint src` → **0**
- **1.773 casos** en 36 ficheiros · **0 con fallos**

---

## E o cambio de conversa

Van tres ficheiros máis nesta entrega, fóra do zip:

- **`PROJECT_CONTEXT.md`** — reescrito enteiro. O que tiñas era de antes
  de Plano e enganaría á seguinte conversa.
- **`BACKLOG.md`** — ao día.
- **`COMEZAR_CONVERSA_NOVA.md`** — o texto para pegar, e por onde seguir.
