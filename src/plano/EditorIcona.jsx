// ═══════════════════════════════════════════════════════════════════
// PLANO · editor de símbolos propios
// ═══════════════════════════════════════════════════════════════════
// Reixa de 32×32, lapis, goma, bote e conta-gotas.
//
// ⚠️ USA A MESMA CAPA DE PUNTEIRO CÁ RESTA (`usePunteiro`). Debuxar
// aquí é o mesmo problema que arrastrar un actor: un dedo que baixa, se
// move e sae. Tela por duplicado significaba arranxar cada rareza de
// iOS dúas veces.
//
// ⚠️ E o trazo vai por LIÑA, non por cela solta. Movendo o dedo rápido
// chegan menos eventos que celas percorridas: pintando só a cela do
// evento sae un punteado, non un trazo.
// ═══════════════════════════════════════════════════════════════════

import { useState, useRef, useCallback } from 'react';
import { useTheme, mkS } from '../core.jsx';
import { IconaPlano } from './iconosUI.jsx';
import { usePunteiro } from './usePunteiro.js';
import * as H from './historial.js';
import {
  LADO, PALETA_PIXEL, matrizBaleira, liña, encher, estaBaleira,
  descodificar, porCor, camiñoDe, novoSimbolo,
} from './pixeis.js';

// A cor 1 pinta co token do elemento; aquí amósase co acento do tema.
export const corPixel = (i, T) => (PALETA_PIXEL[i] === 'auto' ? T.accent : PALETA_PIXEL[i]);

// Debuxo dun símbolo. Vale para a mostra do editor, para a biblioteca e
// para o propio escenario.
export function SimboloPixel({ px, size = 32, cor = 'currentColor' }) {
  const m = typeof px === 'string' ? descodificar(px) : px;
  const grupos = porCor(m);
  return (
    <svg viewBox={`0 0 ${LADO} ${LADO}`} width={size} height={size} style={{ display: 'block' }} aria-hidden="true">
      {grupos.map((g) => (
        <path
          key={g.cor} d={camiñoDe(g.rects)}
          fill={PALETA_PIXEL[g.cor] === 'auto' ? cor : PALETA_PIXEL[g.cor]}
        />
      ))}
    </svg>
  );
}

const FERRAMENTAS = [
  { id: 'lapis', icona: 'lapis', title: 'Lapis' },
  { id: 'goma', icona: 'borrar', title: 'Goma' },
  { id: 'bote', icona: 'foco', title: 'Bote de pintura' },
];

