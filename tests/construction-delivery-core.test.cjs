/* FT3D-8 delivery core: cost policy, storyboard, brand snapshot, frozen manifest, client document, publish errors.
   Uses only FIXTURE projects and a FIXTURE brand kept in an in-memory storage (never the user's profiles). */
const test=require('node:test');
const assert=require('node:assert/strict');
const D=require('../js/construction-delivery-core.js');
const A=require('../js/construction-project-adapter.js');
const Brand=require('../js/brand-core.js');
const Share=require('../api/share.js');
const View=require('../api/view.js');
const F=require('../labs/ft3d-8/fidelity-fixtures.js');

const memory=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
const PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
function fixtureBrand(store=memory(),over={}){
  const p=Brand.saveProfile(store,{name:'FIXTURE Estudio de Prueba',person:'Persona Ficticia',phone:'+34 600 000 000',email:'estudio@example.com',web:'example.com',tagline:'FIXTURE lema',logo:PNG,...over});
  Brand.setDelivery(store,'lab-A',{profileId:p.id,title:'FIXTURE Tu vivienda',intro:'FIXTURE introduccion para el cliente'});
  return {store,profile:p,snapshot:Brand.snapshot(store,'lab-A','FIXTURE A',' 2026-11-05T10:00:00Z'.trim())};
}
const ctxA=async()=>{const c=await F.build('A');return {c,m:await A.evaluate(c)};};

