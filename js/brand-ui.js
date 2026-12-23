/* «Tu marca profesional» (premium UX cut C), interface. Profiles are managed in a dialog opened from «Archivo» and
   from the presentation and sheet settings; each project chooses «Firmar con» a profile or «Sin marca». What the
   client receives gets a snapshot (FloorPlanBrand.snapshot): the sheet title band and credit, the presentation card
   (brand, introduction on the overview, contact as the next step on the last view) and a strip on every PNG view of
   the presentation batch. Without a brand every deliverable stays as before. Platform authorship and the
   «orientativas» notices are never removed. All text goes through textContent; the logo is a re-encoded PNG. */
(function(){
 'use strict';
 const B=window.FloorPlanBrand,app=window.FloorPlanApp;if(!B||!app)return;
 const store=(()=>{try{localStorage.setItem('rubik-sota-brand-probe','1');localStorage.removeItem('rubik-sota-brand-probe');return localStorage;}catch{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}})();
 const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;parent?.append(n);return n;};
 const button=(text,parent,fn,cls='btn')=>{const b=el('button',text,parent,cls);b.type='button';b.onclick=fn;return b;};
 const say=(m,ms=4000)=>typeof toast==='function'?toast(m,ms):null;
 // Auditoría 14/12/2026 · corte 8: textos en ES/EN (en chino se usa el inglés: nunca se mezcla con chino) y marca predeterminada.
 const tx=(es,en)=>typeof L3==='function'?L3(es,en,en):es;
 const EN_ERR={'Escribe el nombre comercial.':'Enter the business name.','El correo no es válido.':'The email address is not valid.','Esa marca ya no existe.':'That brand no longer exists.',
  'La web no es una dirección válida.':'The website is not a valid address.','La web debe empezar por http:// o https://.':'The website must start with http:// or https://.',
  'La web no puede llevar usuario ni contraseña.':'The website cannot include a user or password.','La web debe incluir un dominio, por ejemplo estudio.es.':'The website must include a domain, for example studio.com.',
  'El teléfono sólo admite cifras, espacios, «+», «-», «.» y paréntesis.':'The phone only accepts digits, spaces, «+», «-», «.» and brackets.','El logo debe ser una imagen PNG convertida por Rubik.':'The logo must be a PNG converted by Rubik.',
  'El logo supera 300 KB después de ajustarlo.':'The logo is over 300 KB after resizing.','El logo debe ser PNG, JPG o WebP (no SVG).':'The logo must be PNG, JPG or WebP (not SVG).','El archivo del logo supera 4 MB.':'The logo file is over 4 MB.',
  'No se pudo leer la imagen del logo.':'The logo image could not be read.'};
 const err=m=>tx(m,EN_ERR[m]||(/^Puedes guardar hasta (\d+) marcas\.$/.test(m)?m.replace(/^Puedes guardar hasta (\d+) marcas\.$/,'You can save up to $1 brands.'):m));
 const listeners=new Set(),changed=()=>{listeners.forEach(fn=>{try{fn();}catch{}});window.dispatchEvent(new Event('floorplan-brand-changed'));};

 // Logo: PNG, JPEG or WebP decoded as an image and re-encoded as PNG, at most 600×240 px. SVG and other types are
 // refused, so no active content can reach a deliverable.
 async function readLogo(file){
  if(!file)return null;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Object.assign(Error('El logo debe ser PNG, JPG o WebP (no SVG).'),{field:'logo'});
  if(file.size>4*1024*1024)throw Object.assign(Error('El archivo del logo supera 4 MB.'),{field:'logo'});
  let bitmap;try{bitmap=await createImageBitmap(file);}catch{throw Object.assign(Error('No se pudo leer la imagen del logo.'),{field:'logo'});}
  const k=Math.min(1,600/bitmap.width,240/bitmap.height),w=Math.max(1,Math.round(bitmap.width*k)),h=Math.max(1,Math.round(bitmap.height*k));
  const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(bitmap,0,0,w,h);bitmap.close?.();
  return B.logo(c.toDataURL('image/png'));
 }

 // Management dialog: list of profiles (edit, delete) and a form with a live preview of the delivery footer.
 const dialog=el('dialog',undefined,document.body,'brand-dialog');dialog.id='brandDialog';dialog.setAttribute('aria-labelledby','brandTitle');
 let editing=null,pendingLogo=undefined,returnTo=null;
 function field(form,label,name,type='text',max){const wrap=el('label',undefined,form,'brand-field');el('span',label,wrap);const input=el(type==='textarea'?'textarea':'input',undefined,wrap);if(type!=='textarea')input.type=type;input.name=name;input.id='brand-'+name;if(max)input.maxLength=max;const err=el('small',undefined,wrap,'brand-error');err.id='brand-'+name+'-error';input.setAttribute('aria-describedby',err.id);return input;}
 function render(){
  dialog.replaceChildren();
  const head=el('div',undefined,dialog,'brand-head');const h=el('h2',tx('Tu marca profesional','Your professional brand'),head);h.id='brandTitle';h.tabIndex=-1;button(tx('Cerrar','Close'),head,()=>dialog.close()).id='brandClose';
  el('p',tx('Introduce tus datos una vez. La marca predeterminada firma todos tus trabajos y entregas (lámina, presentación, vídeo); solo la vuelves a tocar si algo cambia. Se guarda en este navegador; el proyecto exportado no la incluye.',
   'Enter your details once. The default brand signs all your projects and deliverables (sheet, presentation, video); you only touch it again if something changes. It is stored in this browser; the exported project does not include it.'),dialog,'brand-lead');
  const list=el('ul',undefined,dialog,'brand-list');list.setAttribute('aria-label',tx('Marcas guardadas','Saved brands'));
  const lib=B.readProfiles(store),profiles=lib.profiles;
  if(!profiles.length)el('li',tx('Aún no hay ninguna marca guardada.','No brand saved yet.'),list,'brand-empty');
  for(const p of profiles){const li=el('li',undefined,list,'brand-item');li.dataset.default=String(p.id===lib.defaultId);if(p.logo){const img=el('img',undefined,li);img.src=p.logo;img.alt='';}
   const t=el('span',undefined,li,'brand-item-text');el('strong',p.name,t);el('small',B.contactLine(p)||tx('Sin datos de contacto','No contact details'),t);
   if(p.id===lib.defaultId)el('span',tx('Predeterminada · en todos tus trabajos','Default · on all your projects'),t,'brand-default-badge');
   else button(tx('Usar en todos mis trabajos','Use on all my projects'),li,()=>{B.setDefault(store,p.id);render();changed();dialog.querySelector('.brand-status').textContent=tx(`«${p.name}» firma ahora todos tus trabajos.`,`«${p.name}» now signs all your projects.`);},'btn brand-make-default').setAttribute('aria-label',tx(`Usar «${p.name}» en todos mis trabajos`,`Use «${p.name}» on all my projects`));
   button(tx('Editar','Edit'),li,()=>edit(p)).setAttribute('aria-label',tx(`Editar «${p.name}»`,`Edit «${p.name}»`));
   const del=button(tx('Borrar','Delete'),li,()=>{if(!confirm(tx(`¿Borrar la marca «${p.name}»? Los proyectos que la usaban quedarán sin marca; las entregas ya descargadas no cambian.`,`Delete the brand «${p.name}»? Projects that used it will have no brand; deliverables already downloaded do not change.`)))return;B.removeProfile(store,p.id);if(editing?.id===p.id)editing=null;render();changed();},'btn danger');del.setAttribute('aria-label',tx(`Borrar «${p.name}»`,`Delete «${p.name}»`));}
  const formTitle=editing?.id?tx(`Editar «${editing.name}»`,`Edit «${editing.name}»`):tx('Nueva marca','New brand');
  const form=el('form',undefined,dialog,'brand-form');form.noValidate=true;form.setAttribute('aria-label',formTitle);
  el('h3',formTitle,form);
  const f={name:field(form,tx('Nombre comercial *','Business name *'),'name','text',B.LIMITS.name),person:field(form,tx('Persona responsable','Contact person'),'person','text',B.LIMITS.person),phone:field(form,tx('Teléfono','Phone'),'phone','tel',B.LIMITS.phone),email:field(form,tx('Correo','Email'),'email','email',B.LIMITS.email),web:field(form,'Web','web','url',B.LIMITS.web),tagline:field(form,tx('Lema breve','Short tagline'),'tagline','text',B.LIMITS.tagline)};
  for(const [k,input] of Object.entries(f))input.value=editing?.[k]||'';
  const logoWrap=el('div',undefined,form,'brand-field brand-logo');el('span',tx('Logo (PNG, JPG o WebP; se ajusta a 600×240 px)','Logo (PNG, JPG or WebP; resized to 600×240 px)'),logoWrap);
  // The native file control shows the browser's own language; a Spanish button opens it and a line names the file.
  const file=el('input',undefined,logoWrap,'sr-only');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.id='brand-logo';file.setAttribute('aria-label',tx('Elegir logo','Choose logo'));file.tabIndex=-1;
  const pick=button(tx('Elegir logo…','Choose logo…'),logoWrap,()=>file.click());pick.id='brandLogoPick';const fileName=el('small','',logoWrap,'brand-file');fileName.id='brandLogoFile';
  const logoErr=el('small',undefined,logoWrap,'brand-error');logoErr.id='brand-logo-error';file.setAttribute('aria-describedby',logoErr.id);
  const logoImg=el('img',undefined,logoWrap,'brand-logo-preview');logoImg.alt=tx('Vista previa del logo','Logo preview');
  const removeLogo=button(tx('Quitar logo','Remove logo'),logoWrap,()=>{pendingLogo=null;showLogo();});removeLogo.id='brandLogoRemove';
  const showLogo=()=>{const src=pendingLogo===undefined?editing?.logo:pendingLogo;logoImg.hidden=!src;removeLogo.hidden=!src;if(src)logoImg.src=src;else logoImg.removeAttribute('src');preview();};
  file.onchange=async()=>{logoErr.textContent='';fileName.textContent=file.files[0]?.name||'';try{pendingLogo=await readLogo(file.files[0]);showLogo();}catch(e){logoErr.textContent=err(e.message);file.value='';fileName.textContent='';}};
  const prev=el('div',undefined,form,'brand-preview');prev.setAttribute('aria-label',tx('Vista previa del pie de entrega','Delivery footer preview'));
  const preview=()=>{prev.replaceChildren();el('span',tx('Así firmará tus entregas:','This is how your deliverables will be signed:'),prev,'brand-preview-label');const band=el('div',undefined,prev,'brand-band');const src=pendingLogo===undefined?editing?.logo:pendingLogo;if(src){const i=el('img',undefined,band);i.src=src;i.alt='';}
   const t=el('div',undefined,band);el('strong',f.name.value.trim()||tx('Nombre comercial','Business name'),t);el('small',B.contactLine({person:f.person.value,phone:f.phone.value,email:f.email.value,web:f.web.value})||tx('Contacto','Contact'),t);
   el('p',tx(`${B.credit({name:f.name.value.trim()||'…'})} · Cotas y superficies orientativas; verifica medidas in situ.`,`Prepared by ${f.name.value.trim()||'…'} with Rubik Sota · Dimensions and areas are indicative; verify on site.`),prev,'brand-credit');};
  for(const input of Object.values(f))input.addEventListener('input',preview);
  // «Usar en todos mis trabajos»: marcado si es la predeterminada o si aún no hay ninguna (la primera marca firma todo).
  const everywhereWrap=el('label',undefined,form,'brand-check');const everywhere=el('input',undefined,everywhereWrap);everywhere.type='checkbox';everywhere.id='brandEverywhere';
  everywhere.checked=editing?.id?editing.id===lib.defaultId:!lib.defaultId;
  el('span',tx('Usar en todos mis trabajos: firma sola cada proyecto y cada entrega, salvo los que elijan otra marca o «Sin marca».','Use on all my projects: it signs every project and deliverable on its own, except those that choose another brand or «No brand».'),everywhereWrap);
  const row=el('div',undefined,form,'brand-actions');const save=el('button',editing?.id?tx('Guardar cambios','Save changes'):tx('Guardar marca','Save brand'),row,'btn primary');save.type='submit';save.id='brandSave';
  button(tx('Nueva marca','New brand'),row,()=>edit(null)).id='brandNew';
  const status=el('p',undefined,form,'brand-status');status.setAttribute('role','status');
  form.onsubmit=e=>{e.preventDefault();for(const s of form.querySelectorAll('.brand-error'))s.textContent='';
   const input={id:editing?.id,...Object.fromEntries(Object.entries(f).map(([k,i])=>[k,i.value])),logo:pendingLogo===undefined?editing?.logo:pendingLogo,useEverywhere:everywhere.checked};
   try{const p=B.saveProfile(store,input);editing=p;pendingLogo=undefined;render();changed();
    const all=B.readProfiles(store).defaultId===p.id;
    dialog.querySelector('.brand-status').textContent=all?tx(`Marca «${p.name}» guardada. Firma todos tus trabajos y entregas.`,`Brand «${p.name}» saved. It signs all your projects and deliverables.`):tx(`Marca «${p.name}» guardada.`,`Brand «${p.name}» saved.`);}
   catch(e){const target=form.querySelector(`#brand-${e.field||'name'}-error`)||status;target.textContent=err(e.message);(f[e.field]||file).focus?.();}};
  showLogo();
 }
 function edit(p){editing=p?{...p}:null;pendingLogo=undefined;render();dialog.querySelector('#brand-name')?.focus();}
 function open(profile){returnTo=document.activeElement;editing=profile||null;pendingLogo=undefined;render();dialog.showModal();dialog.querySelector('#brandTitle').focus();}
 dialog.addEventListener('close',()=>{returnTo?.focus?.({preventScroll:true});});

 // «Archivo → Tu marca profesional…»
 const entry=document.createElement('button');entry.type='button';entry.className='btn';entry.id='brandManage';entry.dataset.es='Tu marca profesional…';entry.dataset.en='Your professional brand…';entry.dataset.zh='你的专业品牌…';entry.textContent=L3(entry.dataset.es,entry.dataset.en,entry.dataset.zh);
 (document.querySelector('#openSheet')||document.querySelector('#exportPng'))?.after(entry);
 entry.onclick=()=>{entry.closest('details')?.removeAttribute('open');open();};

 // «Firmar con»: a select bound to the active project, used by the presentation settings and the sheet.
 let signs=0;
 function profileSelect(onChange){
  const wrap=el('label',undefined,undefined,'brand-sign');el('span',tx('Firmar con','Sign with'),wrap);const sel=el('select',undefined,wrap);sel.className='brand-select';
  // Corte 8: la predeterminada se nombra como tal; elegirla deja el proyecto siguiendo a la predeterminada (si cambia, la sigue).
  const note=el('small',undefined,wrap,'brand-sign-note');note.id='brandSignNote'+(++signs);sel.setAttribute('aria-describedby',note.id);
  const fill=()=>{const d=B.delivery(store,app.entryId),lib=B.readProfiles(store);sel.replaceChildren();const none=el('option',tx('Sin marca','No brand'),sel);none.value='';
   for(const p of lib.profiles){const o=el('option',p.name,sel);o.value=p.id;}sel.value=d.profileId||'';
   note.textContent=d.source==='default'?tx('Marca predeterminada: se aplica sola a todos tus trabajos.','Default brand: applied to all your projects automatically.'):d.profileId&&d.profileId===lib.defaultId?tx('Es tu marca predeterminada.','This is your default brand.'):
    d.source==='project'?tx('Marca elegida para este proyecto.','Brand chosen for this project.'):d.noBrand&&lib.defaultId?tx('Este proyecto va sin marca a propósito.','This project has no brand on purpose.'):'';note.hidden=!note.textContent;};
  fill();sel.onchange=()=>{try{const def=B.readProfiles(store).defaultId;B.setDelivery(store,app.entryId,{profileId:sel.value&&sel.value===def?'default':sel.value||null});fill();onChange?.();}catch(e){say(err(e.message),5000);fill();}};
  // Each visit to the settings builds a new selector: the ones no longer on the page stop listening.
  for(const old of listeners)if(old.element&&!old.element.isConnected)listeners.delete(old);
  fill.element=wrap;listeners.add(fill);return {element:wrap,select:sel,refresh:fill};
 }
 // Presentation settings: brand, title and introduction for the client (per project).
 function configFields(parent){
  const box=el('fieldset',undefined,parent,'brand-config');el('legend',tx('Entrega al cliente','Client delivery'),box);
  const sign=profileSelect(()=>title.placeholder=app.project.name||'');box.append(sign.element);
  const manage=button(tx('Gestionar marcas…','Manage brands…'),box,()=>open());manage.id='brandConfigManage';
  const d=B.delivery(store,app.entryId);
  const tl=el('label',undefined,box,'brand-field');el('span',tx('Título para el cliente','Title for the client'),tl);const title=el('input',undefined,tl);title.id='brandDeliveryTitle';title.maxLength=B.LIMITS.title;title.value=d.title;title.placeholder=typeof nm==='function'?nm(app.project.name||''):app.project.name||'';
  const il=el('label',undefined,box,'brand-field');el('span',tx('Introducción (aparece en la vista general)','Introduction (shown on the overview)'),il);const intro=el('textarea',undefined,il);intro.id='brandDeliveryIntro';intro.maxLength=B.LIMITS.intro;intro.rows=2;intro.value=d.intro;
  // Save while typing: starting the presentation can close this dialog before a pending change event fires.
  const persist=()=>{try{B.setDelivery(store,app.entryId,{title:title.value,intro:intro.value});}catch(e){say(err(e.message),5000);}};
  title.oninput=title.onchange=persist;intro.oninput=intro.onchange=persist;
  el('small',tx('Sin marca, la presentación queda como hasta ahora. La marca se guarda en este navegador y no viaja en el proyecto exportado.','Without a brand, the presentation stays as before. The brand is stored in this browser and does not travel with the exported project.'),box,'brand-help');
  return box;
 }
 function snapshot(){return B.snapshot(store,app.entryId,typeof nm==='function'?nm(app.project?.name||''):app.project?.name||'');}
 // Presentation card: brand on every view, introduction on the overview and the contact as the next step on the last view.
 function decorate(card,snap,{index,count,kind}={}){
  card.querySelectorAll('.presentation-brand,.presentation-intro,.presentation-next').forEach(n=>n.remove());if(!snap)return;
  const p=snap.profile,top=el('div',undefined,undefined,'presentation-brand');if(p.logo){const i=el('img',undefined,top);i.src=p.logo;i.alt='';}
  const t=el('div',undefined,top);el('strong',p.name,t);el('small',snap.title,t);
  // Panel de Presentación 3D: la marca en la cabecera, tras el título; la introducción y el siguiente paso, en las notas de la
  // barra inferior (a la vista del cliente, nunca dentro de «Más»).
  const mark=card.querySelector('.presentation-mark'),notes=card.querySelector('.presentation-dock-notes');if(mark)mark.after(top);else card.prepend(top);
  if(kind==='overview'&&snap.intro){const intro=el('p',snap.intro,undefined,'presentation-intro'),body=notes||card.querySelector('.presentation-card-body');if(body)body.prepend(intro);else top.after(intro);}
  if(index===count-1){const next=el('p',undefined,undefined,'presentation-next');el('strong','Siguiente paso: ',next);next.append(`contacta con ${p.name}`+(B.contactLine(p)?` · ${B.contactLine(p)}`:''));if(notes)notes.append(next);else card.querySelector('.presentation-controls')?.before(next);}
 }
 // PNG view with a bottom strip: logo, business name, project title and the view label. Same size as the input.
 async function stamp(dataUrl,snap,label){
  if(!snap)return dataUrl;
  const img=new Image();img.src=dataUrl;await img.decode();const w=img.width,h=img.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(img,0,0);
  const band=Math.max(44,Math.round(h*.075)),pad=Math.round(band*.22),y=h-band;
  x.fillStyle='rgba(255,255,255,.9)';x.fillRect(0,y,w,band);x.fillStyle='#d5d9db';x.fillRect(0,y,w,1);
  let left=pad;if(snap.profile.logo){const logo=new Image();logo.src=snap.profile.logo;await logo.decode();const lh=band-pad*2,lw=Math.min(lh*3,logo.width*lh/logo.height);x.drawImage(logo,left,y+pad,lw,lh);left+=lw+pad;}
  const f1=Math.round(band*.34),f2=Math.round(band*.26);x.textBaseline='middle';x.fillStyle='#1f2326';x.font=`600 ${f1}px Inter, Arial, sans-serif`;
  const fit=(s,max,font)=>{x.font=font;if(x.measureText(s).width<=max)return s;while(s.length>1&&x.measureText(s+'…').width>max)s=s.slice(0,-1);return s+'…';};
  const right=label?fit(label,w*.35,`500 ${f2}px Inter, Arial, sans-serif`):'';x.font=`500 ${f2}px Inter, Arial, sans-serif`;const rw=right?x.measureText(right).width:0;
  const avail=w-left-pad*2-rw;x.fillText(fit(snap.profile.name,avail,`600 ${f1}px Inter, Arial, sans-serif`),left,y+band*.36);
  x.fillStyle='#5b6266';x.fillText(fit(snap.title,avail,`500 ${f2}px Inter, Arial, sans-serif`),left,y+band*.72);
  if(right){x.textAlign='right';x.fillText(right,w-pad,y+band/2);x.textAlign='left';}
  return c.toDataURL('image/png');
 }
 window.FloorPlanBrandUI={open,profileSelect,configFields,snapshot,decorate,stamp,onChange(fn){listeners.add(fn);},get store(){return store;},defaultProfile:()=>B.defaultProfile(store)};
 // La Home (construida antes de cargar este módulo) refresca su estado de marca.
 window.dispatchEvent(new Event('floorplan-brand-changed'));
})();
