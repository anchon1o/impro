# ImproApp · recuperación de contrasinal, cores do tema, Universo e Axenda

Entrega completa e **acumulativa**: substitúe todas as anteriores.
**Fusionar, nunca substituír.** Sen SQL novo.

---

## Que facer

1. Arrastra o contido sobre o repo e **FUSIONA**.
2. Antes do commit: **`src/supabase.js` non en vermello** e **`.github/`**
   na raíz.
3. Commit → Push.
4. Pestana _Actions_: a marca verde confirma o arranxo das rutas.

⚠️ **Hai un ficheiro NOVO**: `src/auth/NovoContrasinal.jsx`. Se
arrastras a carpeta `src/` enteira entra só.

**Non hai migracións novas** e non hai nada que borrar.

⚠️ **E unha cousa que si tes que facer no panel de Supabase**, senón o
correo de recuperación segue sen chegar onde debe: Authentication →
URL Configuration → **Redirect URLs** ten que incluír
`https://improapp.vercel.app`. `resetPasswordForEmail()` manda a
ligazón con `redirectTo: window.location.origin`, e se ese enderezo non
está dado de alta, Supabase mándate ao Site URL e parece que o correo
non funciona.

---

## 1 · A recuperación de contrasinal *(o novo desta entrega)*

**Non era un erro: era unha metade que faltaba.**

O fluxo de Supabase ten dous pasos. `resetPasswordForEmail()` só MANDA
a ligazón; quen cambia o contrasinal é `updateUser()`, e **no proxecto
non se chamaba nin unha soa vez**. Ao premer a ligazón do correo,
Supabase crea unha sesión válida e emite `PASSWORD_RECOVERY`;
`onAuthChange` recibía `(_event, session)` e **tiraba o evento**, así
que a app collía a sesión, dábase por satisfeita e non pedía nada.

Entrabas. E o contrasinal seguía a ser o vello. Para sempre.

⚠️ Por iso era tan difícil de ver: **parecía funcionar**. Non petaba,
non daba erro, e mesmo che daba acceso.

### O que se engade

- **`auth.js`** pasa o tipo de evento a quen escoita, e gaña
  `actualizarContrasinal()` —a chamada a `updateUser()` que faltaba—.
- **`auth/NovoContrasinal.jsx`**, novo. O mesmo panel para os dous
  casos, porque son a mesma chamada: de **modal** cando chegas pola
  ligazón, e **embebido** en Axustes cando xa estás dentro.
- **`ImproApp.jsx`** escoita `PASSWORD_RECOVERY` e abre o modal.
- **Axustes → Conta**: cambiar o contrasinal estando dentro, sen pasar
  polo correo. Ata agora a única forma de mudalo era o correo… que era
  xusto o que estaba roto.

⚠️ **De modal non hai botón de Cancelar.** Se se puidese pechar,
quedarías dentro co contrasinal vello e a recuperación seguiría sen
servir de nada, que é o estado do que vimos.

⚠️ **Dous campos, non un.** Nunha recuperación non hai contrasinal
vello que che avise do erro: se te trabucas escribindo, quedas fóra
outra vez e coa ligazón do correo xa gastada.

### E a ligazón caducada, que non emite evento ningún

Cando a ligazón do correo xa caducou ou se usou, **Supabase non chama a
ninguén**: só deixa `#error=otp_expired…` na URL. Sen lelo, premer unha
ligazón vella non fai absolutamente nada visible, que é a outra metade
de «paréceme que non funciona».

`avisoDaUrl()` léeo e o modal de acceso amosa o aviso ao abrir.
`limparUrl()` bórrao despois: se quedase, recargar repetiría o aviso.

---

## 2 · Dous achados polo camiño

