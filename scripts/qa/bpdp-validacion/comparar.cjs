'use strict';
/* Compara dos matrices de validar.cjs (antes y después) fila a fila: misma dimensión, módulo, pantalla y comprobación.
 *   node scripts/qa/bpdp-validacion/comparar.cjs <antes/matriz.json> <después/matriz.json> [salida.md]
 * Solo compara las filas que existen en las dos ejecuciones; las que faltan en una se listan aparte. */
const fs = require('node:fs');
const [fa, fd, out] = process.argv.slice(2);
if (!fa || !fd) { console.error('uso: comparar.cjs <antes/matriz.json> <después/matriz.json> [salida.md]'); process.exit(2); }
const A = JSON.parse(fs.readFileSync(fa, 'utf8')), D = JSON.parse(fs.readFileSync(fd, 'utf8'));
const key = x => [x.modulo, x.entorno, x.dimension, x.comprobacion].join(' | ');
const ma = new Map(A.matriz.map(x => [key(x), x])), md = new Map(D.matriz.map(x => [key(x), x]));
const esc = s => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const ENT = ['movil-vertical-390x844', 'movil-horizontal-844x390', 'tableta-820x1180', 'escritorio-1440x900'];
const comunes = [...md.keys()].filter(k => ma.has(k));
const cambios = comunes.filter(k => ma.get(k).estado !== md.get(k).estado);
const cuenta = (M, ks, e) => ks.filter(k => M.get(k).estado === e).length;
let s = `# Antes y después · \`${A.sha.slice(0, 8)}\` → \`${D.sha.slice(0, 8)}\`\n\n`;
s += `Generado con \`scripts/qa/bpdp-validacion/comparar.cjs\`. Filas comparables (misma comprobación en las dos ejecuciones): ${comunes.length}.\n\n`;
s += `| | Antes \`${A.sha.slice(0, 8)}\` | Después \`${D.sha.slice(0, 8)}\` |\n|---|---|---|\n`;
for (const e of ['PASS', 'FAIL', 'NOT_RUN', 'INFO']) s += `| ${e} | ${cuenta(ma, comunes, e)} | ${cuenta(md, comunes, e)} |\n`;
s += `\n## Filas que cambian de estado (${cambios.length})\n\n| Módulo | Pantalla | Dimensión | Comprobación | Antes | Después |\n|---|---|---|---|---|---|\n`;
const orden = k => { const x = md.get(k); return ENT.indexOf(x.entorno) * 10 + (x.modulo === 'blueprint' ? 0 : 1); };
for (const k of cambios.sort((a, b) => orden(a) - orden(b))) { const a = ma.get(k), d = md.get(k);
  s += `| ${d.modulo} | ${d.entorno} | ${d.dimension} | ${esc(d.comprobacion)} | ${a.estado} · ${esc(a.real)} | ${d.estado} · ${esc(d.real)} |\n`; }
const siguen = comunes.filter(k => md.get(k).estado === 'FAIL');
s += `\n## Siguen en FAIL después (${siguen.length})\n\n`;
s += siguen.length ? `| Módulo | Pantalla | Dimensión | Comprobación | Real |\n|---|---|---|---|---|\n${siguen.map(k => { const d = md.get(k); return `| ${d.modulo} | ${d.entorno} | ${d.dimension} | ${esc(d.comprobacion)} | ${esc(d.real)} |`; }).join('\n')}\n` : 'Ninguna.\n';
const soloD = [...md.keys()].filter(k => !ma.has(k)), soloA = [...ma.keys()].filter(k => !md.has(k) && ENT.includes(ma.get(k).entorno) && D.matriz.some(x => x.prueba === ma.get(k).prueba));
if (soloD.length || soloA.length) s += `\n## Sin pareja\n\nSolo después: ${soloD.length}. Solo antes, en pruebas repetidas: ${soloA.length}.\n`;
if (out) fs.writeFileSync(out, s); else process.stdout.write(s);
console.error(`comparables ${comunes.length} · cambian ${cambios.length} · siguen en FAIL ${siguen.length}`);
