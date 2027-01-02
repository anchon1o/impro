// ═══════════════════════════════════════════════════════════════════
// GRUPOS
// ═══════════════════════════════════════════════════════════════════
// Un grupo é un EQUIPO: persoas con conta que comparten o que se
// asigna ao grupo (escaletas, planos, seleccións de son). Ver si;
// editar, só quen o creou.
//
//   · público  → entra quen queira desde «Buscar grupos»
//   · privado  → fai falta o contrasinal que pon quen o creou
//   · límites  → crear ata 10, estar en ata 100 (na base de datos)
//
// ⚠️ Antes un grupo era unha etiqueta privada cunha lista de nomes
// escritos a man, e o id era texto de 8 letras mentres as escaletas
// gardaban o grupo como uuid: asignar unha escaleta a un grupo fallaba
// sempre. Agora os ids son uuid. A lista de nomes mantense como
// «persoas sen conta» (alumnado, por exemplo), que segue sendo útil.
// ═══════════════════════════════════════════════════════════════════

import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { useTheme, mkS, useLang, useAuth, t, TYPE, ls } from '../core.jsx';
import {
  getGrupos, saveGrupo, deleteGrupo, novoIdGrupo, buscarGrupos, unirseGrupo,
  sairGrupo, expulsarDoGrupo, poñerContrasinalGrupo, membrosGrupo,
  companiasDosGrupos, poñerCompania,
} from '../db.js';
import { cargarEscaletas, minutosTotais } from '../escaleta.js';
import { cargarUniverso } from '../universo.js';
import { listarEventos, formatarData, hoxeISO } from '../eventos.js';
import { eventosDe } from '../rede.js';
import { Ic } from '../iconosCat.jsx';
import { datosDeEvento } from '../cartel.js';

const CrearCartel = lazy(() => import('./CrearCartel.jsx'));

const esUuid = (x) => typeof x === 'string'
  && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);