**`LoginModal` estaba sen traducir, e había un motivo real.** Móntase
desde `AuthGate`, que envolve a app e queda **fóra de `LangCtx`**:
`useLang()` alí é `undefined`, así que non había de onde sacar o
idioma. Agora sae de `idiomaGardado()`, e o modal vai nos seis idiomas
—**33 claves `auth.*`**, total **496 cadeas**—. `traducirErro()` pasa a
devolver claves. ⚠️ O que non recoñece devólvese **crú, en inglés, a
mantenta**: un erro que se pode buscar é mellor que un «erro
descoñecido» que non di nada.

**O idioma por defecto era o castelán.** Había dous
`ls.get('impro_lang','es')` espallados por `ImproApp.jsx`, así que quen
nunca escollera idioma arrancaba a app **en castelán, nunha app
galega**. É o mesmo B81 dado a volta, e non daba erro ningún. Agora hai
un só sitio, `idiomaGardado()`, que usa a mesma reserva que `t()`.

⚠️ **Isto cambia o que ven os usuarios novos**, así que dígocho por se
non o queres: quen entre sen preferencia gardada verá a app en galego,
non en castelán.

---

## 3 · Nas entregas anteriores

- **As rutas das probas**: 96 importacións absolutas ao cartafol dun
  contedor; en GitHub petaban os 36 ficheiros. Invariante **10**.
- **O morado do primeiro tema** conxelado en catro sitios (Spotlight,
  temporizador, resplandor de `PantallaPublica`, anel de foco). ⚠️ A
  causa era a excepción: `core.jsx` estaba fóra da regra de cores
  **enteiro**, e dentro tamén hai compoñentes. Agora córtase pola marca
  `FIN DAS DEFINICIÓNS DE COR`.
- **I02 · Universo** (116 cadeas) e **Axenda** (35), con `label` →
  `etiqueta` en `universoModelo.js` e `eventos.js`, e as táboas de
  meses e días completadas aos seis idiomas.

---

## Probas · `test_auth_recuperacion.jsx`, 27 casos

Un bug que consiste en algo que **non se chama** non se detecta mirando
o que pasa: hai que probar as pezas que faltaban.

- Que o tipo de evento chegue, e que `PASSWORD_RECOVERY` se distinga
  dun `SIGNED_IN`.
- Que `updateUser` se chame **de verdade**, cun dobre falso que
  rexistra o que recibe.
- Que unha ligazón caducada se note aínda que non haxa evento, e que o
  fragmento se limpe despois.
- Que o `LoginModal` funcione **sen contexto de idioma**, que é como
  corre de verdade.
- Que de modal non se poida cancelar, e que en Axustes si.

Comprobado que poden fallar:

| Sabotaxe | Que marcou |
|---|---|
| Volver a `callback(session)` sen o evento | *o tipo de evento chega ao chamante* · *distínguese dun inicio de sesión* |
| Deixar `limparUrl()` sen facer nada | *o fragmento límpase* |

---

## Verificación

- `npx eslint src` → **0**
- **39 ficheiros · 1.875 casos · 0 con fallos**

---

## Para o BACKLOG

> **B86** · **A recuperación de contrasinal estaba a medias** · 🟢 ·
> `resetPasswordForEmail()` manda a ligazón, pero `updateUser()` non se
> chamaba en todo o proxecto, e `onAuthChange` descartaba o tipo de
> evento. Premer a ligazón iniciaba sesión e deixaba o contrasinal
> vello. ⚠️ **Parecía funcionar**, que é o que o fixo durar. Panel novo
> `auth/NovoContrasinal.jsx`, aviso de ligazón caducada lendo o
> fragmento da URL, e cambio de contrasinal desde Axustes → Conta.

> **B87** · **O idioma por defecto era `es`** · 🟢 · Dous
> `ls.get('impro_lang','es')`: quen non escollera idioma vía a app en
> castelán. Agora `idiomaGardado()`, coa reserva de `t()`.

> **I02** · `LoginModal` traducido (33 cadeas). ⚠️ Estaba sen traducir
> porque se monta **fóra de `LangCtx`**. Total: **496 cadeas**.

De I02 quedan `TabQR`, `ModoShow`, `TabManual`, `PantallaPublica` e os
paneis de Admin.
