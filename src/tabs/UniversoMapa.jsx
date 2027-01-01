import { useState, useEffect, useRef } from 'react';
import { useTheme, mkS, t, useLang } from '../core.jsx';
import { situar, agrupar } from '../rede.js';

// Mapa de Universo.
//
// Leaflet cárgase BAIXO DEMANDA desde un CDN, non como dependencia do
// proxecto. Motivo: o paquete que se serve xa vai por 782 kB e Leaflet
// engadiría unhas 150 kB máis a todo o mundo, incluído quen só abre o
// xerador de estímulos. Así só o descarga quen abre o mapa.
//
// Se non hai rede, o compoñente dío en vez de quedar en branco.

const CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const JS  = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

function cargarLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (window.__leafletPromise) return window.__leafletPromise;
  window.__leafletPromise = new Promise((res, rej) => {
    if (!document.querySelector(`link[href="${CSS}"]`)) {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = CSS;
      document.head.appendChild(l);
    }
    const s = document.createElement('script');
    s.src = JS; s.async = true;
    s.onload = () => res(window.L);
    // ⚠️ A mensaxe é unha clave: quen a pinta está dentro do contexto
    // de idioma, esta función non.
    s.onerror = () => rej(new Error('universo.mapaErro'));
    document.head.appendChild(s);
  });
  return window.__leafletPromise;
}

// `entradas` son fichas do Universo; `eventos`, funcións xa situadas
// ({ev, lat, lon}). Cada lugar é UN punto, e ao tocalo saen todas.
export function UniversoMapa({ entradas, cats, onAbrir, eventos = [], onEvento }) {
  const { T } = useTheme(); const S = mkS(T);
  const { lang } = useLang() || {};
  const cont = useRef(null);
  const mapa = useRef(null);
  const capa = useRef(null);
  const [estado, setEstado] = useState('cargando');
  const [punto, setPunto] = useState(null);

  const puntos = [
    ...(entradas || []).map((e) => ({ ...situar(e), e })).filter((p) => p.lat != null),
    ...(eventos || []).filter((p) => p.lat != null),
  ];
  const sitios = agrupar(puntos);
  const total = (entradas || []).length + (eventos || []).length;

  useEffect(() => {
    let vivo = true;
    cargarLeaflet().then(L => {
      if (!vivo || !cont.current) return;
      if (!mapa.current) {
        mapa.current = L.map(cont.current, { scrollWheelZoom: false })
          .setView([42.8, -8.0], 6);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap',
          maxZoom: 18,
        }).addTo(mapa.current);
      }
      setEstado('listo');
    }).catch(e => {
      if (vivo) setEstado('erro');
    });
    return () => { vivo = false; };
  }, []);

  // Redebuxar marcadores cando cambien as entradas ou o filtro
  useEffect(() => {
    if (estado !== 'listo' || !mapa.current || !window.L) return;
    const L = window.L;
    if (capa.current) capa.current.remove();
    capa.current = L.layerGroup().addTo(mapa.current);
    setPunto(null);

    sitios.forEach((s) => {
      const n = s.itens.length;
      const show = s.itens.some((x) => x.ev);
      const d = n > 9 ? 44 : n > 1 ? 38 : 30;
      const html = `<div style="width:${d}px;height:${d}px;border-radius:50%;display:grid;place-items:center;background:${show ? T.info : T.accent};color:${show ? '#000' : '#fff'};font:800 15px system-ui;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.45)">${n > 1 ? n : ''}</div>`;
      const m = L.marker([s.lat, s.lon], { icon: L.divIcon({ html, className: '', iconSize: [d, d], iconAnchor: [d / 2, d / 2] }), keyboard: true,
        title: s.itens.map((x) => x.ev?.titulo || x.e?.nome).slice(0, 4).join(', ') }).addTo(capa.current);
      m.on('click', () => { setPunto(s); mapa.current.panTo([s.lat, s.lon]); });
    });

    if (sitios.length) {
      // ⚠️ Encádrase onde está a maioría. Unha ficha en Calgary e outra en
      // Bogotá facían que Galicia se vise coma un punto.
      const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
      const la = med(puntos.map((p) => p.lat)); const lo = med(puntos.map((p) => p.lon));
      const preto = sitios.filter((s) => Math.abs(s.lat - la) < 9 && Math.abs(s.lon - lo) < 12);
      mapa.current.fitBounds(L.latLngBounds((preto.length ? preto : sitios).map((s) => [s.lat, s.lon])), { padding: [44, 44], maxZoom: 12 });
    }
  }, [estado, entradas, cats, eventos]);

  return (
    <div>
      <p style={{ color: T.text3, fontSize: '0.86rem', margin: '0 0 0.5rem' }}>{t(lang, 'universo.mapaConUbicacion', { n: puntos.length, total })}</p>

      {estado === 'erro' && (
        <div style={{ ...S.panel, borderStyle: 'solid', borderWidth: 1, borderColor: T.danger + '44' }}>
          <p style={{ color: T.danger, fontWeight: 700, fontSize: '0.85rem', margin: '0 0 0.3rem' }}>{t(lang, 'universo.mapaErro')}</p>
          <p style={{ color: T.text3, fontSize: '0.8rem', margin: 0 }}>{t(lang, 'universo.mapaSenRede')}</p>
        </div>
      )}

      <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', borderStyle: 'solid', borderWidth: 1, borderColor: T.border, isolation: 'isolate' }}>
        <div ref={cont} style={{ height: 'min(56vh,460px)', width: '100%', background: T.bg3 }} />
        {estado === 'cargando' && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: T.bg3 }}>
            <p style={{ color: T.text3, fontSize: '0.85rem' }}>{t(lang, 'universo.mapaCargando')}</p>
          </div>
        )}
      </div>

      {punto && (
        <div style={{ display: 'grid', gap: '0.35rem', marginTop: '0.6rem' }}>
          {punto.itens.map((x) => {
            const cat = x.e && (cats || []).find((c) => c.id === x.e.tipo);
            return (
              <button key={(x.ev || x.e).id} onClick={() => (x.ev ? onEvento?.(x.ev) : onAbrir?.(x.e))}
                style={{ ...S.panel, padding: '0.6rem 0.8rem', minHeight: 48, textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', color: T.text, fontWeight: 700, fontSize: '0.94rem' }}>{x.ev ? x.ev.titulo : x.e.nome}</span>
                  <span style={{ color: T.text3, fontSize: '0.82rem' }}>{x.ev ? x.cando : (cat?.nome || x.e.tipo)}{(x.ev || x.e).cidade ? ` · ${(x.ev || x.e).cidade}` : ''}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
      {puntos.length === 0 && estado === 'listo' && (
        <p style={{ color: T.text3, fontSize: '0.86rem', marginTop: '0.6rem' }}>{t(lang, 'universo.mapaBaleiro')}</p>
      )}
    </div>
  );
}
