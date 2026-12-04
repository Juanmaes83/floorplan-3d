// ENT-09/13 · piezas de la entrega: paleta desde una referencia y fachada aprobada, vigencia por revisión,
// orden en la galería del cliente, imágenes mostradas y ancla de observación por pieza.
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../js/delivery-pieces-core.js');
const REF='entrega/'+'a'.repeat(64),REF2='entrega/'+'b'.repeat(64),REF3='entrega/'+'c'.repeat(64);
const palette=(o={})=>({id:'pz_salon01',kind:'palette',title:'Paleta propuesta · Salón',projectId:'p1',versionCode:'0a1b2c3d',
 swatches:[{color:'#C8B49A',name:'Roble natural',use:'floor',note:'Tarima en lamas anchas'},{color:'#efe9df',name:'Blanco roto',use:'wall'}],images:[{ref:REF,role:'board',width:1600,height:1100}],...o});
const checks=Object.fromEntries(P.FACADE_CHECKS.map(k=>[k,true]));
const facade=(o={})=>({id:'pz_fach01',kind:'facade',title:'Fachada y acceso · Local',projectId:'p1',versionCode:'0a1b2c3d',checks,show:'both',priority:true,
 images:[{ref:REF2,role:'model-capture'},{ref:REF3,role:'render-provider',model:'simulado-prueba',style:'natural'}],...o});

test('sampling and suggested samples come from the reference pixels',()=>{
 const w=40,h=20,px=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4,c=x<30?[200,180,154]:[40,60,90];px.set([...c,255],k);}
 assert.equal(P.sampleAt(px,w,h,5,5),'#c8b49a');assert.equal(P.sampleAt(px,w,h,35,10),'#283c5a');
 const s=P.extractSwatches(px,w,h);assert.equal(s.length,2);assert.equal(s[0].color,'#c8b49a');assert.ok(s[0].share>s[1].share);
 assert.ok(s[0].x<0.75&&s[1].x>=0.75,'each suggestion points to a pixel that has its colour');
 const t=new Uint8ClampedArray(16);assert.deepEqual(P.extractSwatches(t,2,2),[],'a transparent image has no samples');
});
test('a palette needs 1 to 6 named samples; the source image stays out unless included',()=>{
 assert.deepEqual(P.validatePalette([]).errors,['none']);
 assert.deepEqual(P.validatePalette([{color:'#ffffff',name:''}]).errors,['unnamed']);
 const seven=Array.from({length:7},(_,i)=>({color:'#10101'+i,name:'M'+i}));assert.deepEqual(P.validatePalette(seven).errors,['too-many']);
 assert.equal(P.validatePalette(seven.map((s,i)=>({...s,include:i<6}))).ok,true,'choosing six of seven is valid');
 const p=P.normalizePiece(palette());assert.equal(p.section,'materials');assert.equal(p.reference,false);assert.deepEqual(P.shown(p).map(i=>i.role),['board']);
 const withRef=P.normalizePiece(palette({images:[{ref:REF,role:'board'},{ref:REF2,role:'reference'}]}));assert.deepEqual(P.shown(withRef).map(i=>i.role),['board','reference']);
 assert.equal(P.normalizePiece(palette({swatches:[{color:'#fff',name:'x'}]})),null,'invalid colour is refused');
});
test('product association references an authority, never copies it',()=>{
 const s=P.normalizeSwatch({color:'#c8b49a',name:'Roble',product:{source:'catalog',catalogId:'cat-1',catalogRevision:3,productId:'TAR-01',sku:'T1',name:'Tarima roble',selectionHash:'sha256:x',commercial:{netUnitPrice:40}}});
 assert.deepEqual(Object.keys(s.product).sort(),['catalogId','catalogRevision','name','productId','selectionHash','sku','source','variantId']);
 assert.equal(P.normalizeSwatch({color:'#c8b49a',name:'R',product:{source:'surface',id:'surface-oak'}}).product.id,'surface-oak');
 assert.equal(P.normalizeSwatch({color:'#c8b49a',name:'R',product:{source:'web',id:'x'}}).product,null);
});
test('a façade is added only approved; priority leads the gallery and is unique',()=>{
 let st=P.normalize(null,'e1');
 assert.throws(()=>P.add(st,facade({checks:{...checks,signs:false}})),/not approved/);
 st=P.add(st,palette());st=P.add(st,facade({id:'pz_fach00',priority:false}));st=P.add(st,facade());
 assert.deepEqual(P.forClient(st,{projectId:'p1',versionCode:'0a1b2c3d'}).map(p=>p.id),['pz_fach01','pz_fach00','pz_salon01']);
 st=P.add(st,facade({id:'pz_fach02'}));assert.deepEqual(st.pieces.filter(p=>p.priority).map(p=>p.id),['pz_fach02']);
 const f=P.normalizePiece(facade());assert.deepEqual(P.shown(f).map(i=>i.role),['model-capture','render-provider']);
 assert.deepEqual(P.shown({...f,show:'render'}).map(i=>i.role),['render-provider']);assert.deepEqual(P.shown({...f,show:'model'}).map(i=>i.role),['model-capture']);
 assert.equal(P.shown(f)[1].model,'simulado-prueba','the provider/model that answered is recorded');
});
test('revision and project: stale pieces wait for «Mantener»; other projects never show',()=>{
 let st=P.add(P.normalize(null,'e1'),palette());const ctx={projectId:'p1',versionCode:'ffffffff'};
 assert.equal(P.status(st.pieces[0],ctx),'stale');assert.deepEqual(P.forClient(st,ctx),[]);
 st=P.keep(st,'pz_salon01','ffffffff');assert.equal(P.status(st.pieces[0],ctx),'ok');
 assert.equal(P.status(st.pieces[0],{projectId:'p2',versionCode:'0a1b2c3d'}),'other-project');
 st=P.remove(st,'pz_salon01');assert.equal(st.pieces.length,0);
});
test('normalize drops damaged pieces and anchors use the existing view contract',()=>{
 const st=P.normalize({pieces:[palette(),{...palette(),id:'bad'},{...facade(),images:[{ref:'http://x',role:'model-capture'}]}]},'e1');
 assert.deepEqual(st.pieces.map(p=>p.id),['pz_salon01']);
 assert.deepEqual(P.anchor(st.pieces[0],'Imagen: Paleta propuesta · Salón'),{kind:'view',viewId:'piece:pz_salon01',label:'Imagen: Paleta propuesta · Salón'});
 assert.ok(/^pz_[0-9a-z]{12}$/.test(P.newId()));
 assert.equal(P.canonical({b:1,a:{d:2,c:1}}),'{"a":{"c":1,"d":2},"b":1}');
 const R=require('../js/review-notes-core.js');const doc=R.add(R.create({id:'p1',name:'Piso'},'x'),{anchor:P.anchor(st.pieces[0]),text:'Me gusta el roble'});
 assert.equal(R.read(doc).notes[0].anchor.viewId,'piece:pz_salon01','review notes keep the piece anchor');
});
