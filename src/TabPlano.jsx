// ═══════════════════════════════════════════════════════════════════
// tabs/TabPlano.jsx
// ═══════════════════════════════════════════════════════════════════
// A porta de Plano. Tres pantallas:
//
//   modo  →  lista  →  editor
//
// ⚠️ AO ENTRAR ESCÓLLESE SEMPRE MODO. Non hai un por defecto e non se
// recorda entre sesións a propósito: escénico e técnico teñen
// ferramentas distintas que non se mesturan NUNCA, e abrir directo no
// que usaches a última vez fai que alguén empece a colocar micrófonos
// crendo que está colocando actores.
//
// ⚠️ O modo é estado DESTA PANTALLA, non do documento (decisión B). Un
// plano ten sempre as dúas capas: o mesmo escenario onde se move a
// xente é onde van os micros. `modoUltimo` gárdase só para volver por
// onde ías, e non ten efecto ningún nos datos.
//
// PL1b traerá o editor. De momento a lista xa crea, renomea, duplica e
// borra planos, en local e na conta.
// ═══════════════════════════════════════════════════════════════════

import { useState, useEffect, useCallback } from 'react';
import { useTheme, useAuth, useLang, mkS, t } from '../core.jsx';
import * as almacen from '../plano/almacen.js';
import { resumo } from '../plano/modelo.js';
import { IconaPlano } from '../plano/iconosUI.jsx';
import { EditorPlano } from '../plano/EditorPlano.jsx';

// ⚠️ Iconos propios, non emojis. 🎭 é o emoji da propia ImproApp:
// dentro dunha pantalla que xa está na app non distingue nada.
// I02 · As cadeas saen de `textos.js` por `t()`. As claves gárdanse
// aquí e resólvense ao renderizar, non ao declarar: se se resolvesen
// aquí, quedarían conxeladas no idioma que houbese ao cargar o módulo e
// cambiar de idioma non faría nada.
const MODOS = [
  { id: 'escenico', icona: 'escenico', k: 'plano.escenico', kDesc: 'plano.escenicoDesc', cor: 'accent' },
  { id: 'tecnico', icona: 'tecnico', k: 'plano.tecnico', kDesc: 'plano.tecnicoDesc', cor: 'info' },
];

