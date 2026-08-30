// ============================================================
// tabs/AdminImportarUniverso.jsx — carga inicial desde JSON
// ============================================================
// Dous pasos e non un: pégase, ANALÍZASE, e só entón se escribe. O
// reconto amósase antes de tocar a base de datos.

import { useState } from 'react';
import { useTheme, mkS, t, useLang } from '../core.jsx';
import { analizar } from '../universoImportar.js';
import { gardarLoteUniverso } from '../universo.js';

export function AdminImportarUniverso({ cats, existentes, onRematado }) {
  const { T } = useTheme(); const S = mkS(T);
  const { lang } = useLang() || {};
  const [bruto, setBruto] = useState('');
  const [plan, setPlan] = useState(null);
  const [escribindo, setEscribindo] = useState(false);
  const [feito, setFeito] = useState(null);

  const revisar = () => {
    setFeito(null);
    setPlan(analizar(bruto, { categorias: cats, existentes }));
  };

  const importar = async () => {
    if (!plan?.novas?.length) return;
    setEscribindo(true);
    // `gardarLoteUniverso` insire fila a fila: se unha falla, as demais
    // entran igual e devólvese o detalle. Un insert en bloque abortaría
    // as vinte por unha.
    const r = await gardarLoteUniverso(plan.novas);
    setEscribindo(false);
    setFeito(r);
    setPlan(null);
    setBruto('');
    onRematado?.();
  };

  const caixa = (cor, hijo) => (
    <div style={{
      background: `${cor}15`, border: `1px solid ${cor}44`, borderRadius: 9,
      padding: '0.6rem 0.8rem', marginTop: '0.6rem',
    }}>{hijo}</div>
  );

  return (
    <div>
      <p style={{ color: T.text2, fontSize: '0.85rem', lineHeight: 1.6, margin: '0 0 0.7rem' }}>
        {t(lang, 'importar.axuda')}
      </p>

      <textarea
        value={bruto}
        onChange={(e) => { setBruto(e.target.value); setPlan(null); }}
        placeholder={t(lang, 'importar.pista')}
        style={{
          ...S.input, width: '100%', minHeight: 180, fontFamily: 'monospace',
          fontSize: 16, lineHeight: 1.4, resize: 'vertical',
        }}
      />

      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.6rem', flexWrap: 'wrap' }}>
        <button onClick={revisar} disabled={!bruto.trim()}
          style={{ ...S.btn(T.bg3, T.text2), opacity: bruto.trim() ? 1 : 0.5 }}>
          {t(lang, 'importar.analizar')}
        </button>
        {plan && plan.novas?.length > 0 && (
          <button onClick={importar} disabled={escribindo} style={{ ...S.btn(T.accent), opacity: escribindo ? 0.6 : 1 }}>
            {escribindo
              ? t(lang, 'importar.importando')
              : t(lang, 'importar.importarN', { n: plan.novas.length })}
          </button>
        )}
      </div>

      {/* ── O plan, antes de escribir nada ── */}
      {plan?.erroGlobal && caixa(T.danger,
        <p style={{ color: T.danger, fontSize: '0.83rem', margin: 0 }}>
          {t(lang, plan.erroGlobal)}{plan.detalle ? ` — ${plan.detalle}` : ''}
        </p>)}

      {plan && !plan.erroGlobal && (
        <>
          {caixa(plan.novas.length ? T.ok : T.muted,
            <p style={{ color: plan.novas.length ? T.ok : T.text3, fontSize: '0.85rem', margin: 0, fontWeight: 700 }}>
              {t(lang, 'importar.resumo', {
                novas: plan.novas.length, total: plan.total, repetidas: plan.repetidas.length,
              })}
            </p>)}

          {plan.repetidas.length > 0 && caixa(T.info,
            <>
              <p style={{ color: T.info, fontSize: '0.8rem', margin: '0 0 0.25rem', fontWeight: 700 }}>
                {t(lang, 'importar.xaEstaban')}
              </p>
              <p style={{ color: T.text3, fontSize: '0.78rem', margin: 0, lineHeight: 1.5 }}>
                {plan.repetidas.join(' · ')}
              </p>
            </>)}

          {plan.erros.length > 0 && caixa(T.danger,
            <>
              <p style={{ color: T.danger, fontSize: '0.8rem', margin: '0 0 0.25rem', fontWeight: 700 }}>
                {t(lang, 'importar.nonEntran', { n: plan.erros.length })}
              </p>
              {plan.erros.slice(0, 12).map((e, i) => (
                <p key={i} style={{ color: T.text3, fontSize: '0.78rem', margin: '0.1rem 0', lineHeight: 1.4 }}>
                  {t(lang, 'importar.fila', { n: e.fila })} · {t(lang, e.clave, e.vals)}
                </p>
              ))}
            </>)}

          {plan.avisos.length > 0 && caixa(T.warn,
            <>
              <p style={{ color: T.warn, fontSize: '0.8rem', margin: '0 0 0.25rem', fontWeight: 700 }}>
                {t(lang, 'importar.avisos')}
              </p>
              {plan.avisos.slice(0, 12).map((a, i) => (
                <p key={i} style={{ color: T.text3, fontSize: '0.78rem', margin: '0.1rem 0', lineHeight: 1.4 }}>
                  {a.nome} · {t(lang, a.clave, a.vals)}
                </p>
              ))}
            </>)}
        </>
      )}

      {/* ── O resultado real ── */}
      {feito && caixa(feito.erros.length ? T.warn : T.ok,
        <>
          <p style={{ color: feito.erros.length ? T.warn : T.ok, fontSize: '0.85rem', margin: 0, fontWeight: 700 }}>
            {t(lang, 'importar.feito', { n: feito.creadas })}
          </p>
          {feito.erros.map((e, i) => (
            <p key={i} style={{ color: T.danger, fontSize: '0.78rem', margin: '0.15rem 0 0' }}>
              {e.nome} — {e.msg}
            </p>
          ))}
        </>)}
    </div>
  );
}
