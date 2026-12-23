// FloorPlanProjectV1 1.13.0 (tanda 1, 23/12/2026): marca de carpintería opcional (PSC-36) y URL de fuente de la
// ubicación solo http(s) (PSC-50). Retrocompatible: ningún proyecto guardado deja de abrir.
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../js/project-core.js'),Building=require('../js/building-core.js');
const schema=require('../js/project-schema.js');

const src={method:'manual',review:'confirmed'};
function project(version='1.12.0'){
 return {schema:'rubik-sota.floorplan-project',schemaVersion:version,id:'prj_c113',name:'Contrato 1.13',createdAt:'2026-12-23T00:00:00Z',updatedAt:'2026-12-23T00:00:00Z',units:'mm',
  coordinateSystem:{origin:'plan-top-left',xAxis:'right',yAxis:'down',rotation:'degrees-clockwise'},scale:{confidence:'estimated',method:'template',declaredRatio:'1:50'},
  defaults:{wallHeightMm:2700,wallThicknessMm:300},
  walls:[{id:'wal_norte',start:{x:0,y:0},end:{x:6000,y:0},thicknessMm:300,heightMm:2700,structure:'exterior',status:'existing',source:src},
   {id:'wal_este',start:{x:6000,y:0},end:{x:6000,y:4000},thicknessMm:300,heightMm:2700,structure:'exterior',status:'existing',source:src},
   {id:'wal_sur',start:{x:6000,y:4000},end:{x:0,y:4000},thicknessMm:300,heightMm:2700,structure:'exterior',status:'existing',source:src},
   {id:'wal_oeste',start:{x:0,y:4000},end:{x:0,y:0},thicknessMm:300,heightMm:2700,structure:'exterior',status:'existing',source:src}],
  openings:[{id:'opn_ventana',wallId:'wal_norte',kind:'window',offsetMm:1000,widthMm:1200,heightMm:1200,sillHeightMm:900,source:src},
   {id:'opn_puerta',wallId:'wal_sur',kind:'door',offsetMm:1000,widthMm:900,heightMm:2100,sillHeightMm:0,isEntrance:true,source:src}],
  rooms:[{id:'rom_salon',name:'Salón',family:'living',polygon:[{x:150,y:150},{x:5850,y:150},{x:5850,y:3850},{x:150,y:3850}],floorMaterialId:'mat_suelo',countsTowardArea:true,source:src}],
  materials:[{id:'mat_suelo',name:'Tarima',category:'floor',appearance:{color:'#b08a5a'}}],objects:[],measurements:[]};
}
const withSite=(p,url)=>{p.site={northOffsetDeg:0,location:{latitude:40.4,longitude:-3.7,timeZone:'Europe/Madrid',source:{providerId:'manual',type:'user-entered',sourceUrl:url}}};return p;};

test('mark: el esquema la define con su formato y los dos esquemas siguen iguales', ()=>{
 const m=schema.$defs.opening.properties.mark;
 assert.equal(m.type,'string');assert.equal(m.pattern,'^[A-Za-z0-9][A-Za-z0-9._-]{0,15}$');
 assert.deepEqual(schema,JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname,'../docs/contracts/FloorPlanProjectV1.schema.json'),'utf8')));
});

test('mark: un proyecto 1.12 la rechaza, también en estricto; 1.13 la acepta, también en estricto', ()=>{
 const old=project();old.openings[0].mark='V01';
 assert.throws(()=>C.validate(old),/\/openings\/opn_ventana\/mark: requires project 1\.13\.0/);
 assert.throws(()=>C.validate(old,{strict:true}),/requires project 1\.13\.0/);
 const ok=project('1.13.0');ok.openings[0].mark='V01';
 assert.doesNotThrow(()=>C.validate(ok));assert.doesNotThrow(()=>C.validate(ok,{strict:true}));
 for(const bad of ['','-P01','P 01','P01/2','x'.repeat(17)]){const p=project('1.13.0');p.openings[0].mark=bad;assert.throws(()=>C.validate(p),/invalid format|too/,bad);}
});

test('setOpeningMarks: escribe, sube la versión solo si queda alguna marca y nunca ignora un hueco que no existe', ()=>{
 const p=project(),n=C.setOpeningMarks(p,{opn_ventana:'V01',opn_puerta:'P01'});
 assert.equal(n.schemaVersion,'1.13.0');assert.deepEqual(n.openings.map(o=>o.mark),['V01','P01']);
 assert.equal(p.openings[0].mark,undefined,'no modifica la entrada');assert.equal(p.schemaVersion,'1.12.0');
 const off=C.setOpeningMarks(n,{opn_ventana:null,opn_puerta:null});
 assert.deepEqual(off.openings.map(o=>o.mark),[undefined,undefined]);assert.equal(off.schemaVersion,'1.13.0','quitarla no baja la versión');
 assert.equal(C.setOpeningMarks(p,{}).schemaVersion,'1.12.0','sin marcas no se eleva');
 assert.throws(()=>C.setOpeningMarks(p,{opn_ninguno:'P02'}),/unknown opening/);
 assert.throws(()=>C.setOpeningMarks(p,{opn_ventana:'mal formada'}),/invalid format/);
 const v2=project('2.0.0');assert.equal(C.setOpeningMarks(v2,{opn_ventana:'V01'}).schemaVersion,'2.1.0','2.0 + marca = 2.1');
});

test('sourceUrl de la ubicación: http(s) desde 1.13; las versiones anteriores la conservan y siguen abriendo', ()=>{
 for(const url of ['https://www.ign.es/fuente','http://example.org/a'])assert.doesNotThrow(()=>C.validate(withSite(project('1.13.0'),url)),url);
 for(const url of ['javascript:alert(1)','data:text/html,x','file:///etc/passwd','ftp://x.example/a','https://u:p@x.example/','no es url'])
  assert.throws(()=>C.validate(withSite(project('1.13.0'),url)),/sourceUrl: http\(s\) only from project 1\.13\.0/,url);
 assert.doesNotThrow(()=>C.validate(withSite(project('1.12.0'),'javascript:alert(1)')),'un proyecto 1.12 guardado sigue abriendo');
});

test('building-core admite plantas 1.13.0 y 2.1.0', ()=>{
 for(const v of ['1.12.0','1.13.0','2.0.0','2.1.0'])assert.ok(Building.PROJECT_VERSIONS.includes(v),v);
});