export function TabGrupos({ grupoActivo, setGrupoActivo = () => {} }) {
  const { T } = useTheme();
  const S = mkS(T);
  const { lang } = useLang() || {};
  const { perfil } = useAuth() || {};
  const userId = perfil ? perfil.id : null;
  const CORES = [T.accent, T.info, T.ok, T.warn, T.danger, T.alt];

  const [grupos, setGrupos] = useState([]);
  const [companias, setCompanias] = useState({});
  const [universo, setUniverso] = useState([]);
  useEffect(() => { cargarUniverso().then((r) => setUniverso(r?.entradas || [])).catch(() => {}); }, []);
  const [vista, setVista] = useState('lista');
  const [aberto, setAberto] = useState(null);
  const [msg, setMsg] = useState(null);

  const recargar = useCallback(async () => {
    const g = await getGrupos();
    const l = Array.isArray(g) ? g : [];
    setGrupos(l);
    companiasDosGrupos(l.map((x) => x.id)).then(setCompanias);
    return g;
  }, []);
  useEffect(() => { recargar(); }, [recargar]);

  // Un grupo activo co id vello (texto de 8 letras) xa non existe.
  useEffect(() => {
    if (grupoActivo && !esUuid(grupoActivo.id)) setGrupoActivo(null);
  }, [grupoActivo, setGrupoActivo]);

  const activar = (g) => setGrupoActivo(g?.id === grupoActivo?.id ? null : g);

  const volver = () => { setVista('lista'); setAberto(null); setMsg(null); };

  if (vista === 'novo') {
    return <NovoGrupo T={T} S={S} lang={lang} cores={CORES} n={grupos.length}
      onVolver={volver}
      onCreado={async (g) => { await recargar(); setAberto(g.id); setVista('detalle'); }} />;
  }
  if (vista === 'buscar') {
    return <BuscarGrupos T={T} S={S} lang={lang} onVolver={volver}
      onDentro={async (id) => { await recargar(); setAberto(id); setVista('detalle'); }} />;
  }
  if (vista === 'detalle') {
    const g = grupos.find((x) => x.id === aberto);
    if (g) {
      return <DetalleGrupo T={T} S={S} lang={lang} g={g} userId={userId}
        activo={g.id === grupoActivo?.id} onActivar={() => activar(g)}
        onVolver={volver} onCambio={recargar} universo={universo} compania={universo.find((u) => u.id === companias[g.id]) || null}
        onFora={async () => {
          if (grupoActivo?.id === g.id) setGrupoActivo(null);
          await recargar(); volver();
        }} />;
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
        <button onClick={() => setVista('novo')} style={S.btn(T.accent)}>{t(lang, 'grupos.engadirGrupo')}</button>
        <button onClick={() => setVista('buscar')} style={S.btn(T.bg3, T.text)}>{t(lang, 'grupos.buscar')}</button>
      </div>
      <p style={{ ...TYPE.caption, color: T.text4, margin: '0 0 0.9rem' }}>{t(lang, 'grupos.queE')}</p>
      {msg && <p style={{ ...TYPE.caption, color: T.warn }}>{msg}</p>}

      {grupos.length === 0 && (
        <div style={{ ...S.panel, textAlign: 'center', padding: '2rem 1rem' }}>
          <p style={{ color: T.text3, margin: '0 0 0.8rem' }}>{t(lang, 'grupos.primeiro')}</p>
          <div style={{ display: 'flex', gap: '0.45rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => setVista('novo')} style={S.btn(T.accent)}>{t(lang, 'grupos.crear')}</button>
            <button onClick={() => setVista('buscar')} style={S.btn(T.bg3, T.text)}>{t(lang, 'grupos.buscar')}</button>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(230px,100%),1fr))', gap: '0.6rem' }}>
        {grupos.map((g) => {
          const activo = g.id === grupoActivo?.id;
          const cor = g.color || T.accent;
          return (
            <div key={g.id} style={{
              ...S.panel, borderStyle: 'solid', borderWidth: '1.5px 1.5px 1.5px 4px',
              borderTopColor: activo ? cor : T.border, borderRightColor: activo ? cor : T.border,
              borderBottomColor: activo ? cor : T.border, borderLeftColor: cor,
              padding: '0.7rem 0.8rem',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.4rem', alignItems: 'baseline' }}>
                <span style={{ fontWeight: 800, color: cor, fontSize: '1rem' }}>{g.nombre}</span>
                {activo && <span style={S.tag(T.ok)}>{t(lang, 'grupos.activo')}</span>}
              </div>
              {(() => { const c = universo.find((u) => u.id === companias[g.id]); return c ? <div style={{ color: T.text2, fontSize: '0.84rem', marginTop: '0.2rem' }}>{c.nome}{c.cidade ? ` · ${c.cidade}` : ''}</div> : null; })()}
              <Etiquetas T={T} S={S} lang={lang} g={g} />
              <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.55rem' }}>
                <button onClick={() => { setAberto(g.id); setVista('detalle'); }}
                  style={{ ...S.btn(T.bg3, T.text2), flex: 1 }}>{t(lang, 'grupos.ver')}</button>
                <button onClick={() => activar(g)}
                  style={{ ...S.btn(activo ? T.ok : T.bg3, activo ? '#000' : T.text2), flex: 1 }}>
                  {activo ? '✓' : t(lang, 'grupos.activar')}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Etiquetas({ T, S, lang, g }) {
  return (
    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
      <span style={S.tag(g.publico ? T.ok : T.warn)}>
        {g.publico ? t(lang, 'grupos.publico') : t(lang, 'grupos.privado')}
      </span>
      {typeof g.n_membros === 'number' && (
        <span style={S.tag(T.info)}>{t(lang, 'grupos.nMembros', { n: g.n_membros })}</span>
      )}
      {g.rol === 'dono' && <span style={S.tag(T.accent)}>{t(lang, 'grupos.dono')}</span>}
    </div>
  );
}

// ── Crear ────────────────────────────────────────────────────────
function NovoGrupo({ T, S, lang, cores, n, onVolver, onCreado }) {
  const [nome, setNome] = useState('');
  const [descricion, setDescricion] = useState('');
  const [publico, setPublico] = useState(false);
  const [contrasinal, setContrasinal] = useState('');
  const [erro, setErro] = useState(null);
  const [gardando, setGardando] = useState(false);

  const crear = async () => {
    if (!nome.trim()) { setErro(t(lang, 'grupos.erro.senNome')); return; }
    if (!publico && contrasinal.trim().length < 4) { setErro(t(lang, 'grupos.erro.contrasinalCurto')); return; }
    setGardando(true);
    const g = { id: novoIdGrupo(), nombre: nome.trim(), descricion: descricion.trim(), publico, miembros: [], color: cores[n % cores.length] };
    const r = await saveGrupo(g);
    if (!r.ok) { setGardando(false); setErro(t(lang, `grupos.erro.${r.erro}`)); return; }
    if (!publico) await poñerContrasinalGrupo(g.id, contrasinal.trim());
    setGardando(false);
    onCreado(g);
  };

  return (
    <div>
      <button onClick={onVolver} style={{ ...S.btn(T.bg3, T.text2), marginBottom: '0.8rem' }}>{t(lang, 'grupos.volver')}</button>
      <div style={S.panel}>
        <p style={S.ptitle(T.accent)}>{t(lang, 'grupos.novoGrupo')}</p>
        <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder={t(lang, 'grupos.nome')}
          aria-label={t(lang, 'grupos.nome')} style={{ ...S.input, marginBottom: '0.5rem' }} />
        <input value={descricion} onChange={(e) => setDescricion(e.target.value)} placeholder={t(lang, 'grupos.descricion')}
          aria-label={t(lang, 'grupos.descricion')} style={{ ...S.input, marginBottom: '0.6rem' }} />
        <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.5rem' }}>
          {[[false, t(lang, 'grupos.privado')], [true, t(lang, 'grupos.publico')]].map(([v, et]) => (
            <button key={String(v)} onClick={() => setPublico(v)} aria-pressed={publico === v}
              style={{ ...S.btn(publico === v ? T.accent : T.bg3, publico === v ? '#fff' : T.text2), flex: 1 }}>{et}</button>
          ))}
        </div>
        <p style={{ ...TYPE.caption, color: T.text4, margin: '0 0 0.5rem' }}>
          {t(lang, publico ? 'grupos.axudaPublico' : 'grupos.axudaPrivado')}
        </p>
        {!publico && (
          <input value={contrasinal} onChange={(e) => setContrasinal(e.target.value)}
            placeholder={t(lang, 'grupos.contrasinal')} aria-label={t(lang, 'grupos.contrasinal')}
            autoComplete="new-password" style={{ ...S.input, marginBottom: '0.6rem' }} />
        )}
        {erro && <p style={{ ...TYPE.caption, color: T.danger, margin: '0 0 0.5rem' }}>{erro}</p>}
        <button onClick={crear} disabled={gardando} style={{ ...S.btn(T.accent), width: '100%' }}>
          {t(lang, 'grupos.crear')}
        </button>
      </div>
    </div>
  );
}

// ── Buscar e entrar ──────────────────────────────────────────────
function BuscarGrupos({ T, S, lang, onVolver, onDentro }) {
  const [texto, setTexto] = useState('');
  const [lista, setLista] = useState([]);
  const [erro, setErro] = useState(null);
  const [pedindo, setPedindo] = useState(null);   // id do grupo que pide contrasinal
  const [contrasinal, setContrasinal] = useState('');

  useEffect(() => {
    let vivo = true;
    const tmp = setTimeout(async () => {
      const r = await buscarGrupos(texto.trim());
      if (!vivo) return;
      setLista(r.grupos);
      setErro(r.erro ? t(lang, 'grupos.erro.xenerico') : null);
    }, 250);
    return () => { vivo = false; clearTimeout(tmp); };
  }, [texto, lang]);

  const entrar = async (g) => {
    if (!g.publico && pedindo !== g.id) { setPedindo(g.id); setContrasinal(''); setErro(null); return; }
    const r = await unirseGrupo(g.id, g.publico ? null : contrasinal);
    if (r.ok || r.erro === 'xa') { onDentro(g.id); return; }
    setErro(t(lang, `grupos.erro.${r.erro}`));
  };

  return (
    <div>
      <button onClick={onVolver} style={{ ...S.btn(T.bg3, T.text2), marginBottom: '0.8rem' }}>{t(lang, 'grupos.volver')}</button>
      <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={t(lang, 'grupos.buscarPlaceholder')}
        aria-label={t(lang, 'grupos.buscar')} style={{ ...S.input, marginBottom: '0.6rem' }} />
      {erro && <p style={{ ...TYPE.caption, color: T.danger, margin: '0 0 0.5rem' }}>{erro}</p>}
      {!lista.length && !erro && (
        <p style={{ ...TYPE.caption, color: T.text4 }}>{t(lang, 'grupos.ningunAtopado')}</p>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
        {lista.map((g) => (
          <div key={g.id} style={{ ...S.panel, padding: '0.6rem 0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 800, color: g.color || T.accent, flex: '1 1 140px' }}>{g.nombre}</span>
              {g.son_membro
                ? <button onClick={() => onDentro(g.id)} style={S.btn(T.bg3, T.ok)}>✓ {t(lang, 'grupos.xaEstas')}</button>
                : <button onClick={() => entrar(g)} style={S.btn(T.accent)}>{t(lang, 'grupos.entrar')}</button>}
            </div>
            <Etiquetas T={T} S={S} lang={lang} g={g} />
            {g.descricion && <p style={{ ...TYPE.caption, color: T.text3, margin: '0.35rem 0 0' }}>{g.descricion}</p>}
            {pedindo === g.id && !g.publico && (
              <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.5rem' }}>
                <input value={contrasinal} onChange={(e) => setContrasinal(e.target.value)} type="password"
                  onKeyDown={(e) => e.key === 'Enter' && entrar(g)}
                  placeholder={t(lang, 'grupos.contrasinal')} aria-label={t(lang, 'grupos.contrasinal')}
                  autoComplete="off" style={{ ...S.input, flex: 1 }} />
                <button onClick={() => entrar(g)} style={S.btn(T.accent)}>{t(lang, 'grupos.entrar')}</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Detalle ──────────────────────────────────────────────────────
function DetalleGrupo({ T, S, lang, g, userId, activo, onActivar, onVolver, onCambio, onFora, universo, compania }) {
  const [membros, setMembros] = useState([]);
  const [escaletas, setEscaletas] = useState([]);
  const [novoNome, setNovoNome] = useState('');
  const [contrasinal, setContrasinal] = useState('');
  const [aviso, setAviso] = useState(null);
  const [eventos, setEventos] = useState([]);
  useEffect(() => { let vivo = true; listarEventos().then((r) => { if (vivo) setEventos(Array.isArray(r) ? r : []); }).catch(() => {}); return () => { vivo = false; }; }, []);
  const proximas = compania ? eventosDe(compania, eventos, hoxeISO()) : [];
  const ir = (tab) => window.dispatchEvent(new CustomEvent('impro:ir', { detail: { tab } }));
  const dono = g.rol === 'dono' || g.user_id === userId;
  const cor = g.color || T.accent;

  useEffect(() => {
    let vivo = true;
    membrosGrupo(g.id).then((m) => { if (vivo) setMembros(m); });
    cargarEscaletas(userId).then((r) => {
      if (vivo) setEscaletas((r.escaletas || []).filter((e) => e.grupoId === g.id));
    });
    return () => { vivo = false; };
  }, [g.id, userId]);

  const gardar = async (cambio) => {
    const r = await saveGrupo({ ...g, ...cambio });
    setAviso(r.ok ? t(lang, 'grupos.gardado') : t(lang, `grupos.erro.${r.erro}`));
    onCambio();
  };

  const cambiarContrasinal = async () => {
    if (contrasinal.trim().length < 4) { setAviso(t(lang, 'grupos.erro.contrasinalCurto')); return; }
    const ok = await poñerContrasinalGrupo(g.id, contrasinal.trim());
    setContrasinal('');
    setAviso(t(lang, ok ? 'grupos.contrasinalCambiado' : 'grupos.erro.xenerico'));
    onCambio();
  };

  const [cartel, setCartel] = useState(null);
  const nomesSenConta = Array.isArray(g.miembros) ? g.miembros : [];

  return (
    <div>
      <button onClick={onVolver} style={{ ...S.btn(T.bg3, T.text2), marginBottom: '0.8rem' }}>{t(lang, 'grupos.volver')}</button>

      <div style={{ ...S.panel, borderLeftStyle: 'solid', borderLeftWidth: 4, borderLeftColor: cor, marginBottom: '0.6rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <h2 style={{ color: cor, fontWeight: 900, fontSize: '1.25rem', margin: 0 }}>{g.nombre}</h2>
          <button onClick={onActivar} style={S.btn(activo ? T.ok : T.bg3, activo ? '#000' : T.text2)}>
            {activo ? `✓ ${t(lang, 'grupos.activoBtn')}` : t(lang, 'grupos.activar')}
          </button>
        </div>
        <Etiquetas T={T} S={S} lang={lang} g={g} />
        {g.descricion && <p style={{ ...TYPE.bodySm, color: T.text3, margin: '0.5rem 0 0' }}>{g.descricion}</p>}
        <p style={{ ...TYPE.caption, color: T.text4, margin: '0.5rem 0 0' }}>{t(lang, 'grupos.queSeComparte')}</p>
        <button onClick={() => setCartel(datosDeEvento(proximas[0], { compania: compania || { nome: g.nombre } }, lang))}
          style={{ ...S.btn(T.bg3, T.text), minHeight: 42, marginTop: '0.6rem' }}><Ic n="lapis" size={16} /> {t(lang, 'cartel.titulo')}</button>
        {cartel && <Suspense fallback={null}><CrearCartel inicial={cartel} onPechar={() => setCartel(null)} /></Suspense>}
      </div>

      {/* A compañía: a ficha do Universo e as súas datas */}
      {(compania || dono) && (
        <div style={{ ...S.panel, marginBottom: '0.6rem' }}>
          <p style={S.ptitle(cor)}>{t(lang, 'grupos.compania')}</p>
          {compania ? (<>
            <div style={{ color: T.text, fontWeight: 750, fontSize: '1.05rem' }}>{compania.nome}</div>
            {compania.cidade && <div style={{ color: T.text3, fontSize: '0.86rem' }}>{compania.cidade}</div>}
            <div style={{ margin: '0.6rem 0' }}>
              {proximas.length ? proximas.slice(0, 5).map((e) => (
                <div key={e.id} style={{ color: T.text2, fontSize: '0.9rem', padding: '0.15rem 0' }}><strong style={{ color: cor }}>{formatarData(e.dataInicio, e.dataFin, lang)}</strong> · {e.titulo}{e.cidade ? ` · ${e.cidade}` : ''}</div>
              )) : <div style={{ color: T.text3, fontSize: '0.86rem' }}>{t(lang, 'grupos.senDatas')}</div>}
            </div>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <button onClick={() => { ls.set('impro_novo_evento', { organizaId: compania.id, cidade: compania.cidade || '' }); ir('axenda'); }} style={{ ...S.btn(T.bg3, T.text), minHeight: 42 }}><Ic n="calendario" /> {t(lang, 'grupos.engadirData')}</button>
              <button onClick={() => { ls.set('impro_abrir_ficha', compania.id); ir('universo'); }} style={{ ...S.btn(T.bg3, T.text2), minHeight: 42 }}>{t(lang, 'grupos.verFicha')}</button>
            </div>
          </>) : <p style={{ color: T.text3, fontSize: '0.86rem', margin: '0 0 0.5rem', lineHeight: 1.45 }}>{t(lang, 'grupos.companiaAxuda')}</p>}
          {dono && (
            <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.6rem', flexWrap: 'wrap' }}>
              <select value={compania?.id || ''} aria-label={t(lang, 'grupos.compania')} style={{ ...S.input, flex: '1 1 190px', width: 'auto' }}
                onChange={async (e) => { const ok = await poñerCompania(g.id, e.target.value); setAviso(t(lang, ok ? 'grupos.gardado' : 'grupos.erro.xenerico')); onCambio(); }}>
                <option value="">{t(lang, 'grupos.companiaNinguna')}</option>
                {[...universo].filter((u) => !['persoa', 'espazo', 'espectáculo'].includes(u.tipo)).sort((a, b) => a.nome.localeCompare(b.nome)).map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
              </select>
              {!compania && <button onClick={() => ir('universo')} style={{ ...S.btn(T.bg3, T.text2), minHeight: 42 }}>{t(lang, 'grupos.companiaFalta')}</button>}
            </div>
          )}
        </div>
      )}

      {/* Escaletas do grupo: o que xa está compartido */}
      <div style={{ ...S.panel, marginBottom: '0.6rem' }}>
        <p style={S.ptitle(cor)}>{t(lang, 'grupos.escaletasDoGrupo', { n: escaletas.length })}</p>
        {!escaletas.length && <p style={{ ...TYPE.caption, color: T.text4, margin: 0 }}>{t(lang, 'grupos.senEscaletas')}</p>}
        {escaletas.slice(0, 8).map((e) => (
          <button key={e.id} onClick={() => { ls.set('impro_abrir_escaleta', e.id); ir('sesiones'); }}
            style={{ ...S.btn(T.bg3, T.text), width: '100%', textAlign: 'left', minHeight: 46, marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.5rem', whiteSpace: 'normal' }}>
            <span style={{ flex: 1, minWidth: 0 }}>{e.nome}{e.allea ? <span style={{ color: T.text3, fontWeight: 500 }}> · {t(lang, 'grupos.deOutraPersoa')}</span> : null}</span>
            <span style={{ color: T.text3, fontWeight: 500, fontSize: '0.82rem' }}>{minutosTotais(e)} min</span><Ic n="dereita" size={16} />
          </button>
        ))}
        <button onClick={() => { ls.set('impro_nova_escaleta', g.id); ir('sesiones'); }} style={{ ...S.btn(T.bg3, T.text2), width: '100%', minHeight: 44, marginTop: '0.45rem' }}><Ic n="mais" size={16} /> {t(lang, 'grupos.novaEscaleta')}</button>
      </div>

      {/* Membros con conta */}
      <div style={{ ...S.panel, marginBottom: '0.6rem' }}>
        <p style={S.ptitle(cor)}>{t(lang, 'grupos.membrosConConta', { n: membros.length })}</p>
        {membros.map((m) => (
          <div key={m.user_id} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.2rem 0' }}>
            <span style={{ flex: 1, color: T.text2, fontSize: '0.86rem' }}>
              {m.nome || '—'}{m.user_id === userId ? ` (${t(lang, 'grupos.ti')})` : ''}
            </span>
            {m.rol === 'dono' && <span style={S.tag(T.accent)}>{t(lang, 'grupos.dono')}</span>}
            {dono && m.rol !== 'dono' && (
              <button onClick={async () => { await expulsarDoGrupo(g.id, m.user_id); setMembros(await membrosGrupo(g.id)); onCambio(); }}
                aria-label={t(lang, 'grupos.expulsar')} title={t(lang, 'grupos.expulsar')}
                style={{ ...S.btn(T.bg4, T.danger), padding: '0.2rem 0.5rem', minHeight: 30 }}>✕</button>
            )}
          </div>
        ))}
      </div>

      {/* Persoas sen conta (alumnado, por exemplo): só nomes */}
      <div style={{ ...S.panel, marginBottom: '0.6rem' }}>
        <p style={S.ptitle(T.text3)}>{t(lang, 'grupos.senContaTitulo')}</p>
        {dono && (
          <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.5rem' }}>
            <input value={novoNome} onChange={(e) => setNovoNome(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && novoNome.trim()) { gardar({ miembros: [...nomesSenConta, novoNome.trim()] }); setNovoNome(''); } }}
              placeholder={t(lang, 'grupos.membro')} aria-label={t(lang, 'grupos.membro')} style={S.input} />
            <button onClick={() => { if (novoNome.trim()) { gardar({ miembros: [...nomesSenConta, novoNome.trim()] }); setNovoNome(''); } }}
              style={{ ...S.btn(cor, '#000'), flexShrink: 0 }}>+</button>
          </div>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
          {!nomesSenConta.length && <span style={{ ...TYPE.caption, color: T.text4 }}>{t(lang, 'grupos.senMembros')}</span>}
          {nomesSenConta.map((nome, i) => (
            <span key={i} style={{ ...S.tag(T.text3), display: 'inline-flex', gap: '0.3rem', alignItems: 'center' }}>
              {nome}
              {dono && (
                <button onClick={() => gardar({ miembros: nomesSenConta.filter((_, j) => j !== i) })}
                  aria-label={t(lang, 'grupos.quitar')}
                  style={{ background: 'none', borderStyle: 'none', color: T.text4, cursor: 'pointer', padding: 0 }}>×</button>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Axustes, só para quen o creou */}
      {dono && (
        <div style={{ ...S.panel, marginBottom: '0.6rem' }}>
          <p style={S.ptitle(T.text3)}>{t(lang, 'grupos.axustes')}</p>
          <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.5rem' }}>
            {[[false, t(lang, 'grupos.privado')], [true, t(lang, 'grupos.publico')]].map(([v, et]) => (
              <button key={String(v)} onClick={() => gardar({ publico: v })} aria-pressed={!!g.publico === v}
                style={{ ...S.btn(!!g.publico === v ? T.accent : T.bg3, !!g.publico === v ? '#fff' : T.text2), flex: 1 }}>{et}</button>
            ))}
          </div>
          {!g.publico && (
            <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.5rem' }}>
              <input value={contrasinal} onChange={(e) => setContrasinal(e.target.value)} autoComplete="new-password"
                placeholder={t(lang, g.ten_contrasinal ? 'grupos.novoContrasinal' : 'grupos.contrasinal')}
                aria-label={t(lang, 'grupos.contrasinal')} style={{ ...S.input, flex: 1 }} />
              <button onClick={cambiarContrasinal} style={S.btn(T.bg3, T.text)}>{t(lang, 'grupos.gardar')}</button>
            </div>
          )}
          <button onClick={async () => {
            if (!window.confirm(t(lang, 'grupos.confirmarBorrar', { nome: g.nombre }))) return;
            await deleteGrupo(g.id); onFora();
          }} style={{ ...S.btn(T.bg4, T.danger), width: '100%' }}>{t(lang, 'grupos.borrar')}</button>
        </div>
      )}

      {!dono && (
        <button onClick={async () => {
          if (!window.confirm(t(lang, 'grupos.confirmarSair', { nome: g.nombre }))) return;
          await sairGrupo(g.id); onFora();
        }} style={{ ...S.btn(T.bg4, T.danger), width: '100%' }}>{t(lang, 'grupos.sair')}</button>
      )}

      {aviso && <p style={{ ...TYPE.caption, color: T.info, marginTop: '0.5rem' }}>{aviso}</p>}
    </div>
  );
}
