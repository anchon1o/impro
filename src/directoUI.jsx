// ═══════════════════════════════════════════════════════════════════
// EN DIRECTO · pezas que comparten quen leva o show e quen o mira
// ═══════════════════════════════════════════════════════════════════
import { useState, useEffect } from 'react';
import { useTheme, useLang, t, FONT_UI } from './core.jsx';
import { previsto, restante, pasado, pasoDe } from './directo.js';
import { Ic } from './iconosCat.jsx';

export const reloxoTexto = (s) => {
  const a = Math.abs(Math.floor(s)); const h = Math.floor(a / 3600);
  const mm = String(Math.floor((a % 3600) / 60)); const ss = String(a % 60).padStart(2, '0');
  return h ? `${h}:${mm.padStart(2, '0')}:${ss}` : `${mm}:${ss}`;
};

export function useTic(activo) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    setAgora(Date.now());
    if (!activo) return undefined;
    const id = setInterval(() => setAgora(Date.now()), 250);
    return () => clearInterval(id);
  }, [activo]);
  return agora;
}

// Que a pantalla non se apague a media función.
export function useSenApagar() {
  useEffect(() => {
    let b = null; let vivo = true;
    const pedir = () => {
      if (navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then((x) => { if (vivo) b = x; else x.release?.(); }).catch(() => {});
    };
    pedir(); document.addEventListener('visibilitychange', pedir);
    return () => { vivo = false; document.removeEventListener('visibilitychange', pedir); b?.release?.(); };
  }, []);
}

// O tempo do paso. Baixa; ao pasarse, sobe en vermello cun «+». Sen
// duración prevista, conta cara adiante sen cores.
export function Tempo({ reloxo, rundown, agora, tamano }) {
  const { T } = useTheme();
  const paso = pasoDe(reloxo, rundown);
  const r = restante(reloxo, paso, agora);
  const prev = previsto(reloxo, paso);
  const pas = pasado(reloxo, agora) / 1000;
  const cor = r === null ? T.text : r < 0 ? T.danger : r <= 30 ? T.warn : T.text;
  return (
    <div>
      <div role="timer" style={{ fontFamily: FONT_UI, fontVariantNumeric: 'tabular-nums', fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 0.95, fontSize: tamano, color: cor, opacity: reloxo.on ? 1 : 0.55 }}>
        {r === null ? reloxoTexto(pas) : `${r < 0 ? '+' : ''}${reloxoTexto(r)}`}
      </div>
      {prev > 0 && (
        <div style={{ height: 6, borderRadius: 3, background: T.bg4, overflow: 'hidden', marginTop: '0.7rem' }}>
          <div style={{ height: '100%', width: `${Math.min(100, (pas / prev) * 100)}%`, background: r < 0 ? T.danger : r <= 30 ? T.warn : T.info }} />
        </div>
      )}
    </div>
  );
}

export function Avisos({ paso, claves = ['elenco', 'estimulo', 'son', 'acordes', 'luz', 'notas'], grande }) {
  const { T } = useTheme();
  const { lang } = useLang() || {};
  const l = claves.filter((k) => paso?.[k]);
  const ic = { notas: 'nota', elenco: 'persoas', son: 'son', luz: 'luz', acordes: 'acordes', estimulo: 'dado' };
  if (!l.length) return null;
  return (
    <div style={{ display: 'grid', gap: grande ? '0.8rem' : '0.4rem' }}>
      {l.map((k) => (
        <div key={k} style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start', color: T.text2, fontSize: grande ? 'clamp(1.15rem,4.5vw,2rem)' : '0.94rem', lineHeight: 1.35, fontWeight: grande ? 650 : 500 }}>
          <Ic n={ic[k]} size={grande ? 28 : 18} cor={T.info} style={{ marginTop: '0.1em' }} />
          <span style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', minWidth: 0 }}><span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>{t(lang, `escaleta.${k}`)}: </span>{paso[k]}</span>
        </div>
      ))}
    </div>
  );
}

export function Botons({ mandar, on, T, lang, hai }) {
  const b = (fondo, cor, flex) => ({ background: fondo, color: cor, border: 'none', borderRadius: 14, minHeight: 58, flex, minWidth: 0, cursor: 'pointer', fontFamily: FONT_UI, fontWeight: 750, fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' });
  return (
    <div style={{ display: 'flex', gap: '0.45rem' }}>
      <button onClick={() => mandar({ a: 'ant' })} disabled={!hai} aria-label={t(lang, 'show.ant')} style={{ ...b(T.bg3, T.text2, 1), opacity: hai ? 1 : 0.35 }}><Ic n="esquerda" size={24} /></button>
      <button onClick={() => mandar({ a: on ? 'pausa' : 'play' })} aria-label={t(lang, on ? 'show.pausa' : 'show.play')} style={b(on ? T.bg3 : T.ok, on ? T.text : '#000', 1.2)}><Ic n={on ? 'pausa' : 'play'} size={24} /></button>
      <button onClick={() => mandar({ a: 'mais', s: 60 })} aria-label={t(lang, 'show.masUn')} style={b(T.bg3, T.text2, 1)}>+1′</button>
      <button onClick={() => mandar({ a: 'seg' })} disabled={!hai} style={{ ...b(T.info, '#000', 2), opacity: hai ? 1 : 0.35 }}>{t(lang, 'show.seg')}<Ic n="dereita" size={22} /></button>
    </div>
  );
}
