# ImproApp · o halo do tema + a ficha da Wikipedia

Entrega completa e **acumulativa**. **Fusionar, nunca substituír.**
Sen SQL novo nesta entrega (o de Universo xa o correches).

---

## 1 · O halo morado — e por que che seguía saíndo

O Spotlight xa collía `T.accent` desde a entrega anterior: verifiqueino
no zip. **Pero atopei un burato que explica exactamente o que ves se o
teu tema azul é un TEMA PROPIO.**

`completarTema()` mestura o neutro, os acentos por defecto e o tema. E
os acentos por defecto **non inclúen `accent`**: cada tema trae o seu.
Se un tema propio non o trae —ou só definiu unha das dúas metades,
escuro ou claro— `T.accent` quedaba en **`undefined`**.

E `undefined` non peta. Cólase no CSS como `undefined2e`, o navegador
tira a declaración enteira, e o resultado é unha capa a pantalla
completa **transparente**: vese o que hai debaixo, incluída a tarxeta
do estímulo. Un valor que falta que parece un fallo de deseño.

Agora `completarTema()` garante sempre un acento. A reserva é `info` e
**non** o acento do primeiro tema: calquera elección aí é arbitraria,
pero volver ao morado de ImproApp faríalle crer a quen ten un tema
propio que o tema non se aplica.

⚠️ **Se o teu tema azul é un dos catro de serie e non un propio**,
entón o que ves é a versión anterior: comproba en Vercel → Deployments
que o último despregue é o do commit coa entrega das cores, e recarga
con caché baleira.

**Como distinguilo en tres segundos:** no Spotlight, o rótulo pequeno
coa categoría —«PROFESIÓN»— usa **a mesma** `T.accent` que o halo. Se
ese rótulo tamén sae morado, é o build vello. Se sae azul e só o halo
está morado, mándame unha captura porque daquela é outra cousa.

### `test_spotlight_tema.jsx`, 17 casos

⚠️ **Mirar que non haxa hexadecimais no ficheiro non abonda.** Isto
monta o Spotlight cos catro temas nos dous modos e comproba o
RESULTADO: que apareza o acento do tema, e que **non apareza o morado
do tema orixinal** —nin como hexadecimal nin como `rgba(224,64,251)`,
que a regra de cores non ve—. Máis o caso do tema incompleto, que é o
que destapou isto.

---

## 2 · A ficha da Wikipedia

Tes razón: **non estaba feita.** Quedou parada esperando tres decisións
que non chegaron e non volvín sacar o tema. Tomeinas eu:

1. **A ficha vai DEBAIXO da palabra, non no canto dela.** O estímulo
   segue sendo a palabra grande; a descrición de Wikidata vai en cursiva
   debaixo, e o botón ao lado de «Pantalla chea».
2. **O Spotlight ségueseabrindo igual** ao xerar. Ao pechalo tes a
   ficha coa ligazón. Non cambiei ese comportamento porque o estímulo
   séguese amosando en escenario.
3. **Cando non hai descrición non se pon nada.** Na Wikipedia galega
   faltan moitas, e unha liña baleira di menos ca ningunha liña.

### O que había que arranxar por debaixo

⚠️ **A reserva gardaba só o título xa limpo, e a descrición tirábase.**
Iso deixaba a categoría sen as dúas cousas que pedías:

- sen **ficha**, porque non quedaba nada que contar;
- e sobre todo sen **ligazón**, porque o título limpo non serve para
  construíla. «Mercurio (planeta)» límpase a «Mercurio», e
  `/wiki/Mercurio` leva á páxina de desambiguación, non ao planeta.

Agora a reserva garda `{t, l, d}`: título orixinal para a ligazón,
limpo para dicir en voz alta, descrición para a ficha. `seguinte()`
devolve a ligazón xa feita.

⚠️ **E a reserva vella non se tira.** Quen xa usase a categoría ten
cadeas soltas no dispositivo: convértense ao ler. Baleirarlle a reserva
a alguén para cambiar un formato interno é facerlle pagar a el unha
decisión miña.

⚠️ **`WIKIS` estaba en gl/es/en** cando a interface xa vai por seis: en
portugués, italiano e catalán o estímulo saía da Wikipedia galega. É o
mesmo que lles pasaba ás táboas de meses. Engadidos os tres.

Sabotaxe comprobada: armar a ligazón co título limpo en vez do
orixinal fai fallar *a ligazón conserva o título ORIXINAL*.

---

## 3 · Que hai que facer para aplicalo

Fusionar, comprobar que `src/supabase.js` non está en vermello, Commit
→ Push. Sen SQL.

⚠️ Segue pendente de ti: engadir `https://improapp.vercel.app` aos
**Redirect URLs** de Supabase, e marcar `supabase_universo_seed.sql`
como NON EXECUTAR (borra fichas publicadas e despois peta).

---

## Verificación

- `npx eslint src` → **0**
- **41 ficheiros · 1.920 casos · 0 con fallos**

---

## Para o BACKLOG

> **B89** · `completarTema()` non garantía `accent` · 🟢 · Un tema
> propio sen acento —ou con só unha metade definida— deixaba `undefined`
> no CSS: a capa a pantalla completa quedaba transparente en vez de
> petar. Reserva a `info`.

> **R10c** · **Ficha e ligazón nas xeracións da Wikipedia** · 🟢 · A
> reserva garda agora título orixinal, título limpo e descrición. ⚠️ A
> ligazón precisa o título ORIXINAL: o limpo leva á desambiguación.
> Formato vello convértese ao ler. `WIKIS` completado aos seis idiomas.
