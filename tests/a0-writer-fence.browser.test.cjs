'use strict';
/* A0 · Puerta de escritores (contrato F0.2c R1 §3, pruebas R1-T01–T04). Navegador REAL (Chromium): editor completo,
   IndexedDB, localStorage, BroadcastChannel, eventos `storage` y descargas reales. Se ejecuta en el origen normal
   (localStorage es la autoridad de las cinco claves) y en el origen aislado de F0.2b (autoridad IndexedDB). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises');
const K=require('./photo-project/kit.cjs');
const ORIGINS=[['normal','127.0.0.1'],['F0.2b activo','f0-2b.localhost']];
const LIB='rubik-sota-project-library-v1',PROJECT='rubik-sota-floorplan-project-v1';
let env;
test.before(async()=>{env=await K.start();});
test.after(async()=>{await env?.stop();});
const at=(host)=>({...env,base:env.base.replace('127.0.0.1',host)});
const authorityOn=page=>page.evaluate(()=>!!window.FloorPlanPersistenceEditor?.session);
// Lo guardado de verdad: localStorage (origen normal) o la autoridad IndexedDB (F0.2b), sin pasar por la puerta.
const stored=page=>page.evaluate(async([LIB,PROJECT])=>{
  if(window.FloorPlanPersistenceEditor?.session){const P=FloorPlanPersistence,db=await P.open();try{const {revision,docs}=await P.load(db);return {revision,lib:docs.get(LIB)??null,project:docs.get(PROJECT)??null};}finally{db.close();}}
  return {revision:null,lib:localStorage.getItem(LIB),project:localStorage.getItem(PROJECT)};},[LIB,PROJECT]);
const flush=page=>page.evaluate(async()=>{const s=window.FloorPlanPersistenceEditor?.session;if(!s)return null;const st=await s.flush();return {status:st.status,code:st.error?.code||null};});
// Un cambio real del editor, por su camino de confirmación (validación, deshacer, guardado).
const rename=(page,name)=>page.evaluate(n=>FloorPlanApp.applyExtension(p=>({ok:true,project:{...p,name:n}})),name);
const banner=page=>page.evaluate(()=>{const b=document.getElementById('a0Banner');return b?{state:b.dataset.state,text:b.innerText,role:b.getAttribute('role')}:null;});

for(const [label,host] of ORIGINS){
  test(`R1-T01 · ${label}: otra pestaña sube la versión de la base de imágenes; esta cierra su conexión, no bloquea y avisa`,{timeout:120000},async()=>{
    const {context,page,watch}=await K.editor(at(host));
    try{
      await page.evaluate(()=>FloorPlanImages.keys()); // conexión abierta en esta pestaña
      const other=await context.newPage();await other.goto(at(host).base+'tests/fixtures/manual-plan.png');
      const upgraded=await other.evaluate(()=>new Promise(res=>{const r=indexedDB.open('rubik-sota-images-v1',2);let blocked=false;
        r.onblocked=()=>{blocked=true;};r.onupgradeneeded=()=>{};r.onsuccess=()=>{r.result.close();res({ok:true,blocked});};r.onerror=()=>res({ok:false,blocked});
        setTimeout(()=>res({ok:false,blocked,timeout:true}),8000);}));
      assert.deepEqual(upgraded,{ok:true,blocked:false},'la subida de versión no queda bloqueada por esta pestaña');
      await page.waitForFunction(()=>document.getElementById('a0Banner')?.dataset.state==='outdated');
      const b=await banner(page);assert.equal(b.role,'alert');assert.match(b.text,/Estado de tus datos/);assert.match(b.text,/Qué hacer/);
      const put=await page.evaluate(()=>FloorPlanImages.put([['img_a0',new Blob([new Uint8Array([1])])]]).then(()=>'escrito',e=>e.code||e.message));
      assert.notEqual(put,'escrito','una pestaña desactualizada no escribe imágenes');
      assert.deepEqual(watch.errors,[]);
    }finally{await context.close();}
  });

  test(`R1-T02 · ${label}: con una época mayor ningún escritor confirma; los cambios siguen en la pestaña y se exportan`,{timeout:120000},async()=>{
    const {context,page,watch}=await K.editor(at(host));
    try{
      await rename(page,'A0 antes');await flush(page);
      const before=await stored(page);assert.match(before.project||before.lib||'',/A0 antes/);
      await page.evaluate(()=>FloorPlanImages.put([['img_a0_huerfana',new Blob([new Uint8Array([1])])]]));
      // Otra pestaña (con F0.2c) anuncia la época 2: llega por el evento storage y el BroadcastChannel.
      const other=await context.newPage();await other.goto(at(host).base+'tests/fixtures/manual-plan.png');
      await other.addScriptTag({path:require('node:path').join(K.ROOT,'js/schema-epoch.js')});
      await other.evaluate(()=>FloorPlanSchemaEpoch.announce(2));
      await page.waitForFunction(()=>document.getElementById('a0Banner')?.dataset.state==='outdated');
      await rename(page,'A0 después');
      const f=await flush(page);if(f)assert.equal(f.code,'schema-outdated');
      const after=await stored(page);
      assert.equal(after.project,before.project,'el proyecto guardado no cambia');assert.equal(after.lib,before.lib,'la biblioteca guardada no cambia');
      assert.equal(after.revision,before.revision,'ninguna revisión nueva');
      assert.equal(await page.evaluate(()=>FloorPlanApp.project.name),'A0 después','el cambio sigue en la pestaña');
      // Ni imágenes ni recogida.
      const put=await page.evaluate(()=>FloorPlanImages.put([['img_a0_nueva',new Blob([new Uint8Array([2])])]]).then(()=>'escrito',e=>e.code));
      assert.equal(put,'schema-outdated');
      await page.evaluate(()=>FloorPlanTraceUI.cleanup());
      assert.ok((await page.evaluate(()=>FloorPlanImages.keys())).includes('img_a0_huerfana'),'la recogida no borra nada');
      // Exportación de emergencia desde el aviso: contiene el cambio no guardado.
      const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('#a0Banner button',{hasText:'Exportar copia de emergencia'}).click()]);
      const body=await fs.readFile(await dl.path(),'utf8');assert.match(body,/A0 después/,'la copia incluye el cambio retenido');
      assert.deepEqual(watch.errors,[]);
    }finally{await context.close();}
  });

  test(`R1-T02b · ${label}: marcador ilegible → estado indeterminado, se falla cerrado`,{timeout:120000},async()=>{
    const {context,page,watch}=await K.editor(at(host));
    try{
      await rename(page,'A0 base');await flush(page);const before=await stored(page);
      await page.evaluate(k=>{localStorage.setItem(k,'{dañado');},'rubik-sota-schema-epoch-v1');
      await page.evaluate(()=>window.dispatchEvent(new StorageEvent('storage',{key:'rubik-sota-schema-epoch-v1'})));
      await page.waitForFunction(()=>document.getElementById('a0Banner')?.dataset.state==='indeterminate');
      await rename(page,'A0 indeterminado');await flush(page);
      const after=await stored(page);assert.equal(after.project,before.project);assert.equal(after.lib,before.lib);
      assert.deepEqual(watch.errors,[]);
    }finally{await context.close();}
  });

  test(`R1-T04 · ${label}: con la misma época nada cambia y se registra el escritor`,{timeout:120000},async()=>{
    const {context,page,watch}=await K.editor(at(host));
    try{
      await rename(page,'A0 igual');const f=await flush(page);if(f)assert.equal(f.status,'saved');
      const s=await stored(page);assert.match(s.project||s.lib||'',/A0 igual/);
      assert.equal(await banner(page),null,'sin aviso');
      const seen=await page.evaluate(async()=>{const S=window.FloorPlanPersistenceEditor?.session;
        if(S){const db=await FloorPlanPersistence.open();try{return await new Promise(r=>{const g=db.transaction('meta').objectStore('meta').get('writersSeen:1');g.onsuccess=()=>r(!!g.result?.at);});}finally{db.close();}}
        return !!JSON.parse(localStorage.getItem('rubik-sota-writers-seen-v1')||'{}')[1];});
      assert.equal(seen,true,'evidencia de convivencia registrada');
      // La evidencia no muta localStorage en escrituras sin cambios ni más de una vez al día (CI: capture-3d, plantillas).
      if(!(await authorityOn(page))){const snap=()=>page.evaluate(()=>localStorage.getItem('rubik-sota-writers-seen-v1'));const s1=await snap();
        assert.match(JSON.parse(s1)[1],/^\d{4}-\d{2}-\d{2}$/,'granularidad de día');
        await page.evaluate(()=>FloorPlanPersistenceEditor.storage.setItem('rubik-sota-floorplan-project-v1',localStorage.getItem('rubik-sota-floorplan-project-v1')));
        await rename(page,'A0 igual 2');assert.equal(await snap(),s1,'ni una escritura idéntica ni otra del mismo día reescriben el registro');}
      assert.deepEqual(watch.errors,[]);
    }finally{await context.close();}
  });
}

// R1-T03 · la época de la autoridad se lee DENTRO de la transacción de confirmación: una conmutación concurrente queda
// antes (la confirmación se rechaza) o después (la confirmación entra con la época anterior), nunca mezclada.
test('R1-T03 · F0.2b activo: época de la autoridad leída en la misma transacción; sin escrituras mezcladas',{timeout:120000},async()=>{
  const {context,page,watch}=await K.editor(at('f0-2b.localhost'));
  try{
    assert.equal(await authorityOn(page),true);
    await rename(page,'T03 base');await flush(page);const base=await stored(page);
    // Solo la autoridad cambia de época (sin marcador en localStorage): únicamente la comprobación transaccional lo ve.
    for(const order of ['epoch-first','commit-first']){
      const r=await page.evaluate(async([order,LIB])=>{const S=FloorPlanPersistenceEditor.session,P=FloorPlanPersistence;
        const db=await P.open();
        const bump=()=>new Promise(res=>{const t=db.transaction('meta','readwrite');t.objectStore('meta').put({epoch:2},'schemaEpoch');t.oncomplete=res;});
        const reset=()=>new Promise(res=>{const t=db.transaction('meta','readwrite');t.objectStore('meta').delete('schemaEpoch');t.oncomplete=res;});
        FloorPlanApp.applyExtension(p=>({ok:true,project:{...p,name:'T03 '+order}}));
        FloorPlanSchemaEpoch._reset(); // cada orden empieza con la pestaña vigente
        let st;if(order==='epoch-first'){await bump();st=await S.flush();}else{const f=S.flush();await bump();st=await f;}
        const {revision,docs}=await P.load(db);await reset();db.close();
        return {status:st.status,code:st.error?.code||null,revision,lib:docs.get(LIB)};},[order,LIB]);
      if(order==='epoch-first'){assert.equal(r.code,'schema-outdated');assert.equal(r.lib,base.lib,'rechazada: nada escrito');assert.equal(r.revision,base.revision);}
      else assert.ok(r.code==='schema-outdated'?r.lib===base.lib:/T03 commit-first/.test(r.lib),'o entra entera antes de la conmutación, o no entra');
    }
    assert.deepEqual(watch.errors.filter(e=>!/schema/.test(e)),[]);
  }finally{await context.close();}
});

// ── Revisión ChatGPT de #273 · riesgo 1: la época se comprueba DESPUÉS de las esperas, dentro de la sección protegida ──
for(const [label,host] of ORIGINS){
  test(`A0 · ${label}: una escritura de bytes y una pasada de recogida que esperaban no escriben si la época cambió durante la espera`,{timeout:120000},async()=>{
    const {context,page,watch}=await K.editor(at(host));
    try{
      const r=await page.evaluate(async()=>{const I=FloorPlanImages,E=FloorPlanSchemaEpoch;
        await I.put([['img_a0_huerfana2',new Blob([new Uint8Array([1])])]]);
        // put: la llamada pasa la puerta síncrona de antes, pero la época cambia mientras espera la conexión.
        const p=I.put([['img_a0_tarde',new Blob([new Uint8Array([2])])]]).then(()=>'escrito',e=>e.code);E.announce(2);const put=await p;
        E._reset();localStorage.removeItem(E.KEY);
        // recogida: la época cambia mientras la pasada espera (locks.query retenido).
        const L=navigator.locks;let release;const gate=new Promise(r=>{release=r;});let queried=false;
        const locks={request:(...a)=>L.request(...a),query:async()=>{queried=true;await gate;return L.query();}};
        const run=I.collect({live:async()=>new Set(),storage:localStorage,locks});
        while(!queried)await new Promise(r=>setTimeout(r,20));
        E.announce(2);release();const gc=await run;
        const keys=await I.keys();E._reset();localStorage.removeItem(E.KEY);
        return {put,late:keys.includes('img_a0_tarde'),orphan:keys.includes('img_a0_huerfana2'),removed:gc.removed};});
      assert.equal(r.put,'schema-outdated','la escritura que esperaba se rechaza');assert.equal(r.late,false);
      assert.equal(r.orphan,true,'la pasada que esperaba no borra');assert.deepEqual(r.removed,[]);
      assert.deepEqual(watch.errors,[]);
    }finally{await context.close();}
  });
}

test('A0 · F0.2b activo: confirmación tras esperar el lock, espejo tras la barrera y conflictos leen la época dentro de su escritura',{timeout:120000},async()=>{
  const {context,page,watch}=await K.editor(at('f0-2b.localhost'));
  try{
    await rename(page,'A0 base espejo');await flush(page);
    const r=await page.evaluate(async([LIB,PROJECT])=>{const P=FloorPlanPersistence,E=FloorPlanSchemaEpoch,db=await P.open();
      const metaPut=(v,k)=>new Promise(res=>{const t=db.transaction('meta','readwrite');v===null?t.objectStore('meta').delete(k):t.objectStore('meta').put(v,k);t.oncomplete=res;});
      const {revision}=await P.load(db),base=(await P.load(db)).docs.get(LIB);
      // 1 · Confirmación: el lock tarda; mientras, SOLO la autoridad pasa a la época 2 (sin marcador de localStorage).
      const L=navigator.locks;let go;const gate=new Promise(r=>{go=r;});
      const slow={request:(n,f)=>L.request(n,async()=>{await gate;return f();}),query:()=>L.query()};
      const c=P.commit({db,locks:slow,storage:localStorage,baseRevision:revision,changes:{[LIB]:base.replace('A0 base espejo','A0 tarde')}}).then(()=>'escrito',e=>e.code);
      await metaPut({epoch:2},'schemaEpoch');go();const commit=await c;
      const after=(await P.load(db));await metaPut(null,'schemaEpoch');E._reset();
      // 2 · Conflictos: con la época 2 en la autoridad, ni siquiera se puede retirar un registro de conflicto.
      const before=(await P.conflicts(db)).length;
      const add=await new Promise(res=>{const t=db.transaction('conflicts','readwrite');const q=t.objectStore('conflicts').add({reason:'prueba-a0',docs:{},at:new Date().toISOString()});t.oncomplete=()=>res(q.result);});
      await metaPut({epoch:2},'schemaEpoch');
      const rm=await P.removeConflict(db,add).then(()=>'borrado',e=>e.code);
      const kept=(await P.conflicts(db)).some(x=>x.id===add);await metaPut(null,'schemaEpoch');E._reset();
      // 3 · Espejo: la época cambia justo después de escribir la barrera; ninguna otra clave de localStorage se toca.
      const {revision:rev2,docs}=await P.load(db);const snapshot=Object.fromEntries(P.KEYS.map(k=>[k,localStorage.getItem(k)]));
      const m=await P.commit({db,locks:L,storage:localStorage,baseRevision:rev2,changes:{[LIB]:docs.get(LIB).replace('A0 base espejo','A0 espejo')},
        hooks:{afterBarrier:async()=>{localStorage.setItem(E.KEY,JSON.stringify({epoch:2}));}}});
      const touched=P.KEYS.filter(k=>k!==LIB&&localStorage.getItem(k)!==snapshot[k]);
      localStorage.removeItem(E.KEY);E._reset();db.close();
      return {commit,rev:after.revision,same:after.docs.get(LIB)===base,rm,kept,mirror:m.mirror,touched};},[LIB,PROJECT]);
    assert.equal(r.commit,'schema-outdated','la confirmación que esperaba el lock se rechaza en su transacción');
    assert.equal(r.same,true,'el documento no cambia');
    assert.equal(r.rm,'schema-outdated');assert.equal(r.kept,true,'el conflicto se conserva');
    assert.equal(r.mirror.ok,false,'el espejo se detiene tras la barrera');assert.deepEqual(r.touched,[],'ninguna otra clave del espejo se escribe');
    assert.deepEqual(watch.errors,[]);
  }finally{await context.close();}
});

// ── Riesgo 2: la copia exportada solo autoriza recargar si nada cambió después ──────────────────────────────────────────
test('A0 · cambios después de exportar invalidan la autorización de recarga; sin cambios, recarga directa',{timeout:120000},async()=>{
  const {context,page,watch}=await K.editor(at('127.0.0.1'));
  try{
    await page.evaluate(()=>FloorPlanSchemaEpoch.announce(2));
    await page.waitForFunction(()=>document.getElementById('a0Banner')?.dataset.state==='outdated');
    await rename(page,'A0 exportado');
    const exportNow=()=>Promise.all([page.waitForEvent('download'),page.locator('#a0Banner button',{hasText:'Exportar copia de emergencia'}).click()]);
    await exportNow();
    await rename(page,'A0 posterior a la copia');
    const dialogs=[];page.on('dialog',d=>{dialogs.push(d.message());d.dismiss();});
    await page.locator('#a0Banner button',{hasText:'Recargar RUBIK'}).click();
    await page.waitForTimeout(500);
    assert.equal(dialogs.length,1,'pide confirmación');assert.match(dialogs[0],/después de exportar/);
    assert.equal(await page.evaluate(()=>FloorPlanApp.project.name),'A0 posterior a la copia','no recarga ni pierde el cambio');
    // Exportar de nuevo cubre el último cambio: recarga sin preguntar.
    await exportNow();
    await Promise.all([page.waitForEvent('load'),page.locator('#a0Banner button',{hasText:'Recargar RUBIK'}).click()]);
    assert.equal(dialogs.length,1,'sin una segunda confirmación');
    assert.deepEqual(watch.errors,[]);
  }finally{await page.evaluate(()=>localStorage.removeItem('rubik-sota-schema-epoch-v1')).catch(()=>{});await context.close();}
});

// Ruta satélite (detectada al revisar la consolidación de F0 de Codex): Evolución registra cada entrega en
// rubik-construction-v1 escribiendo directamente en localStorage. También es un escritor y pasa por la misma puerta.
test('A0 · ruta satélite Evolución: una pestaña desactualizada no registra la entrega y lo dice; una al día la registra y queda como escritor',{timeout:120000},async()=>{
  const ctx=await env.browser.newContext(),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://cdn.jsdelivr.net/**',r=>r.abort());
  try{
    const ref=require('../js/reference-project.js'),project={...JSON.parse(JSON.stringify(ref)),id:'prj_a0_evo',name:'Vivienda sintética A0'};
    await page.goto(env.base+'tests/fixtures/manual-plan.png');
    await page.evaluate(([LIB,project])=>{localStorage.clear();localStorage.setItem(LIB,JSON.stringify({version:1,activeId:'ent_a0_evo',entries:[{id:'ent_a0_evo',name:'Vivienda sintética A0',project,variants:[]}]}));},[LIB,project]);
    await page.goto(env.base+'evolucion/index.html?source=library&entry=ent_a0_evo&subject=project:prj_a0_evo');
    await page.waitForFunction(()=>window.__ft3dSource&&window.FloorPlanSchemaEpoch);
    const ready=await page.evaluate(async()=>{await window.__ft3dSource.ready;return {error:window.__ft3dSource.error,entry:window.__ft3dSource.entry?.id};});
    assert.equal(ready.error,null,'la página carga el proyecto sintético');assert.equal(ready.entry,'ent_a0_evo');
    const record=manifestId=>page.evaluate(id=>window.__ft3dSource.recordDelivery('presentación',{id,project:{name:'Vivienda sintética A0'}}).then(()=>'registrada',e=>e.code||e.message),manifestId);
    const stored=()=>page.evaluate(()=>localStorage.getItem('rubik-construction-v1'));
    // Otra pestaña anuncia una época posterior: esta no escribe nada y avisa con el mensaje de A0.
    await page.evaluate(()=>FloorPlanSchemaEpoch.announce(2));
    const before=await stored();
    assert.equal(await record('dlv_a0_outdated'),'schema-outdated');
    assert.equal(await stored(),before,'no se escribe el registro de entregas');
    await page.waitForFunction(()=>document.getElementById('a0Banner')?.dataset.state==='outdated');
    // Al día: la entrega se registra y la pestaña queda como escritor de su época (convivencia R1-D1).
    await page.evaluate(()=>{localStorage.removeItem(FloorPlanSchemaEpoch.KEY);localStorage.removeItem(FloorPlanSchemaEpoch.SEEN);FloorPlanSchemaEpoch._reset();});
    assert.equal(await record('dlv_a0_ok'),'registrada');
    const after=JSON.parse(await stored());assert.ok(Object.values(after.records).some(r=>r.deliveries.some(d=>d.id==='dlv_a0_ok')));
    const seen=await page.evaluate(()=>JSON.parse(localStorage.getItem(FloorPlanSchemaEpoch.SEEN)));assert.ok(seen&&seen['1'],'queda registrada la época 1 como escritora');
    assert.deepEqual(errors.filter(e=>!/import|module|three|Failed to fetch|WebGL/i.test(e)),[]);
  }finally{await ctx.close();}
});

// R1-T05 · reapertura (encargo A0 en WebKit, 03/12): tras el cambio de época, la pestaña desactualizada retiene su cambio
// sin guardarlo; al reabrir el editor (otra pestaña del mismo navegador) se carga el MISMO proyecto (identidad: entrada de
// la biblioteca e id del proyecto) con los últimos datos válidos, no el cambio bloqueado, y la pestaña reabierta tampoco
// puede escribir mientras la época vigente sea mayor que la suya.
for(const [label,host] of ORIGINS){
  test(`R1-T05 · ${label}: reabrir tras el cambio de época conserva la identidad y los últimos datos válidos`,{timeout:120000},async()=>{
    const {context,page,watch}=await K.editor(at(host));
    let reopened=null;
    try{
      await rename(page,'A0 válido');const f0=await flush(page);if(f0)assert.equal(f0.status,'saved');
      const id0=await page.evaluate(()=>({entry:FloorPlanApp.entryId,project:FloorPlanApp.project.id}));
      const saved=await stored(page);assert.match(saved.project||saved.lib||'',/A0 válido/);
      const other=await context.newPage();await other.goto(at(host).base+'tests/fixtures/manual-plan.png');
      await other.addScriptTag({path:require('node:path').join(K.ROOT,'js/schema-epoch.js')});
      await other.evaluate(()=>FloorPlanSchemaEpoch.announce(2));
      await page.waitForFunction(()=>document.getElementById('a0Banner')?.dataset.state==='outdated');
      await rename(page,'A0 bloqueado');const f1=await flush(page);if(f1)assert.equal(f1.code,'schema-outdated');
      assert.deepEqual(await stored(page),saved,'el cambio bloqueado no llega a lo guardado');
      // Reabrir: otra pestaña del mismo navegador.
      reopened=await context.newPage();const rw=[];reopened.on('pageerror',e=>rw.push(e.message));
      await reopened.route('https://cdn.jsdelivr.net/**',r=>r.abort());
      await reopened.goto(at(host).base);
      if(!(await authorityOn(page))){
        // Origen normal (autoridad localStorage): el editor abre el MISMO proyecto con los últimos datos válidos, avisa y no escribe.
        await require('./editor-fixture.cjs')(reopened);
        const id1=await reopened.evaluate(()=>({entry:FloorPlanApp.entryId,project:FloorPlanApp.project.id,name:FloorPlanApp.project.name}));
        assert.deepEqual({entry:id1.entry,project:id1.project},id0,'misma identidad: entrada de la biblioteca e id del proyecto');
        assert.equal(id1.name,'A0 válido','los últimos datos válidos, no el cambio bloqueado');
        await reopened.waitForFunction(()=>document.getElementById('a0Banner')?.dataset.state==='outdated');
        await rename(reopened,'A0 reabierto');const f2=await flush(reopened);if(f2)assert.equal(f2.code,'schema-outdated');
      }else{
        // F0.2b (autoridad IndexedDB): con una época mayor la sesión no se abre (falla cerrada, R1-D10): el editor no arranca y
        // lo explica; lo guardado conserva la identidad y los últimos datos válidos.
        await reopened.waitForFunction(()=>document.getElementById('persistenceDialog')?.open&&document.getElementById('a0Banner')?.dataset.state==='outdated',null,{timeout:30000});
        assert.match(await reopened.locator('#persistenceDialog').innerText(),/No se ha abierto el editor[\s\S]*versión anterior de RUBIK/);
        assert.equal(await reopened.evaluate(()=>!!window.FloorPlanPersistenceEditor?.session),false,'sin sesión de escritura');
      }
      // Lo guardado se lee de la autoridad (con F0.2b, IndexedDB; la pestaña reabierta no tiene sesión y su localStorage es el legado).
      const after=await stored(page);assert.deepEqual(after,saved,'reabrir no escribe: lo guardado sigue siendo lo último válido');
      assert.ok((after.lib||'').includes(id0.entry)&&(after.project||after.lib||'').includes('A0 válido'),'identidad y últimos datos válidos guardados');
      assert.deepEqual(watch.errors,[]);assert.deepEqual(rw,[]);
    }finally{await page.evaluate(()=>localStorage.removeItem('rubik-sota-schema-epoch-v1')).catch(()=>{});await context.close();}
  });
}

// Arranque bloqueado con F0.2b (G7 de Codex, 02/12): con ES o EN guardado, la pestaña que se abre con una época mayor
// explica en ESE idioma qué ha pasado, con el editor fuera de la vista desde el primer fotograma y también después del
// temporizador de index.html que muestra la página a los 3 s; sin texto chino a la vista; sin sesión de escritura; la
// autoridad (IndexedDB) conserva identidad, revisión y datos válidos. Retirado el marcador, el arranque normal vuelve a
// abrir el mismo proyecto en ese idioma.
function bootSampler(){window.__bootSamples=[];const re=/[㐀-鿿]/;
 const sample=()=>{const b=document.body;
  if(b&&getComputedStyle(b).visibility==='visible'){const app=document.querySelector('.app');
   const appVisible=!!app&&app.getClientRects().length>0&&getComputedStyle(app).visibility!=='hidden';let cjk=0;
   const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);
   for(let n;(n=w.nextNode());){if(!re.test(n.nodeValue))continue;const p=n.parentElement;if(!p||p.closest('script,style,template')||getComputedStyle(p).visibility!=='visible')continue;
    const r=document.createRange();r.selectNodeContents(n);if([...r.getClientRects()].some(q=>q.width>0&&q.height>0&&q.right>0&&q.bottom>0&&q.left<innerWidth&&q.top<innerHeight)){cjk++;if(cjk>3)break;}}
   if(appVisible||cjk)window.__bootSamples.push({t:Math.round(performance.now()),appVisible,cjk});}
  if(performance.now()<6000)requestAnimationFrame(sample);};
 requestAnimationFrame(sample);}
const BLOCKED={es:{title:'Guardado local',summary:/No se ha abierto el editor\./,message:/versión anterior de RUBIK/,advice:/Lo ya guardado está intacto/},
 en:{title:'Local saving',summary:/The editor did not open\./,message:/older version of RUBIK/,advice:/What is already saved is intact/}};
for(const lang of ['es','en']){
  test(`Arranque bloqueado · F0.2b · ${lang.toUpperCase()}: explica el bloqueo en su idioma, sin el editor ni texto chino a la vista; los datos válidos intactos`,{timeout:120000},async()=>{
    const host=at('f0-2b.localhost'),{context,page,watch}=await K.editor(host);
    try{
      await page.evaluate(l=>localStorage.setItem('rubik-sota-floorplan-lang',l),lang);
      await rename(page,'A0 válido');const f0=await flush(page);assert.equal(f0.status,'saved');
      const id0=await page.evaluate(()=>({entry:FloorPlanApp.entryId,project:FloorPlanApp.project.id}));
      const saved=await stored(page);assert.ok(saved.revision!==null&&(saved.project||saved.lib||'').includes('A0 válido'));
      const other=await context.newPage();await other.goto(host.base+'tests/fixtures/manual-plan.png');
      await other.addScriptTag({path:require('node:path').join(K.ROOT,'js/schema-epoch.js')});
      await other.evaluate(()=>FloorPlanSchemaEpoch.announce(2));
      await page.waitForFunction(()=>document.getElementById('a0Banner')?.dataset.state==='outdated');
      await rename(page,'A0 bloqueado');const f1=await flush(page);assert.equal(f1.code,'schema-outdated');
      // Pestaña que se abre con la época mayor: el sampler mira cada fotograma de los primeros 6 s.
      const blocked=await context.newPage(),be=[];blocked.on('pageerror',e=>be.push(e.message));
      await blocked.addInitScript(bootSampler);await blocked.route('https://cdn.jsdelivr.net/**',r=>r.abort());
      await blocked.goto(host.base);
      await blocked.waitForFunction(()=>document.getElementById('persistenceDialog')?.open,null,{timeout:30000});
      await blocked.waitForFunction(()=>performance.now()>4500);   // más allá del temporizador de 3 s de index.html
      const v=await blocked.evaluate(()=>{const d=document.getElementById('persistenceDialog');
        return {lang:document.documentElement.lang,title:d.querySelector('h2').textContent,text:d.innerText,samples:window.__bootSamples,
         writer:!!window.FloorPlanPersistenceEditor?.session,app:!!window.FloorPlanApp,bodyVisible:getComputedStyle(document.body).visibility};});
      const X=BLOCKED[lang];
      assert.equal(v.bodyVisible,'visible','la página se muestra (con solo el diálogo)');
      assert.deepEqual(v.samples.slice(0,5),[],'en ningún fotograma se ve el editor ni texto chino');
      assert.equal(v.lang,lang,'el documento está en el idioma elegido');
      assert.equal(v.title,X.title);assert.match(v.text,X.summary);assert.match(v.text,X.message);assert.match(v.text,X.advice);
      assert.doesNotMatch(v.text,/[㐀-鿿]/,'el diálogo no tiene texto chino');
      assert.equal(v.writer,false,'sin sesión de escritura');assert.equal(v.app,false,'el editor no ha arrancado');
      const after=await stored(page);assert.deepEqual(after,saved,'la autoridad conserva la revisión y los datos válidos');
      assert.ok((after.lib||'').includes(id0.entry),'y la identidad del proyecto');
      // Arranque normal: sin el marcador de una época mayor, el editor vuelve a abrir el mismo proyecto en ese idioma.
      await page.evaluate(()=>localStorage.removeItem('rubik-sota-schema-epoch-v1'));
      const normal=await context.newPage(),ne=[];normal.on('pageerror',e=>ne.push(e.message));
      await normal.route('https://cdn.jsdelivr.net/**',r=>r.abort());await normal.goto(host.base);await require('./editor-fixture.cjs')(normal);
      const n=await normal.evaluate(()=>({lang:document.documentElement.lang,entry:FloorPlanApp.entryId,project:FloorPlanApp.project.id,name:FloorPlanApp.project.name,
        dialog:!!document.getElementById('persistenceDialog')?.open,writer:!!window.FloorPlanPersistenceEditor?.session,appVisible:document.querySelector('.app').getClientRects().length>0}));
      assert.deepEqual(n,{lang,...id0,name:'A0 válido',dialog:false,writer:true,appVisible:true},'el arranque normal abre el proyecto');
      assert.deepEqual(watch.errors,[]);assert.deepEqual(be,[]);assert.deepEqual(ne,[]);
    }finally{await page.evaluate(()=>localStorage.removeItem('rubik-sota-schema-epoch-v1')).catch(()=>{});await context.close();}
  });
}
