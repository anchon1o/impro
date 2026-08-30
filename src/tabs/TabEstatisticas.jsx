// ============================================================
// tabs/TabEstatisticas.jsx — observación e estatísticas
// ============================================================
// Lista de competicións → competición → cinco vistas.
// A carga faise DUNHA VEZ (`cargarCompeticion`) porque durante o
// rexistro non se pode depender de que unha consulta chegue a tempo.

import { useState, useEffect, useCallback } from 'react';
import { useTheme, mkS, t, useLang, useAuth } from '../core.jsx';
import {
  listarCompeticions, crearCompeticion, cargarCompeticion, borrarCompeticion,
  crearPersoa, borrarPersoa, crearSesion, borrarSesion, crearMetrica, arquivarMetrica,
} from '../estatisticas.js';
import { SUXESTIONS, TIPOS_FASE1, porPersoa, resumo, improsSenAliñacion } from '../estatisticasModelo.js';
import { ObsRexistro } from './ObsRexistro.jsx';
import { ObsParellas } from './ObsParellas.jsx';
import { eventosCSV, aliñacionsCSV, todoJSON, nomeFicheiro, baixar } from '../estatisticasExportar.js';

const VISTAS = ['resumo', 'rexistrar', 'sesions', 'persoas', 'metricas'];