test('cost policy: costs only when project, plan and budget agree; null stays unknown; never "spent"',async()=>{
  const {c,m}=await ctxA();
  const p=D.costPolicy(m,{mode:'tasks',schedule:c.schedule});
  assert.equal(p.allowed,true);assert.equal(p.rows.length,7);
  assert.equal(p.rows.find(r=>r.taskId==='cubierta').totalText,'desconocido');
  assert.equal(p.rows.find(r=>r.taskId==='cubierta').status,'sin-partidas');
  assert.ok(p.warnings[0]===D.COSTS_NOTICE&&/no son gasto ejecutado/.test(D.COSTS_NOTICE));
  assert.ok(p.warnings.some(w=>/no equivale a la obra completa/.test(w)));
  assert.ok(p.warnings.some(w=>/No se puede comprobar que el presupuesto corresponda/.test(w)));
  assert.equal(D.costPolicy(m,{mode:'summary',schedule:c.schedule}).rows.length,0);
  assert.equal(D.costPolicy(m,{mode:'none',schedule:c.schedule}).mode,'none');
  assert.throws(()=>D.costPolicy(m,{mode:'all'}),/none, summary or tasks/);
  // Partial costs: unknown items listed, total unknown kept as such.
  const cc=await F.build('C'),mc=await A.evaluate(cc),pc=D.costPolicy(mc,{mode:'tasks',schedule:cc.schedule});
  assert.ok(pc.warnings.some(w=>/Partidas sin precio/.test(w))&&pc.warnings.some(w=>/Repartos pendientes: opening:door 50 %/.test(w)));
  assert.equal(pc.rows.find(r=>r.taskId==='suelos').totalText,'desconocido');
  assert.equal(pc.summary.complete,false);
});
test('cost policy blocks a foreign plan, a foreign budget, a building and double counting',async()=>{
  const {c,m}=await ctxA(),cC=await F.build('C');
  const foreign=await A.evaluate({...c,schedule:cC.schedule});
  const pf=D.costPolicy(foreign,{mode:'tasks',schedule:cC.schedule});
  assert.equal(pf.allowed,false);assert.match(pf.warnings[0],/Costes no incluidos: plan de otro proyecto/);
  assert.equal(D.costPolicy(await A.evaluate({...c,budget:cC.budget}),{mode:'summary',schedule:c.schedule}).allowed,false);
  const b=await F.build('B');assert.equal(D.costPolicy(await A.evaluate(b),{mode:'summary',schedule:b.schedule}).allowed,false);
  const tampered=structuredClone(m);tampered.costs.report.scheduleTotals.allocatedKnownNet=m.costs.report.budgetTotals.amount+1;
  assert.match(D.costPolicy(tampered,{mode:'summary',schedule:c.schedule}).reasons.join(),/superior al presupuesto conocido/);
});
test('storyboard: opening, timeline over whole plan days, closing; deterministic and bounded',async()=>{
  const {c}=await ctxA(),sb=D.storyboard(c.schedule);
  assert.equal(sb.at(0).segment,'opening');assert.equal(sb.at(sb.openingMs+1).segment,'timeline');assert.equal(sb.at(sb.totalMs).segment,'closing');
  assert.equal(sb.at(sb.totalMs).date,sb.completionDate);assert.equal(sb.at(sb.openingMs).date,sb.preStartDate);
  assert.ok(sb.timelineMs>=9000&&sb.timelineMs<=16000);
  assert.deepEqual(sb.at(7777),D.storyboard(c.schedule).at(7777));
  for(let t=sb.openingMs;t<sb.openingMs+sb.timelineMs;t+=500)assert.match(sb.at(t).date,/^\d{4}-\d\d-\d\d$/);
  assert.throws(()=>D.storyboard(require('../js/construction-schedule-core.js').create({id:'e',projectRef:{type:'project',id:'p',revision:'r'}})),/schedule with tasks/);
});
test('overlay texts come from the plan and the cost policy',async()=>{
  const {c,m}=await ctxA();
  const o=D.overlay(m,c.schedule,'2027-10-14',D.costPolicy(m,{mode:'tasks',schedule:c.schedule}));
  assert.equal(o.week,'SEM 06 / 12');assert.deepEqual(o.active.map(a=>a.id),['tabiques','cubierta']);
  assert.ok(o.cost.some(x=>/Fase en curso «Tabiqueria interior» \(sin IVA\): \d/.test(x))&&o.cost.some(x=>/Fase en curso «Cubierta .*\(sin IVA\): desconocido/.test(x)));
  assert.match(o.cost.at(-1),/^Total presupuestado asignado al plan \(sin IVA\): 19\.717,64 €$/,'plan total kept apart from the phase cost');
  const sum=D.overlay(m,c.schedule,'2027-10-14',D.costPolicy(m,{mode:'summary',schedule:c.schedule}));
  assert.deepEqual(sum.cost,['Total presupuestado asignado al plan (sin IVA): 19.717,64 € · no es el coste de la fase en curso']);
  assert.match(D.overlay(m,c.schedule,'2027-10-14',D.costPolicy(m,{mode:'none',schedule:c.schedule})).cost[0],/elección del profesional/);
  assert.match(D.overlay(m,c.schedule,'2027-11-27',null).headline,/Plan completado/);
});
test('brand: FloorPlanBrand snapshot, re-validated, contact filtered to the fields explicitly included',()=>{
  const {snapshot}=fixtureBrand();
  const b=D.brandFor(snapshot,{include:['email']});
  assert.equal(b.name,'FIXTURE Estudio de Prueba');assert.equal(b.contact,'estudio@example.com');assert.deepEqual(b.fields,['email']);
  assert.equal(b.credit,'Preparado por FIXTURE Estudio de Prueba con Rubik Sota');assert.equal(b.logo,PNG);
  assert.equal(D.brandFor(snapshot,{include:[]}).contact,'');
  assert.equal(D.brandFor(null).credit,'Generado con RUBIK SOTA');
  assert.throws(()=>D.brandFor({profile:{name:'x'}}),/FloorPlanBrand.snapshot/);
  assert.throws(()=>D.brandFor({...snapshot,profile:{...snapshot.profile,logo:'data:image/svg+xml;base64,AAAA'}}),/PNG/);
});
test('manifest is frozen; later brand or project changes never alter an existing delivery',async()=>{
  const {c,m}=await ctxA(),{store,profile,snapshot}=fixtureBrand();
  const policy=D.costPolicy(m,{mode:'summary',schedule:c.schedule});
  const make=(brand,model=m)=>D.createManifest({model,schedule:c.schedule,budget:c.budget,brand,costPolicy:policy,generatedAt:'2026-11-05T10:00:00Z',binding:c.binding});
  const first=await make(D.brandFor(snapshot,{include:['phone']}));
  assert.ok(Object.isFrozen(first)&&Object.isFrozen(first.brand)&&Object.isFrozen(first.plan.phases[0]));
  assert.throws(()=>{'use strict';first.title='x';});
  assert.match(first.id,/^dlv_[0-9a-f]{16}$/);assert.match(first.fingerprint,/^[0-9a-f]{64}$/);
  assert.equal(first.project.fingerprint,m.fingerprints.project);assert.equal(first.plan.fingerprint,m.fingerprints.schedule);assert.equal(first.budget.fingerprint,m.fingerprints.budget);
  const before=JSON.stringify(first);
  Brand.saveProfile(store,{...profile,name:'FIXTURE Estudio Renombrado'});
  const later=await make(D.brandFor(Brand.snapshot(store,'lab-A','FIXTURE A','2026-11-06T10:00:00Z'),{include:['phone']}));
  assert.equal(JSON.stringify(first),before,'existing delivery unchanged');
  assert.notEqual(later.fingerprint,first.fingerprint);assert.equal(later.brand.name,'FIXTURE Estudio Renombrado');
  const edited=structuredClone(c.source);edited.walls[0].heightMm=2800;
  const m2=await A.evaluate({...c,source:edited});
  assert.notEqual((await make(D.brandFor(snapshot),m2)).project.fingerprint,first.project.fingerprint,'new revision = new delivery');
  // No delivery without a valid plan of this project.
  await assert.rejects(D.createManifest({model:await A.evaluate({...c,schedule:(await F.build('C')).schedule}),schedule:(await F.build('C')).schedule}),/valid plan of this project/);
});
test('client document: read-only, api/view-compatible, no editable project, honest notices',async()=>{
  const {c,m}=await ctxA(),{snapshot}=fixtureBrand();
  const man=await D.createManifest({model:m,schedule:c.schedule,budget:c.budget,brand:D.brandFor(snapshot,{include:['email']}),
    costPolicy:D.costPolicy(m,{mode:'tasks',schedule:c.schedule}),generatedAt:'2026-11-05T10:00:00Z',
    video:{filename:'v.webm',type:'video/webm',bytes:1000,width:1280,height:720,durationMs:19600,sha256:'a'.repeat(64)}});
  const html=D.clientDocument(man,{video:{src:'https://abc.public.blob.vercel-storage.com/rubik-share/v-x.webm',type:'video/webm'}});
  assert.ok(html.slice(0,200).toLowerCase().startsWith('<!doctype html>'),'api/share accepts only documents starting with <!doctype html>');
  assert.match(html,/Content-Security-Policy" content="default-src 'none'; img-src data:; media-src https:\/\/abc\.public\.blob\.vercel-storage\.com;/);
  assert.equal((html.match(/<script/g)||[]).length,1);assert.match(html,/<script type="application\/json" id="ft3d8-manifest">/);
  for(const leak of ['"walls"','"openings"','"rooms"','sourceImages','BLOB_READ_WRITE_TOKEN','RUBIK_RENDER_TOKEN','RUBIK_SHARE_TOKEN'])assert.ok(!html.includes(leak),leak);
  for(const must of ['FIXTURE Estudio de Prueba','estudio@example.com','Evolución de obra planificada','no son gasto ejecutado','Alcance parcial','identidad no verificada',man.id])assert.ok(html.includes(must),must);
  assert.ok(!html.includes('+34 600 000 000'),'contact field not included stays out');
  assert.throws(()=>D.clientDocument(man,{video:{src:'http://insecure/x.webm'}}),/https URL/);
  const local=D.clientDocument(man,{video:null});assert.match(local,/media-src 'none'/);assert.match(local,/se entrega como archivo aparte/);
  // The existing api/share accepts it (mocked storage, no real upload).
  const calls=[];const res={headers:{},setHeader(k,v){this.headers[k]=v;},end(b){this.body=b;}};
  await Share.handler({method:'POST',headers:{'x-rubik-share-token':'share-fixture-code-0123456789abcdef','x-rubik-share-kind':'html','x-rubik-share-name':'x'},body:Buffer.from(html)},res,
    {env:{BLOB_READ_WRITE_TOKEN:'vercel_blob_rw_abc_secret',RUBIK_SHARE_TOKEN:'share-fixture-code-0123456789abcdef',RUBIK_RENDER_TOKEN:'render-fixture-code-0123456789abcdef'},fetchImpl:async(url,o)=>{calls.push({url,o});return {ok:true,json:async()=>({url:'https://abc.public.blob.vercel-storage.com'+new URL(url).pathname.replace(/\.html$/,'-r.html')})};}}); // like Blob: requested name + suffix
  assert.equal(res.statusCode,200);assert.match(calls[0].url,/rubik-share\/x--[0-9a-f]{24}--x\d{12}\.html$/,'GOV-08 S3: default 30-day expiry in the name');
  assert.match(View.csp('abc.public.blob.vercel-storage.com'),/media-src https:\/\/abc\.public\.blob\.vercel-storage\.com/);
});
test('publish errors map the real api/share responses; endpoints are absolute',()=>{
  assert.deepEqual(D.ENDPOINTS,{share:'/api/share',view:'/api/view'});
  assert.match(D.publishError(503,'not-configured'),/BLOB_READ_WRITE_TOKEN[\s\S]*RUBIK_SHARE_TOKEN/);assert.match(D.publishError(503,'misconfigured'),/coincide con el del Render IA/);assert.match(D.publishError(401,'token'),/código de publicación[\s\S]*distinto del código del Render IA/);
  assert.equal(D.publishError(401,'token'),D.PUBLISH_ERRORS.token);
  assert.match(D.publishError(413,'size'),/4 MB/);
  assert.match(D.publishError(404,null),/no existe aquí/);
  assert.match(D.publishError(502,'storage-error'),/No se ha publicado nada/);
  assert.equal(D.SHARE_LIMIT_BYTES,Share.LIMIT);
});

