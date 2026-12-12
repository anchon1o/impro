// ═══════════════════════════════════════════════════════════════════
// ESCALETAS · editor
// ═══════════════════════════════════════════════════════════════════
// ⚠️ Este é o ÚNICO sitio onde se edita unha escaleta. Son e En directo
// impórtana en modo lectura. Dúas escaletas editables en dous sitios
// acaban discrepando: é o que xa nos pasou con Reto e Guía (B16).
//
// A idea que o fai coherente: un bloque non leva unha etiqueta libre,
// leva o **id real dun tipo de dinámica**. Por iso ao encher un bloque
// de «quecemento» só se ofrecen as dinámicas dese tipo, sacadas da
// mesma Guía.
// ═══════════════════════════════════════════════════════════════════

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useTheme, mkS, useAuth, useDinamicas, colorTipo, TYPE, useViewport, t, useLang} from '../core.jsx';
import { cargarTiposDinamica, aoCambiarTipos, getGrupos } from '../db.js';
import { filtrarEOrdenar } from '../dinamicasBusca.js';
import {
  escaletaBaleira, crearBloque, crearItem, sanear,
  engadirBloque, quitarBloque, moverBloque,
  engadirItem, quitarItem, moverItem, editarItem,
  minutosBloque, minutosTotais, resumo, duplicar,
  cargarEscaletas, gardarEscaleta, borrarEscaleta, filtrarPorGrupo,
  TIPOS_ESCALETA, ESTRUTURAS, escaletaDesdeEstrutura,
  lerEstruturasPropias, gardarEstruturaPropia, borrarEstruturaPropia,
} from '../escaleta.js';
import { tramos, duracionLexible } from '../lineaTempo.js';

