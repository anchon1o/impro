// ═══════════════════════════════════════════════════════════════════
// ESCENA · montar unha situación por pezas
// ═══════════════════════════════════════════════════════════════════
// Cada peza é unha PREGUNTA (quen, onde, que quere…) e a resposta vai
// en grande. Tócase a peza e cambia só ela; fíxase a que gusta; quítase
// a que sobra. Antes había que premer un botón que o cambiaba todo, e
// unha «proposta narrativa» que pegaba os anacos cunha gramática que non
// aguantaba seis idiomas: para iso xa está quen improvisa.
//
// ⚠️ A escena aparece XA montada ao entrar. Unha pantalla baleira cun
// botón é un toque que non fai falta.
// ═══════════════════════════════════════════════════════════════════
import { useState, useEffect, useRef } from 'react';
import { useAuth, t, useLang, useTheme, UID, ls, mkS, FONT_UI } from '../core.jsx';
import { getPlantillas, savePlantilla, deletePlantilla } from '../auth.js';
import { IconaCat, Ic, corCat } from '../iconosCat.jsx';
import { LevarAEscaleta } from './LevarAEscaleta.jsx';

export const ESCENAS_BASE = [
  { id: 'clasica', cats: ['RELACIÓN', 'LUGAR', 'EMOCIÓN'] },
  { id: 'conflito', cats: ['RELACIÓN', 'LUGAR', 'OBJETIVO'] },
  { id: 'absurda', cats: ['PROFESIÓN', 'SUPERPODER', 'LUGAR'] },
  { id: 'epoca', cats: ['PROFESIÓN', 'ÉPOCA', 'LUGAR', 'ESTILO'] },
  { id: 'segredo', cats: ['RELACIÓN', 'LUGAR', 'SECRETO'] },
  { id: 'titulo', cats: ['TÍTULO', 'ESTILO', 'PRIMERA FRASE'] },
  { id: 'completa', cats: ['PROFESIÓN', 'RELACIÓN', 'LUGAR', 'ÉPOCA', 'OBJETIVO', 'EMOCIÓN'] },
];
// Orde en que se le unha situación: primeiro quen, despois onde…
const ORDE = ['TÍTULO', 'PROFESIÓN', 'NOMBRE', 'RELACIÓN', 'LUGAR', 'ÉPOCA', 'ACCIÓN', 'OBJETIVO', 'EMOCIÓN', 'OBJETO', 'SUPERPODER', 'DUDA', 'CONFESIÓN', 'SECRETO', 'FRASE', 'ESTILO', 'PRIMERA FRASE'];
const ordenar = (cats) => [...cats].sort((a, b) => (ORDE.indexOf(a) + 1 || 99) - (ORDE.indexOf(b) + 1 || 99));
const mesma = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

