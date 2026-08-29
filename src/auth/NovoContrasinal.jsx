// ============================================================
// auth/NovoContrasinal.jsx — poñer un contrasinal novo
// ============================================================
// O MESMO panel para os dous casos, porque son a mesma chamada:
//
//   · Chegaches pola ligazón do correo → `modal`, tapando a app. Aquí
//     non se pode continuar sen resolvelo: se se deixase pechar, a
//     sesión quedaría aberta co contrasinal vello e a recuperación
//     volvería a non servir de nada, que é o que pasaba antes.
//   · Estás dentro e cámbialo desde Axustes → embebido, con Cancelar.
//
// ⚠️ Non recibe `lang` por contexto cando vai de modal: móntase desde
// `AuthGate`, que está FÓRA de `LangCtx` (é o que envolve a app, non o
// que vai dentro). Por iso o idioma sae de `idiomaGardado()`.

import { useState } from 'react';
import { useTheme, mkS, t, useLang, idiomaGardado, FONT_UI, TYPE } from '../core.jsx';
import { actualizarContrasinal } from '../auth.js';

const MIN = 6;

export function NovoContrasinal({ modal = false, onFeito, onCancelar }) {
  const { T } = useTheme(); const S = mkS(T);
  const ctx = useLang();
  const lang = ctx?.lang || idiomaGardado();
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [msg, setMsg] = useState(null);
  const [gardando, setGardando] = useState(false);

  const gardar = async () => {
    if (p1.length < MIN) { setMsg({ t: 'err', m: 'auth.erroCurto' }); return; }
    // ⚠️ Confirmación obrigatoria: nunha recuperación non hai contrasinal
    // vello que che avise do erro. Se te trabucas escribindo, quedas fóra
    // outra vez e coa ligazón do correo xa gastada.
    if (p1 !== p2) { setMsg({ t: 'err', m: 'auth.nonCadran' }); return; }
    setGardando(true); setMsg(null);
    const r = await actualizarContrasinal(p1);
    setGardando(false);
    if (!r.ok) { setMsg({ t: 'err', m: r.error }); return; }
    setMsg({ t: 'ok', m: 'auth.contrasinalCambiado' });
    setP1(''); setP2('');
    onFeito?.();
  };

  const corpo = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
      <p style={{ ...TYPE.bodySm, color: T.text3, margin: 0, lineHeight: 1.5 }}>
        {t(lang, modal ? 'auth.escolleNovo' : 'auth.cambiarAquí')}
      </p>
      <input type="password" value={p1} onChange={(e) => setP1(e.target.value)}
        placeholder={t(lang, 'auth.novoContrasinal')} style={S.input} autoComplete="new-password" />
      <input type="password" value={p2} onChange={(e) => setP2(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && gardar()}
        placeholder={t(lang, 'auth.repiteContrasinal')} style={S.input} autoComplete="new-password" />

      {msg && (
        <div style={{
          background: msg.t === 'ok' ? `${T.ok}15` : `${T.danger}15`,
          border: `1px solid ${msg.t === 'ok' ? `${T.ok}44` : `${T.danger}44`}`,
          borderRadius: 9, padding: '0.6rem 0.8rem',
        }}>
          <p style={{ color: msg.t === 'ok' ? T.ok : T.danger, fontSize: '0.82rem', margin: 0, lineHeight: 1.5 }}>
            {t(lang, msg.m)}
          </p>
        </div>
      )}

      <button onClick={gardar} disabled={gardando}
        style={{ ...S.btn(T.accent), width: '100%', padding: '0.7rem', opacity: gardando ? 0.6 : 1 }}>
        {t(lang, gardando ? 'auth.gardando' : 'auth.gardarContrasinal')}
      </button>
      {onCancelar && (
        <button onClick={onCancelar}
          style={{ background: 'none', border: 'none', color: T.text3, fontSize: '0.78rem', cursor: 'pointer', fontFamily: 'inherit' }}>
          {t(lang, 'comun.cancelar')}
        </button>
      )}
    </div>
  );

  if (!modal) return corpo;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 3000, background: `${T.bg}d9`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '1.25rem', backdropFilter: 'blur(6px)', animation: 'fadeIn 0.2s ease', fontFamily: FONT_UI,
    }}>
      <div style={{
        width: '100%', maxWidth: 380, background: T.bg2, borderRadius: 16, padding: '1.5rem',
        border: `1.5px solid ${T.border}`, animation: 'pubIn 0.3s cubic-bezier(0.34,1.56,0.64,1)',
        maxHeight: '90vh', overflowY: 'auto',
      }}>
        <div style={{ fontSize: '2rem', marginBottom: '0.2rem' }}>🔑</div>
        <h2 style={{ ...TYPE.h1, color: T.text, margin: '0 0 1rem' }}>{t(lang, 'auth.novoContrasinalTit')}</h2>
        {corpo}
      </div>
    </div>
  );
}