export function TabEstatisticas() {
  const { T } = useTheme(); const S = mkS(T);
  const { lang } = useLang() || {};
  const { logueado, user, pedirLogin } = useAuth();

  const [lista, setLista] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [abertaId, setAbertaId] = useState(null);
  const [d, setD] = useState(null);
  const [vista, setVista] = useState('resumo');
  const [sesionId, setSesionId] = useState(null);
  const [novo, setNovo] = useState('');

  useEffect(() => {
    if (!logueado) { setCargando(false); return; }
    listarCompeticions().then((r) => { setLista(r.entradas); setCargando(false); });
  }, [logueado]);

  const recargar = useCallback(async () => {
    if (!abertaId) return;
    const dat = await cargarCompeticion(abertaId);
    setD(dat);
    if (!sesionId && dat.sesions.length) setSesionId(dat.sesions[dat.sesions.length - 1].id);
  }, [abertaId, sesionId]);

  useEffect(() => { recargar(); }, [abertaId]);

  if (!logueado) {
    return (
      <div style={{ ...S.panel, textAlign: 'center', padding: '2rem 1rem' }}>
        <p style={{ fontSize: '2rem', margin: '0 0 0.5rem' }}>📊</p>
        <p style={{ color: T.text3, marginBottom: '1rem' }}>{t(lang, 'obs.precisaConta')}</p>
        <button onClick={pedirLogin} style={S.btn(T.accent)}>{t(lang, 'auth.entrar')}</button>
      </div>
    );
  }

  // ── Lista ─────────────────────────────────────────────────────────
  if (!abertaId) {
    const crear = async () => {
      if (!novo.trim()) return;
      const r = await crearCompeticion({ nome: novo.trim() }, user.id);
      if (!r.ok) return;
      setNovo('');
      // ⚠️ As métricas de exemplo créanse ao abrir a competición, non
      // aquí: son filas normais que se poden editar e borrar. Empezar
      // cunha pantalla en branco é peor, pero deixalas fixas no código
      // sería o que o encargo pide expresamente non facer.
      await Promise.all(SUXESTIONS.map((m, i) => crearMetrica({
        competicion_id: r.competicion.id, nome: m.nome, emoji: m.emoji,
        tipo: m.tipo, ambito: m.ambito, categoria: m.categoria, orde: (i + 1) * 10,
      })));
      const l = await listarCompeticions();
      setLista(l.entradas);
      setAbertaId(r.competicion.id);
    };
    return (
      <div>
        <div style={{ ...S.panel, marginBottom: '0.75rem' }}>
          <p style={S.ptitle(T.warn)}>{t(lang, 'obs.titulo')}</p>
          <p style={{ color: T.text3, fontSize: '0.85rem', lineHeight: 1.55, margin: '0 0 0.85rem' }}>
            {t(lang, 'obs.intro')}
          </p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input value={novo} onChange={(e) => setNovo(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && crear()}
              placeholder={t(lang, 'obs.nomeNova')} style={{ ...S.input, flex: 1 }} />
            <button onClick={crear} style={S.btn(T.accent)}>{t(lang, 'obs.crear')}</button>
          </div>
        </div>
        {cargando && <p style={S.caption}>{t(lang, 'comun.cargando')}</p>}
        {!cargando && lista.length === 0 && (
          <p style={{ ...S.caption, textAlign: 'center' }}>{t(lang, 'obs.senCompeticions')}</p>
        )}
        {lista.map((c) => (
          <button key={c.id} onClick={() => { setAbertaId(c.id); setVista('resumo'); }}
            style={{
              ...S.panel, width: '100%', textAlign: 'left', cursor: 'pointer',
              marginBottom: '0.5rem', border: `1px solid ${T.border}`,
            }}>
            <p style={{ color: T.text, fontWeight: 800, margin: 0 }}>{c.nome}</p>
            {c.descricion && (
              <p style={{ color: T.text3, fontSize: '0.8rem', margin: '0.2rem 0 0' }}>{c.descricion}</p>
            )}
          </button>
        ))}
      </div>
    );
  }

  if (!d) return <p style={S.caption}>{t(lang, 'comun.cargando')}</p>;

  const sesion = d.sesions.find((s) => s.id === sesionId) || d.sesions[d.sesions.length - 1] || null;
  const r = resumo(d);
  const filas = porPersoa(d);
  const orfas = improsSenAliñacion(d);

  return (
    <div>
      <button onClick={() => { setAbertaId(null); setD(null); }}
        style={{ ...S.btn(T.bg3, T.text2), marginBottom: '0.7rem' }}>
        ← {t(lang, 'obs.titulo')}
      </button>
      <p style={{ color: T.text, fontWeight: 900, fontSize: '1.05rem', margin: '0 0 0.6rem' }}>
        {d.competicion?.nome}
      </p>

      <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.8rem', flexWrap: 'wrap' }}>
        {VISTAS.map((v) => (
          <button key={v} onClick={() => setVista(v)}
            style={{
              ...S.btn(vista === v ? T.accent : T.bg3, vista === v ? '#fff' : T.text2),
              fontSize: '0.78rem', padding: '0.35rem 0.7rem',
            }}>
            {v === 'rexistrar' ? '🔴 ' : ''}{t(lang, `obs.v.${v}`)}
          </button>
        ))}
      </div>

      {/* ⚠️ O aviso das impros sen aliñación vai ARRIBA e en todas as
          vistas. Non é un detalle de configuración: unha impro con
          eventos e sen ninguén anotado queda fóra de todas as medias, e
          dentro dun mes xa non se pode arranxar. */}
      {orfas.length > 0 && (
        <p style={{
          color: T.danger, fontSize: '0.78rem', background: `${T.danger}15`,
          borderRadius: 8, padding: '0.5rem 0.75rem', margin: '0 0 0.7rem', lineHeight: 1.5,
        }}>{t(lang, 'obs.orfas', { n: orfas.length })}</p>
      )}

      {vista === 'resumo' && (
        <div style={S.panel}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(80px,1fr))', gap: '0.6rem' }}>
            {[['sesions', r.sesions], ['impros', r.impros], ['persoas', r.persoas], ['eventos', r.eventos]]
              .map(([k, v]) => (
                <div key={k} style={{ textAlign: 'center' }}>
                  <p style={{ color: T.accent, fontWeight: 900, fontSize: '1.5rem', margin: 0 }}>{v}</p>
                  <p style={{ color: T.text4, fontSize: '0.72rem', margin: 0 }}>{t(lang, `obs.n.${k}`)}</p>
                </div>
              ))}
          </div>
          {/* ⚠️ Os tres botóns xuntos e coa nota debaixo: quen baixe só
              os eventos e non as aliñacións terá un ficheiro do que non
              se pode sacar unha media. */}
          <div style={{ marginTop: '1.2rem' }}>
            <p style={S.ptitle(T.ok)}>{t(lang, 'obs.exportar')}</p>
            {d.eventos.length === 0 && d.improPersoas.length === 0
              ? <p style={{ color: T.text4, fontSize: '0.8rem', margin: 0 }}>{t(lang, 'obs.senNadaQueExportar')}</p>
              : <>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button onClick={() => baixar(nomeFicheiro(d.competicion, 'eventos', 'csv'), eventosCSV(d), 'text/csv')}
                    style={S.btn(T.bg3, T.text2)}>{t(lang, 'obs.expEventos')}</button>
                  <button onClick={() => baixar(nomeFicheiro(d.competicion, 'alinacions', 'csv'), aliñacionsCSV(d), 'text/csv')}
                    style={S.btn(T.bg3, T.text2)}>{t(lang, 'obs.expAliñacions')}</button>
                  <button onClick={() => baixar(nomeFicheiro(d.competicion, 'todo', 'json'), todoJSON(d), 'application/json')}
                    style={S.btn(T.bg3, T.text2)}>{t(lang, 'obs.expTodo')}</button>
                </div>
                <p style={{ color: T.text4, fontSize: '0.74rem', lineHeight: 1.5, margin: '0.45rem 0 0' }}>
                  {t(lang, 'obs.exportarAxuda')}
                </p>
              </>}
          </div>

          {/* ⚠️ Debaixo da táboa e non arriba: os totais son o que se
              mira primeiro. Isto é para cando xa hai varias sesións. */}
          {d.improPersoas.length > 0 && (
            <div style={{ marginTop: '1.2rem' }}>
              <p style={S.ptitle(T.info)}>{t(lang, 'obs.parellas')}</p>
              <ObsParellas persoas={d.persoas} improPersoas={d.improPersoas} />
            </div>
          )}
          {filas.length > 0 && (
            <div style={{ marginTop: '1rem', overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', color: T.text4, fontWeight: 600, padding: '0.3rem 0.4rem' }}>
                      {t(lang, 'obs.persoa')}
                    </th>
                    <th style={{ color: T.text4, fontWeight: 600, padding: '0.3rem 0.4rem' }}>
                      {t(lang, 'obs.improsXogadas')}
                    </th>
                    {d.metricas.filter((m) => !m.arquivada).map((m) => (
                      <th key={m.id} style={{ color: T.text4, fontWeight: 600, padding: '0.3rem 0.4rem' }}>
                        {m.emoji || m.nome}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filas.map((f) => (
                    <tr key={f.persoa.id}>
                      <td style={{ color: T.text, padding: '0.3rem 0.4rem' }}>{f.persoa.nome}</td>
                      <td style={{ color: T.text2, textAlign: 'center', padding: '0.3rem 0.4rem' }}>{f.impros}</td>
                      {d.metricas.filter((m) => !m.arquivada).map((m) => {
                        const c = f.metricas[m.id] || {};
                        return (
                          <td key={m.id} style={{ textAlign: 'center', padding: '0.3rem 0.4rem' }}>
                            <span style={{ color: T.text, fontWeight: 700 }}>{c.total ?? c.n ?? 0}</span>
                            {/* ⚠️ Sempre absoluto E relativo: o mesmo total
                                di cousas distintas segundo cantas impros
                                se xogasen. */}
                            {typeof c.porImpro === 'number' && (
                              <span style={{ color: T.text4, fontSize: '0.7rem', display: 'block' }}>
                                {c.porImpro.toFixed(2)}
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {vista === 'rexistrar' && (sesion
        ? <ObsRexistro competicion={d.competicion} sesion={sesion} impros={d.impros}
            persoas={d.persoas} metricas={d.metricas} improPersoas={d.improPersoas} eventos={d.eventos}
            onCambio={recargar} />
        : <p style={{ ...S.caption, textAlign: 'center' }}>{t(lang, 'obs.creaSesion')}</p>)}

      {vista === 'sesions' && (
        <Lista titulo={t(lang, 'obs.v.sesions')} items={d.sesions}
          onCrear={(nome) => crearSesion({ competicion_id: abertaId, nome, data: new Date().toISOString().slice(0, 10), orde: (d.sesions.length + 1) * 10 }).then(recargar)}
          onBorrar={(id) => borrarSesion(id).then(recargar)}
          onEscoller={(id) => { setSesionId(id); setVista('rexistrar'); }}
          etiqueta={(s) => `${s.nome}${s.data ? ` · ${s.data}` : ''}`} {...{ T, S, lang }} />
      )}

      {vista === 'persoas' && (
        <Lista titulo={t(lang, 'obs.v.persoas')} items={d.persoas}
          onCrear={(nome) => crearPersoa({ competicion_id: abertaId, nome, orde: (d.persoas.length + 1) * 10 }).then(recargar)}
          onBorrar={(id) => borrarPersoa(id).then(recargar)}
          etiqueta={(p) => p.nome} {...{ T, S, lang }} />
      )}

      {vista === 'metricas' && (
        <Lista titulo={t(lang, 'obs.v.metricas')} items={d.metricas.filter((m) => !m.arquivada)}
          onCrear={(nome) => crearMetrica({ competicion_id: abertaId, nome, tipo: TIPOS_FASE1[0], ambito: 'persoa', orde: (d.metricas.length + 1) * 10 }).then(recargar)}
          onBorrar={(id) => arquivarMetrica(id).then(recargar)}
          borrarEtiqueta={t(lang, 'obs.arquivar')}
          nota={t(lang, 'obs.metricasNota')}
          etiqueta={(m) => `${m.emoji || ''} ${m.nome} · ${m.tipo}`} {...{ T, S, lang }} />
      )}

      {vista !== 'rexistrar' && (
        <button onClick={() => { if (confirm(t(lang, 'obs.confirmarBorrar', { nome: d.competicion.nome }))) { borrarCompeticion(abertaId).then(() => { setAbertaId(null); setD(null); listarCompeticions().then((l) => setLista(l.entradas)); }); } }}
          style={{ ...S.btn(T.bg3, T.danger), marginTop: '1rem', fontSize: '0.78rem' }}>
          {t(lang, 'obs.borrarCompeticion')}
        </button>
      )}
    </div>
  );
}

// Lista simple con engadir e quitar. Repetíase tres veces.
function Lista({ titulo, items, onCrear, onBorrar, onEscoller, etiqueta, nota, borrarEtiqueta, T, S, lang }) {
  const [novo, setNovo] = useState('');
  const crear = () => { if (novo.trim()) { onCrear(novo.trim()); setNovo(''); } };
  return (
    <div style={S.panel}>
      <p style={S.ptitle(T.accent)}>{titulo}</p>
      {nota && <p style={{ color: T.text3, fontSize: '0.78rem', lineHeight: 1.5, margin: '0 0 0.7rem' }}>{nota}</p>}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.8rem' }}>
        <input value={novo} onChange={(e) => setNovo(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && crear()}
          placeholder={t(lang, 'obs.engadir')} style={{ ...S.input, flex: 1 }} />
        <button onClick={crear} style={S.btn(T.accent)}>+</button>
      </div>
      {items.length === 0 && <p style={{ color: T.text4, fontSize: '0.82rem', margin: 0 }}>{t(lang, 'obs.aíndaNada')}</p>}
      {items.map((x) => (
        <div key={x.id} style={{
          display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0',
          borderBottomStyle: 'solid', borderBottomWidth: 1, borderBottomColor: T.border,
        }}>
          <span style={{ flex: 1, color: T.text2, fontSize: '0.86rem' }}>{etiqueta(x)}</span>
          {onEscoller && (
            <button onClick={() => onEscoller(x.id)}
              style={{ ...S.btn(T.bg3, T.ok), padding: '0.25rem 0.6rem', fontSize: '0.74rem' }}>
              🔴
            </button>
          )}
          <button onClick={() => onBorrar(x.id)}
            style={{ ...S.btn(T.bg3, T.danger), padding: '0.25rem 0.6rem', fontSize: '0.74rem' }}>
            {borrarEtiqueta || '✕'}
          </button>
        </div>
      ))}
    </div>
  );
}