export function XeradorEscena({ sacar, cats, nomeDe, nivel, onEstimulo, onFav }) {
  const { T } = useTheme();
  const S = mkS(T);
  const { lang } = useLang() || {};
  const { logueado, pedirLogin, user } = useAuth();
  const [pezas, setPezas] = useState([]);
  const [grande, setGrande] = useState(false);
  const [levar, setLevar] = useState(false);
  const [verHist, setVerHist] = useState(false);
  const [hist, setHist] = useState(() => ls.get('impro_hist_escenas', []));
  const [propias, setPropias] = useState([]);
  const [nomeando, setNomeando] = useState(false);
  const [nome, setNome] = useState('');

  useEffect(() => {
    if (!user?.id) { setPropias([]); return; }
    getPlantillas(user.id).then((p) => setPropias(Array.isArray(p) ? p : []));
  }, [user?.id]);

  const q = (cat) => {
    const k = `xerar.q.${cat}`;
    const v = t(lang, k);
    return v && v !== k ? v : nomeDe(cat);
  };
  const nova = (cat) => { const r = sacar(cat); return r ? { cat, ...r } : null; };

  const pintar = (ps) => {
    setPezas(ps);
    if (ps.length) onEstimulo?.({ word: ps.map((p) => p.word).join(' · '), category: t(lang, 'xerar.escena') });
  };
  const montar = (lista, manter = []) => {
    const fixas = manter.filter((p) => p.fixa);
    const ids = [...new Set([...lista, ...fixas.map((p) => p.cat)])];
    const ps = ordenar(ids).map((c) => fixas.find((p) => p.cat === c) || nova(c)).filter(Boolean);
    pintar(ps);
    if (!ps.length) return;
    setHist((h) => {
      const u = [{ id: UID(), ts: Date.now(), nivel, items: ps.map(({ cat, word, isIdea }) => ({ cat, word, isIdea })) }, ...h].slice(0, 20);
      ls.set('impro_hist_escenas', u); return u;
    });
  };
  // A primeira vez, a última combinación usada ou a clásica. Agárdase a
  // que haxa palabras: ao abrir aínda poden estar cargando.
  const lista0 = useRef(false);
  const hai = cats.length > 0;
  useEffect(() => {
    if (lista0.current || !hai) return;
    lista0.current = true;
    const g = ls.get('impro_escena_cats', null);
    montar(Array.isArray(g) && g.length ? g : ESCENAS_BASE[0].cats);
  }, [hai]);

  const catsActuais = pezas.map((p) => p.cat);
  useEffect(() => { if (pezas.length) ls.set('impro_escena_cats', pezas.map((p) => p.cat)); }, [pezas]);

  const cambiar = (cat) => pintar(pezas.map((p) => (p.cat === cat ? { ...(nova(cat) || p), fixa: false } : p)));
  const fixar = (cat) => setPezas(pezas.map((p) => (p.cat === cat ? { ...p, fixa: !p.fixa } : p)));
  const quitar = (cat) => pintar(pezas.filter((p) => p.cat !== cat));
  const engadir = (cat) => {
    const n = nova(cat); if (!n) return;
    const todas = [...pezas, n];
    pintar(ordenar(todas.map((p) => p.cat)).map((c) => todas.find((p) => p.cat === c)));
  };
  const gardarPropia = async () => {
    if (!nome.trim() || !pezas.length) return;
    const n = await savePlantilla(user.id, nome.trim(), catsActuais);
    if (n) setPropias((p) => [...p, n]);
    setNome(''); setNomeando(false);
  };
  const borrarPropia = async (id) => {
    if (!window.confirm(t(lang, 'xerar.borrarPlantilla'))) return;
    await deletePlantilla(id);
    setPropias((p) => p.filter((x) => x.id !== id));
  };

  const chip = (on) => ({
    background: on ? T.accent + '22' : T.bg3, borderStyle: 'solid', borderWidth: 1.5,
    borderColor: on ? T.accent : T.border, color: on ? T.accent : T.text2, borderRadius: 999,
    padding: '0 0.85rem', minHeight: 36, fontSize: '0.8rem', fontWeight: 650, cursor: 'pointer',
    fontFamily: FONT_UI, whiteSpace: 'nowrap', flexShrink: 0,
  });
  const redondo = (on) => ({
    width: 40, height: 40, borderRadius: 10, display: 'grid', placeItems: 'center', cursor: 'pointer', padding: 0,
    background: on ? T.accent + '22' : 'transparent', border: 'none', color: on ? T.accent : T.text3, flexShrink: 0,
  });
  const faltan = ordenar(cats.filter((c) => !catsActuais.includes(c)));

  return (
    <div>
      {/* Combinacións, nunha soa fila que se despraza */}
      <div style={{ display: 'flex', gap: '0.4rem', overflowX: 'auto', paddingBottom: '0.5rem', marginBottom: '0.3rem', scrollbarWidth: 'none' }}>
        {ESCENAS_BASE.map((p) => (
          <button key={p.id} onClick={() => montar(p.cats)} aria-pressed={mesma(p.cats, catsActuais)}
            style={chip(mesma(p.cats, catsActuais))}>{t(lang, `xerar.p.${p.id}`)}</button>
        ))}
        {propias.map((p) => (
          <span key={p.id} style={{ ...chip(mesma(p.cats, catsActuais)), display: 'inline-flex', alignItems: 'center', padding: 0 }}>
            <button onClick={() => montar(p.cats)} style={{ background: 'none', border: 'none', color: 'inherit', font: 'inherit', cursor: 'pointer', padding: '0 0.2rem 0 0.85rem', minHeight: 34 }}>{p.nome}</button>
            <button onClick={() => borrarPropia(p.id)} aria-label={t(lang, 'xerar.quitarPeza', { n: p.nome })}
              style={{ background: 'none', border: 'none', color: T.text3, cursor: 'pointer', padding: '0 0.6rem', minHeight: 34 }}><Ic n="x" size={13} /></button>
          </span>
        ))}
      </div>

      {!pezas.length && <div style={{ ...S.panel, textAlign: 'center', color: T.text3, padding: '2rem 1rem' }}>{t(lang, 'xerar.escenaBaleira')}</div>}

      <div style={{ display: 'grid', gap: '0.45rem' }}>
        {pezas.map((p) => {
          const cor = corCat(T, p.cat);
          return (
            <div key={p.cat} style={{
              display: 'flex', alignItems: 'center', background: T.bg2, borderRadius: 14, paddingRight: '0.3rem',
              borderStyle: 'solid', borderWidth: 1.5, borderColor: p.fixa ? T.accent : T.border,
            }}>
              <button onClick={() => cambiar(p.cat)} aria-label={t(lang, 'xerar.cambiarUn', { n: q(p.cat) })}
                style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: '0.7rem', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', color: T.text, fontFamily: FONT_UI, padding: '0.55rem 0.2rem 0.55rem 0.75rem', minHeight: 58 }}>
                <IconaCat cat={p.cat} size={26} cor={cor} />
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', color: cor, fontSize: '0.72rem', fontWeight: 700 }}>{q(p.cat)}{p.isIdea ? ` · ${t(lang, 'xerar.grupo')}` : ''}</span>
                  <span style={{ display: 'block', fontSize: '1.08rem', fontWeight: 750, lineHeight: 1.25, overflowWrap: 'anywhere' }}>{p.word}</span>
                </span>
              </button>
              <button onClick={() => fixar(p.cat)} aria-pressed={!!p.fixa} aria-label={t(lang, p.fixa ? 'xerar.soltar' : 'xerar.fixar', { n: q(p.cat) })}
                style={redondo(p.fixa)}><Ic n={p.fixa ? 'cadeado' : 'cadeadoAberto'} size={18} /></button>
              <button onClick={() => quitar(p.cat)} aria-label={t(lang, 'xerar.quitarPeza', { n: q(p.cat) })}
                style={redondo(false)}><Ic n="x" size={17} /></button>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: '0.45rem', margin: '0.65rem 0' }}>
        <button onClick={() => montar(catsActuais.length ? catsActuais : ESCENAS_BASE[0].cats, pezas)}
          style={{ ...S.btn(T.accent), flex: 1, minHeight: 50, fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
          <Ic n="dado" size={20} />{t(lang, 'xerar.novaEscena')}
        </button>
        {[['ampliar', 'xerar.pantallaChea', () => setGrande(true)], ['corazon', 'xerar.gardarFav', () => pezas.forEach((p) => onFav?.({ cat: p.cat, word: p.word, isIdea: p.isIdea }))], ['lista', 'escena.levar', () => setLevar(true)]].map(([n, k, f]) => (
          <button key={n} onClick={f} disabled={!pezas.length} aria-label={t(lang, k)} title={t(lang, k)}
            style={{ ...S.btn(T.bg3, T.text2), width: 50, minHeight: 50, padding: 0, display: 'grid', placeItems: 'center', opacity: pezas.length ? 1 : 0.4 }}><Ic n={n} size={20} /></button>
        ))}
      </div>

      {faltan.length > 0 && (
        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ color: T.text3, fontSize: '0.78rem', fontWeight: 650 }}>{t(lang, 'xerar.engadirPeza')}</span>
          {faltan.map((c) => (
            <button key={c} onClick={() => engadir(c)} style={{ ...chip(false), display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0 0.65rem' }}>
              <IconaCat cat={c} size={15} cor={corCat(T, c)} />{nomeDe(c)}
            </button>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.9rem', flexWrap: 'wrap' }}>
        <button onClick={() => setVerHist((v) => !v)} aria-expanded={verHist} style={{ ...S.btn(T.bg3, T.text3), minHeight: 36 }}>{t(lang, 'xerar.historial')} ({hist.length})</button>
        <button onClick={() => { if (!logueado) { pedirLogin?.(); return; } setNomeando((v) => !v); }} disabled={!pezas.length}
          style={{ ...S.btn(T.bg3, T.text3), minHeight: 36 }}>{t(lang, 'xerar.gardarCombinacion')}</button>
      </div>

      {nomeando && (
        <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.5rem' }}>
          <input value={nome} onChange={(e) => setNome(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && gardarPropia()}
            placeholder={t(lang, 'xerar.nomeDaPlantilla')} aria-label={t(lang, 'xerar.nomeDaPlantilla')} style={{ ...S.input, flex: 1 }} />
          <button onClick={gardarPropia} disabled={!nome.trim()} style={{ ...S.btn(T.accent), opacity: nome.trim() ? 1 : 0.4 }}>{t(lang, 'comun.gardar')}</button>
        </div>
      )}

      {verHist && (
        <div style={{ marginTop: '0.6rem', display: 'grid', gap: '0.4rem' }}>
          {!hist.length && <p style={{ color: T.text3, fontSize: '0.84rem', margin: 0 }}>{t(lang, 'xerar.xeraEscenas')}</p>}
          {hist.map((h) => (
            <button key={h.id} onClick={() => { pintar(h.items); setVerHist(false); }} aria-label={`${t(lang, 'xerar.recuperar')}: ${h.items.map((i) => i.word).join(', ')}`}
              style={{ ...S.panel, padding: '0.6rem 0.75rem', textAlign: 'left', cursor: 'pointer', color: T.text2, fontSize: '0.86rem', lineHeight: 1.4 }}>
              {h.items.map((i) => i.word).join(' · ')}
            </button>
          ))}
          {hist.length > 0 && <button onClick={() => { setHist([]); ls.set('impro_hist_escenas', []); }} style={{ ...S.btn(T.bg3, T.text3), minHeight: 36 }}>{t(lang, 'xerar.borrarHistorial')}</button>}
        </div>
      )}

      {/* A pantalla completa vese de lonxe: só a situación, sen nada máis. */}
      {grande && (
        <div onClick={() => setGrande(false)} role="dialog" aria-label={t(lang, 'xerar.escena')}
          style={{ position: 'fixed', inset: 0, zIndex: 1000, background: T.bg, color: T.text, overflowY: 'auto', cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'safe center', gap: 'clamp(0.9rem,2.6vh,2rem)', padding: 'clamp(1.2rem,5vw,4rem)', fontFamily: FONT_UI }}>
          {pezas.map((p) => (
            <div key={p.cat}>
              <div style={{ color: corCat(T, p.cat), fontWeight: 700, fontSize: 'clamp(0.9rem,2vw,1.3rem)' }}>{q(p.cat)}</div>
              <div style={{ fontWeight: 850, lineHeight: 1.08, letterSpacing: '-0.02em', fontSize: pezas.length > 4 ? 'clamp(1.5rem,5vw,3.2rem)' : 'clamp(2rem,7.5vw,5rem)' }}>{p.word}</div>
            </div>
          ))}
        </div>
      )}
      {levar && <LevarAEscaleta onPechar={() => setLevar(false)} paso={{
        nome: t(lang, 'xerar.escena'), minutos: 5,
        estimulo: pezas.map((p) => `${q(p.cat)}: ${p.word}`).join(' · '),
      }} />}
    </div>
  );
}
