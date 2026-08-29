# Formato de importación de Universo Impro

Este é o formato que vai ler o importador de **Admin → 🌍 Universo →
Importar**. Está escrito para que llo poidas pasar a outra IA e che
devolva algo que entre directamente, sen que teñas que gastar
conversas comigo recollendo datos.

⚠️ **Non inventes datos por completar campos.** Un campo baleiro
arránxase nun minuto desde a táboa de Admin; unha ficha cunha cidade
inventada queda aí como se fose certa e ninguén a revisa nunca.

---

## O ficheiro

Un array JSON. Nada máis. Sen comentarios, sen texto arredor.

```json
[
  {
    "nome": "Improversados",
    "tipo": "compañía",
    "cidade": "Santiago de Compostela, Galicia",
    "pais": "🇪🇸",
    "desc": "Compañía compostelá con shows mensuais itinerantes por Galicia.",
    "tags": ["Galicia", "Santiago"],
    "logo": "🎭",
    "ligazons": { "instagram": "@improversados" },
    "datos": { "fundadores": ["Nome Apelido"] },
    "dataInicio": "2015-01-01",
    "activo": true
  }
]
```

### Campos

| Campo | Obrigatorio | Que é |
|---|---|---|
| `nome` | **si** | Tal cal se escribe. É o que se usa para non duplicar. |
| `tipo` | **si** | Un dos sete ids de abaixo, **con til**. |
| `desc` | **si** | Dúas ou tres liñas. Pode ir `""` se non hai nada seguro. |
| `cidade` | non | Texto libre: «Vigo, Galicia», «Buenos Aires, Arxentina». |
| `pais` | non | **Un emoji de bandeira**, non o nome. Por defecto `🌍`. |
| `tags` | non | Array de textos curtos, en minúscula. |
| `logo` | non | Un emoji. Por defecto `🎭`. |
| `logoUrl` | non | URL dunha imaxe, só se existe e é estable. |
| `ligazons` | non | Obxecto: `web`, `instagram`, `youtube`, `facebook`. |
| `datos` | non | Os campos da plantilla (ver máis abaixo). |
| `dataInicio` / `dataFin` | non | `AAAA-MM-DD`. Se só sabes o ano, `2015-01-01`. |
| `activo` | non | `true` por defecto. |
| `enderezo` | non | Só para espazos. |
| `lat` / `lon` | non | ⚠️ **As dúas ou ningunha.** Hai unha restrición na base de datos e unha ficha con só latitude non se pode debuxar. |

Calquera outra clave ignórase.

### Os sete tipos

`persoa` · `compañía` · `escola` · `festival` · `proxecto` ·
`espectáculo` · `espazo`

⚠️ **Con til.** `compañia` sen til crea unha categoría fantasma: xa
pasou unha vez neste proxecto e está anotado na migración.

- **persoa** — intérpretes, docentes, dirección, creación, música,
  técnica.
- **compañía** — grupos estables que crean e representan.
- **escola** — centros dedicados sobre todo á formación.
- **festival** — encontros recorrentes.
- **proxecto** — redes, revistas, plataformas, divulgación. O que non é
  ningunha das outras.
- **espectáculo** — unha obra concreta que se representa.
- **espazo** — calquera lugar físico: teatros, salas, auditorios,
  centros culturais, cafés, bares. As diferenzas van en `tags`
  (`teatro`, `sala`, `café`, `bar`, `centro cultural`).

### `datos`, segundo o tipo

| Tipos | Claves admitidas |
|---|---|
| persoa · compañía · escola | `fundadores[]` `membros[]` `responsables[]` `formacion` (si/non) |
| festival | `organiza` `periodicidade` `edicions` `primeira` `sede` `participantes[]` |
| proxecto · **espectáculo** | `autoria` `direccion` `elenco[]` `produccion` `estrea` `duracion` `xiras[]` `licencia` |
| espazo | `enderezo` `aforo` `xestiona` `apertura` `servizos[]` |

Unha clave que non estea nesa lista ignórase. Deixa fóra o que non
saibas: só se gardan os campos con contido, así que un campo ausente e
un campo baleiro son o mesmo.

---

## O que fai o importador

- **Non duplica**: se xa hai unha ficha co mesmo `nome` (sen distinguir
  maiúsculas), sáltaa e dío.
- **Non pisa nada**: as fichas que xa existen non se tocan, nin sequera
  para completar campos baleiros.
- **Non borra nunca.**
- Amosa un **reconto antes de escribir**: cantas novas, cantas xa
  estaban, cantas teñen algo mal.
- As fichas entran como **publicadas**, porque as metes ti desde Admin.

---

## Prompt para pasarlle a outra IA

> Vou darche unha lista de nomes relacionados co teatro de
> improvisación. Devólveme un array JSON co formato exacto que che
> describo, sen texto arredor e sen bloques de código.
>
> [pega aquí a táboa de campos e a lista dos sete tipos]
>
> Regras:
> - Se non estás seguro dun dato, deixa o campo fóra. Non deduzas
>   cidades, datas, membros nin relacións.
> - `desc`: dúas ou tres liñas, informativas, sen linguaxe
>   promocional. Se non tes información fiable, `""`.
> - Mantén os nomes propios e os títulos dos espectáculos no seu idioma
>   orixinal.
> - `tipo` sempre con til cando a leve.
> - Marca cun comentario aparte (fóra do JSON) de que fichas non
>   atopaches nada, para completalas eu.
>
> A lista é:
> [os nomes]

⚠️ **A última regra é a importante.** O que necesitas non é un JSON
completo: é saber de que fichas hai que fiarse e de cales non. Unha IA
que che devolve as vinte e seis con descrición é unha IA que inventou
unhas cantas.
