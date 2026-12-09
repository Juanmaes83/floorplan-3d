// «Desde el paisaje» · banco/comparar.sh (hallazgo de Codex sobre 512741aa, 09/12): con un fallo de Blender en los seis pares y en la
// vista de revisión, el script terminaba con código 0. Aquí, con un Blender SIMULADO en una carpeta temporal (sin rodaje real ni
// archivos privados), se comprueba que:
// - un fallo en un fotograma o en la vista da código 1 y una línea FALLO con el lado y el fotograma (o la vista) y su log;
// - Blender con código 0 pero sin imagen también es un fallo;
// - la ejecución correcta da código 0 y «COMPARATIVA COMPLETA»;
// - una senda omitida por los datos (el kit declara «sin senda propuesta») es el resultado del caso, no un fallo: código 0.
const {test}=require('node:test'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const SH=path.join(__dirname,'../docs/qa/pelicula-efectos/desde-el-paisaje/05-calidad-suelo/banco/comparar.sh');
const FALSO=path.join(path.dirname(SH),'blender-simulado.sh');
const bash=spawnSync('bash',['--version']).status===0;
function corre(env){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'comparar-'));const bl=path.join(dir,'blender-simulado.sh');
  fs.copyFileSync(FALSO,bl);fs.chmodSync(bl,0o755);const caso=path.join(dir,'zip');fs.mkdirSync(caso);
  const r=spawnSync('bash',[SH],{cwd:caso,encoding:'utf8',env:{...process.env,BLENDER:bl,CAMARA:'camara-B.json',SIM_FALLA:'',SIM_ACCESO:'propuesta',...env}});
  const res=fs.readFileSync(path.join(caso,'comparar-resultado.txt'),'utf8');fs.rmSync(dir,{recursive:true,force:true});
  return {code:r.status,out:r.stdout,res,fallos:res.split('\n').filter(l=>l.startsWith('FALLO'))};
}
const opt={skip:!bash&&'sin bash'};
test('fallo de Blender en todo: código 1 y siete FALLO identificados con su log',opt,()=>{
  const r=corre({SIM_FALLA:'todo'});assert.equal(r.code,1);assert.equal(r.fallos.length,7);
  for(const lado of ['despues','antes'])for(const f of [60,200,263])
    assert.ok(r.fallos.some(l=>l.includes(`lado=${lado} fotograma=${f} rc=1`)&&l.includes(`log=log-${lado}-revision-${f}.txt`)),`${lado} f${f}`);
  assert.ok(r.fallos.some(l=>l.startsWith('FALLO vista=acceso rc=1')&&l.includes('log=log-vista-acceso-revision.txt')));
  assert.match(r.res,/COMPARATIVA INCOMPLETA: 7 fallos/);assert.equal(r.out,r.res,'la salida y comparar-resultado.txt coinciden');
});
test('fallo en un fotograma: código 1 y solo ese fotograma como FALLO',opt,()=>{
  const r=corre({SIM_FALLA:'despues:200'});assert.equal(r.code,1);assert.equal(r.fallos.length,1);
  assert.match(r.fallos[0],/^FALLO lado=despues fotograma=200 rc=1 .*falta despues-revision\/frames\/f0200\.png.* log=log-despues-revision-200\.txt$/);
  assert.match(r.res,/fallo simulado de Blender \(despues f200\)/,'cola del log en el registro');
  assert.match(r.res,/COMPARATIVA INCOMPLETA: 1 fallos y 6 renders correctos/);
});
test('fallo en la vista de revisión: código 1 y FALLO de la vista con su log',opt,()=>{
  const r=corre({SIM_FALLA:'vista'});assert.equal(r.code,1);assert.equal(r.fallos.length,1);
  assert.match(r.fallos[0],/^FALLO vista=acceso rc=1 .*log=log-vista-acceso-revision\.txt$/);
});
test('Blender sale con 0 pero no deja la imagen: es un fallo',opt,()=>{
  const r=corre({SIM_FALLA:'mudo:antes:263'});assert.equal(r.code,1);
  assert.match(r.fallos[0],/^FALLO lado=antes fotograma=263 rc=0 \(Blender salió con 0 pero falta la imagen/);
});
test('ejecución correcta: código 0, siete OK y COMPARATIVA COMPLETA',opt,()=>{
  const r=corre({});assert.equal(r.code,0);assert.equal(r.fallos.length,0);
  assert.equal(r.res.split('\n').filter(l=>l.startsWith('OK ')).length,7);
  assert.match(r.res,/ACCESO: senda propuesta/);assert.match(r.res,/COMPARATIVA COMPLETA: 7 renders correctos, 0 fallos/);
});
test('senda omitida por los datos: resultado del caso con su motivo, no un fallo (código 0)',opt,()=>{
  const r=corre({SIM_ACCESO:'omitida'});assert.equal(r.code,0);assert.equal(r.fallos.length,0);
  assert.match(r.res,/^CASO  vista=acceso rc=0 sin imagen: RESULTADO DEL CASO, no es un fallo de Blender \(sin senda propuesta · motivo: la calle elegida no lleva acera en el modelo de RUBIK\)/m);
  assert.match(r.res,/COMPARATIVA COMPLETA: 6 renders correctos, 0 fallos/);
});
