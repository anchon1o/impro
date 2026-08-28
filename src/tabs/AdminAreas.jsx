// ═══════════════════════════════════════════════════════════════════
// tabs/AdminAreas.jsx
// ═══════════════════════════════════════════════════════════════════
// A orde da botonera de inicio, decidida por quen administra e vista
// por todo o mundo.
//
// ⚠️ Botóns de frecha e non arrastrar. Arrastrar é máis bonito, pero
// isto é un panel de admin que se toca dúas veces ao ano, e arrastrar
// nunha tableta esixe todo o manexo de punteiro que xa deu traballo no
// editor de planos. Dúas frechas non se rompen nunca.
//
// ⚠️ E gárdase A MAN, cun botón. Gardar en cada frecha sería unha
// escritura por golpe e, o que é peor, un cambio a medias visible para
// todos mentres se está recolocando.
// ═══════════════════════════════════════════════════════════════════

import { useState, useEffect } from 'react';
import { useTheme, useAuth, useLang, mkS, t, UI_STRINGS } from '../core.jsx';
import { Icona } from '../iconos.jsx';
import { AREAS } from '../Inicio.jsx';
import {
  CLAVE_ORDE, aplicarOrde, ordeGardada, mover, cargar, gardar, restablecer,
} from '../axustesGlobais.js';

export function AdminAreas() {
  const { T } = useTheme();
  const S = mkS(T);
  const { user } = useAuth();
  const { lang } = useLang() || {};
  const [orde, setOrde] = useState(() => aplicarOrde(AREAS, ordeGardada()).map((a) => a.id));
  const [sucio, setSucio] = useState(false);
  const [estado, setEstado] = useState(null);

  useEffect(() => {
    cargar().then(() => setOrde(aplicarOrde(AREAS, ordeGardada()).map((a) => a.id)));
  }, []);

  const mover1 = (id, d) => {
    const nova = mover(orde, id, d);
    // ⚠️ `mover` devolve a MESMA lista se non houbo cambio: comparando
    // por identidade non se marca como sucio un botón que non fixo nada.
    if (nova === orde) return;
    setOrde(nova);
    setSucio(true);
  };

  const gardarOrde = async () => {
    setEstado('gardando');
    const r = await gardar(CLAVE_ORDE, orde, user?.id);
    setEstado(r.ok ? 'feito' : 'erro');
    if (r.ok) setSucio(false);
  };

  const volverAoDeSerie = async () => {
    setEstado('gardando');
    // ⚠️ Bórrase a fila; NON se garda a orde do código. Se se gardase,
    // quedaría conxelada e a seguinte área nova iría ao final para
    // sempre, que é o contrario de «volver ao de serie».
    const r = await restablecer(CLAVE_ORDE);
    setOrde(AREAS.map((a) => a.id));
    setSucio(false);
    setEstado(r.ok ? 'feito' : 'erro');
  };

  const nomeDe = (id) => (UI_STRINGS[lang] && UI_STRINGS[lang][id]) || UI_STRINGS.gl[id] || id;

  return (
    <div>
      <p style={{ ...S.ptitle(T.warn), margin: '0 0 0.35rem' }}>{t(lang, 'admin.ordeBotonera')}</p>
      <p style={{ color: T.text3, fontSize: '0.8rem', lineHeight: 1.5, margin: '0 0 1rem' }}>
        {t(lang, 'admin.ordeBotoneraAxuda')}
      </p>

      <div style={{ display: 'grid', gap: '0.35rem', maxWidth: 420 }}>
        {orde.map((id, i) => {
          const a = AREAS.find((x) => x.id === id);
          if (!a) return null;
          return (
            <div
              key={id}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.6rem',
                background: T.bg3, borderRadius: 10, padding: '0.4rem 0.6rem',
                borderStyle: 'solid', borderWidth: 1, borderColor: T.border,
              }}
            >
              <span style={{ color: T.text4, fontSize: '0.72rem', width: 18, textAlign: 'right' }}>{i + 1}</span>
              <span style={{ color: T[a.cor] || T.accent, display: 'flex' }}>
                <Icona nome={a.icona} size={20} />
              </span>
              <span style={{ color: T.text, fontSize: '0.86rem', flex: 1, minWidth: 0 }}>{nomeDe(id)}</span>
              <button
                type="button" onClick={() => mover1(id, -1)} disabled={i === 0}
                title={t(lang, 'editor.moverAntes')}
                style={{
                  ...S.btn(T.bg4), minHeight: 34, minWidth: 34, padding: 0,
                  color: i === 0 ? T.text4 : T.text2, cursor: i === 0 ? 'default' : 'pointer',
                }}
              >
                ↑
              </button>
              <button
                type="button" onClick={() => mover1(id, 1)} disabled={i === orde.length - 1}
                title={t(lang, 'editor.moverDespois')}
                style={{
                  ...S.btn(T.bg4), minHeight: 34, minWidth: 34, padding: 0,
                  color: i === orde.length - 1 ? T.text4 : T.text2,
                  cursor: i === orde.length - 1 ? 'default' : 'pointer',
                }}
              >
                ↓
              </button>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: '0.4rem', marginTop: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <button
          type="button" onClick={gardarOrde} disabled={!sucio}
          style={{ ...S.btn(T.ok), minHeight: 38, opacity: sucio ? 1 : 0.45 }}
        >
          {t(lang, 'comun.gardar')}
        </button>
        <button type="button" onClick={volverAoDeSerie} style={{ ...S.btn(T.bg4), minHeight: 38, color: T.text2 }}>
          {t(lang, 'admin.volverAoDeSerie')}
        </button>
        {estado === 'gardando' && <span style={{ color: T.text4, fontSize: '0.78rem' }}>{t(lang, 'editor.xerando')}</span>}
        {estado === 'feito' && <span style={{ color: T.ok, fontSize: '0.78rem' }}>{t(lang, 'editor.listo')}</span>}
        {estado === 'erro' && <span style={{ color: T.danger, fontSize: '0.78rem' }}>{t(lang, 'admin.erroGardar')}</span>}
      </div>
    </div>
  );
}
