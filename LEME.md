# ImproApp · recuperar o catálogo de Universo

Entrega completa e **acumulativa**. **Fusionar, nunca substituír.**

⚠️ **Hai un `.sql` que correr, e primeiro.**

---

## Que facer, por orde

1. **SQL Editor** → executar **`supabase_universo_restaurar.sql`**.
   Devolve as 27 fichas. Non borra nada, non actualiza nada, e pódese
   correr as veces que faga falta.
2. Arrastrar o código e **FUSIONAR**. Commit → Push.
3. Abrir Universo. Deben estar as 27 máis as túas.

---

## ⚠️ Primeiro: que pasou

**Non foi a migración da taxonomía.** Non ten un só `delete` sobre
`universo` —hai un caso de proba que o esixe— e o único borrado que fai
é de categorías, con rede para non deixar fichas orfas.

**E case seguro que tampouco se borrou nada.** Mira o que facía
`cargarUniverso()`:

```js
if (data && data.length > 0) return data.map(mapRow);
// Táboa aínda baleira: usar fallback estático
return fallback || [];        // ← as 27 escritas en datos.js
```

As 27 fichas non estaban na base de datos: estaban **no código**, en
`UNIVERSO_DATA` (`datos.js`), e amosábanse **sempre que a táboa viñese
baleira**. `supabase_universo_info.md` di que a app sementa soa ao abrir
a pestana, e iso non é certo: non existe ese código. A táboa estivo
baleira todo o tempo e ti vías o catálogo do código.

**No intre en que creaches a túa primeira ficha**, `data.length > 0`
deixou de ser falso, o fallback deixou de aplicarse, e as 27
desapareceron de golpe.

Non se borrou nada. **Deixou de substituírse.** Pero desde fóra é
exactamente igual a que alguén che baleirase o directorio, e por iso
pensaches que fora o SQL.

⚠️ Iso si: **se algunha vez executaches `supabase_universo_seed.sql`**,
ese si borra (`delete from universo where user_id is null and
verificado = true`) e despois peta. O restaurador é idempotente, así que
correlo arranxa as dúas historias igual.

---

## 1 · Recuperar as fichas

**`supabase_universo_restaurar.sql`**, xerado a partir de
`UNIVERSO_DATA`, convertido ao esquema de hoxe: `estado='publicada'` en
vez de `verificado`, `web` dentro de `ligazons`, `tags` como jsonb.

Cada ficha entra **só se non hai xa unha co mesmo nome**, comparando sen
maiúsculas e sen espazos sobrantes, igual ca o importador. Así non pisa
nin as túas nin as correccións que lles fixeses.

A partir de aí son fichas **de verdade**: edítanse desde Admin,
móstranse no mapa se lles pos coordenadas e pódense moderar. Antes eran
texto no código que non se podía tocar.

---

## 2 · Que isto non poida repetirse

`cargarUniverso()` devolve agora un **`motivo`**:

| motivo | que significa |
|---|---|
| `ok` | hai fichas de verdade |
| `baleiro` | a consulta foi ben e non hai nada. **Non é un erro** |
| `cache` | non se puido consultar; isto é o último que se viu aquí |
| `sen-rede` | non se puido consultar e non hai nada gardado |

E a pestana amosa **tres pantallas baleiras distintas** en vez dunha
soa: «sen resultados para o que buscaches», «aínda non hai ningunha
ficha» e «non se puido consultar». Amosar sempre a mesma cara de busca
baleira foi o que fixo que isto parecese un borrado.

⚠️ **Xa non hai catálogo de reserva no código.** É a decisión que xa
tiñas escrita —«sen catálogo de reserva no código: se falta contido,
dise»— e a trampa 5 do teu propio documento: distinguir *cargando*,
*baleiro* e *sen conexión*. A caché local si segue valendo, porque son
fichas reais que se viron neste aparello, non un catálogo inventado.

**`UNIVERSO_DATA` segue en `datos.js` pero xa non se usa.** Non o
borrei nesta entrega a propósito: non quero quitar a única copia local
dos datos no mesmo momento en que estamos tentando restauralos. Cando
confirmes que as 27 están na base de datos, dimo e sácoo do paquete
—alixeira o anaco de arranque.

Seis casos novos en `test_universo.jsx`. Sabotaxe comprobada: devolver
o catálogo do código cando a táboa vén baleira fai fallar *e non se
inventa un catálogo desde o código — 27 fichas saídas de ningures*.

---

## Verificación

- `npx eslint src` → **0**
- **42 ficheiros · 1.956 casos · 0 con fallos**

---

## Para o BACKLOG

> **B90** · **O catálogo de Universo desaparecía ao crear a primeira
> ficha** · 🟢 · Non era perda de datos: `cargarUniverso()` substituía
> unha táboa baleira polas 27 fichas escritas en `datos.js`, e deixaba
> de facelo en canto había unha fila. ⚠️ Desde fóra é idéntico a un
> borrado. Agora devolve `motivo` e distingue baleiro de sen conexión;
> fóra o catálogo de reserva. `supabase_universo_restaurar.sql` mete as
> 27 na base de datos, idempotente e sen borrar.

> **PENDENTE** · quitar `UNIVERSO_DATA` de `datos.js` cando estea
> confirmada a restauración.
