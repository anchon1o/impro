// ═══════════════════════════════════════════════════════════════════
// PROBAS · corredor
// ═══════════════════════════════════════════════════════════════════
// Corre todos os `probas/test_*` e resume. Devolve código de saída
// distinto de cero se algo falla, que é o que fai que GitHub marque o
// commit en vermello.
//
//   node probas/correr.mjs
//
// ⚠️ En Node, non en bash: así vale igual desde a terminal, desde
// GitHub Actions e desde calquera sitio, sen depender do intérprete.
// ═══════════════════════════════════════════════════════════════════

import { readdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const aquí = dirname(fileURLToPath(import.meta.url));
const raíz = join(aquí, '..');

const ficheiros = readdirSync(aquí)
  .filter((n) => /^test_.*\.(mjs|jsx)$/.test(n))
  .sort();

const correr = (f) => new Promise((resolve) => {
  const p = spawn(process.execPath, [
    '--import', './probas/dom.mjs',
    '--experimental-loader', './probas/loader.mjs',
    join('probas', f),
  ], { cwd: raíz });
  let saída = '';
  p.stdout.on('data', (d) => { saída += d; });
  p.stderr.on('data', (d) => { saída += d; });
  p.on('close', (código) => resolve({ f, código, saída }));
});

const limpar = (s) => s.split('\n')
  .filter((l) => !/ExperimentalWarning|trace-warnings|register\(/.test(l))
  .join('\n');

let casos = 0;
let fallidos = 0;
const rotos = [];

for (const f of ficheiros) {
  // eslint-disable-next-line no-await-in-loop
  const r = await correr(f);
  const saída = limpar(r.saída);
  const n = (saída.match(/^✓ /gm) || []).length;
  const mal = (saída.match(/^✗ /gm) || []).length;
  casos += n + mal;
  if (r.código !== 0 || mal > 0) {
    fallidos += 1;
    rotos.push({ f, saída });
    console.log(`✗ ${f}  (${n} ben, ${mal} mal)`);
  } else {
    console.log(`✓ ${f}  (${n})`);
  }
}

if (rotos.length) {
  console.log('\n── Detalle ─────────────────────────────────────────');
  rotos.forEach(({ f, saída }) => {
    console.log(`\n▸ ${f}`);
    saída.split('\n').filter((l) => l.startsWith('✗') || /Error|error:/.test(l)).slice(0, 12)
      .forEach((l) => console.log(`   ${l}`));
  });
}

console.log(`\n── ${ficheiros.length} ficheiros · ${casos} casos · ${fallidos} con fallos`);
process.exit(fallidos ? 1 : 0);