function SelectorModo({ T, S, lang, onEscoller }) {
  return (
    <div>
      <p style={{ color: T.text2, fontSize: '0.88rem', lineHeight: 1.6, margin: '0 0 1.25rem' }}>
        {t(lang, 'plano.escollerModo')}
      </p>
      <div style={{ display: 'grid', gap: '0.85rem', gridTemplateColumns: 'repeat(auto-fit,minmax(min(240px,100%),1fr))' }}>
        {MODOS.map((m) => (
          <button
            key={m.id}
            onClick={() => onEscoller(m.id)}
            style={{
              ...S.panel,
              textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit',
              borderStyle: 'solid', borderWidth: 1.5, borderColor: `${T[m.cor]}44`,
              background: `${T[m.cor]}0F`, minHeight: 130,
              display: 'flex', flexDirection: 'column', gap: '0.4rem',
            }}
          >
            <span style={{ color: T[m.cor] }}><IconaPlano nome={m.icona} size={30} /></span>
            <span style={{ color: T[m.cor], fontWeight: 800, fontSize: '1rem' }}>{t(lang, m.k)}</span>
            <span style={{ color: T.text3, fontSize: '0.82rem', lineHeight: 1.45 }}>{t(lang, m.kDesc)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function FichaPlano({ plano, T, S, lang, onAbrir, onRenomear, onDuplicar, onBorrar }) {
  const r = resumo(plano);
  return (
    <div style={{
      ...S.panel, padding: '0.85rem 1rem',
      display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap',
    }}
    >
      <button
        onClick={onAbrir}
        style={{
          flex: '1 1 180px', minWidth: 0, textAlign: 'left', background: 'none',
          border: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit',
        }}
      >
        <p style={{
          color: T.text, fontWeight: 700, margin: '0 0 0.2rem', fontSize: '0.95rem',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}
        >
          {plano.nome}
        </p>
        <p style={{ color: T.text3, fontSize: '0.75rem', margin: 0 }}>
          {r.actores === 1 ? t(lang, 'comun.unhaPersoa') : t(lang, 'comun.persoas', { n: r.actores })}
          {r.tecnicos > 0 && ` · ${t(lang, 'plano.tecnicos', { n: r.tecnicos })}`}
          {/* ⚠️ «estático» e «4 momentos» non son dous tipos de plano:
              é o mesmo obxecto con máis ou menos momentos. */}
          {' · '}{r.animado ? t(lang, 'plano.momentos', { n: r.momentos }) : t(lang, 'plano.estatico')}
          {plano.local && <span style={{ color: T.text4 }}> · {t(lang, 'plano.soAqui')}</span>}
        </p>
      </button>
      <div style={{ display: 'flex', gap: '0.3rem', flexShrink: 0 }}>
        {[
          { k: 'ren', txt: '✎', tit: t(lang, 'comun.renomear'), on: onRenomear },
          { k: 'dup', txt: '⧉', tit: t(lang, 'comun.duplicar'), on: onDuplicar },
          { k: 'bor', txt: '🗑', tit: t(lang, 'comun.borrar'), on: onBorrar, cor: T.danger },
        ].map((b) => (
          <button
            key={b.k} onClick={b.on} title={b.tit}
            style={{
              background: T.bg3, borderStyle: 'solid', borderWidth: 1, borderColor: T.border,
              borderRadius: 8, minHeight: 38, minWidth: 38, cursor: 'pointer',
              color: b.cor || T.text3, fontSize: '0.85rem', fontFamily: 'inherit',
            }}
          >
            {b.txt}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TabPlano() {
  const { T } = useTheme();
  const S = mkS(T);
  const { logueado, user } = useAuth();
  const { lang } = useLang() || {};
  const [modo, setModo] = useState(null);
  const [planos, setPlanos] = useState([]);
  const [motivo, setMotivo] = useState('cargando');
  const [aberto, setAberto] = useState(null);

  const recargar = useCallback(async () => {
    setMotivo('cargando');
    const r = await almacen.listar(logueado);
    setPlanos(r.planos);
    // ⚠️ Cargando, baleiro e sen conexión son TRES estados distintos.
    // Amosar «non tes planos» cando o que fallou foi a rede é o que
    // fai que alguén pense que perdeu o traballo.
    setMotivo(r.motivo || null);
  }, [logueado]);

  useEffect(() => { if (modo) recargar(); }, [modo, recargar]);

  const crear = async () => {
    const nome = prompt(t(lang, 'plano.nomeDoPlano'), t(lang, 'plano.planoNovo'));
    if (nome === null) return;
    const p = almacen.novoPlano(nome.trim() || t(lang, 'plano.planoNovo'));
    await almacen.gardar({ ...p, modoUltimo: modo }, { logueado, userId: user?.id });
    recargar();
  };

  const renomear = async (p) => {
    const nome = prompt(t(lang, 'plano.nomeDoPlano'), p.nome);
    if (nome === null || !nome.trim()) return;
    await almacen.gardar({ ...p, nome: nome.trim() }, { logueado, userId: user?.id });
    recargar();
  };

  const duplicar = async (p) => {
    if (p.local) almacen.duplicarLocal(p.id);
    else await almacen.gardar({ ...p, id: undefined, nome: `${p.nome} (copia)` }, { logueado, userId: user?.id });
    recargar();
  };

  const borrar = async (p) => {
    if (!confirm(t(lang, 'plano.borrarConfirma', { nome: p.nome }))) return;
    await almacen.borrar(p);
    recargar();
  };

  if (aberto) {
    // ⚠️ O editor SUBSTITÚE á lista, non se amosa debaixo. O escenario
    // ten que coller o 78-80 % do oco; deixar a lista enriba comíallo.
    return (
      <EditorPlano
        planoInicial={aberto}
        capa={modo}
        onGardar={async (p) => {
          const r = await almacen.gardar({ ...p, modoUltimo: modo }, { logueado, userId: user?.id });
          // ⚠️ Ao gardar por primeira vez na conta, Postgres asígnalle un
          // uuid distinto do id local. Hai que quedarse co que volve, ou
          // o seguinte gardado crea unha fila nova cada vez.
          if (r && r.plano) setAberto(r.plano);
          recargar();
        }}
        onSaír={() => { setAberto(null); recargar(); }}
      />
    );
  }

  if (!modo) {
    return (
      <div>
        <h2 style={{ ...S.t.h2, color: T.text, margin: '0 0 0.5rem' }}>{t(lang, 'plano.titulo')}</h2>
        <SelectorModo T={T} S={S} lang={lang} onEscoller={setModo} />
      </div>
    );
  }

  const info = MODOS.find((m) => m.id === modo);

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <button
          onClick={() => { setModo(null); setAberto(null); }}
          title={t(lang, 'plano.cambiarModo')}
          style={{
            background: T.bg3, borderStyle: 'solid', borderWidth: 1, borderColor: T.border,
            borderRadius: 8, minHeight: 38, padding: '0 0.7rem', cursor: 'pointer',
            color: T.text3, fontSize: '0.8rem', fontFamily: 'inherit',
          }}
        >
          ‹
        </button>
        <span style={{ color: T[info.cor], display: 'flex' }}><IconaPlano nome={info.icona} size={20} /></span>
        <span style={{ color: T[info.cor], fontWeight: 800, fontSize: '1rem', flex: 1, minWidth: 0 }}>{t(lang, info.k)}</span>
        <button
          onClick={crear}
          style={{ ...S.btn(T[info.cor]), minHeight: 38, padding: '0 0.9rem', fontSize: '0.8rem' }}
        >
          + {t(lang, 'comun.novo')}
        </button>
      </div>

      {motivo === 'cargando' && (
        <p style={{ color: T.text4, fontSize: '0.85rem', textAlign: 'center', padding: '2rem 0' }}>{t(lang, 'comun.cargando')}</p>
      )}

      {/* ⚠️ 'erro' e 'sen-conexion' teñen que tratarse OS DOUS. Se só se
          contempla un, o outro non pinta nada e queda a pantalla en
          branco: é o que pasaría se aínda non se executou
          `supabase_planos.sql`, que devolve 'erro', non 'sen-conexion'. */}
      {(motivo === 'sen-conexion' || motivo === 'erro') && (
        <div style={{ ...S.panel, textAlign: 'center' }}>
          <p style={{ color: T.danger, fontSize: '0.88rem', margin: '0 0 0.75rem' }}>
            {t(lang, 'plano.senConexion')}
          </p>
          <button onClick={recargar} style={{ ...S.btn(T.accent), minHeight: 38 }}>↻ {t(lang, 'comun.reintentar')}</button>
        </div>
      )}

      {motivo === 'baleiro' && (
        <div style={{ ...S.panel, textAlign: 'center', padding: '3rem 1rem' }}>
          <div style={{ color: T[info.cor], display: 'flex', justifyContent: 'center', marginBottom: '0.75rem' }}>
            <IconaPlano nome={info.icona} size={44} />
          </div>
          <p style={{ color: T.text2, fontWeight: 700, margin: '0 0 0.5rem', fontSize: '0.95rem' }}>
            {t(lang, 'plano.senPlanos')}
          </p>
          <p style={{ color: T.text3, fontSize: '0.82rem', margin: 0 }}>
            {t(lang, logueado ? 'plano.senPlanosConta' : 'plano.senPlanosLocal')}
          </p>
        </div>
      )}

      {!motivo && (
        <div style={{ display: 'grid', gap: '0.6rem' }}>
          {planos.map((p) => (
            <FichaPlano
              key={p.id} plano={p} T={T} S={S} lang={lang}
              onAbrir={() => setAberto(p)}
              onRenomear={() => renomear(p)}
              onDuplicar={() => duplicar(p)}
              onBorrar={() => borrar(p)}
            />
          ))}
        </div>
      )}

    </div>
  );
}
