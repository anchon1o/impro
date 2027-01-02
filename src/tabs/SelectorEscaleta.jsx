// ═══════════════════════════════════════════════════════════════════
// SELECTOR DE ESCALETA
// ═══════════════════════════════════════════════════════════════════
// Compartido por En directo e Son. Os dous IMPORTAN a escaleta; ningún
// dos dous a edita.
//
// ⚠️ O que se importa é unha INSTANTÁNEA para esta función. Marcar
// feito ou avanzar non reescribe a escaleta gardada en Sesións. Iso é o
// que evita ter dúas versións da mesma escaleta discrepando, que é o
// erro que xa cometemos con Reto e Guía (B16).
// ═══════════════════════════════════════════════════════════════════

import { useState, useEffect } from 'react';
import { cargarTiposDinamica } from '../db.js';
import { Ic } from '../iconosCat.jsx';
import { useTheme, mkS, useAuth, useLang, t, TYPE } from '../core.jsx';
import { cargarEscaletas, resumo, paraDirecto, TIPOS_ESCALETA, AVISOS, conNomes } from '../escaleta.js';

export function SelectorEscaleta({ onEscoller, onPechar, compacto }) {
  const { T } = useTheme();
  const S = mkS(T);
  const { lang } = useLang() || {};
  const { perfil } = useAuth();
  const [lista, setLista] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [motivo, setMotivo] = useState(null);
  const [tipos, setTipos] = useState([]);
  useEffect(() => { let vivo = true; cargarTiposDinamica().then((r) => { if (vivo) setTipos(Array.isArray(r) ? r : (r?.tipos || [])); }).catch(() => {}); return () => { vivo = false; }; }, []);

  useEffect(() => {
    let vivo = true;
    cargarEscaletas(perfil ? perfil.id : null).then((r) => {
      if (!vivo) return;
      setLista(r.escaletas); setMotivo(r.motivo); setCargando(false);
    });
    return () => { vivo = false; };
  }, [perfil]);

  return (
    <div style={{
      background: T.bg2, borderStyle: 'solid', borderWidth: 1.5, borderColor: T.border,
      borderRadius: 12, padding: '0.7rem',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
        <span style={{ ...TYPE.label, color: T.text3 }}>{t(lang, "sesions.selector.titulo")}</span>
        <div style={{ flex: 1 }} />
        {onPechar && (
          <button onClick={onPechar} aria-label={t(lang, "comun.pechar")}
            style={{ ...S.btn(T.bg3, T.text3), minHeight: 30, padding: '0.2rem 0.55rem', fontSize: '0.72rem' }}><Ic n="x" size={15} /></button>
        )}
      </div>

      {cargando && <p style={{ ...TYPE.caption, color: T.text4, margin: 0 }}>{t(lang, "comun.cargando")}</p>}

      {!cargando && motivo === 'sen-conexion' && (
        <p style={{ ...TYPE.caption, color: T.warn, margin: '0 0 0.4rem' }}>
          {t(lang, "sesions.selector.senConexion")}
        </p>
      )}

      {!cargando && !lista.length && (
        <p style={{ ...TYPE.caption, color: T.text4, margin: 0 }}>
          {t(lang, "sesions.selector.senEscaletas")}
        </p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', maxHeight: compacto ? 300 : 260, overflowY: 'auto' }}>
        {lista.map((e) => {
          const r = resumo(e);
          return (
            <button key={e.id} onClick={() => onEscoller(e, paraDirecto(conNomes(e, tipos)))}
              aria-label={t(lang, 'sesions.selector.importar', { nome: e.nome })}
              style={{
                background: T.bg3, borderStyle: 'solid', borderWidth: 1, borderColor: T.border,
                borderRadius: 10, padding: '0.6rem 0.75rem', minHeight: 48, cursor: 'pointer',
                textAlign: 'left', fontFamily: 'inherit', width: '100%',
              }}>
              <div style={{ color: T.text, fontWeight: 650, fontSize: '0.84rem' }}>{e.nome}</div>
              <div style={{ ...TYPE.caption, color: T.text4 }}>
                {t(lang, (TIPOS_ESCALETA.find((tp) => tp.id === e.tipo) || {}).nome)}
                {' · '}{t(lang, 'sesions.editor.minDinamicas', { min: r.minutos, n: r.itens })}
                {e.notas ? ` · ${e.notas}` : ''}
              </div>
            </button>
          );
        })}
      </div>

      {!cargando && lista.length > 0 && (
        <p style={{ ...TYPE.caption, color: T.text4, margin: '0.5rem 0 0' }}>
          {t(lang, "sesions.selector.copiaAviso")}
        </p>
      )}
    </div>
  );
}

// Converte a escaleta aplanada en actuacións do rundown de En directo.
// ⚠️ Só os ITENS, non os bloques: os bloques son a estrutura e non se
// «fan», fanse as dinámicas de dentro. Un bloque sen dinámicas si entra,
// porque un descanso si é algo que pasa na función.
// ⚠️ Vai con TODO o que o paso leva (notas, elenco, son, luz…): é o que
// ven os demais dispositivos en directo.
export function aRundown(plano) {
  const conItens = new Set((plano || []).map((y) => y.bloqueId).filter(Boolean));
  const fóra = [];
  for (const x of plano || []) {
    if (x.tipo === 'bloque' && conItens.has(x.id)) continue;
    const a = { id: x.id, nombre: x.nome, activa: false, hecho: false, minutos: x.minutos };
    ['notas', 'bloqueNome', 'dinamicaId', 'tipoId', 'luzSt', 'sonId', 'sonNome', ...AVISOS].forEach((k) => { if (x[k]) a[k] = x[k]; });
    fóra.push(a);
  }
  return fóra;
}
