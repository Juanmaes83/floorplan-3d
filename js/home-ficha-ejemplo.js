/* Corte 1 · A · Ficha del ejemplo profesional en «¿En qué trabajas?».
   Dos elecciones independientes: la PROFESIÓN (los seis perfiles de RUBIK) y el TIPO DE PROYECTO (piso, chalet, oficina,
   comercio en planta baja). Primer caso completo: Reformas → Piso, sobre la vivienda de ejemplo de RUBIK:
     · Ver el vídeo: el MP4 cinematográfico real (pelicula-ejemplo.mp4) con sus capítulos navegables;
     · Explorar la vivienda: el recorrido 3D del ejemplo (?demo=recorrido, el camino de «Probar el ejemplo»);
     · Ver la entrega: la página del cliente con ESE MISMO vídeo y sus capítulos (entrega-ejemplo.html).
   Las tres salidas dicen qué proyecto y qué revisión enseñan (pelicula-ejemplo.json, generado por
   scripts/qa/c1-ficha-ejemplo.cjs con el flujo del producto). Sin ejemplo verificado para otro tipo, la ficha lo dice
   y ofrece el del piso. No crea, publica ni guarda nada; el ejemplo original no cambia.
   API: window.RubikHomeFicha.mount(contenedor, profesión) · .projectType · .manifest() */