export function EditorEscaleta({ grupoActivo }) {
  const { T } = useTheme();
  // ⚠️ Aquí arriba e non abaixo: hai un `return` anticipado no medio do
  // compoñente, e un hook chamado despois del só se executa ás veces.
  // React esixe que a orde sexa sempre a mesma.
  const v = useViewport();
  const S = mkS(T);
  const { perfil } = useAuth();
  const { lang } = useLang() || {};
  const userId = perfil ? perfil.id : null;
  const { dinamicas } = useDinamicas();

  const [tipos, setTipos] = useState([]);
  const [lista, setLista] = useState([]);
  const [actual, setActual] = useState(null);
  const [msg, setMsg] = useState(null);
  const [escollendo, setEscollendo] = useState(null);   // id do bloque
  const [busca, setBusca] = useState('');
  const [sucia, setSucia] = useState(false);
  const [grupos, setGrupos] = useState([]);
  // Mentres hai un grupo activo, a lista fíltrase. Pódese quitar sen
  // ir a Grupos: obrigar a cambiar de pestana para ver o teu traballo
  // sería o xeito de que ninguén use os grupos.
  const [soDoGrupo, setSoDoGrupo] = useState(true);
  // Escoller estrutura ao crear (reporte «sesións por estrutura»).
  const [escollendoEstrutura, setEscollendoEstrutura] = useState(false);
  const [propias, setPropias] = useState(() => lerEstruturasPropias());
  // Ficha da dinámica despregada dentro da escaleta (id do item).
  const [ficha, setFicha] = useState(null);

  useEffect(() => { getGrupos().then((g) => setGrupos(Array.isArray(g) ? g : [])); }, []);

  const cargarT = useCallback(() => cargarTiposDinamica().then((r) => (
    setTipos((Array.isArray(r) ? r : (r?.tipos || [])).filter((tp) => tp.activo !== false))
  )), []);
  useEffect(() => { cargarT(); return aoCambiarTipos(cargarT); }, [cargarT]);

  const recargar = useCallback(async () => {
    const r = await cargarEscaletas(userId);
    setLista(r.escaletas);
    if (r.motivo === 'sen-conexion') setMsg(t(lang, 'sesions.editor.senConexion'));
  }, [userId]);
  useEffect(() => { recargar(); }, [recargar]);

  const editar = (f) => { setActual((a) => (a ? f(a) : a)); setSucia(true); };

  const gardar = async () => {
    if (!actual) return;
    const g = await gardarEscaleta(actual, userId);
    if (!g.ok) { setMsg(g.erro); return; }
    setActual(g.escaleta); setSucia(false);
    setMsg(t(lang, g.copia ? 'sesions.editor.gardadaCopia' : 'sesions.editor.gardada'));
    recargar();
  };

  const eliminar = async () => {
    if (!actual) return;
    await borrarEscaleta(actual, userId);
    setActual(null); setMsg(null);
    recargar();
  };

  // Só as dinámicas do tipo do bloque. É o que conecta coa Guía e o que
  // fai que escoller sexa rápido en vez de buscar entre 247.
  const bloqueAberto = actual?.bloques.find((b) => b.id === escollendo) || null;
  const candidatas = useMemo(() => {
    if (!bloqueAberto) return [];
    return filtrarEOrdenar(dinamicas, {
      busca,
      filtro: bloqueAberto.tipoId || 'todos',
      orde: 'nome',
    }).slice(0, 40);
  }, [dinamicas, bloqueAberto, busca]);

  // ── Lista ──────────────────────────────────────────────────────
  if (!actual) {
    return (
      <div>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
          <button onClick={() => setEscollendoEstrutura((v) => !v)}
            aria-expanded={escollendoEstrutura}
            style={S.btn(T.accent)}>{t(lang, "sesions.editor.novaEscaleta")}</button>
          {!userId && (
            <span style={{ ...TYPE.caption, color: T.text4, alignSelf: 'center' }}>
              {t(lang, 'sesions.editor.senConta')}
            </span>
          )}
        </div>

        {msg && <p style={{ ...TYPE.caption, color: T.info, margin: '0 0 0.6rem' }}>{msg}</p>}

        {/* ── Empezar por unha estrutura ──
            A forma primeiro (quecemento, adestramento, pausa…) e despois
            as dinámicas de cada bloque, sacadas da Guía. */}
        {escollendoEstrutura && (
          <div style={{ ...S.panel, marginBottom: '0.8rem', padding: '0.7rem' }}>
            <p style={{ ...TYPE.caption, color: T.text3, margin: '0 0 0.5rem' }}>{t(lang, 'sesions.estrutura.axuda')}</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(150px,100%),1fr))', gap: '0.4rem' }}>
              <button onClick={() => { setActual(escaletaBaleira(t(lang, 'sesions.editor.escaletaNova'))); setSucia(true); setEscollendoEstrutura(false); }}
                style={{ ...S.btn(T.bg3, T.text), textAlign: 'left', minHeight: 54 }}>
                ⬜ {t(lang, 'sesions.estrutura.baleira')}
              </button>
              {[...ESTRUTURAS, ...propias].map((est) => {
                const min = est.bloques.reduce((n, b) => n + (Number(b[1]) || 0), 0);
                return (
                  <div key={est.id} style={{ position: 'relative' }}>
                    <button onClick={() => {
                      const nome = est.propia ? est.nome : t(lang, est.nome);
                      setActual(escaletaDesdeEstrutura(est, nome, tipos.map((tp) => tp.id)));
                      setSucia(true); setEscollendoEstrutura(false);
                    }} style={{ ...S.btn(T.bg3, T.text), width: '100%', textAlign: 'left', minHeight: 54, display: 'block' }}>
                      <span style={{ display: 'block', fontWeight: 700 }}>{est.propia ? `★ ${est.nome}` : t(lang, est.nome)}</span>
                      {/* A forma en miniatura, coas cores dos tipos */}
                      <span style={{ display: 'flex', height: 6, borderRadius: 3, overflow: 'hidden', margin: '0.3rem 0 0.2rem' }}>
                        {est.bloques.map(([tipoId, m], i) => (
                          <span key={i} style={{ flex: Math.max(1, Number(m) || 1), background: colorTipo(T, tipoId) || T.accent, marginRight: 1 }} />
                        ))}
                      </span>
                      <span style={{ ...TYPE.caption, color: T.text4 }}>
                        {t(lang, 'sesions.estrutura.resumo', { bloques: est.bloques.length, min })}
                      </span>
                    </button>
                    {est.propia && (
                      <button onClick={() => { borrarEstruturaPropia(est.id); setPropias(lerEstruturasPropias()); }}
                        aria-label={t(lang, 'sesions.estrutura.borrar')} title={t(lang, 'sesions.estrutura.borrar')}
                        style={{ position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: '50%',
                          background: T.bg4, borderStyle: 'solid', borderWidth: 1, borderColor: T.border,
                          color: T.text4, fontSize: '0.62rem', cursor: 'pointer' }}>✕</button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {grupoActivo && (
          <label style={{
            display: 'flex', alignItems: 'center', gap: '0.4rem',
            color: T.text4, fontSize: '0.76rem', marginBottom: '0.7rem', cursor: 'pointer',
          }}>
            <input type="checkbox" checked={soDoGrupo} onChange={(e) => setSoDoGrupo(e.target.checked)} />
            {t(lang, 'sesions.editor.soAsDe')} <b style={{ color: grupoActivo.color || T.accent }}>{grupoActivo.nombre}</b> {t(lang, 'sesions.editor.easPersoais')}
          </label>
        )}

        {!lista.length && (
          <div style={{ ...S.panel, textAlign: 'center', padding: '2rem 1rem' }}>
            <p style={{ ...TYPE.bodySm, color: T.text3, margin: '0 0 0.3rem', fontWeight: 650 }}>
              {t(lang, 'sesions.editor.aindaNonHai')}
            </p>
            <p style={{ ...TYPE.caption, color: T.text4, margin: 0 }}>
              {t(lang, 'sesions.editor.queEUnhaEscaleta')}
            </p>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(260px,100%),1fr))', gap: '0.55rem' }}>
          {(grupoActivo && soDoGrupo ? filtrarPorGrupo(lista, grupoActivo.id) : lista).map((e) => {
            const r = resumo(e);
            return (
              <button key={e.id} onClick={() => { setActual(e); setSucia(false); }}
                style={{ ...S.panel, cursor: 'pointer', textAlign: 'left', width: '100%' }}>
                <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', marginBottom: '0.3rem' }}>
                  <span style={S.tag(T.accent)}>
                    {t(lang, (TIPOS_ESCALETA.find((tp) => tp.id === e.tipo) || {}).nome) || e.tipo}
                  </span>
                  <span style={{ ...TYPE.caption, color: T.text4 }}>
                    {t(lang, 'sesions.editor.minDinamicas', { min: r.minutos, n: r.itens })}
                  </span>
                  {e.local && <span style={{ ...TYPE.caption, color: T.text4 }}>· {t(lang, 'sesions.editor.local')}</span>}
                  {e.allea && <span style={{ ...TYPE.caption, color: T.info }}>· {t(lang, 'sesions.editor.dunhaCompa')}</span>}
                  {e.grupoId && (
                    <span style={{ ...TYPE.caption, color: (grupos.find((g) => g.id === e.grupoId) || {}).color || T.text4 }}>
                      · {(grupos.find((g) => g.id === e.grupoId) || {}).nombre || t(lang, 'sesions.editor.grupo')}
                    </span>
                  )}
                </div>
                <div style={{ fontWeight: 700, color: T.text, fontSize: '0.92rem' }}>{e.nome}</div>
                {e.notas && (
                  <div style={{ ...TYPE.caption, color: T.text3, marginTop: '0.2rem' }}>{e.notas}</div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ── Editor ─────────────────────────────────────────────────────
  const r = resumo(actual);

  return (
    <div>
      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.8rem', alignItems: 'center' }}>
        <button onClick={() => { setActual(null); setMsg(null); }} style={S.btn(T.bg3, T.text2)}>{t(lang, 'sesions.volverEscaletas')}</button>
        <div style={{ flex: 1 }} />
        {sucia && <span style={{ ...TYPE.caption, color: T.warn }}>{t(lang, 'sesions.editor.senGardar')}</span>}
        <button onClick={gardar} style={S.btn(sucia ? T.accent : T.bg3, sucia ? '#fff' : T.text3)}>
          💾 {t(lang, 'sesions.editor.gardar')}
        </button>
        <button onClick={() => { setActual(duplicar(actual)); setSucia(true); }}
          aria-label={t(lang, 'sesions.editor.duplicar')} title={t(lang, 'sesions.editor.duplicar')}
          style={S.btn(T.bg3, T.text2)}>⧉</button>
        {actual.bloques.length > 0 && (
          <button onClick={() => {
            const g = gardarEstruturaPropia(actual, actual.nome);
            if (g.ok) { setPropias(lerEstruturasPropias()); setMsg(t(lang, 'sesions.estrutura.gardada', { nome: g.estrutura.nome })); }
          }} aria-label={t(lang, 'sesions.estrutura.gardarComo')} title={t(lang, 'sesions.estrutura.gardarComo')}
            style={S.btn(T.bg3, T.text2)}>★</button>
        )}
        {!actual.allea && (
          <button onClick={eliminar} aria-label={t(lang, 'sesions.editor.borrar')} title={t(lang, 'sesions.editor.borrar')}
            style={S.btn(T.bg4, T.danger)}>🗑</button>
        )}
      </div>

      {actual.allea && (
        <p style={{ ...TYPE.caption, color: T.info, margin: '0 0 0.6rem' }}>{t(lang, 'sesions.editor.alleaAviso')}</p>
      )}

      {msg && <p style={{ ...TYPE.caption, color: T.info, margin: '0 0 0.6rem' }}>{msg}</p>}

      {/* ⚠️ A cabeceira, MÁIS COMPACTA. O nome ía nunha liña enteira para
          el só e os tres campos noutra: catro filas de alto para tres
          datos curtos. Nunha pantalla ancha o nome comparte fila; nunha
          estreita segue baixando el só, porque aí si fai falta o ancho.
          O que se gaña vai ao que importa, que son os bloques. */}
      <div style={{ ...S.panel, marginBottom: '0.8rem', padding: '0.6rem 0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          <input value={actual.nome} onChange={(e) => editar((a) => ({ ...a, nome: e.target.value }))}
            placeholder={t(lang, 'sesions.editor.nomeDaEscaleta')} aria-label={t(lang, 'sesions.editor.nomeDaEscaleta')}
            style={{ ...S.input, fontWeight: 700, flex: '3 1 220px', width: 'auto' }} />
          <select value={actual.tipo} onChange={(e) => editar((a) => ({ ...a, tipo: e.target.value }))}
            aria-label={t(lang, 'sesions.editor.tipoDeEscaleta')}
            style={{ ...S.input, width: 'auto', flex: '0 0 auto' }}>
            {TIPOS_ESCALETA.map((tp) => <option key={tp.id} value={tp.id}>{t(lang, tp.nome)}</option>)}
          </select>
          {/* Texto libre a propósito: cada quen apunta data, lugar ou
              nome do espectáculo, e non hai que adiviñar campos. */}
          <input value={actual.notas} onChange={(e) => editar((a) => ({ ...a, notas: e.target.value }))}
            placeholder={t(lang, 'sesions.editor.dataLugarEspectaculo')} aria-label={t(lang, 'sesions.editor.notas')}
            style={{ ...S.input, flex: '2 1 160px', width: 'auto' }} />
          {grupos.length > 0 && (
            <select value={actual.grupoId || ''}
              onChange={(e) => editar((a) => ({ ...a, grupoId: e.target.value || null }))}
              aria-label="Grupo"
              style={{ ...S.input, width: 'auto', flex: '0 0 auto' }}>
              <option value="">{t(lang, 'sesions.editor.persoal')}</option>
              {grupos.map((g) => <option key={g.id} value={g.id}>{g.nombre}</option>)}
            </select>
          )}
        </div>
        {/* ⚠️ A LIÑA DE TEMPO, ARRIBA E NA CABECEIRA.
            É a forma da sesión: cinco quecementos de dous minutos e un
            formato de corenta non se parecen en nada, e lendo unha
            lista de bloques iso non se ve — hai que sumar mentalmente.
            Aquí vese dun golpe, e vese mentres se edita.

            ⚠️ E usa o MESMO módulo cá barra do modo ensaio
            (`lineaTempo.js`) e as MESMAS cores dos tipos. Se cada unha
            fixese as súas contas, a mesma escaleta tería unha forma no
            editor e outra no ensaio. */}
        {actual.bloques.length > 0 && (() => {
          const liña = tramos(actual.bloques.map((b) => ({ ...b, m: minutosBloque(b) })));
          return (
            <div style={{ marginTop: '0.6rem' }}>
              <div style={{ display: 'flex', height: 12, borderRadius: 6, overflow: 'hidden', background: T.bg3 }}>
                {liña.tramos.map((tr) => (
                  <div
                    key={tr.i}
                    title={`${tr.b.nome || (tipos.find((x) => x.id === tr.b.tipoId) || {}).nome || ''} · ${tr.senTempo ? '—' : `${tr.min} ${t(lang, 'sesions.editor.min')}`}`}
                    style={{
                      width: `${tr.pct}%`,
                      background: colorTipo(T, tr.b.tipoId) || T.accent,
                      // ⚠️ Raiado se aínda non ten tempo: é un bloque a
                      // medio montar, non un oco.
                      backgroundImage: tr.senTempo ? `repeating-linear-gradient(45deg,transparent 0 4px,${T.bg}55 4px 8px)` : undefined,
                      borderRightStyle: 'solid', borderRightWidth: 1, borderRightColor: T.bg,
                    }}
                  />
                ))}
              </div>
            </div>
          );
        })()}
        <p style={{ ...TYPE.caption, color: T.text3, margin: '0.4rem 0 0' }}>
          {t(lang, 'sesions.editor.resumoCabeceira', { bloques: r.bloques, n: r.itens })} <b>{duracionLexible(r.minutos)}</b>
          {r.senContido.length > 0 && (
            <span style={{ color: T.warn }}> · {t(lang, 'sesions.editor.senContido', { n: r.senContido.length })}</span>
          )}
        </p>
      </div>

      {/* ⚠️ O ESQUEMA vai á DEREITA e só en pantalla ancha, e é
          deliberadamente distinto da lista de bloques: non repite os
          controis, só os nomes e os minutos. Repetir a mesma cousa dúas
          veces na mesma pantalla é o que fai que ningunha das dúas se
          lea. O que aporta é que **non se move**: editando o bloque
          sete segues vendo a forma enteira sen subir.

          En estreito non aparece: alí a liña de tempo da cabeceira xa
          dá esa información, e un panel máis sería quitarlle sitio ao
          que se está editando. */}
      <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'flex-start' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
      {/* ── Bloques ── */}
      {actual.bloques.map((b, bi) => {
        const cor = colorTipo(T, b.tipoId) || T.accent;
        const tipoNome = (tipos.find((tp) => tp.id === b.tipoId) || {}).nome || t(lang, 'sesions.editor.senTipo');
        return (
          <div key={b.id} style={{
            ...S.panel, marginBottom: '0.55rem',
            borderStyle: 'solid', borderWidth: '1.5px 1.5px 1.5px 4px',
            borderTopColor: T.border, borderRightColor: T.border,
            borderBottomColor: T.border, borderLeftColor: cor,
          }}>
            <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
              <select value={b.tipoId || ''}
                onChange={(e) => editar((a) => ({
                  ...a,
                  bloques: a.bloques.map((x) => (x.id === b.id ? { ...x, tipoId: e.target.value || null } : x)),
                }))}
                aria-label={t(lang, 'sesions.editor.tipoDoBloque', { n: bi + 1 })}
                style={{ ...S.input, width: 'auto', minHeight: 38 }}>
                <option value="">{t(lang, 'sesions.editor.senTipo')}</option>
                {tipos.map((tp) => <option key={tp.id} value={tp.id}>{tp.emoji} {tp.nome}</option>)}
              </select>
              <input value={b.nome}
                onChange={(e) => editar((a) => ({
                  ...a, bloques: a.bloques.map((x) => (x.id === b.id ? { ...x, nome: e.target.value } : x)),
                }))}
                placeholder={tipoNome} aria-label={t(lang, 'sesions.editor.nomeDoBloque', { n: bi + 1 })}
                style={{ ...S.input, flex: '1 1 120px', width: 'auto', minHeight: 38 }} />
              <span style={{ ...TYPE.numeric, fontSize: '0.78rem', color: T.text3, minWidth: 52, textAlign: 'right' }}>
                {minutosBloque(b)} min
              </span>
              <Mini T={T} label={t(lang, 'sesions.editor.subir')} onClick={() => editar((a) => moverBloque(a, b.id, -1))}>▲</Mini>
              <Mini T={T} label={t(lang, 'sesions.editor.baixar')} onClick={() => editar((a) => moverBloque(a, b.id, 1))}>▼</Mini>
              <Mini T={T} label={t(lang, 'sesions.editor.quitarBloque')} cor={T.danger}
                onClick={() => editar((a) => quitarBloque(a, b.id))}>✕</Mini>
            </div>

            {/* Se non ten dinámicas, a duración ponse a man: así un
                «Descanso» segue contando no total. */}
            {!b.itens.length && (
              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', marginBottom: '0.45rem' }}>
                <span style={{ ...TYPE.caption, color: T.text4 }}>{t(lang, 'sesions.editor.duracionFixa')}</span>
                <input value={b.minutos} inputMode="numeric"
                  onChange={(e) => editar((a) => ({
                    ...a,
                    bloques: a.bloques.map((x) => (x.id === b.id ? { ...x, minutos: Number(e.target.value) || 0 } : x)),
                  }))}
                  aria-label={t(lang, 'sesions.editor.minutosDoBloque', { n: bi + 1 })}
                  style={{ ...S.input, width: 72, minHeight: 36, textAlign: 'center' }} />
                <span style={{ ...TYPE.caption, color: T.text4 }}>{t(lang, 'sesions.editor.min')}</span>
              </div>
            )}

            {b.itens.map((i, ii) => (
              <div key={i.id} style={{
                display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap',
                padding: '0.3rem 0', borderTopStyle: ii ? 'solid' : 'none',
                borderTopWidth: 1, borderTopColor: T.border,
              }}>
                <span style={{ ...TYPE.numeric, fontSize: '0.68rem', color: T.text4, minWidth: 16 }}>{ii + 1}</span>
                <span style={{
                  flex: '1 1 120px', color: T.text2, fontSize: '0.8rem',
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>{i.nome}</span>
                <input value={i.minutos} inputMode="numeric"
                  onChange={(e) => editar((a) => editarItem(a, b.id, i.id, { minutos: Number(e.target.value) || 0 }))}
                  aria-label={t(lang, 'sesions.editor.minutosDe', { nome: i.nome })}
                  style={{ ...S.input, width: 64, minHeight: 38, textAlign: 'center', fontSize: '16px' }} />
                {i.dinamicaId && (
                  <Mini T={T} label={t(lang, 'sesions.editor.verDinamica', { nome: i.nome })}
                    cor={ficha === i.id ? T.accent : null}
                    onClick={() => setFicha(ficha === i.id ? null : i.id)}>ⓘ</Mini>
                )}
                <Mini T={T} label={t(lang, 'sesions.editor.subir')} onClick={() => editar((a) => moverItem(a, b.id, i.id, -1))}>▲</Mini>
                <Mini T={T} label={t(lang, 'sesions.editor.baixar')} onClick={() => editar((a) => moverItem(a, b.id, i.id, 1))}>▼</Mini>
                <Mini T={T} label={t(lang, 'sesions.editor.quitar', { nome: i.nome })} cor={T.danger}
                  onClick={() => editar((a) => quitarItem(a, b.id, i.id))}>✕</Mini>
                {/* A ficha da dinámica dentro da sesión: reporte do 18/08,
                    «ver a descrición dos xogos que escollín». Sáese da
                    Guía, non se copia: se a dinámica se mellora, vese. */}
                {ficha === i.id && (() => {
                  const d = dinamicas.find((x) => String(x.id) === String(i.dinamicaId));
                  if (!d) return <p style={{ ...TYPE.caption, color: T.text4, width: '100%', margin: '0.3rem 0 0' }}>{t(lang, 'sesions.editor.dinamicaNonAtopada')}</p>;
                  return (
                    <div style={{ width: '100%', background: T.bg3, borderRadius: 8, padding: '0.5rem 0.65rem', marginTop: '0.25rem' }}>
                      {d.descripcion && <p style={{ ...TYPE.bodySm, color: T.text2, margin: '0 0 0.35rem' }}>{d.descripcion}</p>}
                      {Array.isArray(d.pasos) && d.pasos.length > 0 && (
                        <ol style={{ margin: '0 0 0.35rem', paddingLeft: '1.1rem', color: T.text2, fontSize: '0.8rem', lineHeight: 1.45 }}>
                          {d.pasos.map((p, k) => <li key={k}>{p}</li>)}
                        </ol>
                      )}
                      {d.objetivo && <p style={{ ...TYPE.caption, color: T.text3, margin: 0 }}>🎯 {d.objetivo}</p>}
                    </div>
                  );
                })()}
              </div>
            ))}

            <button onClick={() => { setEscollendo(escollendo === b.id ? null : b.id); setBusca(''); }}
              style={{ ...S.btn(T.bg3, T.text2), marginTop: '0.45rem', fontSize: '0.76rem', minHeight: 36 }}>
              {t(lang, escollendo === b.id ? 'comun.pechar' : 'sesions.editor.engadirDinamica')}
            </button>

            {escollendo === b.id && (
              <div style={{ marginTop: '0.5rem', paddingTop: '0.5rem',
                borderTopStyle: 'solid', borderTopWidth: 1, borderTopColor: T.border }}>
                <input value={busca} onChange={(e) => setBusca(e.target.value)}
                  placeholder={b.tipoId ? t(lang, 'sesions.editor.buscarEn', { tipo: tipoNome }) : t(lang, 'sesions.editor.buscarEnTodas')}
                  aria-label={t(lang, 'sesions.editor.buscarDinamica')}
                  style={{ ...S.input, width: '100%', marginBottom: '0.4rem' }} />
                {!candidatas.length && (
                  <p style={{ ...TYPE.caption, color: T.text4, margin: 0 }}>
                    {t(lang, dinamicas.length ? 'sesions.editor.ningunhaCoincide' : 'sesions.editor.guiaNonCargou')}
                  </p>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', maxHeight: 190, overflowY: 'auto' }}>
                  {candidatas.map((d) => (
                    <button key={d.id}
                      onClick={() => { editar((a) => engadirItem(a, b.id, crearItem(d))); }}
                      style={{ ...S.btn(T.bg3, T.text2), minHeight: 34, fontSize: '0.74rem' }}>
                      + {d.nombre} <span style={{ color: T.text4 }}>{d.duracion}′</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}

      <button onClick={() => editar((a) => engadirBloque(a, crearBloque({ tipoId: tipos[0]?.id || null })))}
        style={{ ...S.btn(T.bg3, T.text), width: '100%' }}>
        {t(lang, 'sesions.engadirBloque')}
      </button>
      </div>

      {(v.esTabletH || v.esEscritorio) && actual.bloques.length > 1 && (
        <aside style={{
          ...S.panel, width: 210, flexShrink: 0, position: 'sticky', top: 12,
          padding: '0.6rem 0.7rem', maxHeight: '70vh', overflowY: 'auto',
        }}
        >
          <p style={{ ...TYPE.caption, color: T.text4, margin: '0 0 0.5rem' }}>
            {t(lang, 'sesions.editor.bloquesEDuracion', { bloques: r.bloques, duracion: duracionLexible(r.minutos) })}
          </p>
          {actual.bloques.map((b, bi) => (
            <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.3rem' }}>
              <span style={{
                width: 4, alignSelf: 'stretch', minHeight: 16, borderRadius: 2,
                background: colorTipo(T, b.tipoId) || T.accent, flexShrink: 0,
              }}
              />
              <span style={{
                color: T.text2, fontSize: '0.76rem', flex: 1, minWidth: 0,
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}
              >
                {b.nome || (tipos.find((tp) => tp.id === b.tipoId) || {}).nome || t(lang, 'sesions.editor.bloqueN', { n: bi + 1 })}
              </span>
              {/* ⚠️ Un bloque sen minutos dise cun guión, non cun 0: «0
                  min» lese como «dura cero», e o que pasa é que aínda
                  non se decidiu. */}
              <span style={{ ...TYPE.numeric, fontSize: '0.7rem', color: T.text4, flexShrink: 0 }}>
                {minutosBloque(b) > 0 ? `${minutosBloque(b)}′` : '—'}
              </span>
            </div>
          ))}
        </aside>
      )}
      </div>
    </div>
  );
}

function Mini({ T, children, onClick, label, cor }) {
  return (
    <button onClick={onClick} aria-label={label} title={label}
      style={{
        width: 28, height: 28, padding: 0, borderRadius: 7, background: T.bg4,
        borderStyle: 'solid', borderWidth: 1, borderColor: T.border,
        color: cor || T.text3, fontSize: '0.66rem', cursor: 'pointer', flexShrink: 0,
      }}>{children}</button>
  );
}
