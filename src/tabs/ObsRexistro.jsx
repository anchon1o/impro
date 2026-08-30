// ============================================================
// tabs/ObsRexistro.jsx — rexistro en directo
// ============================================================
// ⚠️ QUEN USA ESTA PANTALLA ESTÁ MIRANDO UNHA ESCENA, NON A PANTALLA.
//
// Todo o deseño sae de aí:
//
//   · Dous toques por evento como máximo. Persoa → acción, e xa está
//     rexistrado. Sen formularios, sen confirmacións, sen diálogos.
//   · Botóns grandes: acértase de esguello, sen mirar.
//   · Nada bloquea. O evento vai á cola local e a pantalla segue.
//   · Desfacer sempre á vista. Vaise fallar, e o erro descóbrese medio
//     segundo despois: se desfacer custa buscar, non se usa e o dato
//     queda mal.
//
// ⚠️ E A ALIÑACIÓN VAI PRIMEIRO, SEN ATALLO.
// Non se pode rexistrar nada nunha impro ata dicir quen a xoga. Non é
// burocracia: sen iso, «23 propostas» non se pode comparar con «17», e
// non ten arranxo despois porque dentro dun mes ninguén lembra quen
// xogaba a impro 7. É o único sitio da app onde poño un paso obrigado a
// propósito.

import { useState, useEffect, useRef, useMemo } from 'react';
import { useTheme, mkS, t, useLang, useAuth, FONT_MONO } from '../core.jsx';
import { rexistrar, desfacer, enviarCola, lerCola, gardarAliñacion, crearImpro, gardarImpro }
  from '../estatisticas.js';
import { ObsLiñaTempo } from './ObsLiñaTempo.jsx';

