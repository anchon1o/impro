# ImproApp · `src/` completo — a escaleta, coa súa forma á vista

Entrega completa. **Fusionar, nunca substituír.**

---

# ⚠️ O QUE TES QUE FACER, POR ORDE

Segues sen aplicar nada, así que aquí vai todo outra vez. **Con este zip
vale: contén todo o dos anteriores.**

**1 · Os dous SQL**, que van no zip. Idempotentes: repetilos non fai
dano.
- `supabase_planos.sql` *(este xa mo dixeches que o correras)*
- `supabase_axustes.sql` **← novo, o da orde da botonera**

**2 · Arrastra o contido sobre o repo e FUSIONA**, nunca substitúas.

**3 · Antes do commit**, comproba:
- que **`src/supabase.js` non está en vermello** *(se o está: botón
  dereito → Discard changes)*
- que a carpeta **`.github/`** quedou na raíz, ao carón de `src/`

**4 · Commit → Push.** Ao minuto sae unha marca verde ou vermella.

**5 · Non hai nada que borrar a man.**

---

## O de hoxe: a escaleta amosa a súa forma

Do teu listado: *«pode haber unha liña temporal xeral arriba… engadiría
número de bloques e duración»*.

Está na cabeceira do editor, e é a mesma que a do modo ensaio.

⚠️ **É a forma da sesión.** Cinco quecementos de dous minutos e un
formato de corenta non se parecen en nada, pero lendo unha lista de
bloques iso non se ve: hai que sumar mentalmente. Aquí vese dun golpe, e
**mentres se edita**.

⚠️ E usa o **mesmo módulo** cá barra do modo ensaio —`lineaTempo.js`,
que entregou onte— coas **mesmas cores dos tipos**. Se cada unha fixese
as súas contas, a mesma escaleta tería unha forma no editor e outra no
ensaio, e ninguén sabería cal crer. É o mesmo criterio que xa se aplicou
coas dúas vistas do plano.

Os bloques que aínda non teñen dinámicas van **raiados**: é un bloque a
medio montar, non un oco.

### E a cabeceira, máis compacta

O nome ía nunha liña enteira para el só e os tres campos noutra: **catro
filas de alto para tres datos curtos**. Agora nunha pantalla ancha o
nome comparte fila; nunha estreita segue baixando el só, porque aí si
fai falta o ancho. O que se gaña vai aos bloques, que é o que se mira.

A duración total dise agora en «1 h 25 min» en vez de «85 min».

---

## Verificación

- `npx eslint src` → **0**
- **1.773 casos** en 36 ficheiros · **0 con fallos**

---

## Seguinte

Do teu listado quedan os **hashtags da Guía** —con busca por filtros e
nos distintos idiomas— e o **esquema resumido despregable á dereita** da
escaleta para tableta e PC.
