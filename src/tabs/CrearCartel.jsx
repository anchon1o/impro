// ═══════════════════════════════════════════════════════════════════
// CARTEIS · pantalla
// ═══════════════════════════════════════════════════════════════════
// Chega co que xa se sabe da data (título, día, sala, compañía) e sae
// como imaxe. A foto non se sobe a ningún sitio: quédase no aparello.
// ═══════════════════════════════════════════════════════════════════
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import anton from '@fontsource/anton/files/anton-latin-400-normal.woff2?url';
import abril from '@fontsource/abril-fatface/files/abril-fatface-latin-400-normal.woff2?url';
import bowlby from '@fontsource/bowlby-one/files/bowlby-one-latin-400-normal.woff2?url';
import { useTheme, useLang, mkS, t, ls } from '../core.jsx';
import { Ic } from '../iconosCat.jsx';
import { FORMATOS, MODELOS, PALETAS, debuxarCartel, nomeFicheiro } from '../cartel.js';
import { compartirOuDescargar } from '../plano/exportar.js';

let letras = null;
// Se unha letra non carga, o cartel sae igual coa do sistema.
const cargarLetras = () => (letras = letras || (typeof window === 'undefined' || !window.FontFace ? Promise.resolve() : Promise.all(
  [['Anton', anton], ['Abril Fatface', abril], ['Bowlby One', bowlby]].map(([n, u]) => new window.FontFace(n, `url(${u})`).load().then((f) => document.fonts.add(f)).catch(() => null)))));

const CAMPOS = ['serie', 'titulo', 'cando', 'onde', 'prezo', 'compania'];