test('client milestones point at the indexed storyboard, are static without a video, and run under a fixed CSP hash',async()=>{
  const {c,m}=await ctxA(),clock=D.storyboard(c.schedule,{closingMs:6500}),fps=24;
  const man=await D.createManifest({model:m,schedule:c.schedule,video:{type:'video/mp4',filename:'indexed.mp4',clock,fps,durationMs:clock.totalMs}});
  const marks=man.plan.milestones;
  assert.ok(marks.length>=3&&marks.length<=4);
  for(const mark of marks.slice(0,-1))assert.equal(clock.at(mark.atMs).date,mark.date);
  assert.equal(clock.at(marks.at(-1).atMs).segment,'closing');
  assert.equal(marks[0].date,man.plan.startDate);
  assert.equal(marks.at(-1).date,man.plan.endDate);
  for(const [index,mark] of marks.entries()){
    assert.ok(mark.atMs>(marks[index-1]?.atMs??-1)&&mark.atMs<clock.totalMs);
    if(index===marks.length-1)assert.equal(clock.at(mark.atMs).segment,'closing');
    else assert.equal(clock.at(mark.atMs).date,mark.date);
  }
  const html=D.clientDocument(man,{video:{src:'data:video/mp4;base64,AAAA',type:'video/mp4'}});
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const hash=require('node:crypto').createHash('sha256').update(script).digest('base64');
  assert.ok(html.includes(`script-src 'sha256-${hash}'`));
  assert.equal((html.match(/data-at-ms="/g)||[]).length,marks.length);
  const plain=D.clientDocument(man);
  assert.match(plain,/href="#fases-plan"/);
  assert.match(plain,/indexed\.mp4/);
  assert.doesNotMatch(plain,/<script>|data-at-ms="/);
});

// Ferrow C · milestones beyond the happy path. Schedules are FIXTURE A with dates moved (same ids, same project).
const withTasks=(c,tasks)=>({...c.schedule,tasks:c.schedule.tasks.filter(t=>tasks[t.id]!==null).map(t=>tasks[t.id]?{...t,...tasks[t.id],dependsOn:[]}:{...t,dependsOn:[]})});
const synced=(schedule,fps)=>{const clock=D.storyboard(schedule,{closingMs:6500}),b=D.planMilestones(schedule.tasks,D.storyboard(schedule).endDate,{clock,fps,durationMs:clock.totalMs});return {clock,marks:b};};
const shows=(clock,mark,t,last)=>{const f=clock.at(t);return last?f.segment==='closing':f.segment==='timeline'&&f.date===mark.date;};
test('milestones · each mark lands on the FIRST verifiable frame of its date at 25 and 30 fps',async()=>{
  const {c}=await ctxA();
  for(const fps of [25,30]){
    const {clock,marks}=synced(c.schedule,fps);
    assert.deepEqual(marks.map(m=>[m.kind,m.date]),[['start','2027-09-06'],['start','2027-10-11'],['start','2027-11-15'],['end','2027-11-26']]);
    for(const [i,m] of marks.entries()){
      const last=i===marks.length-1,frame=Math.round(m.atMs*fps/1000);
      assert.ok(Number.isInteger(m.atMs),`${fps} fps ${m.date} synced`);
      assert.ok(shows(clock,m,frame*1000/fps,last),`${fps} fps: frame ${frame} shows ${m.date}`);
      assert.ok(!shows(clock,m,(frame-1)*1000/fps,last),`${fps} fps: frame ${frame-1} does not show ${m.date} yet`);
      // The time the client player seeks to (atMs) still belongs to that frame.
      assert.equal(Math.floor(m.atMs*fps/1000+1e-9),frame);
    }
  }
});
test('milestones · simultaneous phases are ONE milestone naming them; idle interval keeps the previous milestone',async()=>{
  const {c}=await ctxA();
  const s=withTasks(c,{muros:{startDate:'2027-09-06',endDate:'2027-10-08'}});
  const {clock,marks}=synced(s,25),mid=marks.find(m=>m.date==='2027-09-06');
  assert.ok(mid,'the shared start date is a milestone: '+JSON.stringify(marks));
  assert.equal(mid.title,'2 fases a la vez');assert.equal(mid.detail,'Cimentacion (sin geometria en RUBIK) · Muros de fachada');
  assert.equal(clock.at(mid.atMs).date,'2027-09-06');
  assert.equal(new Set(marks.map(m=>m.date)).size,marks.length,'no two milestones for the same start date');
  // Idle interval: weekend 2027-09-18/19, nothing scheduled. The video says so and the active milestone is still the first.
  const sat=D.overlay(await A.evaluate(c),c.schedule,'2027-09-18',null);
  assert.equal(sat.idle,true);assert.match(sat.headline,/No hay trabajos programados/);
  const a=synced(c.schedule,25),t=a.clock.openingMs+a.clock.timelineMs*((Date.parse('2027-09-18')-Date.parse(a.clock.preStartDate))/864e5+.5)/(a.clock.positions-1);
  assert.equal(a.clock.at(t).date,'2027-09-18');
  const active=a.marks.findLastIndex(m=>m.atMs/1000<=t/1000);assert.equal(active,0,'during the idle weekend the active milestone stays «Cimentacion»');
  assert.equal(a.marks.findLastIndex(m=>m.atMs<=a.clock.openingMs/2),-1,'nothing is active during the opening');
});
test('milestones · one-day plan and short plans show only the milestones that exist; the last is the planned completion',async()=>{
  const {c}=await ctxA();
  const one=withTasks(c,{cimentacion:{startDate:'2027-09-06',endDate:'2027-09-06'},muros:null,tabiques:null,cubierta:null,carpinteria:null,acabados:null,suelos:null});
  const o=synced(one,25);
  assert.deepEqual(o.marks.map(m=>[m.kind,m.date,m.title]),[['start','2027-09-06','Cimentacion (sin geometria en RUBIK)'],['end','2027-09-06','Fin previsto de los trabajos']]);
  assert.ok(o.marks[0].atMs<o.marks[1].atMs&&o.marks[1].atMs<o.clock.totalMs,'start frame, then the completed plan');
  assert.equal(o.clock.at(o.marks[0].atMs).date,'2027-09-06');assert.equal(o.clock.at(o.marks[1].atMs).segment,'closing');
  const two=withTasks(c,{tabiques:null,cubierta:null,carpinteria:null,acabados:null,suelos:null});
  assert.deepEqual(synced(two,25).marks.map(m=>m.date),['2027-09-06','2027-09-20','2027-10-08']);
  // A phase title in Chinese script is never shown: generic wording instead.
  const han=withTasks(c,{cimentacion:{title:'地基'},muros:null,tabiques:null,cubierta:null,carpinteria:null,acabados:null,suelos:null});
  assert.equal(synced(han,25).marks[0].title,'Fase del plan');
});
test('milestones · output without a syncable video keeps the readable timeline and the plan; partial sync links only verified marks',async()=>{
  const {c,m}=await ctxA(),clock=D.storyboard(c.schedule,{closingMs:6500});
  const mp4=await D.createManifest({model:m,schedule:c.schedule,video:{type:'video/mp4',filename:'a.mp4',clock,fps:25,durationMs:clock.totalMs,sha256:'a'.repeat(64)}});
  const webm=await D.createManifest({model:m,schedule:c.schedule,video:{type:'video/webm',filename:'a.webm',clock:null,fps:null,durationMs:clock.totalMs,sha256:'b'.repeat(64)}});
  assert.ok(webm.plan.milestones.every(x=>!('atMs' in x)),'MediaRecorder/WebM: no verifiable clock, no marks');
  const cases=[
    [D.clientDocument(webm,{video:{src:'data:video/webm;base64,AAAA',type:'video/webm'}}),/no tiene un reloj verificable/],
    [D.clientDocument(mp4),/se entrega como archivo aparte: aquí tienes la cronología/],
    [D.clientDocument(mp4,{video:{src:'data:video/webm;base64,AAAA',type:'video/webm'}}),/no tiene un reloj verificable/],
    [D.clientDocument(await D.createManifest({model:m,schedule:c.schedule})),/Cronología del plan\./]];
  for(const [html,note] of cases){
    assert.match(html,note);assert.doesNotMatch(html,/<script>|data-at-ms=|script-src/);
    assert.equal((html.match(/<li><span class="kind">Inicio<\/span>/g)||[]).length,3);assert.match(html,/Fin previsto de los trabajos/);
    assert.match(html,/href="#fases-plan">Ver fases del plan completo/);assert.match(html,/id="fases-plan"/);
    assert.match(html,/data-sync="none"/);assert.doesNotMatch(html,/\p{Script=Han}/u);
  }
  // Partial: a mark without a verified frame stays a readable date, the others keep their link.
  const partial={...mp4,plan:{...mp4.plan,milestones:mp4.plan.milestones.map((x,i)=>i===1?(({atMs,...r})=>r)(x):x)}};
  const ph=D.clientDocument(partial,{video:{src:'data:video/mp4;base64,AAAA',type:'video/mp4'}});
  assert.equal((ph.match(/data-at-ms="/g)||[]).length,3);assert.match(ph,/Los hitos sin enlace no tienen un fotograma verificable/);assert.match(ph,/data-sync="video"/);
  // Coherence: dates are plan dates, the revision and video identity shown are the manifest's.
  const html=D.clientDocument(mp4,{video:{src:'data:video/mp4;base64,AAAA',type:'video/mp4'}});
  assert.ok(mp4.plan.milestones.slice(0,-1).every(x=>mp4.plan.phases.some(p=>p.startDate===x.date)));assert.equal(mp4.plan.milestones.at(-1).date,mp4.plan.endDate);
  assert.ok(html.includes(m.fingerprints.project.slice(0,12)));
  const embedded=JSON.parse(/id="ft3d8-manifest">([\s\S]*?)<\/script>/.exec(html)[1]);
  assert.deepEqual(embedded.plan.milestones,mp4.plan.milestones);assert.equal(embedded.video.sha256,'a'.repeat(64));assert.equal(embedded.project.fingerprint,m.fingerprints.project);
});

test('MP4 muxer writes an indexed file whose declared duration equals its sample table',()=>{
  const M=require('../js/construction-mp4-muxer.js'),avcC=Uint8Array.from([1,66,0,31,255,225,0,4,103,66,0,31,1,0,4,104,206,60,128]);
  const samples=Array.from({length:491},(_,i)=>({data:Uint8Array.from([0,0,0,2,i%25?1:5,i&255]),key:i%25===0}));
  const f=M.mux({width:1280,height:720,fps:25,samples,avcC}),r=M.inspect(f);
  assert.deepEqual(r.boxes,['ftyp','mdat','moov']);assert.equal(r.codec,'avc1');assert.equal(r.width,1280);assert.equal(r.height,720);
  assert.equal(r.sampleCount,491);assert.equal(r.sampleCountStsz,491);assert.equal(r.mediaDurationSec,491/25);assert.ok(Math.abs(r.movieDurationSec-19.64)<0.001);
  assert.equal(r.keyframes.length,20);assert.equal(r.keyframes[1],26);
  assert.throws(()=>M.mux({width:1280,height:720,fps:25,samples:[{data:new Uint8Array(4),key:false}],avcC}),/first sample must be a keyframe/);
  assert.throws(()=>M.mux({width:1280,height:720,fps:7,samples,avcC}),/divide the timescale/);
  assert.equal(M.inspect(Uint8Array.from([0,0,0,8,...Buffer.from('ftyp')])).valid,false);
});
test('S1 manifest 0.2.0: carries the dossier identity and only the territory text its export policy allows',async()=>{
  const Dos=require('../js/construction-dossier-core.js'),X=require('../labs/ft3d-8/dossier-fixtures.js');
  const c=await X.dossier('A'),parcelDocument=await Dos.readParcelDocument(c.gml.text,{provider:X.stubProvider,associatedWith:c.gml.associatedWith});
  const e=await Dos.evaluate({...c,parcelDocument}),m=e.model,{snapshot}=fixtureBrand();
  const manifest=await D.createManifest({model:m,schedule:c.schedule,budget:c.budgets[0],brand:D.brandFor(snapshot),costPolicy:D.costPolicy(m,{mode:'summary',schedule:c.schedule}),
    title:'FIXTURE',intro:'',binding:c.binding,dossier:e,generatedAt:'2026-11-05T10:00:00Z'});
  assert.equal(manifest.schemaVersion,'0.2.0');
  assert.equal(manifest.dossier.id,e.dossier.id);assert.deepEqual(manifest.dossier.budgetIds,['bud_prj_fx-house-a']);
  assert.deepEqual({reference:manifest.territory.reference,geometryIncluded:manifest.territory.geometryIncluded},{reference:'FX00A00001AA01',geometryIncluded:false});
  const html=D.clientDocument(manifest);
  assert.ok(html.includes(e.dossier.id)&&html.includes('FX00A00001AA01')&&html.includes('Dirección General del Catastro'));
  // Restricted geometry never reaches the client file: no source coordinates of the parcel ring.
  for(const v of ['500030','4500020','500015','4500010'])assert.ok(!html.includes(v),'parcel coordinate '+v+' leaked');
  // A dossier with incompatibilities cannot be delivered; nor one of another subject.
  const bad=await Dos.evaluate({...c,budgets:[(await X.dossier('C')).budgets[0]]});
  await assert.rejects(D.createManifest({model:bad.model,schedule:c.schedule,brand:D.brandFor(null),costPolicy:null,title:'x',dossier:bad}),/incompatibilities/);
  const other=await Dos.evaluate(await X.dossier('C'));
  await assert.rejects(D.createManifest({model:m,schedule:c.schedule,brand:D.brandFor(null),costPolicy:null,title:'x',dossier:other}),/do not match/);
  // 0.1.0 manifests (no dossier) remain readable by the client document.
  const legacy={...manifest,schemaVersion:'0.1.0',dossier:undefined,territory:undefined};assert.match(D.clientDocument(legacy),/<!doctype html>/i);
});
test('every amount shown to the client says «sin IVA» (allocations are net C1-C4 amounts)',async()=>{
  const {c,m}=await ctxA(),{snapshot}=fixtureBrand();
  const pol=D.costPolicy(m,{mode:'tasks',schedule:c.schedule});
  const o=D.overlay(m,c.schedule,'2027-10-12',pol);assert.ok(o.cost.every(x=>/sin IVA/.test(x)),o.cost.join(' | '));
  assert.match(D.COSTS_NOTICE,/sin IVA/);
  const man=await D.createManifest({model:m,schedule:c.schedule,budget:c.budget,brand:D.brandFor(snapshot),costPolicy:pol,title:'FIXTURE',intro:'',binding:c.binding,generatedAt:'2026-11-05T10:00:00Z'});
  const html=D.clientDocument(man);assert.match(html,/<th>Importe sin IVA<\/th>/);assert.match(html,/asignado a las fases del plan, sin IVA/);
});