export function EditorIcona({ inicial = null, onGardar, onCancelar }) {
  const { T } = useTheme();
  const S = mkS(T);
  const [hist, setHist] = useState(() => H.crear(inicial && inicial.px ? descodificar(inicial.px) : matrizBaleira()));
  const m = H.actual(hist);
  const [cor, setCor] = useState(1);
  const [ferramenta, setFerramenta] = useState('lapis');
  const [nome, setNome] = useState(inicial ? inicial.nome : '');
  const refCaixa = useRef(null);
  const ultima = useRef(null);

  const celaDe = (p) => ({
    x: Math.min(LADO - 1, Math.floor(p.x * LADO)),
    y: Math.min(LADO - 1, Math.floor(p.y * LADO)),
  });

  const aplicar = useCallback((mm, etiqueta) => {
    setHist((h) => H.push(h, mm, { etiqueta }));
  }, []);

  const empezar = (p) => {
    const c = celaDe(p);
    ultima.current = c;
    if (ferramenta === 'bote') { aplicar(encher(H.actual(hist), c.x, c.y, cor)); return; }
    const tinta = ferramenta === 'goma' ? 0 : cor;
    aplicar(liña(H.actual(hist), c.x, c.y, c.x, c.y, tinta), 'trazo');
  };

  const movendo = (p) => {
    if (ferramenta === 'bote') return;
    const c = celaDe(p);
    const u = ultima.current || c;
    if (c.x === u.x && c.y === u.y) return;
    ultima.current = c;
    const tinta = ferramenta === 'goma' ? 0 : cor;
    // ⚠️ Por liña desde a última cela, non por cela solta.
    setHist((h) => H.push(h, liña(H.actual(h), u.x, u.y, c.x, c.y, tinta), { etiqueta: 'trazo' }));
  };

  const rematar = () => { ultima.current = null; setHist((h) => H.pechar(h)); };

  const punteiro = usePunteiro({ refCaixa, onEmpezar: empezar, onMover: movendo, onRematar: rematar });

  const grupos = porCor(m);
  const paso = 100 / LADO;

  return (
    <div style={{ ...S.panel, padding: '0.85rem', display: 'grid', gap: '0.75rem' }}>
      <input
        value={nome} placeholder="Nome do símbolo"
        onChange={(e) => setNome(e.target.value)}
        style={{ ...S.input }}
      />

      <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {/* Lenzo */}
        <div
          ref={refCaixa}
          style={{
            width: 'min(288px, 70vw)', aspectRatio: '1 / 1',
            borderStyle: 'solid', borderWidth: 1, borderColor: T.border,
            borderRadius: 10, overflow: 'hidden', background: T.bg2,
            touchAction: 'none', flexShrink: 0,
          }}
          onPointerDown={(e) => punteiro.baixar(e)}
          {...punteiro.manexadores}
        >
          <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ display: 'block', touchAction: 'none' }}>
            {/* ⚠️ A reixa píntase con DÚAS liñas por eixo, non cun rect
                por cela: 1.024 rectángulos de guía custarían máis có
                propio debuxo. */}
            {Array.from({ length: LADO - 1 }, (_, i) => (
              <g key={i} stroke={T.border} strokeWidth="0.2" opacity="0.5">
                <path d={`M${(i + 1) * paso} 0 v100`} />
                <path d={`M0 ${(i + 1) * paso} h100`} />
              </g>
            ))}
            <g transform={`scale(${paso})`}>
              {grupos.map((g) => (
                <path key={g.cor} d={camiñoDe(g.rects)} fill={corPixel(g.cor, T)} />
              ))}
            </g>
          </svg>
        </div>

        <div style={{ display: 'grid', gap: '0.5rem', flex: 1, minWidth: 150 }}>
          <div style={{ display: 'flex', gap: '0.3rem' }}>
            {FERRAMENTAS.map((fr) => (
              <button
                key={fr.id} type="button" title={fr.title}
                onClick={() => setFerramenta(fr.id)}
                style={{
                  width: 40, height: 40, borderRadius: 10, cursor: 'pointer',
                  background: ferramenta === fr.id ? `${T.accent}1F` : T.bg3,
                  borderStyle: 'solid', borderWidth: 1,
                  borderColor: ferramenta === fr.id ? T.accent : T.border,
                  color: ferramenta === fr.id ? T.accent : T.text2,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                <IconaPlano nome={fr.icona} size={19} />
              </button>
            ))}
            <button
              type="button" title="Desfacer" disabled={!H.podeDesfacer(hist)}
              onClick={() => setHist(H.desfacer(hist))}
              style={{
                width: 40, height: 40, borderRadius: 10, background: T.bg3,
                borderStyle: 'solid', borderWidth: 1, borderColor: T.border,
                color: H.podeDesfacer(hist) ? T.text2 : T.text4,
                cursor: H.podeDesfacer(hist) ? 'pointer' : 'default',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <IconaPlano nome="desfacer" size={19} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4 }}>
            {PALETA_PIXEL.map((c, i) => (i === 0 ? null : (
              <button
                key={i} type="button" onClick={() => setCor(i)}
                title={i === 1 ? 'Cor do elemento' : `Cor ${i}`}
                style={{
                  height: 30, borderRadius: 7, cursor: 'pointer',
                  background: corPixel(i, T),
                  borderStyle: 'solid', borderWidth: cor === i ? 3 : 1,
                  borderColor: cor === i ? T.text : T.border,
                  // ⚠️ A cor 1 lévase raiada para que se vexa que non é
                  // un violeta calquera: é «a cor que teña o elemento».
                  backgroundImage: i === 1
                    ? `repeating-linear-gradient(45deg, transparent 0 4px, ${T.bg2}66 4px 8px)`
                    : undefined,
                }}
              />
            )))}
          </div>

          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
            <span style={{ color: T.text4, fontSize: '0.72rem' }}>Como se verá:</span>
            <span style={{ color: T.accent }}><SimboloPixel px={m} size={30} cor={T.accent} /></span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
        <button
          type="button" onClick={onCancelar}
          style={{ ...S.btn(T.bg4), minHeight: 40, color: T.text2 }}
        >
          Cancelar
        </button>
        {/* ⚠️ Un símbolo baleiro non se pode gardar: sería un elemento
            invisible que segue collendo os toques, e mover algo que non
            se ve é imposible de diagnosticar. */}
        <button
          type="button" disabled={estaBaleira(m)}
          onClick={() => onGardar(novoSimbolo(nome, m))}
          style={{ ...S.btn(T.ok), minHeight: 40, opacity: estaBaleira(m) ? 0.45 : 1 }}
        >
          Gardar símbolo
        </button>
      </div>
    </div>
  );
}
