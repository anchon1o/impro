# ImproApp · `src/` completo — Son traducido, e a raíz da mestura

Entrega completa. **Fusionar, nunca substituír.** Sen SQL novo e sen
nada que borrar. Leva tamén a carpeta **`.github/`**.

---

## 1 · Atopei a raíz da mestura que reportaches

⚠️ **O idioma de reserva de `t()` era o castelán.**

```js
UI_STRINGS[lang]?.[key] || UI_STRINGS.es[key] || key
//                         ↑ isto
```

Era `es` porque a interface naceu en castelán, e quedou así. O efecto:
**calquera compoñente que renderice fóra do contexto de idioma —ou
calquera clave que falte nun idioma— sae en castelán no medio dunha app
galega.** Sen dar erro ningún.

Iso non era unha cadea despistada: era o mecanismo que **producía**
mestura de forma sistemática, e ía seguir producíndoa con cada cadea
nova que traducísemos.

Agora o galego é o idioma de referencia —é o que sempre está completo e
o que se escribe primeiro— e é aí onde cae todo. Con proba.

Descubriuse porque unha proba de Sonido esperaba «Preparar a mesa» e
recibía «Preparar la mesa». Sen ela, este cambio pasaría desapercibido
outros seis meses.

---

## 2 · Sonido traducido enteiro

29 cadeas nos cinco idiomas, repartidas por **seis ficheiros**:
`Sonido.jsx`, `TabSonido.jsx`, `Reprodutor.jsx`, `Explorar.jsx`,
`AdminSonidos.jsx` e `pezas.jsx`.

Fíxeno dunha vez a propósito: como as cadeas están repartidas, facelo
ficheiro a ficheiro deixaría media mesa nun idioma e media noutro.

O medidor pasa de 204 a **233 cadeas**:

```
comun 18 · plano 18 · grupos 2 · xerar 33 · sesions 16 ·
guia 12 · qr 1 · editor 95 · axustes 9 · son 29
```

---

## Verificación

- `npx eslint src` → **0**
- **1.671 casos** en 32 ficheiros · **0 con fallos**
- Cobertura `es · gl · en · pt · it` ao 100 % · castelán a fío: 0 ·
  claves inventadas: 0.

---

## Seguinte

`TabUniverso` · `TabAxenda` · `TabQR` · `ModoShow` · `TabManual` ·
`PantallaPublica`. Xa é o final de I02 para as pantallas; despois quedan
os paneis de Admin, que só ve ti.
