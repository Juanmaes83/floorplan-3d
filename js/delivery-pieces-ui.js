/* ENT-09/13 · Piezas de la entrega en este navegador (FloorPlanDeliveryPieces es el contrato puro).
   - Estado por proyecto (entryId) en localStorage `rubik-delivery-pieces-v1`; los bytes de cada imagen en el almacén
     local de imágenes (FloorPlanImages) con la clave `entrega/<sha256>`. La clave aparece en localStorage, así que la
     recogida de imágenes huérfanas la considera viva; al quitar la pieza, sus bytes quedan libres para esa recogida.
     El alta escribe bytes y estado dentro de FloorPlanImages.guard: la recogida nunca ve el uno sin el otro.
   - Un fallo al guardar el estado no se da por guardado: la pieza sigue en memoria y D3 lo dice.
   - El dossier (render síncrono) usa una caché de data URLs; ready() la llena desde el almacén y quien compone para el
     cliente (archivo, enlace) la espera antes de componer.
   - Nada sale del navegador: sin red, sin proveedor. Este módulo solo guarda y muestra lo que el profesional eligió. */
(function(){
 'use strict';
 const app=window.FloorPlanApp,P=window.FloorPlanDeliveryPieces;if(!app||!P)return;
 const KEY='rubik-delivery-pieces-v1';
 const lang=()=>typeof LANG==='string'?LANG:'es';
 const tx=(es,en)=>lang()==='es'?es:en; // ZH muestra el inglés: este módulo no añade cadenas en otros alfabetos
 const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;parent?.append(n);return n;};
 const all=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch{return {};}};
 const mem=new Map(),cache=new Map(),missing=new Set(),listeners=new Set();let unsaved=null;
 const state=()=>P.normalize(mem.has(app.entryId)?mem.get(app.entryId):all()[app.entryId],app.entryId);
 const emit=()=>{for(const fn of listeners)try{fn();}catch{}};
 function write(st){mem.set(app.entryId,st);const a=all();if(st.pieces.length)a[app.entryId]=st;else delete a[app.entryId];
  try{localStorage.setItem(KEY,JSON.stringify(a));unsaved=null;}catch(e){unsaved={entryId:app.entryId,reason:e?.name||'Error'};}emit();return !unsaved;}
 const versionCode=()=>FloorPlanReviewNotes.versionCode(FloorPlanGuide.revision(app.project));
 const ctx=()=>({projectId:app.project.id,versionCode:versionCode()});
 const level=()=>({levelId:app.levelContext?.activeLevelId||null,levelName:app.levelContext?.levelName?(typeof nm==='function'?nm(app.levelContext.levelName):app.levelContext.levelName):''});
 async function sha(blob){const b=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
 const toData=blob=>new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(f.result);f.onerror=()=>rej(f.error);f.readAsDataURL(blob);});
 const dataBlob=url=>{const [h,b]=url.split(',');const bin=atob(b),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Blob([u],{type:/data:([^;]+)/.exec(h)[1]});};
 // add({kind,title,caption,images:[{blob|dataUrl,role,label,width,height,model,style,generatedAt,selected}],...}) → piece
 async function add(spec){
  const I=window.FloorPlanImages;if(!I?.put)throw Error(tx('El almacén local de imágenes no está disponible en este navegador.','The local image store is not available in this browser.'));
  const entry=app.entryId,c=ctx(),files=[];
  for(const im of spec.images||[]){const blob=im.blob||dataBlob(im.dataUrl);const ref='entrega/'+await sha(blob);files.push({ref,blob,meta:{...im,blob:undefined,dataUrl:undefined,ref,type:blob.type}});}
  const piece={...spec,id:spec.id||P.newId(),projectId:c.projectId,versionCode:c.versionCode,...level(),addedAt:new Date().toISOString(),images:files.map(f=>f.meta)};
  const next=P.add(state(),piece); // valida antes de tocar el almacén
  if(app.entryId!==entry)throw Error(tx('Se abrió otro proyecto: la pieza no se ha añadido.','Another project was opened: the piece was not added.'));
  await I.guard(async()=>{await I.put(files.map(f=>[f.ref,f.blob]));write(next);});
  for(const f of files){cache.set(f.ref,await toData(f.blob));missing.delete(f.ref);}
  if(unsaved)throw Error(tx('Este navegador no ha permitido guardar la pieza. Sigue disponible mientras no recargues.','This browser did not allow the piece to be saved. It stays available until you reload.'));
  emit();return next.pieces.find(p=>p.id===piece.id);
 }
 function remove(id){return write(P.remove(state(),id));}
 function keep(id){return write(P.keep(state(),id,versionCode()));}
 function setPriority(id,on){const st=state();for(const p of st.pieces)if(p.kind==='facade')p.priority=on&&p.id===id;return write(st);}
 // Fills the data URL cache of the open project's pieces from the image store.
 let loading=null;
 function ready(){const refs=state().pieces.flatMap(p=>p.images.map(i=>i.ref)).filter(r=>!cache.has(r)&&!missing.has(r));if(!refs.length)return Promise.resolve();
  const run=(async()=>{for(const r of refs){try{const b=await window.FloorPlanImages?.get(r);if(b)cache.set(r,await toData(b));else missing.add(r);}catch{missing.add(r);}}})();
  loading=(loading||Promise.resolve()).then(()=>run);return loading.finally(emit);}
 const roleLabel=r=>({board:tx('Tablero de la paleta','Palette board'),reference:tx('Imagen de referencia','Reference image'),'model-capture':tx('Vista del modelo','Model view'),'render-provider':tx('Render orientativo','Indicative render')})[r]||r;
 const roleSource=(im,p)=>({board:tx('Composición de RUBIK con las muestras elegidas por el estudio.','Composed by RUBIK from the samples chosen by the studio.'),
  reference:tx('Imagen aportada por el estudio como inspiración; no es una foto del proyecto.','Image supplied by the studio as inspiration; it is not a photo of the project.'),
  'model-capture':tx(`Captura real del modelo 3D del proyecto · versión ${p.versionCode}.`,`Real capture of the project's 3D model · version ${p.versionCode}.`),
  'render-provider':tx('Generado a partir de la misma vista del modelo (misma cámara, planta y versión). Imagen orientativa: luz y acabados ilustrativos; forma, huecos y escala son los del modelo.','Generated from the same model view (same camera, level and version). Indicative image: light and finishes are illustrative; form, openings and scale are those of the model.')})[im.role]||'';
 // The client-ready pieces with their shown images, or pending when an image is not in the cache yet.
 function client(){const st=state(),c=ctx();let pending=false;const pieces=[];
  for(const p of P.forClient(st,c)){const imgs=P.shown(p).map(im=>({...im,dataUrl:cache.get(im.ref)||null,label:roleLabel(im.role),source:roleSource(im,p)}));
   if(imgs.some(i=>!i.dataUrl)){if(imgs.some(i=>!missing.has(i.ref)&&!i.dataUrl))pending=true;continue;}pieces.push({piece:p,images:imgs});}
  return {pieces,pending};}
 const useLabel=u=>({floor:tx('Suelo','Floor'),wall:tx('Pared','Wall'),ceiling:tx('Techo','Ceiling'),joinery:tx('Carpintería','Joinery'),furniture:tx('Mobiliario','Furniture'),textile:tx('Textil','Textile'),facade:tx('Fachada','Façade'),other:tx('Otro uso','Other use')})[u]||u;
 const pieceLabel=p=>tx('Imagen: ','Image: ')+p.title;
 // Dossier: «Materiales y acabados» — the board, the optional reference and the samples as text.
 function renderPalette(parent,x){const p=x.piece,box=el('div',undefined,parent,'dossier-piece dossier-palette');box.dataset.pieceId=p.id;box.dataset.anchorView='piece:'+p.id;box.dataset.anchorLabel=pieceLabel(p);
  el('h3',p.title,box);const g=el('div',undefined,box,'dossier-gallery dossier-piece-gallery');
  for(const im of x.images){const f=el('figure',undefined,g);f.dataset.role=im.role;const i=el('img',undefined,f);i.src=im.dataUrl;i.alt=im.label+' · '+p.title;const cap=el('figcaption',undefined,f);el('strong',im.label,cap);el('span',' · '+im.source,cap);}
  const ul=el('ul',undefined,box,'dossier-swatches');for(const s of p.swatches){const li=el('li',undefined,ul);const chip=el('span','',li,'dossier-swatch-chip');chip.style.background=s.color;chip.setAttribute('aria-hidden','true');
   const t=el('span',undefined,li);el('strong',s.name,t);el('span',' · '+useLabel(s.use)+(s.note?' · '+s.note:'')+(s.product?' · '+tx('Referencia: ','Reference: ')+(s.product.name||s.product.sku||s.product.id):''),t);}
  el('p',tx('«Acabados del proyecto» son los asignados hoy en el modelo; «Paleta propuesta» es una propuesta del estudio a partir de una referencia. Colores orientativos: confirma muestras físicas antes de decidir.','«Project finishes» are those assigned in the model today; «Proposed palette» is the studio\'s proposal from a reference. Indicative colours: confirm physical samples before deciding.'),box,'dossier-note');
  return box;}
 // Dossier: «Fachada y acceso» inside the images gallery.
 function renderFacade(parent,x){const p=x.piece,box=el('div',undefined,parent,'dossier-piece dossier-facade');box.dataset.pieceId=p.id;box.dataset.anchorView='piece:'+p.id;box.dataset.anchorLabel=pieceLabel(p);
  el('h3',tx('Fachada y acceso','Façade and access')+(p.title?' · '+p.title:''),box);const g=el('div',undefined,box,'dossier-gallery dossier-piece-gallery');
  for(const im of x.images){const f=el('figure',undefined,g);f.dataset.role=im.role;const i=el('img',undefined,f);i.src=im.dataUrl;i.alt=im.label+' · '+p.title;const cap=el('figcaption',undefined,f);el('strong',im.label,cap);el('span',' · '+im.source,cap);}
  if(p.caption)el('p',p.caption,box,'dossier-note');return box;}
 // D3 · Revisar el dossier: what is in the delivery, its state, and the actions that change it.
 function panel(host,onChange){host.replaceChildren();host.id='dcPieces';host.classList.add('dc-pieces');
  const st=state(),c=ctx();el('h3',tx('Piezas preparadas para el cliente','Pieces prepared for the client'),host);
  if(unsaved&&unsaved.entryId===app.entryId)el('p',tx('Sin guardar: este navegador no ha permitido guardar las piezas. Siguen aquí mientras no recargues.','Not saved: this browser did not allow the pieces to be saved. They stay here until you reload.'),host,'dc-save-state').setAttribute('role','alert');
  if(!st.pieces.length){el('p',tx('Aún no hay piezas. Prepara una paleta en P5 · Material board o una fachada en Render y pulsa «Añadir a la entrega».','No pieces yet. Prepare a palette in P5 · Material board or a façade in Render and press «Add to the delivery».'),host,'dc-hint');return;}
  if(st.pieces.some(p=>p.images.some(i=>!cache.has(i.ref)&&!missing.has(i.ref))))ready().then(()=>{if(host.isConnected)panel(host,onChange);});
  const ul=el('ul',undefined,host,'dc-piece-list');
  for(const p of st.pieces){const s=P.status(p,c),li=el('li',undefined,ul,'dc-piece is-'+s);li.dataset.pieceId=p.id;li.dataset.status=s;
   const thumb=cache.get((P.shown(p)[0]||p.images[0]).ref);if(thumb){const i=el('img',undefined,li);i.src=thumb;i.alt='';}
   const body=el('div',undefined,li);el('strong',p.title,body);
   el('span',(p.kind==='palette'?tx('Materiales y acabados','Materials and finishes'):tx('Fachada y acceso','Façade and access'))+' · '+tx('versión ','version ')+p.versionCode+(p.levelName?' · '+p.levelName:''),body,'dc-hint');
   const lost=p.images.some(i=>missing.has(i.ref));
   el('span',lost?tx('Falta su imagen en este navegador: quítala y vuelve a prepararla.','Its image is missing in this browser: remove it and prepare it again.'):s==='ok'?tx('Se incluye en la entrega.','Included in the delivery.'):tx('El proyecto cambió después de prepararla: no sale en la entrega hasta que la revises.','The project changed after it was prepared: it stays out of the delivery until you check it.'),body,'dc-piece-state');
   const row=el('div',undefined,body,'dc-row');
   if(s==='stale'&&!lost){const k=el('button',tx('Revisada: mantener en la entrega','Checked: keep in the delivery'),row,'btn');k.type='button';k.dataset.pieceKeep=p.id;k.onclick=()=>{keep(p.id);onChange?.();};}
   if(p.kind==='facade'){const lb=el('label',undefined,row),cb=el('input',undefined,lb);cb.type='checkbox';cb.checked=!!p.priority;cb.dataset.piecePriority=p.id;el('span',' '+tx('Primero en la galería','First in the gallery'),lb);cb.onchange=()=>{setPriority(p.id,cb.checked);onChange?.();};}
   const rm=el('button',tx('Quitar de la entrega','Remove from the delivery'),row,'btn');rm.type='button';rm.dataset.pieceRemove=p.id;rm.onclick=()=>{remove(p.id);onChange?.();};}
  el('p',tx('Lo que ya enviaste (archivo o enlace) no cambia: quitar o mantener aquí solo afecta a la próxima entrega.','What you already sent (file or link) does not change: removing or keeping here only affects the next delivery.'),host,'dc-hint');
 }
 // Anchors for the client's observations (same contract as the prepared views).
 const anchors=()=>client().pieces.map(x=>({id:'piece:'+x.piece.id,label:x.piece.title}));
 window.FloorPlanDeliveryPiecesUI=Object.freeze({add,remove,keep,setPriority,ready,client,panel,renderPalette,renderFacade,anchors,versionCode,useLabel,
  list:()=>{const c=ctx();return state().pieces.map(p=>({...p,status:P.status(p,c)}));},on:fn=>{listeners.add(fn);return ()=>listeners.delete(fn);},
  get unsaved(){return !!(unsaved&&unsaved.entryId===app.entryId);},KEY});
})();
