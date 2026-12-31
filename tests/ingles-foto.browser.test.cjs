'use strict';
// Bloque 2 · «Reformar desde fotografía» en inglés: el diálogo entero (que se construye al cargar), sus errores, la simulación
// completa, cancelada y fallida, el rótulo dentro de la imagen, el registro y el acceso privado. En español no cambia nada.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),K=require('./ingles-kit.cjs');
let kit;test.before(async()=>{kit=await K.start();});test.after(()=>kit?.stop());
const photo=(p,w=800,h=600)=>p.evaluate(([w,h])=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#cba';x.fillRect(0,0,w,h);return c.toDataURL('image/png').split(',')[1];},[w,h]).then(b=>({name:'room.png',mimeType:'image/png',buffer:Buffer.from(b,'base64')}));
const D='#photoReformDialog';
// Lo que RUBIK dibuja dentro de la imagen no se lee en el documento: se escucha al pintarlo.
const ink=p=>p.evaluate(()=>{window.pintado=[];const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){window.pintado.push(String(t));return f.call(this,t,...a);};});
const settled=(p,st)=>p.waitForFunction(s=>window.RubikPhotoReform.state?.status===s,st);

for(const size of [{width:1440,height:900},{width:390,height:844}])test(`reformar desde fotografía en inglés · ${size.width}`,{timeout:180000},async t=>{
 const {p,errors,read,screen,english,area}=await K.open(t,kit,{size});await ink(p);
 await area('deliver');await p.waitForSelector('.professional-card[data-module="images"] #photoReformCard',{state:'attached'});await screen('.photo-reform-card-entry','tarjeta de Entregar');await screen('#photoReformMenu','menú');
 await p.evaluate(()=>RubikPhotoReform.open());await screen(D,'recién abierto');assert.match(await p.locator('#photoReformProvider').innerText(),/BLOCKED/);assert.equal(await p.locator('#photoReformProvider li').count(),4);
 // Archivos que no valen, uno por cada motivo.
 for(const [n,f] of [['vacío',{name:'a.png',mimeType:'image/png',buffer:Buffer.alloc(0)}],['formato',{name:'a.png',mimeType:'image/png',buffer:Buffer.from('nothing here')}],['pesado',{name:'a.png',mimeType:'image/png',buffer:Buffer.alloc(10*1024*1024+1,1)}],['dañado',{name:'a.jpg',mimeType:'image/jpeg',buffer:Buffer.from([0xff,0xd8,0xff,0,0,0,0,0,0,0,0,0])}],['pequeña',await photo(p,100,100)],['enorme',await photo(p,8100,400)]]){
  await p.setInputFiles('#photoReformFile',f);await p.waitForFunction(()=>document.querySelector('#photoReformFileError').textContent);await screen(D,'archivo '+n);}
 await p.setInputFiles('#photoReformFile',await photo(p));await p.waitForSelector('#photoReformOriginal:not([hidden])');
 for(const i of await p.evaluate(()=>RubikPhotoReformCore.INTENTS.map(x=>x.id))){await p.selectOption('#photoReformIntent',i);await screen(D,'intención '+i);}
 await p.selectOption('#photoReformIntent','floor');await p.selectOption('#photoReformAlternatives','3');
 await p.locator('#photoReformSimulate').click();assert.match(await p.locator('#photoReformStatus').innerText(),/consent/);await screen(D,'sin consentimiento');
 await p.check('#photoReformConsent');assert.equal(await p.locator('#photoReformStatus').textContent(),'','al consentir se retira el aviso');
 await p.locator('#photoReformSimulate').click();await screen(D,'en marcha');await settled(p,'done');await screen(D,'terminada');
 await p.locator('.photo-reform-alt-pick').nth(1).click();await screen(D,'otra alternativa');
 await p.selectOption('#photoReformScenario','error');await p.locator('#photoReformSimulate').click();await settled(p,'error');await screen(D,'fallida');
 await p.selectOption('#photoReformScenario','slow');await p.locator('#photoReformSimulate').click();await p.locator('#photoReformCancel').click();await settled(p,'cancelled');await screen(D,'cancelada');
 await p.locator('#photoReformDiscard').click();await p.locator('#photoReformTrace summary').click();await screen(D,'descartada y registro');
 const [log]=await Promise.all([p.waitForEvent('download'),p.locator('#photoReformTraceDownload').click()]);english([JSON.parse(fs.readFileSync(await log.path(),'utf8')).note],'registro descargado');
 english(await p.evaluate(()=>[...new Set(pintado)]),'rótulo dentro de la imagen');assert.ok((await p.evaluate(()=>pintado)).some(x=>/SIMULATION/.test(x)));
 await p.locator(D+' [data-photo-beta-access] summary').click();await p.locator(D+' [data-photo-beta-access] button').click();await screen(D,'acceso privado');
 if(size.width<1000)assert.equal(await p.evaluate(()=>{const d=document.querySelector('#photoReformDialog');return d.scrollWidth-d.clientWidth;}),0,'no se desborda');
 // Los avisos de un proveedor (hoy bloqueado) y de la puerta tampoco quedan en español.
 english(await p.evaluate(()=>[...Object.values(RubikPhotoReformProvider.MESSAGES),...RubikPhotoReformCore.gate({mode:'x'}).reasons,...['a',1,{amount:2,currency:'USD'}].flatMap(cost=>Object.values(RubikPhotoReformCore.label({kind:'generated',provider:{name:'Acme'},cost})).filter(x=>typeof x==='string'))]),'avisos del proveedor');
 await p.locator('#photoReformClose').click();assert.deepEqual(errors,[]);
});

test('reformar desde fotografía: en español no cambia y el idioma se cambia sin recargar',{timeout:120000},async t=>{
 const {p,errors,read,screen}=await K.open(t,kit,{lang:'es'});await ink(p);
 await p.evaluate(()=>RubikPhotoReform.open());const all=(await read(D)).join('\n');
 for(const x of ['Reformar desde fotografía','1 · Fotografía','Cambiar el suelo','2 alternativas','Proveedor real: BLOQUEADO','No hay un proveedor real configurado en este servidor.','Entiendo que el resultado es una imagen ilustrativa, no medible, y doy mi consentimiento para procesar esta foto.','Nada todavía: elige una foto válida y una intención.','Acceso a beta privada','Verificar'])assert.ok(all.includes(x),x);
 await p.setInputFiles('#photoReformFile',await photo(p));await p.waitForSelector('#photoReformOriginal:not([hidden])');await p.selectOption('#photoReformIntent','light');await p.check('#photoReformConsent');await p.locator('#photoReformSimulate').click();await settled(p,'done');
 const end=(await read(D)).join('\n');for(const x of ['SIMULACIÓN · no generada por IA. Imagen ilustrativa, no medible. Coste: no aplica (no se ha llamado a ningún proveedor).','Simulación terminada: 1 alternativa(s), rotuladas como SIMULACIÓN. No se ha llamado a ningún proveedor.','La intención: Más luz y orden'])assert.ok(end.includes(x),x);
 assert.ok((await p.evaluate(()=>pintado)).includes('SIMULACIÓN · no generada por IA'));
 await p.locator('#photoReformClose').click();await p.evaluate(()=>{setLang('en');RubikPhotoReform.open();});await screen(D,'tras cambiar a inglés');
 await p.locator('#photoReformClose').click();await p.evaluate(()=>{setLang('es');RubikPhotoReform.open();});assert.equal((await read(D)).join('\n'),all,'al volver al español queda exactamente igual');assert.deepEqual(errors,[]);
});
