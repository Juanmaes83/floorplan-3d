/* ENT-09 · P5 · Material board → «Paleta propuesta desde una referencia».
   El profesional abre una imagen de referencia (inspiración, catálogo, foto de obra), toma muestras tocándola (o parte de
   las sugeridas), las nombra, indica superficie/uso y una nota, elige hasta seis y, si quiere, asocia cada una a una
   superficie de la biblioteca o a un producto de su catálogo (la autoridad sigue siendo el catálogo: solo se guarda la
   referencia). «Ver el tablero» compone un tablero 1600×1100 que separa «Paleta propuesta» de «Acabados del proyecto»
   (los asignados en el modelo); «Añadir a la entrega» lo guarda como pieza del proyecto (FloorPlanDeliveryPiecesUI).
   La referencia se queda en preparación (memoria de esta pestaña) salvo que se marque «Incluir la imagen de
   referencia»; entonces se vuelve a codificar (máx. 1600 px, JPEG, sin metadatos) y viaja con la pieza.
   Todo es local: ninguna imagen sale del navegador por esta herramienta. */
(function(){
 'use strict';
 const app=window.FloorPlanApp,P=window.FloorPlanDeliveryPieces,M=window.FloorPlanMoodboard;if(!app||!P||!M)return;
 const lang=()=>typeof LANG==='string'?LANG:'es';
 const tx=(es,en)=>lang()==='es'?es:en;
 const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;parent?.append(n);return n;};
 const btn=(text,parent,cls='btn')=>{const b=el('button',text,parent,cls);b.type='button';return b;};
 const local=v=>typeof nm==='function'?nm(v):v;
 const roomName=r=>typeof roomDisplay==='function'?roomDisplay(r):local(r.name);
 const W=1600,H=1100,INK='#1f2326',MUTED='#5b6266',PAPER='#ffffff',RULE='#d5d9db',ACCENT='#2b3034';
 // Preparation per project (entryId), this tab only: the reference never reaches storage unless included.
 const prep=new Map();
 const blank=()=>({image:null,canvas:null,pixels:null,samples:[],includeRef:false,room:null,board:null,origin:null,kept:null,seq:0});
 // Provenance of the board: the project and revision it was composed in. Another revision makes it pending until the
 // professional regenerates it or decides to keep it (that decision is recorded and the origin revision stays).
 const vc=()=>window.FloorPlanDeliveryPiecesUI.versionCode();
 const boardState=s=>!s.board||!s.origin?'none':s.origin.projectId!==app.project.id?'other-project':s.origin.versionCode===vc()?'current':s.kept?.versionCode===vc()?'kept':'stale';
 const cur=()=>{if(!prep.has(app.entryId))prep.set(app.entryId,blank());return prep.get(app.entryId);};
 const included=s=>s.samples.filter(x=>x.include);
 function fit(ctx,text,max){text=String(text||'');if(ctx.measureText(text).width<=max)return text;let t=text;while(t.length>1&&ctx.measureText(t+'…').width>max)t=t.slice(0,-1);return t+'…';}
 function wrap(ctx,text,max,lines=2){const words=String(text||'').split(' '),out=[];let line='';for(const w of words){const t=line?line+' '+w:w;if(ctx.measureText(t).width>max&&line){out.push(line);line=w;if(out.length===lines)break;}else line=t;}if(out.length<lines&&line)out.push(line);if(out.length===lines&&words.join(' ')!==out.join(' '))out[lines-1]=fit(ctx,out[lines-1]+'…',max);return out;}
 const loadImg=src=>new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src=src;});
 // Products the professional may associate: surface library and the professional catalogue in this browser.
 function products(){const out=[];
  for(const e of window.FloorPlanSurfaces?.entries||[])out.push({group:'surface',value:'surface:'+e.id,label:e.name,product:{source:'surface',id:e.id,name:e.name},color:e.color});
  const C=window.RubikCatalogProduct;if(C)try{for(const c of C.loadCatalogs(localStorage,window.RubikCatalogUI?.studioId||'local'))for(const p of c.products.slice(0,120))out.push({group:'catalog',value:'catalog:'+c.catalogId+':'+p.productId+':'+(p.variantId||''),label:local(p.displayName)+(p.sku?' · '+p.sku:''),catalog:c,ref:{productId:p.productId,variantId:p.variantId||null},
   product:{source:'catalog',catalogId:c.catalogId,catalogRevision:c.revision,productId:p.productId,variantId:p.variantId||null,sku:p.sku||'',name:local(p.displayName)}});}catch{}
  return out;}
 function freeze(opt){if(opt.group!=='catalog')return opt.product;try{const f=window.RubikCatalogProduct.freezeSelection(opt.catalog,[opt.ref],{projectId:app.project.id});return {...opt.product,selectionHash:f.hash};}catch{return opt.product;}}
 // The board: «Paleta propuesta» (the chosen samples) and «Acabados del proyecto» (assigned in the model), apart.
 async function compose(s){
  const d=M.derive(app.project,{catalog:window.FloorPlanSurfaces,name:local}),c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');
  ctx.fillStyle=PAPER;ctx.fillRect(0,0,W,H);
  const snap=window.FloorPlanBrandUI?.snapshot?.(),brand=snap?.profile?.name||'',title=snap?.title||local(app.project.name);
  ctx.fillStyle=ACCENT;ctx.font='600 20px system-ui,sans-serif';ctx.fillText(fit(ctx,tx('PALETA PROPUESTA','PROPOSED PALETTE')+' · '+(s.room||tx('Toda la vivienda','The whole home')).toUpperCase()+' · MATERIAL BOARD',W-128-(brand?480:0)),64,74);
  ctx.fillStyle=INK;ctx.font='600 42px system-ui,sans-serif';ctx.fillText(fit(ctx,title,980),64,126);
  if(brand){ctx.font='600 22px system-ui,sans-serif';ctx.textAlign='right';ctx.fillText(fit(ctx,brand,460),W-64,74);ctx.textAlign='left';}
  ctx.fillStyle=RULE;ctx.fillRect(64,152,W-128,2);
  // Left: the proposed palette.
  const L=64,G=40;let y=196;
  ctx.fillStyle=ACCENT;ctx.font='600 18px system-ui,sans-serif';ctx.fillText(tx('PALETA PROPUESTA','PROPOSED PALETTE'),L,y);ctx.fillStyle=MUTED;ctx.font='15px system-ui,sans-serif';ctx.fillText(tx('Propuesta del estudio a partir de una imagen de referencia','The studio\'s proposal from a reference image'),L+230,y);y+=22;
  const inc=included(s).slice(0,P.LIMITS.swatches),S=inc.length>3?190:420,SW=280; // con tres o menos, una fila de muestras altas
  inc.forEach((sw,i)=>{const x=L+(i%3)*(SW+G),yy=y+Math.floor(i/3)*(S+170);ctx.fillStyle=sw.color;ctx.fillRect(x,yy,SW,S);ctx.strokeStyle=RULE;ctx.lineWidth=2;ctx.strokeRect(x,yy,SW,S);
   ctx.fillStyle=INK;ctx.font='600 19px system-ui,sans-serif';ctx.fillText(fit(ctx,sw.name,SW),x,yy+S+28);
   ctx.fillStyle=MUTED;ctx.font='15px system-ui,sans-serif';ctx.fillText(fit(ctx,window.FloorPlanDeliveryPiecesUI.useLabel(sw.use)+' · '+sw.color.toUpperCase(),SW),x,yy+S+50);
   wrap(ctx,sw.note,SW,2).forEach((t,k)=>ctx.fillText(t,x,yy+S+72+k*20));
   if(sw.product){ctx.fillStyle=ACCENT;ctx.fillText(fit(ctx,tx('Ref.: ','Ref.: ')+(sw.product.name||sw.product.sku||sw.product.id),SW),x,yy+S+(sw.note?114:72));}});
  // Right: what the model has today, and the reference only when included.
  const R=1100,RW=W-64-R;let ry=196;ctx.fillStyle=RULE;ctx.fillRect(R-36,170,2,H-270);
  ctx.fillStyle=ACCENT;ctx.font='600 18px system-ui,sans-serif';ctx.fillText(tx('ACABADOS DEL PROYECTO','PROJECT FINISHES'),R,ry);ry+=8;ctx.fillStyle=MUTED;ctx.font='14px system-ui,sans-serif';ctx.fillText(tx('Asignados hoy en el modelo','Assigned in the model today'),R,ry+16);ry+=34;
  const fin=[...d.floors.slice(0,4).map(f=>({...f,kind:tx('Suelo','Floor')})),...d.walls.slice(0,2).map(w=>({...w,kind:tx('Pared','Wall')}))];
  if(!fin.length){ctx.fillStyle=MUTED;ctx.font='16px system-ui,sans-serif';ctx.fillText(tx('Sin acabados asignados en el modelo.','No finishes assigned in the model.'),R,ry+20);ry+=50;}
  for(const f of fin){const img=f.sample?await loadImg(f.sample):null;ctx.fillStyle=f.color||'#ccc';ctx.fillRect(R,ry,64,64);if(img){ctx.save();ctx.beginPath();ctx.rect(R,ry,64,64);ctx.clip();ctx.drawImage(img,R,ry,64,64);ctx.restore();}ctx.strokeStyle=RULE;ctx.strokeRect(R,ry,64,64);
   ctx.fillStyle=INK;ctx.font='600 16px system-ui,sans-serif';ctx.fillText(fit(ctx,f.name,RW-84),R+80,ry+26);ctx.fillStyle=MUTED;ctx.font='14px system-ui,sans-serif';ctx.fillText(fit(ctx,f.kind+(f.rooms?.length?' · '+f.rooms.join(', '):''),RW-84),R+80,ry+48);ry+=78;}
  if(s.includeRef&&s.image){const img=s.image,w=RW,h=Math.min(260,Math.round(w*img.naturalHeight/img.naturalWidth)),ww=Math.round(h*img.naturalWidth/img.naturalHeight),top=Math.max(ry+16,H-110-h-26);
   ctx.drawImage(img,R,top,Math.min(w,ww),h);ctx.strokeStyle=RULE;ctx.strokeRect(R,top,Math.min(w,ww),h);ctx.fillStyle=MUTED;ctx.font='14px system-ui,sans-serif';ctx.fillText(tx('Imagen de referencia (aportada por el estudio)','Reference image (supplied by the studio)'),R,top+h+20);}
  ctx.fillStyle=RULE;ctx.fillRect(64,H-74,W-128,2);ctx.fillStyle=MUTED;ctx.font='15px system-ui,sans-serif';
  ctx.fillText(fit(ctx,tx(`Paleta orientativa preparada con Rubik Sota · versión del proyecto ${window.FloorPlanDeliveryPiecesUI.versionCode()} · confirma muestras físicas antes de decidir.`,`Indicative palette prepared with Rubik Sota · project version ${window.FloorPlanDeliveryPiecesUI.versionCode()} · confirm physical samples before deciding.`),W-128),64,H-42);
  return c;}
 // Re-encoded reference: no metadata, at most 1600 px, JPEG.
 function referenceBlob(img){const k=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
  return new Promise(r=>c.toBlob(b=>r({blob:b,width:c.width,height:c.height}),'image/jpeg',.85));}
 let root=null;
 function mount(dialog){
  root=el('section',undefined,dialog,'palette-ref');root.id='paletteRef';root.setAttribute('aria-labelledby','paletteRefTitle');
  el('h3',tx('Paleta propuesta desde una referencia','Proposed palette from a reference'),root).id='paletteRefTitle';
  el('p',tx('Abre una imagen de referencia y toca sobre ella para tomar muestras. Nombra las que quieras enseñar (hasta seis), indica su uso y, si quieres, asócialas a una superficie o producto de tu catálogo. La imagen se queda en este navegador para preparar la paleta y solo sale en la entrega si marcas «Incluir la imagen de referencia».','Open a reference image and tap it to take samples. Name the ones you want to show (up to six), set their use and, if you want, link them to a surface or a product of your catalogue. The image stays in this browser to prepare the palette and only goes in the delivery if you tick «Include the reference image».'),root,'ai-render-note');
  draw();}
 function setStatus(t){const n=root?.querySelector('#paletteStatus');if(n)n.textContent=t;}
 function invalidate(){const s=cur();s.board=null;s.origin=null;s.kept=null;root?.querySelector('#paletteStale')?.remove();const pv=root?.querySelector('#palettePreview');if(pv)pv.remove();const add=root?.querySelector('#paletteAdd');if(add)add.disabled=true;}
 function draw(){if(!root)return;const s=cur();for(const n of [...root.children].slice(2))n.remove();
  const rowA=el('div',undefined,root,'palette-row');
  const roomL=el('label',undefined,rowA);el('span',tx('Estancia','Room')+' ',roomL);const roomS=el('select',undefined,roomL);roomS.id='paletteRoom';
  const rooms=(app.project.rooms||[]).map(roomName);for(const n of ['',...rooms]){const o=el('option',n||tx('Toda la vivienda','The whole home'),roomS);o.value=n;}
  if(s.room===null)s.room=rooms.find(n=>/sal[oó]n|living/i.test(n))||'';roomS.value=s.room;roomS.onchange=()=>{s.room=roomS.value;invalidate();};
  const file=el('input',undefined,rowA);file.type='file';file.accept='image/png,image/jpeg,image/webp';file.id='paletteFile';file.hidden=true;
  const open=btn(s.image?tx('Cambiar la imagen de referencia','Change the reference image'):tx('Abrir imagen de referencia','Open reference image'),rowA,'btn primary');open.id='paletteOpen';open.onclick=()=>{try{if(file.showPicker)file.showPicker();else file.click();}catch{file.click();}};
  file.onchange=async()=>{const f=file.files[0];file.value='';if(!f)return;await loadReference(f);};
  if(s.image){const stage=el('div',undefined,root,'palette-stage');const cv=s.canvas;cv.id='paletteCanvas';cv.setAttribute('role','img');cv.setAttribute('aria-label',tx('Imagen de referencia: toca para tomar una muestra','Reference image: tap to take a sample'));stage.append(cv);
   cv.onclick=e=>{const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*cv.width/r.width,y=(e.clientY-r.top)*cv.height/r.height;sample(x,y);};
   for(const sw of s.samples){if(sw.x==null)continue;const m=el('span',String(s.samples.indexOf(sw)+1),stage,'palette-mark');m.style.left=(sw.x*100)+'%';m.style.top=(sw.y*100)+'%';m.style.background=sw.color;}}
  const list=el('ol',undefined,root,'palette-samples');list.id='paletteSamples';const opts=products();
  s.samples.forEach((sw,i)=>{const li=el('li',undefined,list,'palette-sample'+(sw.include?' is-included':''));li.dataset.sample=String(i);
   const chip=el('span','',li,'palette-chip');chip.style.background=sw.color;chip.title=sw.color.toUpperCase();
   const inc=el('label',undefined,li,'palette-include'),cb=el('input',undefined,inc);cb.type='checkbox';cb.checked=sw.include;cb.dataset.sampleInclude=String(i);el('span',' '+tx('Incluir','Include'),inc);
   cb.onchange=()=>{if(cb.checked&&included(s).length>=P.LIMITS.swatches){cb.checked=false;setStatus(tx('Ya hay seis muestras incluidas: quita una antes de incluir otra.','Six samples are already included: remove one before including another.'));return;}sw.include=cb.checked;li.classList.toggle('is-included',sw.include);invalidate();check();};
   const f=el('div',undefined,li,'palette-fields');
   const nmI=el('input',undefined,f);nmI.placeholder=tx('Nombre (p. ej. Roble natural)','Name (e.g. Natural oak)');nmI.maxLength=P.LIMITS.name;nmI.value=sw.name;nmI.dataset.sampleName=String(i);nmI.setAttribute('aria-label',tx('Nombre de la muestra ','Sample name ')+(i+1));nmI.oninput=()=>{sw.name=nmI.value;invalidate();check();};
   const use=el('select',undefined,f);use.dataset.sampleUse=String(i);use.setAttribute('aria-label',tx('Superficie o uso','Surface or use'));for(const u of P.USES){const o=el('option',window.FloorPlanDeliveryPiecesUI.useLabel(u),use);o.value=u;}use.value=sw.use;use.onchange=()=>{sw.use=use.value;invalidate();};
   const note=el('input',undefined,f);note.placeholder=tx('Nota breve (acabado, brillo, formato…)','Short note (finish, sheen, format…)');note.maxLength=P.LIMITS.note;note.value=sw.note;note.dataset.sampleNote=String(i);note.setAttribute('aria-label',tx('Nota de la muestra ','Sample note ')+(i+1));note.oninput=()=>{sw.note=note.value;invalidate();};
   const prod=el('select',undefined,f);prod.dataset.sampleProduct=String(i);prod.setAttribute('aria-label',tx('Asociar a un producto (opcional)','Link to a product (optional)'));el('option',tx('Sin producto asociado (opcional)','No linked product (optional)'),prod).value='';
   for(const [g,label] of [['surface',tx('Biblioteca de superficies','Surface library')],['catalog',tx('Tu catálogo profesional','Your professional catalogue')]]){const items=opts.filter(o=>o.group===g);if(!items.length)continue;const og=el('optgroup',undefined,prod);og.label=label;for(const o of items)el('option',o.label,og).value=o.value;}
   prod.value=sw.productValue||'';prod.onchange=()=>{const o=opts.find(x=>x.value===prod.value);sw.productValue=o?o.value:'';sw.product=o?freeze(o):null;invalidate();};
   const rm=btn(tx('Quitar','Remove'),li,'btn');rm.dataset.sampleRemove=String(i);rm.onclick=()=>{s.samples.splice(i,1);invalidate();draw();};});
  if(s.image){const ref=el('label',undefined,root,'palette-include-ref'),cb=el('input',undefined,ref);cb.type='checkbox';cb.id='paletteIncludeRef';cb.checked=s.includeRef;el('span',' '+tx('Incluir la imagen de referencia en la entrega (se reduce y se le quitan los metadatos)','Include the reference image in the delivery (resized, metadata removed)'),ref);cb.onchange=()=>{s.includeRef=cb.checked;invalidate();};}
  const st=el('p','',root,'ai-render-status');st.id='paletteStatus';st.setAttribute('role','status');
  const row=el('div',undefined,root,'tour-video-actions');const see=btn(tx('Ver el tablero','Preview the board'),row);see.id='palettePreviewBtn';see.onclick=preview;
  const add=btn(tx('Añadir a la entrega','Add to the delivery'),row,'btn primary');add.id='paletteAdd';add.onclick=addToDelivery;
  const bs=boardState(s);add.disabled=!(bs==='current'||bs==='kept');
  if(bs==='stale'||bs==='kept'||bs==='other-project')staleNotice(s,bs,row);
  if(s.board){const img=el('img',undefined,root,'moodboard-preview');img.id='palettePreview';img.src=s.board.toDataURL('image/png');img.alt=tx('Tablero de la paleta propuesta','Proposed palette board');}
  check();}
 function staleNotice(s,bs,row){const box=el('div',undefined,root,'palette-stale');box.id='paletteStale';box.dataset.board=bs;box.setAttribute('role','alert');row.before(box);
  if(bs==='other-project'){el('p',tx('Este tablero se preparó en otro proyecto. Vuelve a componerlo aquí.','This board was prepared in another project. Compose it again here.'),box);}
  else if(bs==='kept')el('p',tx(`Decidiste mantener este tablero, compuesto con la versión ${s.origin.versionCode}, tras revisar la versión ${s.kept.versionCode}. Se añadirá con su versión de origen y esa decisión.`,`You decided to keep this board, composed with version ${s.origin.versionCode}, after reviewing version ${s.kept.versionCode}. It will be added with its origin version and that decision.`),box);
  else el('p',tx(`Este tablero se compuso con la versión ${s.origin.versionCode} del proyecto, que ha cambiado después (versión ${vc()}). Revísalo antes de añadirlo: regénéralo con la versión actual o mantenlo tal como está.`,`This board was composed with project version ${s.origin.versionCode}, which has changed since (version ${vc()}). Review it before adding it: regenerate it with the current version or keep it as it is.`),box);
  const acts=el('div',undefined,box,'tour-video-actions');const re=btn(tx('Regenerar el tablero','Regenerate the board'),acts,'btn primary');re.id='paletteRegenerate';re.onclick=preview;
  if(bs==='stale'){const k=btn(tx('Mantener este tablero','Keep this board'),acts);k.id='paletteKeep';k.onclick=()=>{s.kept={versionCode:vc(),at:new Date().toISOString()};draw();};}}
 function check(){const s=cur();if(!s.image&&!s.samples.length){setStatus(tx('Abre una imagen de referencia para empezar.','Open a reference image to start.'));return false;}
  const v=P.validatePalette(s.samples);if(v.ok){setStatus(tx(`${v.included.length} de ${s.samples.length} muestras incluidas. Revisa el tablero y añádelo a la entrega.`,`${v.included.length} of ${s.samples.length} samples included. Review the board and add it to the delivery.`));return true;}
  setStatus(v.errors.includes('none')?tx('Marca «Incluir» en las muestras que quieras enseñar (hasta seis).','Tick «Include» on the samples you want to show (up to six).'):v.errors.includes('unnamed')?tx('Pon nombre a cada muestra incluida.','Name every included sample.'):tx('Como máximo seis muestras incluidas.','At most six included samples.'));return false;}
 async function loadReference(file){const s=cur();const url=URL.createObjectURL(file);const img=await loadImg(url);URL.revokeObjectURL(url);
  if(!img){setStatus(tx('No se pudo leer la imagen. Prueba con un PNG, JPEG o WebP.','The image could not be read. Try a PNG, JPEG or WebP.'));return;}
  const k=Math.min(1,960/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*k));c.height=Math.max(1,Math.round(img.naturalHeight*k));const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,c.width,c.height);
  const px=x.getImageData(0,0,c.width,c.height).data;
  // Suggestions start NOT included: the professional chooses what goes in.
  Object.assign(s,{image:img,canvas:c,pixels:px,includeRef:false,board:null,samples:P.extractSwatches(px,c.width,c.height).map(sw=>({id:'s'+(s.seq++),color:sw.color,x:sw.x,y:sw.y,name:'',use:'other',note:'',include:false,origin:'suggested',product:null}))});
  draw();root.querySelector('#paletteCanvas')?.scrollIntoView({block:'nearest'});setStatus(tx(`Imagen abierta. ${s.samples.length} muestras sugeridas: toca la imagen para tomar otras, nómbralas y elige cuáles incluir.`,`Image opened. ${s.samples.length} suggested samples: tap the image to take others, name them and choose which to include.`));}
 function sample(x,y){const s=cur();if(s.samples.length>=P.LIMITS.samples){setStatus(tx('Has llegado al máximo de doce muestras: quita alguna para tomar otra.','You reached the maximum of twelve samples: remove one to take another.'));return;}
  const color=P.sampleAt(s.pixels,s.canvas.width,s.canvas.height,x,y,4);if(!color)return;
  s.samples.push({id:'s'+(s.seq++),color,x:x/s.canvas.width,y:y/s.canvas.height,name:'',use:'other',note:'',include:included(s).length<P.LIMITS.swatches,origin:'sampled',product:null});invalidate();draw();
  root.querySelector(`[data-sample-name="${s.samples.length-1}"]`)?.focus({preventScroll:true});}
 async function preview(){
  if(!check()){
   const selected=[...root.querySelectorAll('[data-sample-include]:checked')];
   const names=selected.map(box=>root.querySelector('[data-sample-name="'+box.dataset.sampleInclude+'"]'));
   const target=selected.length>P.LIMITS.swatches?selected[P.LIMITS.swatches]:names.find(input=>input&&!input.value.trim())||
    root.querySelector('[data-sample-include]')||root.querySelector('#paletteOpen');
   if(target){
    target.setAttribute('aria-describedby','paletteStatus');
    target.focus({preventScroll:true});target.scrollIntoView({block:'center'});
   }
   return null;
  }
  const panel=root,s=cur(),origin={projectId:app.project.id,entryId:app.entryId,versionCode:vc(),composedAt:new Date().toISOString()};
  setStatus(tx('Preparando el tablero…','Preparing the board…'));
  try{
   const board=await compose(s);
   if(root!==panel||!panel.isConnected||cur()!==s)return null;
   s.board=board;s.origin=origin;s.kept=null;draw();
   const image=root.querySelector('#palettePreview');
   if(image){
    if(!image.complete)await image.decode();
    if(root!==panel||!image.isConnected||cur()!==s||s.board!==board)return null;
    image.tabIndex=-1;image.focus({preventScroll:true});image.scrollIntoView({block:'start'});
    setStatus(tx('Tablero preparado. Puedes añadirlo a la entrega.','Board ready. You can add it to the delivery.'));
   }
   return board;
  }catch{if(root===panel)setStatus(tx('No se pudo componer el tablero. Revisa las muestras y vuelve a intentarlo.','Could not compose the board. Review the samples and try again.'));return null;}
 }
 async function addToDelivery(){const s=cur();if(!s.board||!check())return;const bs=boardState(s);if(bs!=='current'&&bs!=='kept'){draw();return;}
  const pieces=window.FloorPlanDeliveryPiecesUI,destination=pieces.snapshotDestination();
  const draft=s.board,reference=s.includeRef?s.image:null,room=s.room||tx('Toda la vivienda','The whole home');
  const metadata={kind:'palette',title:tx('Paleta propuesta · ','Proposed palette · ')+room,room,swatches:structuredClone(included(s)),
   versionCode:s.origin.versionCode,...(bs==='kept'?{verifiedVersion:s.kept.versionCode,keptAt:s.kept.at}:{})};
  const add=root.querySelector('#paletteAdd');add.disabled=true;
  const samePanel=()=>app.entryId===destination.entry&&add.isConnected&&root.contains(add);
  try{const board=await new Promise(r=>draft.toBlob(r,'image/png'));const images=[{blob:board,role:'board',width:W,height:H}];
   if(reference){const r=await referenceBlob(reference);images.push({blob:r.blob,role:'reference',width:r.width,height:r.height});}
   if(s.board!==draft)throw Error(tx('La paleta cambió mientras se preparaba la imagen. Revisa el tablero y vuelve a añadirlo.','The palette changed while its image was being prepared. Review the board and add it again.'));
   const piece=await pieces.add({...metadata,images},{destination});
   if(!samePanel())return;setStatus(tx('Añadida a la entrega. La verás en D3 → Cliente → Revisar el dossier, en «Materiales y acabados».','Added to the delivery. You will find it in D3 → Client → Review the dossier, under «Materials and finishes».'));
   window.toast?.(tx('Paleta añadida a la entrega.','Palette added to the delivery.'),3000);root.dataset.lastPiece=piece.id;nextSteps(add.parentElement);}
  catch(e){const message=e.message||String(e);
   if(!samePanel()){window.toast?.(message,6000);return;}
   if(boardState(s)==='stale'){draw();setStatus(message);return;}
   setStatus(message);add.disabled=false;}}
 // AE-2 · tras «Añadir a la entrega», el siguiente paso a la vista: el dossier (D3) y la entrega al cliente (P7).
 function nextSteps(row){if(!row||row.querySelector('#paletteNextD3'))return;for(const [id,label,route] of [['paletteNextD3',tx('Revisar el dossier (D3)','Review the dossier (D3)'),'dossier'],['paletteNextP7',tx('Ver como cliente (P7)','View as client (P7)'),'client-view']]){
  const b=btn(label,row,'btn');b.id=id;b.onclick=()=>window.FloorPlanProfessionalUI?.ir?.(route);}}
 window.FloorPlanPaletteReferenceUI=Object.freeze({mount,compose:()=>compose(cur()),get state(){return cur();}});
})();