const dous = (n) => String(n).padStart(2, '0');
const reloxo = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${dous(Math.floor(s / 60))}:${dous(s % 60)}`;
};

export function ObsRexistro({ competicion, sesion, impros, persoas, metricas, improPersoas, eventos = [], onCambio }) {
  const { T } = useTheme(); const S = mkS(T);
  const { lang } = useLang() || {};
  const { user } = useAuth();

  const daSesion = useMemo(
    () => impros.filter((i) => i.sesion_id === sesion?.id).sort((a, b) => a.orde - b.orde),
    [impros, sesion],
  );
  const [improId, setImproId] = useState(() => daSesion[daSesion.length - 1]?.id || null);
  const impro = daSesion.find((i) => i.id === improId) || null;

  const aliñacion = useMemo(
    () => improPersoas.filter((x) => x.impro_id === improId).map((x) => x.persoa_id),
    [improPersoas, improId],
  );
  const [seleccion, setSeleccion] = useState(aliñacion);
  useEffect(() => { setSeleccion(aliñacion); }, [improId]);

  const [persoaAberta, setPersoaAberta] = useState(null);
  const [ultimos, setUltimos] = useState([]);
  const [naCola, setNaCola] = useState(lerCola().length);
  const [agora, setAgora] = useState(Date.now());
  const tick = useRef(null);

  // O reloxo da impro. Corre só se a impro empezou e non rematou.
  const enMarcha = !!impro?.comezo && !impro?.fin;
  useEffect(() => {
    if (!enMarcha) return undefined;
    tick.current = setInterval(() => setAgora(Date.now()), 500);
    return () => clearInterval(tick.current);
  }, [enMarcha]);

  // ⚠️ Reintento periódico da cola. Se a rede volve soa —que é o
  // habitual nunha sala—, ninguén ten que facer nada.
  useEffect(() => {
    const id = setInterval(async () => {
      const r = await enviarCola();
      setNaCola(r.quedan);
    }, 8000);
    return () => clearInterval(id);
  }, []);

  const transcorrido = impro?.comezo ? agora - new Date(impro.comezo).getTime() : 0;

  const activas = metricas
    .filter((m) => m.activa && !m.arquivada && m.rapida && m.ambito === 'persoa')
    .sort((a, b) => a.orde - b.orde);

  const enAliñacion = persoas.filter((p) => aliñacion.includes(p.id));

  // ── Accións ───────────────────────────────────────────────────────
  const novaImpro = async () => {
    const r = await crearImpro({
      sesion_id: sesion.id,
      nome: '',
      orde: (daSesion[daSesion.length - 1]?.orde || 0) + 10,
    });
    if (r.ok) { setImproId(r.fila.id); setSeleccion([]); onCambio?.(); }
  };

  const comezar = async () => {
    await gardarImpro(impro.id, { comezo: new Date().toISOString(), fin: null });
    setAgora(Date.now());
    onCambio?.();
  };
  const rematar = async () => {
    await gardarImpro(impro.id, { fin: new Date().toISOString() });
    onCambio?.();
  };

  const confirmarAliñacion = async () => {
    await gardarAliñacion(impro.id, seleccion);
    onCambio?.();
  };

  const marcar = (persoa, metrica) => {
    const ev = rexistrar({
      competicion_id: competicion.id,
      sesion_id: sesion.id,
      impro_id: impro.id,
      persoa_id: persoa.id,
      metrica_id: metrica.id,
      // ⚠️ Un si/non entra sempre como `true`. O botón só se preme
      // cando pasou: «non foi protagonista» non se toca, é a ausencia.
      valor: metrica.tipo === 'sinon' ? true : 1,
      observador_id: user?.id || null,
    });
    setUltimos((u) => [{ ...ev, persoa, metrica, min: transcorrido }, ...u].slice(0, 12));
    setNaCola(lerCola().length);
    setPersoaAberta(null);
  };

  const desfacerUltimo = async (id) => {
    setUltimos((u) => u.filter((e) => e.id !== id));
    await desfacer(id);
    setNaCola(lerCola().length);
  };

  // ── Sen impro ─────────────────────────────────────────────────────
  if (!impro) {
    return (
      <div style={{ ...S.panel, textAlign: 'center', padding: '2rem 1rem' }}>
        <p style={{ fontSize: '2rem', margin: '0 0 0.5rem' }}>🎬</p>
        <p style={{ color: T.text3, fontSize: '0.9rem', margin: '0 0 1rem' }}>
          {t(lang, 'obs.senImpro')}
        </p>
        <button onClick={novaImpro} style={{ ...S.btn(T.accent), padding: '0.7rem 1.2rem' }}>
          {t(lang, 'obs.novaImpro')}
        </button>
      </div>
    );
  }

  const nomeImpro = impro.nome || t(lang, 'obs.improN', { n: daSesion.indexOf(impro) + 1 });

  // ── A aliñación, antes de nada ────────────────────────────────────
  if (aliñacion.length === 0) {
    return (
      <div style={S.panel}>
        <p style={S.ptitle(T.warn)}>{t(lang, 'obs.quenXoga')}</p>
        <p style={{ color: T.text3, fontSize: '0.83rem', lineHeight: 1.55, margin: '0 0 0.9rem' }}>
          {t(lang, 'obs.quenXogaAxuda')}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
          {persoas.filter((p) => p.activa !== false).map((p) => {
            const on = seleccion.includes(p.id);
            return (
              <button key={p.id}
                onClick={() => setSeleccion((s) => (on ? s.filter((x) => x !== p.id) : [...s, p.id]))}
                style={{
                  ...S.btn(on ? T.ok : T.bg3, on ? T.bg : T.text2),
                  padding: '0.6rem 1rem', fontSize: '0.9rem', minHeight: 44,
                }}>
                {on ? '✓ ' : ''}{p.emoji ? `${p.emoji} ` : ''}{p.nome}
              </button>
            );
          })}
        </div>
        {persoas.length === 0 && (
          <p style={{ color: T.text4, fontSize: '0.83rem' }}>{t(lang, 'obs.senPersoas')}</p>
        )}
        <button onClick={confirmarAliñacion} disabled={seleccion.length === 0}
          style={{ ...S.btn(T.accent), width: '100%', padding: '0.75rem', opacity: seleccion.length ? 1 : 0.4 }}>
          {t(lang, 'obs.empezarCon', { n: seleccion.length })}
        </button>
      </div>
    );
  }

  // ── Rexistro ──────────────────────────────────────────────────────
  return (
    <div>
      {/* Cabeceira: impro, reloxo e estado da cola */}
      <div style={{
        ...S.panel, display: 'flex', alignItems: 'center', gap: '0.6rem',
        flexWrap: 'wrap', marginBottom: '0.7rem',
      }}>
        <select value={improId} onChange={(e) => setImproId(e.target.value)}
          style={{ ...S.input, width: 'auto', flex: '1 1 8rem', minWidth: 0 }}>
          {daSesion.map((i, n) => (
            <option key={i.id} value={i.id}>{i.nome || t(lang, 'obs.improN', { n: n + 1 })}</option>
          ))}
        </select>
        <span style={{
          fontFamily: FONT_MONO, fontVariantNumeric: 'tabular-nums', fontWeight: 900,
          fontSize: '1.35rem', color: enMarcha ? T.ok : T.text3,
        }}>{reloxo(transcorrido)}</span>
        {!impro.comezo && (
          <button onClick={comezar} style={{ ...S.btn(T.ok, T.bg), minHeight: 42 }}>
            {t(lang, 'obs.comezar')}
          </button>
        )}
        {enMarcha && (
          <button onClick={rematar} style={{ ...S.btn(T.danger), minHeight: 42 }}>
            {t(lang, 'obs.rematar')}
          </button>
        )}
        <button onClick={novaImpro} style={{ ...S.btn(T.bg3, T.text2), minHeight: 42 }}>
          {t(lang, 'obs.novaImpro')}
        </button>
      </div>

      {/* ⚠️ O aviso da cola. Que un evento non chegase aínda NON é un
          erro —a cola reténtao soa—, pero calalo si o sería: quen
          observa ten dereito a saber que hai cousas sen enviar antes de
          pechar a tablet. */}
      {naCola > 0 && (
        <p style={{
          color: T.warn, fontSize: '0.76rem', margin: '0 0 0.6rem',
          background: `${T.warn}15`, borderRadius: 8, padding: '0.4rem 0.7rem',
        }}>{t(lang, 'obs.senEnviar', { n: naCola })}</p>
      )}

      {/* A botonera: persoa → acción */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))', gap: '0.6rem' }}>
        {enAliñacion.map((p) => {
          const aberta = persoaAberta === p.id;
          return (
            <div key={p.id} style={{
              background: T.bg2, borderRadius: 14,
              borderStyle: 'solid', borderWidth: aberta ? 2 : 1,
              borderColor: aberta ? T.accent : T.border, overflow: 'hidden',
            }}>
              <button onClick={() => setPersoaAberta(aberta ? null : p.id)}
                style={{
                  width: '100%', background: 'none', border: 'none', color: T.text,
                  fontWeight: 800, fontSize: '1rem', padding: '0.85rem 0.5rem',
                  cursor: 'pointer', fontFamily: 'inherit', minHeight: 52,
                }}>
                {p.emoji ? `${p.emoji} ` : ''}{p.nome}
              </button>
              {aberta && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', padding: '0 0.4rem 0.5rem' }}>
                  {activas.map((m) => (
                    <button key={m.id} onClick={() => marcar(p, m)}
                      style={{
                        ...S.btn(T.bg3, T.text), flex: '1 1 auto', minHeight: 46,
                        fontSize: '0.8rem', padding: '0.4rem 0.5rem',
                      }}>
                      {m.emoji ? `${m.emoji} ` : ''}{m.nome}
                    </button>
                  ))}
                  {activas.length === 0 && (
                    <p style={{ color: T.text4, fontSize: '0.76rem', margin: '0.2rem 0.3rem' }}>
                      {t(lang, 'obs.senMetricas')}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ⚠️ A liña vai DESPOIS da botonera, non antes: mentres a impro
          corre o que importa é acertar no botón. A liña é para o
          descanso e para despois. */}
      {impro.comezo && (
        <div style={{ ...S.panel, marginTop: '0.8rem' }}>
          <p style={S.ptitle(T.accent)}>{t(lang, 'obs.liñaTempo')}</p>
          <ObsLiñaTempo impro={impro}
            eventos={[...eventos, ...ultimos.map((e) => ({ ...e, ts: new Date(Date.now() - (transcorrido - e.min)).toISOString() }))]}
            persoas={persoas} metricas={metricas} improPersoas={improPersoas} />
        </div>
      )}

      {/* Últimos eventos, con desfacer */}
      <div style={{ ...S.panel, marginTop: '0.8rem' }}>
        <p style={S.ptitle(T.info)}>{t(lang, 'obs.ultimos')}</p>
        {ultimos.length === 0
          ? <p style={{ color: T.text4, fontSize: '0.8rem', margin: 0 }}>{t(lang, 'obs.aíndaNada')}</p>
          : ultimos.map((e) => (
            <div key={e.id} style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.35rem 0', borderBottomStyle: 'solid', borderBottomWidth: 1,
              borderBottomColor: T.border,
            }}>
              <span style={{
                fontFamily: FONT_MONO, color: T.text4, fontSize: '0.74rem',
                fontVariantNumeric: 'tabular-nums',
              }}>{reloxo(e.min)}</span>
              <span style={{ flex: 1, color: T.text2, fontSize: '0.82rem' }}>
                {e.persoa.nome} · {e.metrica.emoji} {e.metrica.nome}
              </span>
              <button onClick={() => desfacerUltimo(e.id)}
                style={{ ...S.btn(T.bg3, T.danger), padding: '0.25rem 0.6rem', fontSize: '0.74rem' }}>
                {t(lang, 'obs.desfacer')}
              </button>
            </div>
          ))}
      </div>
    </div>
  );
}
