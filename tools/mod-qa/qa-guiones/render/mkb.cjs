/* Genera out/edificio.json: 2 plantas (ejemplo + copia con acabado de pared), escalera, muros demolidos en la baja. */
const fs=require('fs'),B=require('../../js/building-core.js'),C=require('../../js/project-core.js');
const p=JSON.parse(fs.readFileSync(__dirname+'/out/ejemplo.json'));
const up=C.clone(p);up.id='prj_upper-qa';up.name='Planta alta';
const gone=p.walls.filter(w=>w.structure==='partition'||w.structure==='non-load-bearing').slice(0,3);gone.forEach(w=>w.status='demolished');
let b=B.create(p,{name:'Edificio QA'});b=B.addLevel(b,up,{name:'Planta primera'});
fs.writeFileSync(__dirname+'/out/edificio.json',JSON.stringify(b));console.log(gone.map(w=>w.id),b.levels.map(l=>l.elevationMm));
