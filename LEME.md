# ImproApp · taxonomía de Universo + formato de importación

Entrega completa e **acumulativa**: substitúe todas as anteriores.
**Fusionar, nunca substituír.**

⚠️ **Esta vez SI hai SQL que correr**, e antes de subir o código.

---

## Que facer, por orde

1. **SQL Editor de Supabase** → executar `supabase_universo_taxonomia.sql`.
   É idempotente e non borra ningunha ficha. Ao final leva as consultas
   de comprobación: deben saír sete categorías e cero fichas orfas.
2. Arrastrar o contido sobre o repo e **FUSIONAR**.
3. `src/supabase.js` non en vermello · `.github/` na raíz.
4. Commit → Push.

Ficheiros novos: `supabase_universo_taxonomia.sql`,
`IMPORTAR_UNIVERSO.md`, `src/auth/NovoContrasinal.jsx`.

---

## ⚠️ 0. PRIMEIRO, UN AVISO SOBRE UN FICHEIRO QUE XA TES

**`supabase_universo_seed.sql` xa non se pode executar, e se o
executases faría dano.**

Empeza así:

    delete from universo where user_id is null and verificado = true;

Iso **borra todas as fichas publicadas sen dono**, incluídas as que
crearas ti desde Admin. E despois falla, porque insire en `verificado`,
que desde `_modelo.sql` é unha **columna XERADA** e devolve «column can
only be updated to DEFAULT».

Ou sexa: borra primeiro e peta despois. Deixa a base de datos baleira e
sen sementar.

Non o toco nesta entrega porque non forma parte do que me pediches,
pero **póñelle unha cabeceira de NON EXECUTAR** ou bórrao. É unha mina
antipersoa nun cartafol de migracións, e a única razón de que non
estoupase é que ninguén tivo motivo para volver correlo.

---

## 1. A taxonomía nova

`supabase_universo_taxonomia.sql` deixa as sete:

    PERSOA · COMPAÑÍA · ESCOLA · FESTIVAL · PROXECTO · ESPECTÁCULO · ESPAZO

- **Espectáculo** é nova, sobre a plantilla `proxecto` — que xa ten
  autoría, dirección, elenco, produción, estrea, duración e onde se
  presentou. Non fai falta plantilla nova.
- **Colectivo** → Compañía, e engádeselle a etiqueta `colectivo`.
- **Garito** → Espazo, e engádeselle a etiqueta `garito`.
- **Formato** → Espectáculo, por se chegou a existir.

Tres detalles que decidiron como está escrita:

⚠️ **Móvense as fichas ANTES de borrar as categorías.** Ao revés
quedarían fichas apuntando a unha categoría que xa non existe, e
desaparecerían dos filtros. Hai un caso de proba que comproba a orde no
propio ficheiro.

⚠️ **`tags` é `jsonb`, non `text[]`.** `array_append` daría un erro de
tipos; úsase o operador `||` con jsonb.

⚠️ **Non se escribe en `verificado`**, que é xerada desde `estado`.

O borrado das vellas leva rede: só se borran se de verdade non quedou
ningunha ficha dentro. Se quedase algunha, prefiro que a categoría siga
aí a que a ficha desapareza.

### E unha cousa que atopei mirando isto

`UNIVERSO_TIPOS` en `datos.js` —a lista de reserva para cando non hai
rede— **tiña cinco categorías cando na base de datos xa había oito**.
Nunca deu erro porque só se ve sen conexión, que é xusto cando ninguén
está a comprobar se o filtro está completo. Actualizada ás sete.

**`test_universo_taxonomia.jsx`** (14 casos) ata as dúas fontes que
están no repo —a lista do código e o SQL— e esixe que digan o mesmo.
Non podo probar contra Supabase, pero se alguén engade unha categoría
nun só dos dous sitios, isto falla.

⚠️ E un tropezo meu que queda escrito no ficheiro: a primeira versión
buscaba `array_append` no SQL para comprobar que non se usaba… e
atopábao no comentario que avisa de non usalo. A proba dábase positivo
a si mesma. Agora le só as liñas de código.

---

## 2. O formato de importación

`IMPORTAR_UNIVERSO.md`: campos, os sete tipos, que vai en `datos`
segundo o tipo, e **un prompt listo para pegarlle a outra IA**.

A regra que máis importa dese prompt: pedirlle que che diga **de que
fichas non atopou nada**. Unha IA que che devolve as vinte e seis con
descrición é unha IA que inventou unhas cantas.

O importador que le ese JSON aínda **non está feito**: é a tarefa
seguinte. O documento vai antes a propósito, para que poidas ir
recollendo os datos mentres eu o construo.

---

## 3. Nas entregas anteriores

- **Recuperación de contrasinal**, que estaba a medias: `updateUser()`
  non se chamaba en todo o proxecto. Panel novo, aviso de ligazón
  caducada, e cambio desde Axustes → Conta.
- **O morado do primeiro tema** conxelado en catro sitios, e a
  excepción de cores de `core.jsx` partida pola metade.
- **As rutas absolutas** das 36 probas.
- **I02**: Universo, Axenda e LoginModal. 496 cadeas nos seis idiomas.

⚠️ Segue pendente que engadas `https://improapp.vercel.app` aos
**Redirect URLs** de Supabase, ou o correo de recuperación non chega
onde debe.

---

## Verificación

- `npx eslint src` → **0**
- **40 ficheiros · 1.890 casos · 0 con fallos**

---

## Para o BACKLOG

> **U01** · Taxonomía de Universo simplificada a sete categorías · 🟢 ·
> Espectáculo nova sobre a plantilla `proxecto`; Colectivo e Garito
> pasan a etiqueta. Migración idempotente que move as fichas antes de
> borrar as categorías.

> **B88** · `UNIVERSO_TIPOS` tiña cinco categorías cando na BD había
> oito · 🟢 · Só se ve sen conexión, por iso durou. Proba nova que ata
> a lista do código co SQL.

> **⚠️ PENDENTE** · `supabase_universo_seed.sql` borra fichas publicadas
> e despois peta ao inserir en `verificado`. Marcar como NON EXECUTAR
> ou borrar.

> **U02** · Importador JSON para Universo — formato definido en
> `IMPORTAR_UNIVERSO.md`, código pendente.
