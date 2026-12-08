// Lanzadores Windows del kit (RODAR-windows.bat, RENDERIZAR-windows.bat) · control del código de salida.
// G7 de Codex sobre 34b30986: con la salida bloqueada, FFmpeg 8.1.2 devolvió -13 y «if errorlevel 1» (cierto solo si el
// código es >= 1) lo dejó pasar; el lote anunció el MP4 como listo y terminó con 0. Blender puede devolver también códigos
// negativos en Windows (p. ej. 0xC0000005 = -1073741819 al caerse). Regla: cada llamada a Blender o FFmpeg va seguida, en la
// línea siguiente, de la captura del código (set "RC=!errorlevel!") y de su comparación con 0 que lleva a :fin_error.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const KIT=path.join(__dirname,'../scripts/interop/blender-kit');
const BATS=['RODAR-windows.bat','RENDERIZAR-windows.bat'];
const lineas=f=>fs.readFileSync(path.join(KIT,f),'utf8').split(/\r?\n/);
for(const f of BATS){
 test(`${f}: ningún «if errorlevel N» (no ve códigos negativos)`,()=>{
  const malas=lineas(f).map((l,i)=>[i+1,l]).filter(([,l])=>/^(?!\s*rem\b).*\bif\s+(not\s+)?errorlevel\s+-?\d/i.test(l));
  assert.deepEqual(malas,[],malas.map(([n,l])=>`${f}:${n}: ${l.trim()}`).join('\n'));});
 test(`${f}: cada llamada a Blender o FFmpeg captura su código justo después y lo compara con 0`,()=>{
  const L=lineas(f);let llamadas=0;
  L.forEach((l,i)=>{
   if(!/^\s*("%BL%"|ffmpeg\s+-y)\s/i.test(l))return;llamadas++;
   assert.match(L[i+1]||'',/^\s*set "RC=!errorlevel!"\s*$/,`${f}:${i+2} debe capturar el código tras «${l.trim().slice(0,40)}…»`);
   assert.match(L[i+2]||'',/^\s*if not "!RC!"=="0" \(.*goto :fin_error \)\s*$/,`${f}:${i+3} debe comparar el código con 0 e ir a :fin_error`);});
  assert.ok(llamadas>=(f.startsWith('RODAR')?3:3),`${f}: llamadas comprobadas ${llamadas}`);});
 test(`${f}: la expansión retardada está activa (las capturas dentro de bloques usan !errorlevel!)`,()=>{
  assert.ok(lineas(f).some(l=>/^setlocal\b.*EnableDelayedExpansion/i.test(l)));
  assert.ok(!lineas(f).some(l=>/%errorlevel%/i.test(l)),'%errorlevel% se expande al leer el bloque, no tras la llamada');});
}
test('RODAR-windows.bat: un montaje fallido nunca anuncia el MP4 ni sale con 0',()=>{
 const L=lineas('RODAR-windows.bat'),i=L.findIndex(l=>/^\s*ffmpeg\s+-y/.test(l)),listo=L.findIndex(l=>/echo Listo/.test(l));
 assert.ok(i>0&&listo===i+3,'«Listo» solo tras pasar la comparación del código de FFmpeg');
 const fin=L.findIndex(l=>/^:fin_error/.test(l));assert.ok(fin>0&&L.slice(fin).some(l=>/^exit \/b 1\s*$/.test(l)),':fin_error sale con 1');});
test('modelo de la condición: «if errorlevel 1» frente a comparar con 0',()=>{
 // semántica documentada de cmd: «if errorlevel N» es cierto si el código >= N
 const antes=c=>c>=1,ahora=c=>c!==0;
 for(const c of [-13,-1073741819,1,7,235])assert.equal(ahora(c),true,`código ${c} detectado`);
 assert.equal(antes(-13),false,'el control anterior dejaba pasar -13 (falso éxito reproducido por Codex)');
 assert.equal(ahora(0),false);});
