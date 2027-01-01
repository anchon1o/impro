// Carteis: o texto colle sempre, e todos os modelos debuxan en todos os formatos.
import { axustar, partir, sobre, azar, candoTexto, datosDeEvento, nomeFicheiro, debuxarCartel, FORMATOS, MODELOS, PALETAS } from '../src/cartel.js';

let mal = 0;
const ok = (n, c, d = '') => { console.log(`${c ? '✓' : '✗'} ${n}${c ? '' : ` — ${d}`}`); if (!c) mal++; };
const medirA = (x, k) => x.length * k * 0.5;

const r = axustar(medirA, 'A verdadeira historia de Rosalía', 900, 500, { max: 300 });
ok('colle en ancho', r.liñas.every((l) => medirA(l, r.corpo) <= 900));
ok('colle en alto', r.liñas.length * r.corpo * 1.05 <= 500);
ok('non perde palabras', r.liñas.join(' ') === 'A verdadeira historia de Rosalía');
ok('texto curto: para no máximo', axustar(medirA, 'Oh', 900, 500, { max: 200 }).corpo > 198);
ok('texto baleiro non rompe', axustar(medirA, '', 900, 500).liñas.length === 0);
ok('unha palabra longa non se parte', partir((x) => x.length * 99, 'supercalifraxilístico', 100).length === 1);
ok('texto claro sobre escuro e ao revés', sobre('#111111') === '#ffffff' && sobre('#ffffff') !== '#ffffff');
const a = azar(5), b = azar(5);
ok('mesma semente, mesmo cartel', [1, 2, 3].every(() => a() === b()));
ok('a data sae no idioma', /15 de xaneiro/.test(candoTexto({ dataInicio: '2027-01-15', hora: '21:00' }, 'gl')) && /January/.test(candoTexto({ dataInicio: '2027-01-15' }, 'en')), candoTexto({ dataInicio: '2027-01-15' }, 'gl'));
ok('sen evento, sen datos e sen erro', datosDeEvento(undefined).titulo === '' && datosDeEvento(undefined).cando === '');
ok('evento completo', datosDeEvento({ titulo: 'X', cidade: 'A Coruña' }, { lugar: { nome: 'Espazo' } }).onde === 'Espazo, A Coruña');
ok('nome de ficheiro limpo', nomeFicheiro('¡Ñandú & cía!', 'post') === 'nandu-cia-post.png');

// ⚠️ Lenzo de mentira: comproba que na historia ningún texto cae onde
// Instagram pon os seus botóns, e que ningún sae polos lados.
for (const f of FORMATOS) for (const m of MODELOS) {
  const textos = []; let corpo = 10;
  const c = new Proxy({ measureText: (x) => ({ width: x.length * corpo * 0.52 }), fillText: (x, px, py) => textos.push([x, px, py]) },
    { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { if (k === 'font') corpo = Number(/([\d.]+)px/.exec(v)[1]); o[k] = v; return true; } });
  debuxarCartel(c, { formato: f.id, modelo: m, paleta: PALETAS[0].id, datos: { serie: 'A verdadeira historia de…', titulo: 'A muller que vendeu a catedral dúas veces', cando: 'Venres 15 de xaneiro · 21:00', onde: 'Espazo Outracousa, A Coruña', prezo: 'Billeteira inversa', compania: 'Outracousa' } });
  const k = f.w / 1080;
  const fora = textos.filter(([, px, py]) => py < f.seguro[0] * k || py > f.h - f.seguro[1] * k || px < 0 || px > f.w);
  ok(`${m} · ${f.id}: todo o texto dentro`, textos.length >= 6 && !fora.length, JSON.stringify(fora));
}
process.exit(mal ? 1 : 0);
