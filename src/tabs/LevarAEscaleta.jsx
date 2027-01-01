// ═══════════════════════════════════════════════════════════════════
// LEVAR Á ESCALETA · desde a Guía, a Escena ou un Reto
// ═══════════════════════════════════════════════════════════════════
// Un só sitio para «isto vai ao show». Recibe ou unha dinámica da Guía
// ou un paso libre, pregunta a que escaleta e gárdao alí.
import { useState, useEffect } from 'react';
import { useTheme, mkS, useAuth, useLang, t } from '../core.jsx';
import { cargarEscaletas, gardarEscaleta, escaletaBaleira, engadirSolto, crearItem, crearPaso, resumo } from '../escaleta.js';
import { Ic } from '../iconosCat.jsx';

export function LevarAEscaleta({ dinamica, estimulo, paso, onPechar }) {
  const { T } = useTheme();
  const S = mkS(T);
  const { lang } = useLang() || {};
  const { perfil } = useAuth();
  const userId = perfil ? perfil.id : null;
  const [lista, setLista] = useState(null);
  const [feito, setFeito] = useState(null);

  useEffect(() => {
    let vivo = true;
    cargarEscaletas(userId).then((r) => { if (vivo) setLista(r.escaletas); });
    return () => { vivo = false; };
  }, [userId]);

  const meter = async (e) => {
    const item = dinamica ? { ...crearItem(dinamica), ...(estimulo ? { estimulo } : {}) } : crearPaso(paso);
    const g = await gardarEscaleta(engadirSolto(e, item), userId);
    setFeito(g.ok ? t(lang, 'escena.levada', { n: g.escaleta.nome }) : (g.erro || t(lang, 'escena.erro')));
    if (g.ok) setTimeout(() => onPechar?.(), 1100);
  };
  const fila = { ...S.btn(T.bg3, T.text), width: '100%', textAlign: 'left', minHeight: 48, display: 'flex', alignItems: 'center', gap: '0.6rem', whiteSpace: 'normal' };

  return (
    <div onClick={onPechar} style={{ position: 'fixed', inset: 0, zIndex: 1600, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div role="dialog" aria-label={t(lang, 'escena.levar')} onClick={(e) => e.stopPropagation()}
        style={{ background: T.bg2, width: '100%', maxWidth: 520, maxHeight: '75vh', overflowY: 'auto', borderRadius: '18px 18px 0 0', padding: '1rem 1rem calc(1rem + env(safe-area-inset-bottom))' }}>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '0.7rem' }}>
          <strong style={{ flex: 1, color: T.text, fontSize: '1.05rem' }}>{t(lang, 'escena.aCal')}</strong>
          <button onClick={onPechar} aria-label={t(lang, 'comun.pechar')} style={{ ...S.btn(T.bg3, T.text3), width: 40, minHeight: 40, padding: 0 }}><Ic n="x" /></button>
        </div>
        {feito ? <p role="status" style={{ color: T.ok, fontWeight: 700, margin: '0.5rem 0 1rem' }}>{feito}</p> : (
          <div style={{ display: 'grid', gap: '0.4rem' }}>
            <button onClick={() => meter(escaletaBaleira(t(lang, 'sesions.editor.escaletaNova'), 'espectaculo'))} style={{ ...fila, background: T.accent, color: '#fff' }}>
              <Ic n="mais" />{t(lang, 'escena.novaCon')}
            </button>
            {lista === null && <p style={{ color: T.text3, margin: 0 }}>{t(lang, 'comun.cargando')}</p>}
            {(lista || []).map((e) => (
              <button key={e.id} onClick={() => meter(e)} style={fila}>
                <span style={{ flex: 1, minWidth: 0 }}>{e.nome}</span>
                <span style={{ color: T.text3, fontWeight: 500, fontSize: '0.78rem' }}>{resumo(e).minutos} min</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
