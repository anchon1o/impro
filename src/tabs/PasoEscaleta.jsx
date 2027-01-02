// ═══════════════════════════════════════════════════════════════════
// PASO DA ESCALETA · unha fila que se abre
// ═══════════════════════════════════════════════════════════════════
// Pechada: que é e canto dura. Aberta: quen sae, que soa, que luz… é
// dicir, o que precisa saber cada persoa do equipo nese momento.
//
// ⚠️ Antes cada fila levaba cinco botonciños de 28 px: nun teléfono non
// cabían nin se atinaba con eles. Agora moverse e quitar van dentro.
// ═══════════════════════════════════════════════════════════════════
import { useState, useEffect, useRef } from 'react';
import { useTheme, mkS, useLang, t, colorTipo } from '../core.jsx';
import { AVISOS } from '../escaleta.js';
import { conectarGoboteca, codigoGoboteca, gardarCodigoGoboteca, limparGoboteca, conectarSon, enlaceSon, sonsDe } from '../pontes.js';
import { Ic } from '../iconosCat.jsx';

export const ICONA_AVISO = { notas: 'nota', elenco: 'persoas', son: 'son', luz: 'luz', acordes: 'acordes', estimulo: 'dado' };

export function PasoEscaleta({ i, n, aberto, onAbrir, onCambiar, onMover, onQuitar, dinamicas }) {
  const { T } = useTheme();
  const S = mkS(T);
  const { lang } = useLang() || {};
  const din = i.dinamicaId ? dinamicas.find((d) => String(d.id) === String(i.dinamicaId)) : null;
  const ten = ['notas', ...AVISOS].filter((k) => i[k] || (k === 'luz' && i.luzSt) || (k === 'son' && i.sonId));
  const bot = (cor) => ({ ...S.btn(T.bg3, cor || T.text2), minHeight: 40, minWidth: 44, padding: '0 0.7rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' });

  return (
    <div style={{ borderTop: n ? `1px solid ${T.border}` : 'none' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
        <button onClick={onAbrir} aria-expanded={aberto} aria-label={t(lang, 'escaleta.detalles', { n: i.nome })}
          style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: '0.55rem', background: 'none', border: 'none', padding: '0.3rem 0', minHeight: 46, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit' }}>
          <span style={{ width: 9, height: 9, borderRadius: i.dinamicaId ? 3 : '50%', flexShrink: 0, background: i.dinamicaId ? (colorTipo(T, i.tipo) || T.accent) : 'transparent', border: i.dinamicaId ? 'none' : `2px solid ${T.text3}` }} />
          <span style={{ minWidth: 0, flex: 1 }}>
            <span style={{ display: 'block', color: T.text, fontSize: '0.94rem', fontWeight: 600, lineHeight: 1.25, overflowWrap: 'anywhere' }}>{i.nome}</span>
            {ten.length > 0 && <span style={{ display: 'flex', gap: '0.45rem', marginTop: 3, color: T.text3 }}>{ten.map((k) => <Ic key={k} n={ICONA_AVISO[k]} size={14} />)}</span>}
          </span>
          <Ic n={aberto ? 'arriba' : 'abaixo'} size={16} cor={T.text3} />
        </button>
        <input value={i.minutos} inputMode="numeric" onChange={(e) => onCambiar({ minutos: Number(e.target.value) || 0 })}
          aria-label={t(lang, 'sesions.editor.minutosDe', { nome: i.nome })}
          style={{ ...S.input, width: 52, minHeight: 40, padding: '0.3rem', textAlign: 'center' }} />
        <span aria-hidden="true" style={{ color: T.text3, fontSize: '0.8rem' }}>′</span>
      </div>

      {aberto && (
        <div style={{ padding: '0.3rem 0 0.8rem' }}>
          {!i.dinamicaId && <Campo T={T} S={S} etiqueta={t(lang, 'escaleta.nomePaso')} valor={i.nome} onCambiar={(v) => onCambiar({ nome: v })} />}
          {din && (
            <div style={{ background: T.bg3, borderRadius: 10, padding: '0.6rem 0.75rem', marginBottom: '0.6rem', color: T.text2, fontSize: '0.86rem', lineHeight: 1.45 }}>
              {din.descripcion && <p style={{ margin: 0 }}>{din.descripcion}</p>}
              {Array.isArray(din.pasos) && din.pasos.length > 0 && <ol style={{ margin: '0.4rem 0 0', paddingLeft: '1.15rem' }}>{din.pasos.map((p, k) => <li key={k}>{p}</li>)}</ol>}
            </div>
          )}
          {i.dinamicaId && !din && <p style={{ color: T.text3, fontSize: '0.82rem', margin: '0 0 0.5rem' }}>{t(lang, 'sesions.editor.dinamicaNonAtopada')}</p>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(230px,100%),1fr))', gap: '0 0.7rem' }}>
            {['notas', ...AVISOS].map((k) => (
              <Campo key={k} T={T} S={S} icona={ICONA_AVISO[k]} longo={k === 'notas' || k === 'estimulo'} etiqueta={t(lang, `escaleta.${k}`)}
                ph={t(lang, `escaleta.ph.${k}`)} valor={i[k] || ''} onCambiar={(v) => onCambiar({ [k]: v })}>
                {k === 'son' && <SonDoXou T={T} S={S} lang={lang} i={i} onCambiar={onCambiar} />}
                {k === 'luz' && <LuzGoboteca T={T} S={S} lang={lang} i={i} onCambiar={onCambiar} />}
              </Campo>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.3rem' }}>
            <button onClick={() => onMover(-1)} aria-label={t(lang, 'sesions.editor.subir')} style={bot()}><Ic n="arriba" /></button>
            <button onClick={() => onMover(1)} aria-label={t(lang, 'sesions.editor.baixar')} style={bot()}><Ic n="abaixo" /></button>
            <span style={{ flex: 1 }} />
            <button onClick={onQuitar} aria-label={t(lang, 'sesions.editor.quitar', { nome: i.nome })} style={bot(T.danger)}><Ic n="lixo" /></button>
          </div>
        </div>
      )}
    </div>
  );
}

function Campo({ T, S, etiqueta, valor, onCambiar, ph, icona, longo, children }) {
  const estilo = { ...S.input, minHeight: 42 };
  return (
    <label style={{ display: 'block', marginBottom: '0.55rem' }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: T.text3, fontSize: '0.8rem', fontWeight: 650, marginBottom: '0.2rem' }}>
        {icona && <Ic n={icona} size={15} />}{etiqueta}
      </span>
      {longo
        ? <textarea rows={2} value={valor} placeholder={ph} onChange={(e) => onCambiar(e.target.value)} style={estilo} />
        : <input value={valor} placeholder={ph} onChange={(e) => onCambiar(e.target.value)} style={estilo} />}
      {children}
    </label>
  );
}

// Elixe un son da mesa que está aberta en Son do xou. Ao chegar ao paso no
// directo, soa só.
function SonDoXou({ T, S, lang, i, onCambiar }) {
  const [enlace] = useState(enlaceSon);
  const [sons, setSons] = useState(null);     // null = sen pedir, [] = agardando
  const [erro, setErro] = useState(false);
  const ref = useRef(null);
  const fin = () => { clearTimeout(ref.current?.r); ref.current?.g.pechar(); ref.current = null; };
  useEffect(() => fin, []);
  const pedir = () => {
    setSons([]); setErro(false);
    const g = conectarSon(enlace.segredo, (vivo, st) => { const l = vivo ? sonsDe(st) : []; if (l.length) { setSons(l); fin(); } });
    ref.current = { g, r: setTimeout(() => { setErro(true); setSons(null); fin(); }, 8000) };
  };
  const b = { ...S.btn(T.bg3, T.text2), minHeight: 38, fontSize: '0.8rem', marginTop: '0.3rem', whiteSpace: 'normal', textAlign: 'left' };
  if (i.sonId) return <span style={{ display: 'block' }}><button type="button" onClick={(e) => { e.preventDefault(); onCambiar({ sonId: null, sonNome: null }); }} aria-label={t(lang, 'escaleta.quitarSon')} style={{ ...b, color: T.ok }}><Ic n="tic" size={15} /> {t(lang, 'escaleta.soaSo', { n: i.sonNome || '…' })} <Ic n="x" size={13} /></button></span>;
  if (!enlace) return null;
  return (
    <span style={{ display: 'block' }}>
      {sons?.length
        ? <select defaultValue="" aria-label={t(lang, 'escaleta.escollerSon')} style={{ ...S.input, marginTop: '0.3rem' }}
            onChange={(e) => { const s = sons.find((x) => x.id === e.target.value); if (s) onCambiar({ sonId: s.id, sonNome: s.nome, ...(i.son ? {} : { son: s.nome }) }); }}>
            <option value="" disabled>{t(lang, 'escaleta.escollerSon')}</option>
            {sons.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
          </select>
        : <button type="button" disabled={!!sons} onClick={(e) => { e.preventDefault(); pedir(); }} style={b}>{sons ? '…' : t(lang, 'escaleta.escollerSon')}</button>}
      {erro && <span role="status" style={{ display: 'block', color: T.warn, fontSize: '0.8rem', marginTop: '0.25rem' }}>{t(lang, 'show.sonNon')}</span>}
    </span>
  );
}

// Colle o que hai agora mesmo no proxector e gárdao neste paso. Ao chegar
// a el no directo, a luz ponse soa.
function LuzGoboteca({ T, S, lang, i, onCambiar }) {
  const [pedindo, setPedindo] = useState(false);
  const [code, setCode] = useState(codigoGoboteca);
  const [estado, setEstado] = useState('');
  const ref = useRef(null);
  useEffect(() => () => ref.current?.(), []);
  const coller = (c) => {
    const limpo = limparGoboteca(c);
    if (limpo.length < 4) { setPedindo(true); return; }
    gardarCodigoGoboteca(limpo);
    setEstado('…');
    const g = conectarGoboteca(limpo, () => {
      const st = g.estado();
      if (st) { onCambiar({ luzSt: st }); setEstado(''); setPedindo(false); fin(); }
    });
    const reloxo = setTimeout(() => { setEstado(t(lang, 'escaleta.senLuz')); setPedindo(true); fin(); }, 7000);
    const fin = () => { clearTimeout(reloxo); g.pechar(); ref.current = null; };
    ref.current = fin;
  };
  const b = { ...S.btn(T.bg3, T.text2), minHeight: 38, fontSize: '0.8rem', marginTop: '0.3rem', whiteSpace: 'normal', textAlign: 'left' };
  return (
    <span style={{ display: 'block' }}>
      {i.luzSt
        ? <button type="button" onClick={(e) => { e.preventDefault(); onCambiar({ luzSt: null }); }} aria-label={t(lang, 'escaleta.quitarLuz')} style={{ ...b, color: T.ok }}><Ic n="tic" size={15} /> {t(lang, 'escaleta.luzCollida')} <Ic n="x" size={13} /></button>
        : <button type="button" onClick={(e) => { e.preventDefault(); coller(code); }} disabled={estado === '…'} style={b}>{estado === '…' ? '…' : t(lang, 'escaleta.collerLuz')}</button>}
      {pedindo && !i.luzSt && <input value={code} onChange={(e) => setCode(limparGoboteca(e.target.value))} placeholder={t(lang, 'escaleta.codigoGoboteca')} aria-label={t(lang, 'escaleta.codigoGoboteca')} style={{ ...S.input, marginTop: '0.3rem', letterSpacing: '0.1em' }} />}
      {estado && estado !== '…' && <span role="status" style={{ display: 'block', color: T.warn, fontSize: '0.8rem', marginTop: '0.25rem' }}>{estado}</span>}
    </span>
  );
}