(function(){
 'use strict';
 const L=()=>{try{return typeof LANG==='string'?LANG:'es';}catch{return 'es';}},tx=(es,en,zh)=>L()==='en'?en:L()==='zh'?zh:es;
 const el=(tag,cls,parent,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;parent?.append(n);return n;};
 const button=(id,text,parent,fn,primary)=>{const b=el('button','btn'+(primary?' primary':''),parent,text);b.type='button';b.id=id;b.onclick=fn;return b;};
 const A='assets/welcome/en-accion/',KEY='rubik-home-project-type';
 const TYPES=[['piso',['Piso','Flat','公寓']],['chalet',['Chalet','Detached house','独栋住宅']],['oficina',['Oficina','Office','办公室']],['comercio',['Comercio en planta baja','Ground-floor shop','底层商铺']]];
 const label=t=>t[L()==='en'?1:L()==='zh'?2:0];
 let type=(()=>{try{const v=localStorage.getItem(KEY);return TYPES.some(t=>t[0]===v)?v:'piso';}catch{return 'piso';}})();
 let manifest=null,loading=null;
 const load=()=>loading||(loading=fetch(A+'pelicula-ejemplo.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(m=>manifest=m).catch(()=>null));
 const clock=ms=>{const s=Math.floor(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
 const pname=m=>(L()==='en'&&m.project.nameEn)||m.project.name;
 const idLine=m=>m?tx(`${pname(m)} · revisión ${m.project.versionCode}`,`${pname(m)} · revision ${m.project.versionCode}`,`${pname(m)} · 版本 ${m.project.versionCode}`):'';

 // ── Reproductor con capítulos (diálogo). El vídeo es el archivo publicado; saltar mueve el tiempo del mismo vídeo. ──
 let dlg=null,origin=null;
 function player(){
  if(!dlg){dlg=el('dialog','home-ficha-player',document.body);dlg.id='homeFichaPlayer';dlg.setAttribute('aria-labelledby','homeFichaPlayerTitle');
   dlg.addEventListener('close',()=>{dlg.querySelector('video')?.pause();const o=origin;origin=null;if(o?.isConnected)o.focus({preventScroll:true});});}
  const m=manifest;dlg.replaceChildren();
  const head=el('div','home-ficha-head',dlg);const h=el('h2',null,head,tx('Vivienda de ejemplo · película del recorrido','Example home · tour film','示例住宅 · 漫游影片'));h.id='homeFichaPlayerTitle';
  button('homeFichaPlayerClose',tx('Cerrar','Close','关闭'),head,()=>dlg.close());
  const v=el('video','home-ficha-video',dlg);v.id='homeFichaVideo';v.src=A+m.video.file;v.controls=true;v.playsInline=true;v.preload='metadata';
  v.setAttribute('aria-label',tx('Película del recorrido de la vivienda de ejemplo','Tour film of the example home','示例住宅漫游影片'));
  const list=(m.chapters||[]).map(c=>({...c,label:(L()==='en'&&c.labelEn)||c.label})),nav=el('nav','home-ficha-chapters',dlg);nav.id='homeFichaChapters';nav.setAttribute('aria-label',tx('Capítulos','Chapters','章节'));const ol=el('ol',null,nav);
  const bs=list.map((c,i)=>{const b=el('button','home-ficha-chapter',el('li',null,ol));b.type='button';b.id='homeFichaChapter-'+i;b.dataset.atMs=c.atMs;
   el('span','home-ficha-chapter-time',b,clock(c.atMs));el('span','home-ficha-chapter-label',b,c.label);b.setAttribute('aria-label',c.label+' · '+clock(c.atMs));
   b.onclick=()=>{v.currentTime=c.atMs/1000;mark();};
   b.onkeydown=e=>{const k=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!k)return;e.preventDefault();bs[Math.max(0,Math.min(bs.length-1,i+k))].focus();};return b;});
  function mark(){const t=v.currentTime*1000;let a=0;list.forEach((c,i)=>{if(t+1>=c.atMs)a=i;});bs.forEach((b,i)=>b.setAttribute('aria-current',String(i===a)));}
  v.addEventListener('timeupdate',mark);v.addEventListener('seeked',mark);mark();
  el('p','home-ficha-note',dlg,tx(`Grabado con «Grabar vídeo · Cinematográfico» en la presentación de ${idLine(m)}: MP4 ${m.video.width} × ${m.video.height}, ${m.video.fps} fps, ${(m.video.durationMs/1000).toFixed(1).replace('.',',')} s. Los capítulos saltan dentro de este mismo vídeo; los rótulos de la imagen orientan si se ve fuera de RUBIK.`,
   `Recorded with “Record video · Cinematic” in the presentation of ${idLine(m)}: MP4 ${m.video.width} × ${m.video.height}, ${m.video.fps} fps, ${(m.video.durationMs/1000).toFixed(1)} s. Chapters jump within this same video; the captions in the image help when it is watched outside RUBIK.`,
   `在 ${idLine(m)} 的展示中用“录制视频 · 电影式”录制：MP4 ${m.video.width} × ${m.video.height}，${m.video.fps} fps。`));
  dlg.showModal();(bs[0]||dlg.querySelector('#homeFichaPlayerClose')).focus({preventScroll:true});
 }
 function delivery(){location.assign(A+(manifest?.delivery?.file||'entrega-ejemplo.html'));}

 // ── La ficha dentro del propósito de la profesión ──
 function mount(parent,audience){
  const box=el('section','home-ficha',parent);box.id='homeFicha';box.setAttribute('aria-labelledby','homeFichaTitle');box.dataset.audience=audience||'';
  const types=el('div','home-ficha-types',box);types.setAttribute('role','radiogroup');types.id='homeFichaTypes';
  const tl=el('div','home-ficha-types-title',types,tx('Tipo de proyecto','Project type','项目类型'));tl.id='homeFichaTypesTitle';types.setAttribute('aria-labelledby',tl.id);
  for(const t of TYPES){const b=el('button','home-ficha-type',types,label(t[1]));b.type='button';b.id='homeFichaType-'+t[0];b.setAttribute('role','radio');b.setAttribute('aria-checked',String(type===t[0]));
   b.onclick=()=>{type=t[0];try{localStorage.setItem(KEY,type);}catch{}const p=box.parentElement;box.remove();mount(p,audience);document.getElementById('homeFichaType-'+t[0])?.focus({preventScroll:true});};}
  const card=el('article','home-ficha-card',box);const h=el('h3',null,card,tx('Ejemplo: reforma de un piso','Example: renovating a flat','示例：公寓翻新'));h.id='homeFichaTitle';
  const ident=el('div','home-ficha-id',card,tx('Cargando el ejemplo…','Loading the example…','正在加载示例…'));ident.id='homeFichaId';
  if(type!=='piso')el('div','home-ficha-missing',card,tx(`Aún no hay un ejemplo verificado de ${label(TYPES.find(t=>t[0]===type)[1]).toLowerCase()}. Te enseñamos el del piso: el flujo es el mismo con tu plano.`,`There is no verified ${label(TYPES.find(t=>t[0]===type)[1]).toLowerCase()} example yet. Here is the flat: the workflow is the same with your plan.`,'该类型尚无经过验证的示例，以下展示公寓示例。')).id='homeFichaMissing';
  el('div','home-ficha-story',card,tx('Abre un plano, reconoce el espacio en la visita y revisa una entrega con su medición.','Open a plan, recognise the space in the visit and review a delivery with its measurements.','打开平面图，在参观中认识空间，并查看带测量的交付。'));
  const acts=el('ul','home-ficha-actions',card);
  const item=(id,title,what,fn,primary)=>{const li=el('li',null,acts);const b=button(id,title,li,fn,primary);const d=el('small','home-ficha-what',li,what);d.id=id+'What';b.setAttribute('aria-describedby',d.id);b.disabled=true;return b;};
  const video=item('homeFichaVideo',tx('Ver el vídeo','Watch the video','观看视频'),tx('Película del recorrido con capítulos por estancia.','Tour film with chapters per room.','按房间分章节的漫游影片。'),function(){origin=this;player();},true);
  const visit=item('homeFichaVisit',tx('Explorar la vivienda','Explore the home','探索住宅'),tx('Abre la vivienda de ejemplo en 3D, a la altura de los ojos.','Opens the example home in 3D, at eye level.','以视线高度在三维中打开示例住宅。'),()=>window.RubikHomeEnAccion?window.RubikHomeEnAccion.open('recorrido'):location.assign(location.pathname+'?demo=recorrido'));
  const deliver=item('homeFichaDelivery',tx('Ver la entrega','See the delivery','查看交付'),tx('La página para el cliente con el mismo vídeo, sus capítulos, las superficies y el formulario de observaciones.','The client page with the same video, its chapters, the areas and the observations form.','面向客户的页面：同一视频、章节、面积与意见表。'),delivery);
  const more=el('div','home-ficha-more',card);
  const ex=el('button','guide-link',more,tx('Probar el ejemplo en el editor','Try the example in the editor','在编辑器中试用示例'));ex.type='button';ex.id='homeFichaExample';ex.onclick=()=>document.getElementById('welcomeExample')?.click();
  el('span',null,more,' · ');
  const up=el('button','guide-link',more,tx('Abrir mi plano','Open my plan','打开我的平面图'));up.type='button';up.id='homeFichaUpload';up.onclick=()=>document.getElementById('welcomeUpload')?.click();
  el('small','home-ficha-copy',card,tx('El ejemplo no se modifica: para guardar cambios como tuyos, usa «Crear copia» en la cabecera del editor.','The example is never modified: to keep changes as yours, use “Create copy” in the editor header.','示例不会被修改：如需保存为自己的版本，请在编辑器顶部使用“创建副本”。'));
  load().then(m=>{if(!box.isConnected)return;if(!m){ident.textContent=tx('No se pudo cargar el ejemplo. Vuelve a intentarlo.','The example could not be loaded. Try again.','无法加载示例。');return;}
   ident.textContent=tx(`Proyecto: ${idLine(m)} · vídeo, visita y entrega de esta misma revisión`,`Project: ${idLine(m)} · video, visit and delivery of this same revision`,`项目：${idLine(m)} · 视频、参观与交付属于同一版本`);
   box.dataset.versionCode=m.project.versionCode;for(const b of [video,visit,deliver])b.disabled=false;});
  return box;}
 (()=>{const st=document.createElement('style');st.textContent=`
 .home-ficha{margin-top:14px;display:grid;gap:10px}
 .home-ficha-types{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.home-ficha-types-title{margin:0;font-weight:700;width:100%}
 .home-ficha-type{min-height:44px;padding:6px 14px;border:1px solid var(--line,#c9c4c6);border-radius:999px;background:#fff;font:600 14px/1.2 inherit;cursor:pointer}
 .home-ficha-type[aria-checked=true]{border-color:#783B4B;box-shadow:inset 0 0 0 1px #783B4B;color:#783B4B;background:#fbf6f8}
 .home-ficha-card{border:1px solid var(--line,#e2dde0);border-radius:14px;padding:14px;background:#fff;display:grid;gap:8px}
 .home-ficha-card h3{margin:0}.home-ficha-id{margin:0;font-size:13px;color:#5a5356}.home-ficha-story{margin:0}
 .home-ficha-missing{margin:0;padding:8px 10px;border-left:4px solid #b07a1c;background:#fff4d6;color:#4a3a12;font-size:13px}
 .home-ficha-actions{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
 .home-ficha-actions li{display:grid;gap:4px}.home-ficha-actions .btn{min-height:44px;width:100%}.home-ficha-what{color:#5a5356;font-size:12px;line-height:1.35}
 .home-ficha-more{margin:0;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.home-ficha-copy{color:#5a5356}
 .home-ficha-player{width:min(980px,96vw);max-height:94vh;border:0;border-radius:14px;padding:14px;overflow:auto}
 .home-ficha-head{display:flex;justify-content:space-between;align-items:center;gap:10px}.home-ficha-head h2{margin:0;font-size:18px}.home-ficha-head .btn{min-height:44px}
 .home-ficha-video{display:block;width:100%;aspect-ratio:16/9;background:#111;border-radius:10px;margin-top:10px}
 .home-ficha-chapters ol{list-style:none;margin:10px 0 0;padding:0;display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x proximity}.home-ficha-chapters li{flex:none;scroll-snap-align:start}
 .home-ficha-chapter{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:6px 12px;border:1px solid var(--line,#c9c4c6);border-radius:999px;background:#fff;font:600 13px/1.2 inherit;cursor:pointer;white-space:nowrap}
 .home-ficha-chapter-time{font-variant-numeric:tabular-nums;font-size:12px;padding:2px 6px;border-radius:999px;background:#f1eef0;color:#5a5356}
 .home-ficha-chapter[aria-current=true]{border-color:#783B4B;box-shadow:inset 0 0 0 1px #783B4B;color:#783B4B}
 :is(.home-ficha-chapter,.home-ficha-type):focus-visible{outline:2px solid var(--focus,#1F5A66);outline-offset:2px}
 .home-ficha-note{font-size:12px;color:#5a5356;margin:8px 0 0}`;document.head.append(st);})();
 window.RubikHomeFicha=Object.freeze({mount,get projectType(){return type;},manifest:()=>load()});
 // Si Home ya pintó el propósito de una profesión recordada antes de cargar este módulo, la ficha se monta ahí ahora.
 const late=()=>{const p=document.getElementById('welcomeAudiencePurpose'),text=p?.querySelector('.welcome-audience-purpose-text');
  if(p&&!p.hidden&&text&&p.dataset.audience&&!document.getElementById('homeFicha'))mount(text,p.dataset.audience);};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',late,{once:true});else late();
})();
