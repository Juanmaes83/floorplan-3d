'use strict';
/* Convierte ensayo/<sha8>/matriz.json en MATRIZ.md (tabla por dimensión y pantalla). Sin dependencias.
 *   node scripts/qa/bpdp-validacion/informe.cjs docs/qa/bpdp-validacion/ensayo/<sha8> */
const fs = require('node:fs'), path = require('node:path');
const dir = process.argv[2]; if (!dir) { console.error('uso: informe.cjs <directorio del ensayo>'); process.exit(2); }
const r = JSON.parse(fs.readFileSync(path.join(dir, 'matriz.json'), 'utf8'));
const esc = s => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const ORDEN = ['encuadre', 'paneles', 'capas', 'real/sintético', 'salidas', 'retorno', 'misma revisión', 'idioma', 'errores'];
const ENT = ['movil-vertical-390x844', 'movil-horizontal-844x390', 'tableta-820x1180', 'escritorio-1440x900'];
const sym = e => e === 'PASS' ? 'PASS' : e === 'FAIL' ? '**FAIL**' : 'NOT_RUN';
let md = `# Matriz Blueprint 3D / Despiece 3D · ensayo sobre \`${r.sha.slice(0, 8)}\`\n\n`;
md += `> ${r.etiqueta}. Generado con \`scripts/qa/bpdp-validacion/informe.cjs\` a partir de [\`matriz.json\`](matriz.json).\n\n`;
md += `- **SHA:** \`${r.sha}\`\n- **Navegador:** ${r.navegador} · ${r.gpu}\n- **Fecha:** ${r.fecha}\n- **Totales:** ${Object.entries(r.totales).map(([k, v]) => `${k} ${v}`).join(' · ')}\n- **NOT_RUN en este entorno:** ${r.noEjecutado.join(', ')}\n`;
if (r.ejecucion) md += `- **Esta ejecución** (decide el código de salida)${r.ejecucion.solo ? ` · BPDP_VAL_SOLO=${r.ejecucion.solo}` : ''}: ${r.ejecucion.filas} filas · ${Object.entries(r.ejecucion.totales).map(([k, v]) => `${k} ${v}`).join(' · ')}${r.ejecucion.fail.length ? ` · FAIL: ${r.ejecucion.fail.map(esc).join(' ; ')}` : ''}\n`;
md += '\n';
// Resumen: dimensión × (módulo · pantalla).
const cols = []; for (const e of [...ENT, 'escritorio-1440x900']) for (const m of ['blueprint', 'despiece']) if (!cols.some(c => c.e === e && c.m === m)) cols.push({ e, m });
const cell = (d, c) => { const f = r.matriz.filter(x => x.dimension === d && x.entorno === c.e && x.modulo === c.m && x.estado !== 'NOT_RUN'); if (!f.length) return '—'; const k = f.filter(x => x.estado === 'FAIL').length; return k ? `**${k} FAIL** / ${f.length}` : `${f.length}/${f.length}`; };
md += `## Resumen\n\nComprobaciones PASS sobre las ejecutadas, por dimensión, módulo y pantalla (las filas informativas NOT_RUN no cuentan).\n\n| Dimensión | ${cols.map(c => `${c.m === 'blueprint' ? 'BP' : 'DP'} ${c.e.replace(/-\d+x\d+$/, '')}`).join(' | ')} |\n|---|${cols.map(() => '---').join('|')}|\n`;
for (const d of ORDEN) if (r.matriz.some(x => x.dimension === d)) md += `| ${d} | ${cols.map(c => cell(d, c)).join(' | ')} |\n`;
md += `\nBP = Blueprint 3D, DP = Despiece 3D.\n\n## Fallos\n\n`;
const fails = r.matriz.filter(x => x.estado === 'FAIL');
md += fails.length ? `| Módulo | Pantalla | Dimensión | Comprobación | Esperado | Real |\n|---|---|---|---|---|---|\n${fails.map(x => `| ${x.modulo} | ${x.entorno} | ${x.dimension} | ${esc(x.comprobacion)} | ${esc(x.esperado)} | ${esc(x.real)} |`).join('\n')}\n` : 'Ninguno.\n';
md += `\n## Detalle\n`;
for (const e of [...new Set(r.matriz.map(x => x.entorno))]) for (const m of ['blueprint', 'despiece']) {
  const f = r.matriz.filter(x => x.entorno === e && x.modulo === m); if (!f.length) continue;
  md += `\n### ${m === 'blueprint' ? 'Blueprint 3D' : 'Despiece 3D'} · ${e}\n\n| Dimensión | Comprobación | Esperado | Real | Estado |\n|---|---|---|---|---|\n`;
  md += f.map(x => `| ${x.dimension} | ${esc(x.comprobacion)}${x.nota ? ` <br><small>${esc(x.nota)}</small>` : ''} | ${esc(x.esperado)} | ${esc(x.real)} | ${sym(x.estado)} |`).join('\n') + '\n';
}
fs.writeFileSync(path.join(dir, 'MATRIZ.md'), md); console.log(`MATRIZ.md · ${r.matriz.length} filas · ${fails.length} FAIL`);
