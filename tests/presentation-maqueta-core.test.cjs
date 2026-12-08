'use strict';
/* Ferrow A · núcleo de la apertura «De los dibujos a la maqueta». La proyección se contrasta con la cámara de
   Three.js vendida en el repo (vendor/three), la misma que dibuja RUBIK. */
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const M=require('../js/presentation-maqueta-core.js');
const near=(a,b,e=1e-6,m='')=>assert.ok(Math.abs(a-b)<=e,`${m} ${a} ≈ ${b}`);

test('proyectar = PerspectiveCamera.project de Three.js (misma cámara, mismos píxeles)',async()=>{
 const THREE=await import(pathToFileURL(path.join(__dirname,'..','vendor','three','build','three.module.js')).href);
 const sw=1600,sh=1000;
 for(const [pos,look,fov] of [[[6,9,11],[0,0,0],45],[[0.3,30,0.1],[0.2,0,0],3],[[-8,2,4],[1,1.4,-2],60]]){
  const cam=new THREE.PerspectiveCamera(fov,sw/sh,.05,300);cam.position.set(...pos);cam.lookAt(new THREE.Vector3(...look));cam.updateMatrixWorld();
  const state={position:cam.position.toArray(),quaternion:cam.quaternion.toArray(),fov,aspect:sw/sh};
  for(const P of [[0,0,0],[2.5,2.8,-1.2],[-4,0,3],[1,1.4,-2.1]]){
   const v=new THREE.Vector3(...P).project(cam),ours=M.proyectar(state,sw,sh,P);
   near(ours[0],(v.x+1)/2*sw,1e-6,'x');near(ours[1],(1-v.y)/2*sh,1e-6,'y');
  }
  // Detrás de la cámara: no se dibuja.
  const back=new THREE.Vector3().subVectors(cam.position,new THREE.Vector3(...look)).add(cam.position);
  assert.equal(M.proyectar(state,sw,sh,back.toArray()),null);
 }
});

test('cubrir: el mismo recorte que el vídeo (escala para llenar, centrado)',()=>{
 const c=M.cubrir(1600,1000,1280,720);near(c.k,.8);
 assert.deepEqual(c.map([800,500]).map(v=>+v.toFixed(6)),[640,360]);
 const [x0,y0]=c.map([0,(1000-720/.8)/2]);near(x0,0);near(y0,0);
});

test('lámina: abatida en el suelo hacia fuera, en su plano al plegarse; las marcas viajan con ella',()=>{
 const sheet={base:[-3,0,2],along:[1,0,0],width:6,height:2.8,fuera:[0,0,1]};
 const flat=M.lamina(sheet,0),up=M.lamina(sheet,1),half=M.lamina(sheet,.5);
 assert.deepEqual(flat(0,0),[-3,0,2]);assert.deepEqual(flat(1,1).map(v=>+v.toFixed(9)),[3,0,4.8]);
 assert.deepEqual(up(1,1).map(v=>+v.toFixed(9)),[3,2.8,2]);assert.deepEqual(up(.5,.5).map(v=>+v.toFixed(9)),[0,1.4,2]);
 // La arista (t = 0) no se mueve: la esquina A de la fachada es la misma abatida y en pie.
 for(const s of [0,.3,1])assert.deepEqual(half(s,0),up(s,0));
 // Un hueco de la fachada: su punto en la lámina abatida acaba exactamente en el hueco real al plegarse.
 const B=[1.2,1.5,2],[s,t]=M.enLamina(sheet,B);assert.deepEqual(up(s,t).map(v=>+v.toFixed(9)),B);
 // Deslizar: la sección empieza fuera del edificio y llega a su corte.
 assert.deepEqual(M.lamina(sheet,0,5)(0,0),[-3,0,7]);
});

test('tiempo: dibujos → contorno → acabado → recorrido, determinista y monótono',()=>{
 const f=M.INTRO_S/(6+M.INTRO_S+M.EXTRA_S);
 const at=u=>M.tiempo(u,f);
 assert.equal(at(0).stage,'dibujos');assert.equal(at(0).p,0);assert.equal(at(f*.99).p,0,'los muros no suben mientras se leen los dibujos');
 assert.equal(at(f+.01).stage,'contorno');assert.equal(at(1).stage,'recorrido');assert.equal(at(1).p,1);
 const stages=[];let prev=null;
 for(let i=0;i<=900;i++){const s=at(i/900);
  if(prev){assert.ok(s.p>=prev.p&&s.fold>=prev.fold&&s.sweep>=prev.sweep&&s.slide>=prev.slide,'monótono');}
  if(stages.at(-1)!==s.stage)stages.push(s.stage);prev=s;}
 assert.deepEqual(stages,['dibujos','contorno','acabado','recorrido']);
 // Las láminas quedan en su plano (fachada y corte) justo antes del barrido del acabado.
 const folded=at(f+(1-f)*M.T.foldEnd);near(folded.fold,1);near(folded.sweep,0,1e-9);
 // Al terminar: sin láminas ni marcas, sin zoom: es la vista general de la narrativa (sin salto con el plano siguiente).
 const end=at(1);assert.equal(end.sheets,0);assert.equal(end.markers,0);assert.equal(end.zoom,0);assert.equal(end.sweep,1);
 assert.deepEqual(at(.4),at(.4));
 // Sin introducción (p. ej. movimiento reducido): la escena va directamente al contorno.
 assert.equal(M.tiempo(0,0).stage,'contorno');
});

test('tinta: bordes del render en tinta sobre papel; zonas planas, papel',()=>{
 const w=8,h=6,src=new Uint8ClampedArray(w*h*4),dst=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const j=(y*w+x)*4,v=x<4?255:40;src[j]=src[j+1]=src[j+2]=v;src[j+3]=255;}
 M.tinta(src,w,h,dst,{lavado:0});
 const px=(x,y)=>[...dst.slice((y*w+x)*4,(y*w+x)*4+3)];
 assert.deepEqual(px(1,2),[242,241,233],'zona plana clara = papel');
 assert.deepEqual(px(4,2),[23,68,74],'borde = tinta');
});

test('encaje: cabe con margen y nunca amplía',()=>{
 const e=M.encaje([-200,-100,1480,820],1280,720);assert.ok(e.s<1);
 const x0=e.s*-200+e.tx,x1=e.s*1480+e.tx;assert.ok(x0>=1280*.06-1e-9&&x1<=1280*.94+1e-9);
 assert.equal(M.encaje([100,100,300,300],1280,720).s,1);
});
