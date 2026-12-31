'use strict';
/* RUBIK.md es el único documento de estado (orden del propietario, 31/12/2026). Esta prueba falla si aparece otro, si cita
   un archivo que no existe, si pierde una de las 98 capacidades o si enseña datos que no pueden estar en un repo público. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),doc=fs.readFileSync(path.join(root,'RUBIK.md'),'utf8');
const files=execFileSync('git',['-c','core.quotepath=off','ls-files','-z'],{cwd:root,encoding:'utf8',maxBuffer:64e6}).split('\0').filter(Boolean);

test('ningún otro documento de estado: solo RUBIK.md, licencias, formatos e instrucciones de cada herramienta',()=>{
  const exact=new Set(['AGENTS.md','CLAUDE.md','README.md','RUBIK.md','bpdp/README.md','tests/fixtures/README.md','tools/rubik-mcp/README.md',
    'scripts/capture/simulator-e/README.md','docs/product/sculpt-archlang-2026-12-15.md']);
  const zones=['vendor/','labs/','assets/','docs/contracts/','docs/legal/','docs/licenses/','REFERENCIAS VISUALES'];
  const extra=files.filter(f=>f.endsWith('.md')&&fs.existsSync(path.join(root,f))&&!exact.has(f)&&!zones.some(z=>f.startsWith(z)));
  assert.deepEqual(extra,[],'edita RUBIK.md en lugar de crear otro documento');
});

test('todo archivo citado existe, salvo los de ejemplo y los del historial',()=>{
  const live=doc.replace(/https:\/\/\S+/g,'').replace(/git show [0-9a-f]{40}:\S+/g,'');
  const cited=[...new Set([...live.matchAll(/`((?:[\w.-]+\/)+[\w.-]+\.(?:js|mjs|cjs|py|sh|json|html|md|txt)|[\w-]+\.(?:md|html|json))`/g)].map(m=>m[1]))];
  assert.ok(cited.length>60,`citas: ${cited.length}`);
  assert.deepEqual(cited.filter(f=>!fs.existsSync(path.join(root,f))),[]);
});

test('las 98 capacidades, una fila cada una, con un estado de la leyenda y recuento correcto',()=>{
  const rows=doc.split('\n').map(l=>l.split('|').map(x=>x.trim())).filter(c=>c.length===7&&/^[A-Z0-9]+-[0-9A-Za-z]+$/.test(c[1])&&/^`[A-Z]{2}`$/.test(c[4]));
  assert.equal(rows.length,98);assert.equal(new Set(rows.map(c=>c[1])).size,98);
  const names={RV:'Hecho',RL:'Hecho, con límites',PV:'Hecho, sin validar por un profesional',PA:'A medias',SI:'Simulado',EX:'Piloto o laboratorio',IR:'Solo piezas',ND:'No hecho',DX:'Espera decisión externa',SU:'Sustituido',RD:'Propuesto descartar'};
  const count={};for(const c of rows){const k=c[4].slice(1,3);assert.ok(names[k],c[1]);count[k]=(count[k]||0)+1;}
  for(const [k,n] of Object.entries(names))assert.ok(doc.includes(`| ${n} | ${count[k]||0} |`),`recuento de «${n}»: ${count[k]||0}`);
});

test('lo que RUBIK.md declara sin conectar no lo carga la aplicación',()=>{
  const section=doc.slice(doc.indexOf('### 6.5'),doc.indexOf('### 6.6')),table=section.split('\n').filter(l=>l.startsWith('| ')).join('\n');
  const used='js/persistence-store.js',off=[...table.matchAll(/`(js\/[\w.-]+)`/g)].map(m=>m[1]).filter(f=>f!==used),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.ok(off.length>=8);assert.ok(html.includes(used));
  assert.deepEqual(off.filter(f=>html.includes(f)),[],'ya está conectado: actualiza §6.5');
});

test('repositorio público: sin Preview, correos, chino ni referencias catastrales',()=>{
  for(const [what,re] of [['Preview',/\.vercel\.app/i],['correo',/[\w.+-]+@[\w-]+\.[a-z]{2,}/i],['chino',/[\u3400-\u9fff]/],['catastro',/\b\d{7}[A-Z]{2}\d{4}[A-Z]\d{4}[A-Z]{2}\b/]])assert.doesNotMatch(doc,re,what);
});
