// ═══════════════════════════════════════════════════════════════════
// PANTALLA DO DIRECTO · `?directo=CODIGO` e `?mando=CODIGO-SEGREDO`
// ═══════════════════════════════════════════════════════════════════
// O que se abre no móbil do elenco, na mesa de son ou nunha tableta ao
// pé do escenario. Sen conta e sen a app arredor: un paso, un tempo e o
// que a esa persoa lle toca.
// ═══════════════════════════════════════════════════════════════════
import { useState, useEffect, useRef } from 'react';
import { useTheme, useLang, t, ls, FONT_UI } from './core.jsx';
import { abrirOuvinte, pasoDe } from './directo.js';
import { Tempo, Avisos, Botons, useTic, useSenApagar, reloxoTexto } from './directoUI.jsx';
import { Ic } from './iconosCat.jsx';

const ROLES = [['elenco', 'persoas'], ['son', 'son'], ['luz', 'luz'], ['tempo', 'reloxo']];
const CLAVES = { elenco: ['elenco', 'estimulo', 'notas'], son: ['son', 'acordes', 'notas'], luz: ['luz', 'notas'], mando: undefined };

export function PantallaDirecto({ sala }) {
  const { T } = useTheme();
  const { lang } = useLang() || {};
  const [rol, setRol] = useState(() => (sala.segredo ? 'mando' : ls.get('impro_directo_rol', 'elenco')));
  const [d, setD] = useState(null);
  const [con, setCon] = useState(false);
  const [aviso, setAviso] = useState(null);
  const ultima = useRef(0); const avisoId = useRef(null); const ref = useRef(null);
  useSenApagar();
  const agora = useTic(true);

  useEffect(() => {
    ref.current = abrirOuvinte({
      ...sala, rol, aoConectar: setCon,
      aoEstado: (e) => {
        ultima.current = Date.now(); setD(e);
        if (e.aviso && e.aviso.id !== avisoId.current) {
          avisoId.current = e.aviso.id; setAviso(e.aviso);
          try { navigator.vibrate?.([120, 60, 120]); } catch { /* non hai */ }
        }
      },
    });
    return () => ref.current?.pechar();
  }, [sala.code, sala.segredo]);
  useEffect(() => { if (!aviso) return undefined; const id = setTimeout(() => setAviso(null), 9000); return () => clearTimeout(id); }, [aviso]);

  const escoller = (r) => { setRol(r); ls.set('impro_directo_rol', r); ref.current?.cambiarRol(r); };
  const calou = d && agora - ultima.current > 14000;
  const paso = d ? pasoDe(d.reloxo, d.pasos) : null;
  const i = d ? d.pasos.findIndex((p) => p.id === d.id) : -1;
  const seg = d ? d.pasos[i + 1] : null;
  const claves = CLAVES[rol];
  const ten = (p) => p && (claves || ['son', 'luz', 'elenco', 'notas', 'estimulo', 'acordes']).some((k) => p[k]);

  return (
    <div style={{ minHeight: '100dvh', background: T.bg, color: T.text, fontFamily: FONT_UI, display: 'flex', flexDirection: 'column', padding: 'max(0.8rem,env(safe-area-inset-top)) 1rem max(0.9rem,env(safe-area-inset-bottom))', boxSizing: 'border-box' }}>
      <style>{'html,body{margin:0;background:' + T.bg + '}*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}'}</style>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: T.text3, fontSize: '0.88rem', fontWeight: 650 }}>
        <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: '50%', background: con && !calou ? T.ok : T.warn, flexShrink: 0 }} />
        <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{rol === 'mando' ? `${t(lang, 'show.mando')} · ` : ''}{d?.nome || sala.code}</span>
        {d?.reloxo.sh > 0 && <span style={{ fontVariantNumeric: 'tabular-nums' }}>{t(lang, 'show.levamos', { n: reloxoTexto((agora - d.reloxo.sh) / 1000) })}</span>}
      </div>

      {aviso && <div role="alert" style={{ background: T.warn, color: '#000', borderRadius: 16, padding: '0.9rem 1.1rem', margin: '0.8rem 0 0', fontWeight: 850, fontSize: 'clamp(1.5rem,6vw,3rem)', lineHeight: 1.1, textAlign: 'center' }}>{aviso.texto}</div>}
      {calou && <p role="status" style={{ color: T.warn, fontSize: '0.88rem', margin: '0.6rem 0 0' }}>{t(lang, 'show.calou')}</p>}

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 'clamp(1rem,3.5vh,2.2rem)', padding: '1.2rem 0' }}>
        {!d ? <p style={{ color: T.text3, textAlign: 'center', fontSize: '1.05rem' }}>{t(lang, 'show.agardando')}</p> : (<>
          {rol !== 'tempo' && paso && (
            <div>
              {paso.bloqueNome && <div style={{ color: T.text3, fontSize: 'clamp(0.95rem,2.5vw,1.3rem)', fontWeight: 650 }}>{paso.bloqueNome}</div>}
              <div style={{ fontWeight: 850, letterSpacing: '-0.025em', lineHeight: 1.05, fontSize: 'clamp(1.9rem,7vw,4.5rem)', overflowWrap: 'anywhere' }}>{paso.nombre}</div>
            </div>
          )}
          <Tempo reloxo={d.reloxo} rundown={d.pasos} agora={agora} tamano={rol === 'tempo' ? 'min(34vw,62vh)' : 'clamp(4.5rem,20vw,11rem)'} />
          {rol === 'elenco' && d.estimulo?.word && (
            <div style={{ borderRadius: 16, background: T.bg2, padding: '0.8rem 1rem' }}>
              <div style={{ color: T.text3, fontSize: '0.9rem', fontWeight: 650 }}>{d.estimulo.category}</div>
              <div style={{ fontWeight: 800, fontSize: 'clamp(1.3rem,5vw,2.6rem)', lineHeight: 1.15 }}>{d.estimulo.word}</div>
            </div>
          )}
          {rol !== 'tempo' && (ten(paso) ? <Avisos paso={paso} claves={claves} grande={rol !== 'mando'} />
            : (rol === 'son' || rol === 'luz') && paso && <p style={{ color: T.text3, margin: 0, fontSize: '1.05rem' }}>{t(lang, 'show.senIndicacion')}</p>)}
        </>)}
      </div>

      {d && rol !== 'tempo' && seg && (
        <div style={{ borderTop: `1px solid ${T.border}`, padding: '0.7rem 0', color: T.text3, fontSize: 'clamp(0.95rem,2.6vw,1.3rem)' }}>
          {t(lang, 'show.despois')}: <strong style={{ color: T.text2 }}>{seg.nombre}</strong>
          {(rol === 'son' || rol === 'luz') && (seg[rol] || (rol === 'son' && seg.acordes)) && <div style={{ marginTop: '0.2rem' }}><Ic n={rol} size={17} /> {seg[rol] || seg.acordes}</div>}
        </div>
      )}

      {rol === 'mando'
        ? <Botons mandar={(o) => ref.current?.mandar(o)} on={!!d?.on} T={T} lang={lang} hai={!!d?.pasos.length} />
        : (
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            {ROLES.map(([r, ic]) => (
              <button key={r} onClick={() => escoller(r)} aria-pressed={rol === r} style={{ flex: 1, minWidth: 0, minHeight: 50, borderRadius: 12, border: 'none', cursor: 'pointer', fontFamily: FONT_UI, fontSize: '0.78rem', fontWeight: 700, background: rol === r ? T.info + '26' : T.bg2, color: rol === r ? T.info : T.text3, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                <Ic n={ic} size={18} /><span style={{ maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t(lang, `show.rol.${r}`)}</span>
              </button>
            ))}
          </div>
        )}
    </div>
  );
}