export default function CrearCartel({ inicial, onPechar }) {
  const { T } = useTheme(); const S = mkS(T);
  const { lang } = useLang() || {};
  const gardado = ls.get('impro_cartel', {});
  const [datos, setDatos] = useState(() => ({
    serie: gardado.serie || '', titulo: '', cando: '', onde: gardado.onde || '', prezo: gardado.prezo || '', compania: gardado.compania || '',
    ...Object.fromEntries(Object.entries(inicial || {}).filter(([, v]) => v)),
  }));
  const [modelo, setModelo] = useState(gardado.modelo || 'foco');
  const [paleta, setPaleta] = useState(gardado.paleta || 'noite');
  const [formato, setFormato] = useState('post');
  const [semente, setSemente] = useState(7);
  const [img, setImg] = useState(null);
  const [listo, setListo] = useState(false);
  const [msg, setMsg] = useState('');
  const lenzo = useRef(null);
  const f = FORMATOS.find((x) => x.id === formato);

  useEffect(() => { let vivo = true; cargarLetras().then(() => vivo && setListo(true)); return () => { vivo = false; }; }, []);
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') onPechar(); };
    window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc);
  }, [onPechar]);
  useEffect(() => {
    const c = lenzo.current?.getContext?.('2d'); if (!c) return;
    debuxarCartel(c, { formato, modelo, paleta, datos: { ...datos, titulo: datos.titulo || t(lang, 'cartel.tituloExemplo') }, img, semente });
  }, [formato, modelo, paleta, datos, img, semente, listo, lang]);

  const coller = (e) => {
    const fich = e.target.files?.[0]; e.target.value = ''; if (!fich) return;
    const u = URL.createObjectURL(fich); const i = new Image();
    i.onload = () => { setImg(i); setMsg(''); }; i.onerror = () => { URL.revokeObjectURL(u); setMsg(t(lang, 'cartel.fotoErro')); }; i.src = u;
  };
  const sacar = async () => {
    ls.set('impro_cartel', { serie: datos.serie, onde: datos.onde, prezo: datos.prezo, compania: datos.compania, modelo, paleta });
    const b = await new Promise((r) => lenzo.current.toBlob(r, 'image/png'));
    if (!b) { setMsg(t(lang, 'cartel.erro')); return; }
    const r = await compartirOuDescargar(b, nomeFicheiro([datos.serie, datos.titulo].filter(Boolean).join(' '), formato), datos.titulo || 'Cartel');
    setMsg(r.ok ? t(lang, 'cartel.feito') : r.via === 'cancelado' ? '' : t(lang, 'cartel.erro'));
  };

  const chip = (on) => ({ ...S.btn(on ? T.accent : T.bg3, on ? '#fff' : T.text2), minHeight: 42, flex: '1 1 auto', fontSize: '0.84rem' });
  const corpo = (
    <div role="dialog" aria-modal="true" aria-label={t(lang, 'cartel.titulo')}
      style={{ position: 'fixed', inset: 0, zIndex: 900, background: T.bg, color: T.text, overflowY: 'auto', fontFamily: 'inherit' }}>
      <div style={{ maxWidth: 980, margin: '0 auto', padding: '0.8rem 0.9rem 6rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.7rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.2rem' }}>{t(lang, 'cartel.titulo')}</h2>
          <button onClick={onPechar} aria-label={t(lang, 'comun.pechar')} style={{ ...S.btn(T.bg3, T.text2), minHeight: 42, minWidth: 44 }}><Ic n="x" /></button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-start' }}>
          <div style={{ flex: '1 1 300px', minWidth: 0 }}>
            <canvas ref={lenzo} width={f.w} height={f.h} role="img" aria-label={datos.titulo || t(lang, 'cartel.titulo')}
              style={{ display: 'block', margin: '0 auto', maxWidth: '100%', maxHeight: '46vh', width: 'auto', height: 'auto', borderRadius: 6, boxShadow: '0 6px 24px #0006' }} />
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.7rem' }}>
              {FORMATOS.map((x) => <button key={x.id} aria-pressed={formato === x.id} onClick={() => setFormato(x.id)} style={chip(formato === x.id)}>{t(lang, `cartel.f.${x.id}`)}</button>)}
            </div>
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
              {MODELOS.map((x) => <button key={x} aria-pressed={modelo === x} onClick={() => setModelo(x)} style={chip(modelo === x)}>{t(lang, `cartel.m.${x}`)}</button>)}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.55rem', alignItems: 'center' }}>
              {PALETAS.map((p, i) => <button key={p.id} aria-pressed={paleta === p.id} aria-label={t(lang, 'cartel.cores', { n: i + 1 })} onClick={() => setPaleta(p.id)}
                style={{ width: 42, height: 42, borderRadius: '50%', padding: 0, cursor: 'pointer', border: `3px solid ${paleta === p.id ? T.accent : T.border}`, background: `linear-gradient(135deg, ${p.fondo} 50%, ${p.forte} 50%)` }} />)}
            </div>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.6rem' }}>
              <label style={{ ...S.btn(T.bg3, T.text), minHeight: 42, display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}>
                <Ic n="mais" size={16} /> {t(lang, img ? 'cartel.outraFoto' : 'cartel.foto')}
                <input type="file" accept="image/*" onChange={coller} style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }} />
              </label>
              {img && <button onClick={() => setImg(null)} style={{ ...S.btn(T.bg3, T.text2), minHeight: 42 }}>{t(lang, 'cartel.senFoto')}</button>}
              {modelo === 'formas' && !img && <button onClick={() => setSemente((s) => s + 1)} style={{ ...S.btn(T.bg3, T.text), minHeight: 42 }}><Ic n="reiniciar" size={16} /> {t(lang, 'cartel.outrasFormas')}</button>}
            </div>
          </div>
          <div style={{ flex: '1 1 280px', minWidth: 0, display: 'grid', gap: '0.55rem' }}>
            {CAMPOS.map((k) => (
              <label key={k} style={{ color: T.text3, fontSize: '0.8rem', display: 'grid', gap: '0.2rem' }}>{t(lang, `cartel.c.${k}`)}
                <input value={datos[k]} maxLength={k === 'titulo' ? 90 : 80} placeholder={t(lang, `cartel.ph.${k}`)} onChange={(e) => setDatos({ ...datos, [k]: e.target.value })} style={{ ...S.input, fontSize: '1rem' }} />
              </label>
            ))}
          </div>
        </div>
      </div>
      <div style={{ position: 'fixed', left: 0, right: 0, bottom: 0, background: T.bg, borderTop: `1px solid ${T.border}`, padding: '0.6rem 0.9rem calc(0.6rem + env(safe-area-inset-bottom))' }}>
        <div style={{ maxWidth: 980, margin: '0 auto' }}>
          {msg && <p role="status" style={{ margin: '0 0 0.4rem', color: T.text2, fontSize: '0.84rem' }}>{msg}</p>}
          <button onClick={sacar} style={{ ...S.btn(T.accent), width: '100%', minHeight: 48, fontSize: '1rem' }}><Ic n="compartir" /> {t(lang, 'cartel.sacar')}</button>
        </div>
      </div>
    </div>
  );
  return typeof document === 'undefined' ? corpo : createPortal(corpo, document.body);
}
