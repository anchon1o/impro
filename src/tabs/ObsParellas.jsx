// ============================================================
// tabs/ObsParellas.jsx — quen xogou con quen
// ============================================================
// ⚠️ ISTO SAE DA ALIÑACIÓN, SEN MÉTRICA NINGUNHA. É a análise máis
// barata do modelo e das poucas directamente accionables: ao facer
// equipos ou repartir impros, o que interesa non é quen coincide moito,
// senón **quen non coincidiu nunca**.
//
// Non é un ranking e non hai «mellor» parella. É un mapa de reparto.

import { useTheme, mkS, t, useLang } from '../core.jsx';
import { parellas } from '../estatisticasModelo.js';

export function ObsParellas({ persoas, improPersoas }) {
  const { T } = useTheme(); const S = mkS(T);
  const { lang } = useLang() || {};

  const activas = persoas.filter((p) => p.activa !== false);
  const { matriz, maximo, nunca } = parellas({ persoas: activas, improPersoas });

  if (activas.length < 2) {
    return <p style={{ color: T.text4, fontSize: '0.8rem', margin: 0 }}>{t(lang, 'obs.parellasPoucas')}</p>;
  }

  // ⚠️ A intensidade vai sobre o MÁXIMO real, non sobre un número fixo.
  // Cunha escala fixa, unha competición de cinco impros vería todo
  // apagado e outra de cincuenta vería todo igual de escuro.
  const tinta = (n) => (maximo > 0 ? 0.12 + 0.75 * (n / maximo) : 0);

  const curto = (nome) => (nome.length > 9 ? `${nome.slice(0, 8)}…` : nome);

  return (
    <div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', fontSize: '0.75rem' }}>
          <thead>
            <tr>
              <th />
              {activas.map((p) => (
                <th key={p.id} style={{ color: T.text4, fontWeight: 600, padding: '0.2rem 0.3rem', whiteSpace: 'nowrap' }}>
                  {curto(p.nome)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {activas.map((p, i) => (
              <tr key={p.id}>
                <th style={{ color: T.text2, fontWeight: 600, textAlign: 'right', padding: '0.2rem 0.45rem', whiteSpace: 'nowrap' }}>
                  {curto(p.nome)}
                </th>
                {activas.map((q, j) => {
                  const n = matriz[i][j];
                  // ⚠️ A diagonal é outra cousa: son as impros que
                  // xogou esa persoa, non unha parella consigo mesma.
                  // Sen ese contexto, un 2 fóra non se pode ler.
                  const propia = i === j;
                  const nuncaXuntos = !propia && n === 0 && matriz[i][i] > 0 && matriz[j][j] > 0;
                  return (
                    <td key={q.id} title={propia
                      ? t(lang, 'obs.improsDe', { nome: p.nome, n })
                      : t(lang, 'obs.xuntos', { a: p.nome, b: q.nome, n })}
                      style={{
                        textAlign: 'center', padding: '0.35rem 0.45rem', minWidth: 30,
                        background: propia ? T.bg3 : `${T.accent}${Math.round(tinta(n) * 255).toString(16).padStart(2, '0')}`,
                        color: propia ? T.text3 : T.text,
                        borderStyle: 'solid', borderWidth: 1,
                        borderColor: nuncaXuntos ? T.warn : T.border,
                        fontWeight: propia ? 400 : 700,
                        fontStyle: propia ? 'italic' : 'normal',
                      }}>
                      {n || (nuncaXuntos ? '·' : '')}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p style={{ color: T.text4, fontSize: '0.73rem', lineHeight: 1.5, margin: '0.5rem 0 0' }}>
        {t(lang, 'obs.parellasLenda')}
      </p>

      {/* ⚠️ O dato accionable non é a cela máis escura: é a baleira. */}
      {nunca.length > 0 && (
        <div style={{ ...S.panel, marginTop: '0.6rem', background: `${T.warn}12`, border: `1px solid ${T.warn}44` }}>
          <p style={{ color: T.warn, fontSize: '0.78rem', fontWeight: 700, margin: '0 0 0.3rem' }}>
            {t(lang, 'obs.nuncaXuntos', { n: nunca.length })}
          </p>
          <p style={{ color: T.text3, fontSize: '0.78rem', margin: 0, lineHeight: 1.5 }}>
            {nunca.slice(0, 12).map(([a, b]) => `${a.nome} · ${b.nome}`).join('   |   ')}
          </p>
        </div>
      )}
    </div>
  );
}
