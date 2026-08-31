# ImproApp · −164 kB no arranque

Entrega completa e acumulativa. **Fusionar, nunca substituír.**
**Sen SQL novo.**

⚠️ **Hai un cartafol NOVO: `src/textos/`**, con seis ficheiros. Se
arrastras `src/` enteiro entra só. Se non aparece, non arranca: mira que
estea antes de facer Commit.

---

## O que atopei

`textos.js` eran **196 kB cos seis idiomas dentro**, e ían enteiros no
anaco de arranque. Nunha sesión úsase **un**: 164 deses 196 kB
baixábanse para non usarse nunca.

Nun arranque de ~673 kB iso é case o **25 %** do que se descarga a
primeira vez. E esta app ábrese en teatros, con datos móbiles e présa.

---

## O cambio

Cada idioma é agora un módulo (`src/textos/gl.js`, `es.js`…) e cárgase
o que faga falta.

⚠️ **O galego vai estático, e non é por preferencia: é a reserva de
`t()`.** Se non estivese sempre en memoria, calquera clave que falte —ou
calquera render antes de que chegue o idioma escollido— caería ao
identificador cru na pantalla.

**Custo real: 32 kB sempre + 32 kB do idioma activo.** Antes, 196.
Para quen usa a app en galego, 32 en vez de 196.

Dous detalles que decidiron como está escrito:

- ⚠️ **As rutas van escritas enteiras**, non `import('./textos/'+l)`.
  Cunha ruta armada así o empaquetador non sabe que ficheiros existen: ou
  mete os seis no mesmo anaco —e non aforramos nada— ou non atopa
  ningún.
- ⚠️ **Agárdase ao idioma antes do primeiro pintado.** Como xa había
  pantalla de carga mentres se resolve a sesión, faise alí e non se ve
  nada. Sen iso, alguén en italiano vería medio segundo de galego en
  cada arranque. ⚠️ Pero ao CAMBIAR de idioma non se bloquea: aplícase
  xa e o resto chega nun intre, porque bloquear a pantalla sería peor có
  medio segundo que evita.

---

## O risco, que é o contrario do aforro

Se `t()` deixa de atopar unha cadea mentres o idioma viaxa, o que se ve
é o identificador cru no medio da pantalla. `test_textos_carga.mjs`
(17 casos) proba exactamente iso:

- que pedir unha cadea nun idioma **aínda non cargado** devolva o galego
  e **non a clave crúa**;
- que cargar a táboa **non abonde**: `t()` le de `UI_STRINGS`, que é
  unha fusión aparte, e cargar sen fundir non cambia nada na pantalla
  **sen dar erro ningún**;
- que un idioma que non existe —o **éuscaro**, ata que o fagamos—
  devolva `null` e non rompa nada;
- e que os seis ficheiros teñan **exactamente as mesmas claves**: ao
  partir un ficheiro en seis é fácil que un quede curto, e iso non peta,
  sae o galego no medio.

| Sabotaxe | Que marcou |
|---|---|
| Quitar o galego estático | *de serie só está cargado o galego* · *pedir en italiano non devolve a clave crúa* |
| Cargar sen fundir en `UI_STRINGS` | *despois de activarIdioma si* |

⚠️ E hai un arranxo que fixen nunha proba existente: o medidor de
castelán a fío contaba os 168 do novo `textos/es.js` como «castelán
escrito a fío». O ficheiro de castelán é castelán enteiro **por
definición**: engadida a exclusión do cartafol.

---

## Verificación

- `npx eslint src` → **0**
- **53 ficheiros · 2.139 casos · 0 con fallos** (tres corridas seguidas)

---

## Se algo vai mal

O síntoma sería ver claves cruas (`comun.cancelar`) na pantalla, ou a
app en galego tendo outro idioma escollido. Nese caso, en Vercel →
Deployments → o anterior → *Promote to Production*, e dimo: revértese
volvendo xuntar os seis ficheiros nun, que é mecánico.
