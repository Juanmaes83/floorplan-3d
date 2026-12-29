/* UX-312 · PERLA · Entregar: fichas compactas y catálogo completo de documentos y entregables.
   - Fichas compactas (índice y catálogo): de entrada, título, estado y acción; la descripción aparece al pasar el cursor
     y «Ver detalles» la abre y cierra con teclado o toque, superpuesta (la cuadrícula no se mueve).
   - «Ver todos los documentos y entregables»: catálogo desplegable con cada salida comprobada, su formato REAL, su
     estado, sus requisitos y su acción. Cada acción usa el MISMO generador que su tarjeta o su entrada E3 (botón de ruta
     de la tarjeta si está en pantalla; si no, la API global del generador). Nada se genera, publica ni gasta al abrir.
   - Vuelta al origen: los diálogos devuelven el foco a quien los abrió (la ficha del catálogo); el catálogo conserva su
     estado abierto y la ficha con el foco aunque Entregar se repinte.
   Script clásico; se carga al final (después de professional-workspace-ui y e3-entregas-ui). */
(function(){
 'use strict';
 const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
 const L=()=>typeof LANG==='string'?LANG:'es',tx=(es,en,zh)=>L()==='en'?en:L()==='zh'?zh:es,T=a=>Array.isArray(a)?tx(...a):a;
 const el=(tag,cls,parent,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;parent?.append(n);return n;};
 const ws=()=>$('#professionalWorkspace');
 const deliverOpen=()=>{const w=ws();return !!w&&!w.hidden&&w.dataset.area==='deliver';};
 let uid=0;const idFor=n=>n.id||(n.id='perla-e-'+(++uid));

 // ── Ficha compacta: «Ver detalles» con capa superpuesta ──
 function compact(card,{details=[],meta=[]}={}){
  // Ficha PERLA V3 de Codex (portada + «Ver detalles» que abre el panel lateral): el detalle vive en ese panel, no en una capa.
  if(card.querySelector('.perla-card-selector')){uncompact(card);card.dataset.perlaPanel='1';return;}
  if(card.dataset.perlaCompact==='1'){const d=card.querySelector(':scope>.perla-detail');if(d)fillMeta(d,meta);return;}
  card.dataset.perlaCompact='1';card.classList.add('perla-compact');
  const layer=el('div','perla-detail',null);layer.id='perla-det-'+(++uid);layer.hidden=true;layer.setAttribute('role','region');
  for(const p of details)if(p&&p.isConnected)layer.append(p);
  el('dl','perla-detail-meta',layer);fillMeta(layer,meta);
  const toggle=el('button','btn perla-more-btn');toggle.type='button';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',layer.id);
  const label=()=>{toggle.textContent=toggle.getAttribute('aria-expanded')==='true'?tx('Ocultar detalles','Hide details','收起详情'):tx('Ver detalles','View details','查看详情');layer.setAttribute('aria-label',tx('Detalles','Details','详情')+': '+(card.querySelector('h3')?.textContent||''));};
  toggle._label=label;label();
  toggle.onclick=()=>setOpen(card,toggle.getAttribute('aria-expanded')!=='true');
  // El botón va junto al estado: se ve sin abrir nada y no desplaza las acciones.
  const state=card.querySelector(':scope>.professional-state, :scope .professional-state');(state||card.querySelector('h3,h4,h5'))?.after(toggle);
  card.append(layer);
  if(!layer.querySelector('p,dd'))toggle.hidden=true;
 }
 function uncompact(card){if(card.dataset.perlaCompact!=='1')return;const layer=card.querySelector('.perla-detail'),body=card.querySelector(':scope>.body')||card;
  const anchor=body.querySelector(':scope>button[data-route], :scope>.perla-card-selector');for(const p of [...(layer?.children||[])])if(!p.matches('.perla-detail-meta'))anchor?anchor.before(p):body.append(p);
  layer?.remove();card.querySelector('.perla-more-btn')?.remove();card.classList.remove('perla-compact','perla-open');delete card.dataset.perlaCompact;}
 function fillMeta(layer,meta){const dl=layer.querySelector('.perla-detail-meta');if(!dl)return;dl.replaceChildren();
  for(const[k,v]of meta)if(v){el('dt',undefined,dl,k);el('dd',undefined,dl,v);}
  const t=layer.closest('.professional-card,.perla-cat-item')?.querySelector('.perla-more-btn');if(t)t.hidden=!layer.querySelector('p,dd');}
 function setOpen(card,open,{focus=false}={}){
  const t=card.querySelector('.perla-more-btn'),layer=card.querySelector(':scope>.perla-detail');if(!t||!layer)return;
  if(open)for(const c of $$('.perla-compact.perla-open'))if(c!==card)setOpen(c,false);
  t.setAttribute('aria-expanded',String(open));layer.hidden=!open;card.classList.toggle('perla-open',open);t._label?.();
  if(focus)t.focus({preventScroll:true});
 }
 document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const c=document.activeElement?.closest?.('.perla-open');if(c){e.preventDefault();e.stopPropagation();setOpen(c,false,{focus:true});}},true);
 document.addEventListener('click',e=>{for(const c of $$('.perla-compact.perla-open'))if(!c.contains(e.target))setOpen(c,false);},true);

 // ── Formato y requisitos por tarjeta del índice (lo que el detalle debe conservar) ──
 const CARD_META={
  'surface-sheet':[['PDF (Imprimir / Guardar PDF)','PDF (Print / Save PDF)','PDF（打印/另存为 PDF）'],['Un proyecto con estancias.','A project with rooms.','有房间的项目。']],
  sheet:[['SVG («Descargar SVG»)','SVG («Download SVG»)','SVG（“下载 SVG”）'],['Estancias; a escala, con el plano calibrado.','Rooms; to scale, with a calibrated plan.','房间；按比例需校准平面。']],
  dossier:[['PDF (Imprimir / Guardar PDF)','PDF (Print / Save PDF)','PDF（打印/另存为 PDF）'],['Un proyecto con estancias; las vistas y la firma lo completan.','A project with rooms; views and signature complete it.','有房间的项目；视图与签名使其完整。']],
  'economic-dossier':[['PDF (impresión) · CSV · JSON del informe · BC3','PDF (print) · CSV · report JSON · BC3','PDF（打印）· CSV · 报告 JSON · BC3'],['Presupuesto preparado en Presupuestar.','A budget prepared in Budget.','在预算中准备好的预算。']],
  'e3-entregas':[['Según el entregable elegido','Depends on the chosen deliverable','取决于所选交付物'],['Elegir, previsualizar y preparar.','Choose, preview and prepare.','选择、预览并准备。']],
  presentation:[['3D interactiva','Interactive 3D','交互式三维'],['Un proyecto con estancias.','A project with rooms.','有房间的项目。']],
  images:[['PNG','PNG','PNG'],['Plano 2D al pulsar; vistas 3D al prepararlas; Render IA con servicio y créditos.','2D plan on demand; 3D views once prepared; AI render with service and credits.','二维平面即时生成；三维视图需准备；AI 渲染需服务和额度。']],
  'construction-delivery':[['3D animado','Animated 3D','三维动画'],['Un plan de obra.','A construction plan.','施工计划。']],
  moodboard:[['PNG','PNG','PNG'],['Materiales y colores asignados.','Assigned materials and colours.','已指定的材料与颜色。']],
  'client-file':[['HTML de solo lectura · enlace (URL) con confirmación','Read-only HTML · link (URL) with confirmation','只读 HTML · 需确认的链接（URL）'],['El enlace exige confirmar la publicación.','The link requires confirming publication.','链接需确认发布。']],
  'blender-scene':[['ZIP · GLB (sin marca)','ZIP · GLB (no branding)','ZIP · GLB（无品牌）'],['Un proyecto con estancias en 3D.','A project with rooms in 3D.','有房间的三维项目。']],
  'bpdp-blueprint':[['Lámina PNG A3 200 ppp · vídeo MP4 1920 × 1080','PNG A3 sheet 200 ppi · MP4 video 1920 × 1080','PNG A3 图纸 200 ppi · MP4 视频 1920 × 1080'],['La vista 3D del proyecto activo; el vídeo, codificación H.264.','The active project in 3D; the video, H.264 encoding.','活动项目的三维视图；视频需 H.264 编码。']],
  'bpdp-despiece':[['Lámina PNG A3 200 ppp · vídeo MP4 1920 × 1080','PNG A3 sheet 200 ppi · MP4 video 1920 × 1080','PNG A3 图纸 200 ppi · MP4 视频 1920 × 1080'],['La vista 3D del proyecto activo; el vídeo, codificación H.264.','The active project in 3D; the video, H.264 encoding.','活动项目的三维视图；视频需 H.264 编码。']]};
 const metaFor=mod=>{const m=CARD_META[mod];return m?[[tx('Formato','Format','格式'),T(m[0])],[tx('Requisitos','Requirements','要求'),T(m[1])]]:[];};
 function compactIndex(){
  for(const card of $$('#professionalWorkspace .professional-index .professional-card, #professionalWorkspace [data-group="experience"] .bpdp-card')){
   // Las fichas de la maqueta (con código conocido) no usan la capa antigua: su detalle vive en el panel. Si la ficha llegó
   // tarde y ya se había compactado, se deshace (así el estado «Última entrega…» vuelve a su sitio).
   if(card.dataset.entregaCode&&REF[card.dataset.entregaCode]){uncompact(card);continue;}
   const mod=card.dataset.module||'';
   const details=$$(':scope>p.professional-detail, :scope>.bpdp-card-body>p:not(.professional-state)',card);
   compact(card,{details,meta:metaFor(mod)});
  }
 }

 // ── Catálogo: cada salida con su generador real ──
 const views=()=>{try{return window.FloorPlanProjectViews?.current?.()||[];}catch{return [];}};
 // Plano 2D: el mismo generador que P2 (#exportPng en vista 2D); se vuelve a la vista que había, sin salir de Entregar.
 async function plan2d(){const was3d=document.body.classList.contains('m3d');if(was3d&&window.setView){await window.setView('2d');
  // exportPNG decide por la vista efectiva: se espera a que el editor esté de verdad en 2D (si no, haría una captura 3D).
  for(let i=0;i<60&&document.body.classList.contains('m3d');i++)await new Promise(r=>setTimeout(r,50));if(document.body.classList.contains('m3d'))throw Error(tx('No se pudo pasar a la vista 2D.','Could not switch to the 2D view.','无法切换到二维视图。'));}
  // La vista anterior vuelve cuando el generador anuncia que terminó («floorplan-export-ready»), no antes.
  if(was3d){let done=false;const back=()=>{if(done)return;done=true;window.setView?.('3d');};addEventListener('floorplan-export-ready',back,{once:true});setTimeout(back,90000);}
  $('#exportPng').click();}
 const route=r=>$(`#professionalWorkspace [data-route="${r}"]`);
 const call=(obj,fn,...a)=>{const o=window[obj];if(!o||typeof o[fn]!=='function')throw Error('sin generador');return o[fn](...a);};
 const stateOf=r=>$(`#professionalWorkspace [data-route="${r}"]`)?.closest('.professional-card')?.querySelector('.professional-state')?.textContent.trim()||'';
 const bp=(m,accion)=>origin=>window.BpdpEntregar?.abrir(m,{origen:origin,accion}).catch(e=>window.toast?.(e.message,6000));
 const bpState=m=>{const s=$('#bpdpState-'+m)?.textContent||'';return /Requiere la vista 3D|Requires the 3D/.test(s)?tx('Necesita la vista 3D','Needs the 3D view','需要三维视图'):tx('Candidata · revisión pendiente','Candidate · review pending','候选 · 待审核');};
 const bpNeeds3d=m=>{const s=$('#bpdpState-'+m)?.textContent||'';return /Requiere la vista 3D|Requires the 3D/.test(s);};
 // [id, grupo, tipo ('salida'|'acceso'), nombre, qué es, formato, requisitos, acción, estado, opciones]
 const S='salida',A='acceso';
 const CAT=()=>[
  ['site-visit','docs',S,['Informe de visita de obra','Site visit report','现场勘查报告'],['Revisa el inventario, incluye fotos autorizadas y descarga el informe o la solicitud de oferta.','Review the inventory, select photos and download the report or request for quote.','按房间查看散热器尺寸和照片。'],'PDF',['Una ficha de visita local','A local visit record','本地勘查记录'],{label:['Revisar informe','Review report','查看报告'],run:()=>window.RubikSiteVisit.open('report')},()=>tx('Revisión local','Local review','本地查看'),[]],
  ['superficies','docs',S,['Ficha de superficies','Area schedule','面积明细表'],['Superficies útiles por estancia, con la nota de miradores.','Usable area per room, with the bay-window note.','各房间使用面积，含凸窗说明。'],'PDF',CARD_META['surface-sheet'][1],{label:['Ver ficha','View schedule','查看明细'],run:()=>route('surface-sheet')?route('surface-sheet').click():call('FloorPlanSurfaceSheet','open')},()=>stateOf('surface-sheet'),[['Imprimir / Guardar PDF','Print / Save PDF','打印/另存为 PDF']]],
  ['lamina','docs',S,['Lámina profesional','Professional sheet','专业图纸'],['Plano a escala o ajustado a la hoja, con cajetín y tu firma.','Plan to scale or fitted to the sheet, with title block and your signature.','按比例或适配图幅的平面图，带图签与签名。'],'SVG',CARD_META.sheet[1],{label:['Abrir lámina','Open sheet','打开图纸'],run:()=>route('sheet')?route('sheet').click():call('FloorPlanSheet','open')},()=>stateOf('sheet'),[['Descargar SVG','Download SVG','下载 SVG']]],
  ['dossier','docs',S,['Dossier del proyecto','Project dossier','项目档案'],['Vistas, lámina, superficies, orientación y firma en un documento.','Views, sheet, areas, orientation and signature in one document.','视图、图纸、面积、朝向与签名合成一份文件。'],tx('PDF (impresión)','PDF (print)','PDF（打印）'),CARD_META.dossier[1],{label:['Preparar dossier','Prepare dossier','准备档案'],run:()=>route('dossier')?route('dossier').click():call('FloorPlanDossier','open')},()=>stateOf('dossier'),[['Imprimir / Guardar PDF','Print / Save PDF','打印/另存为 PDF']]],
  ['economico','docs',S,['Dossier económico','Economic dossier','经济档案'],['Presupuesto en versión profesional o para el cliente.','Budget in a professional or client version.','专业版或客户版预算。'],'PDF · CSV · JSON · BC3',CARD_META['economic-dossier'][1],{label:['Preparar dossier económico','Prepare economic dossier','准备经济档案'],run:()=>route('economic-dossier')?.click(),enabled:()=>!!route('economic-dossier')&&!route('economic-dossier').disabled},()=>stateOf('economic-dossier'),[['PDF mediante impresión','PDF by printing','通过打印生成 PDF'],['CSV','CSV','CSV'],['JSON del informe','Report JSON','报告 JSON'],['BC3','BC3','BC3']]],
  ['orientacion','docs',S,['Informe de orientación y emplazamiento','Orientation and site report','朝向与场地报告'],['El mismo informe que abre Analizar: norte, sol por estancias y emplazamiento.','The same report opened from Analyze: north, sun per room and site.','与“分析”中相同的报告：北向、各房间日照与场地。'],tx('PDF (impresión)','PDF (print)','PDF（打印）'),['La orientación real exige declarar el norte; sin norte, el informe lo indica.','Real orientation requires declaring north; without it, the report says so.','真实朝向需声明北向；未声明时报告会注明。'],{label:['Ver informe','View report','查看报告'],run:()=>call('FloorPlanSitePreview','openReport'),enabled:()=>!!window.FloorPlanSitePreview?.openReport},()=>tx('Disponible','Available','可用'),[['Imprimir / Guardar PDF','Print / Save PDF','打印/另存为 PDF']]],
  ['bp-lamina','docs',S,['Lámina Blueprint 3D','Blueprint 3D sheet','Blueprint 3D 图纸'],['Planta con cotas, alzados, sección y axonometría en A3.','Plan with dimensions, elevations, section and axonometric on A3.','A3 上的带尺寸平面、立面、剖面与轴测。'],tx('PNG A3 · 200 ppp','PNG A3 · 200 ppi','PNG A3 · 200 ppi'),['La vista 3D del proyecto activo. La escala 1:100 en papel se anunciará tras medir la impresión.','The active project in 3D. The 1:100 paper scale will be stated after measuring the print.','活动项目的三维视图。纸面 1:100 比例待实测打印后公布。'],{label:['Previsualizar lámina','Preview sheet','预览图纸'],run:bp('blueprint','lamina'),enabled:()=>!!window.BpdpEntregar},()=>bpState('blueprint'),[['Descargar PNG','Download PNG','下载 PNG']]],
  ['dp-lamina','docs',S,['Lámina Despiece 3D','3D exploded view sheet','3D 分解图纸'],['Despiece por sistemas y fases de montaje en A3.','Exploded view by system and assembly phases on A3.','A3 上按系统和装配阶段的分解图。'],tx('PNG A3 · 200 ppp','PNG A3 · 200 ppi','PNG A3 · 200 ppi'),['La vista 3D del proyecto activo.','The active project in 3D.','活动项目的三维视图。'],{label:['Previsualizar lámina','Preview sheet','预览图纸'],run:bp('despiece','lamina'),enabled:()=>!!window.BpdpEntregar},()=>bpState('despiece'),[['Descargar PNG','Download PNG','下载 PNG']]],
  ['plano-png','img',S,['Plano 2D','2D plan','二维平面'],['La planta activa tal como se ve, con cotas y nombres.','The active floor as shown, with dimensions and names.','当前楼层原样，含尺寸与名称。'],'PNG',['Un proyecto con estancias.','A project with rooms.','有房间的项目。'],{label:['Descargar PNG','Download PNG','下载 PNG'],run:plan2d,enabled:()=>!!$('#exportPng')},()=>tx('Se prepara al pulsar','Prepared on click','点击即生成'),[]],
  ['vistas','img',S,['Vistas reales del proyecto','Real project views','项目真实视图'],['Imágenes del 3D real, una por parada de la presentación, con tu firma.','Images of the real 3D, one per presentation stop, with your signature.','真实三维图像，每个演示停靠点一张，带签名。'],'PNG',['Se preparan desde el 3D del proyecto.','Prepared from the project 3D.','由项目三维生成。'],{label:['Preparar vistas','Prepare views','准备视图'],run:()=>route('prepare-views')?route('prepare-views').click():call('FloorPlanProjectViews','prepare'),enabled:()=>!route('prepare-views')?.disabled},()=>$('#professionalWorkspace .project-view-status')?.textContent.trim()||stateOf('images'),[]],
  ['render-ia','img',S,['Render IA','AI render','AI 渲染'],['Imágenes fotorrealistas a partir de tus vistas. Abrir no genera ni consume créditos.','Photorealistic images from your views. Opening neither generates nor uses credits.','由视图生成的逼真图像。打开不会生成或消耗额度。'],'PNG',['Una vista preparada del proyecto; servicio y créditos, que se confirman antes de generar.','A prepared project view; service and credits, confirmed before generating.','需已准备的项目视图；服务与额度在生成前确认。'],{label:['Abrir Render IA','Open AI render','打开 AI 渲染'],run:()=>call('FloorPlanAIRender','open',views()[0]),enabled:()=>!!window.FloorPlanAIRender&&views().length>0},()=>tx('Con condiciones','With conditions','有条件'),[]],
  ['moodboard','img',S,['Material board','Material board','材料板'],['Suelos, paredes y colores del proyecto en una lámina.','Project floors, walls and colours on one board.','项目的地面、墙面与颜色汇于一板。'],'PNG',CARD_META.moodboard[1],{label:['Ver material board','View material board','查看材料板'],run:()=>route('moodboard')?.click(),enabled:()=>!!route('moodboard')},()=>stateOf('moodboard'),[]],
  ['presentacion','anim',S,['Presentación 3D guiada','Guided 3D presentation','引导式 3D 展示'],['Recorrido guiado, dibujo vivo y sección.','Guided tour, living drawing and section.','导览、活绘与剖面。'],tx('3D interactiva','Interactive 3D','交互式三维'),['Un proyecto con estancias.','A project with rooms.','有房间的项目。'],{label:['Preparar presentación','Prepare presentation','准备演示'],run:()=>route('presentation')?route('presentation').click():call('FloorPlanPresentation','open')},()=>stateOf('presentation'),[]],
  ['video','anim',S,['Vídeo del recorrido','Tour video','漫游视频'],['Se graba desde la presentación con «Grabar vídeo».','Recorded from the presentation with «Record video».','在演示中通过“录制视频”录制。'],'WebM · MP4',['Inicia la presentación; el MP4 depende del navegador.','Start the presentation; MP4 depends on the browser.','先开始演示；MP4 取决于浏览器。'],{label:['Grabar vídeo','Record video','录制视频'],run:()=>window.FloorPlanPresentation&&!window.FloorPlanPresentation.active?call('FloorPlanPresentation','open'):call('FloorPlanTourVideo','open'),enabled:()=>!!window.FloorPlanTourVideo&&!!window.FloorPlanPresentation&&!!window.FloorPlanTourRecorder?.pickType?.()},()=>tx('Desde la presentación','From the presentation','来自演示'),[]],
  ['bp-visor','anim',S,['Blueprint 3D','Blueprint 3D','Blueprint 3D'],['Visor técnico: planta ortográfica con cotas, alzados, secciones y presentación.','Technical viewer: orthographic plan with dimensions, elevations, sections and presentation.','技术查看器：带尺寸正交平面、立面、剖面与演示。'],tx('3D interactiva','Interactive 3D','交互式三维'),['La vista 3D del proyecto activo.','The active project in 3D.','活动项目的三维视图。'],{label:['Abrir Blueprint','Open Blueprint','打开 Blueprint'],run:bp('blueprint',null),enabled:()=>!!window.BpdpEntregar},()=>bpState('blueprint'),[]],
  ['dp-visor','anim',S,['Despiece 3D','Exploded view 3D','3D 分解'],['Separa y vuelve a montar los componentes por sistemas.','Separates and reassembles components by system.','按系统拆分并重新组装构件。'],tx('3D interactiva','Interactive 3D','交互式三维'),['La vista 3D del proyecto activo.','The active project in 3D.','活动项目的三维视图。'],{label:['Abrir Despiece','Open exploded view','打开分解'],run:bp('despiece',null),enabled:()=>!!window.BpdpEntregar},()=>bpState('despiece'),[]],
  ['bp-video','anim',S,['Vídeo Blueprint 3D','Blueprint 3D video','Blueprint 3D 视频'],['Presentación técnica en vídeo con tu firma.','Technical presentation as a video with your signature.','带签名的技术演示视频。'],'MP4 1920 × 1080',['Vista 3D y codificación H.264 en este navegador.','3D view and H.264 encoding in this browser.','三维视图且本浏览器支持 H.264 编码。'],{label:['Preparar vídeo','Prepare video','准备视频'],run:bp('blueprint','video'),enabled:()=>!!window.BpdpEntregar},()=>bpState('blueprint'),[['Descargar MP4','Download MP4','下载 MP4']]],
  ['dp-video','anim',S,['Vídeo Despiece 3D','3D exploded view video','3D 分解视频'],['Montaje por fases en vídeo con tu firma.','Assembly by phases as a video with your signature.','带签名的分阶段装配视频。'],'MP4 1920 × 1080',['Vista 3D y codificación H.264 en este navegador.','3D view and H.264 encoding in this browser.','三维视图且本浏览器支持 H.264 编码。'],{label:['Preparar vídeo','Prepare video','准备视频'],run:bp('despiece','video'),enabled:()=>!!window.BpdpEntregar},()=>bpState('despiece'),[['Descargar MP4','Download MP4','下载 MP4']]],
  ['evolucion','anim',S,['Evolución de obra','Construction evolution','施工演变'],['La obra avanza por fases sobre el 3D del proyecto.','The works progress by phase on the project 3D.','在项目三维上分阶段推进施工。'],tx('3D animado','Animated 3D','三维动画'),CARD_META['construction-delivery'][1],{label:['Crear plan de obra','Create construction plan','创建施工计划'],run:()=>route('construction-plan-from-deliver')?.click(),enabled:()=>!!route('construction-plan-from-deliver')},()=>stateOf('construction-plan-from-deliver'),[]],
  ['archivo-cliente','cli',S,['Archivo para tu cliente','File for your client','客户文件'],['Archivo de solo lectura con vistas, lámina, superficies y observaciones.','Read-only file with views, sheet, areas and comments.','包含视图、图纸、面积与意见的只读文件。'],'HTML',['Sin servidor: se descarga en este equipo.','No server: downloads to this device.','无服务器：下载到本设备。'],{label:['Descargar archivo','Download file','下载文件'],run:()=>route('client-file')?.click(),enabled:()=>!!route('client-file')&&!route('client-file').disabled},()=>stateOf('client-file'),[]],
  ['enlace','cli',S,['Enlace para tu cliente','Link for your client','客户链接'],['Publicación con tu consentimiento y código; revocable.','Publication with your consent and code; revocable.','经你同意并凭代码发布，可撤销。'],'URL',['Confirmar la publicación antes de crear el enlace.','Confirm publication before the link is created.','创建链接前需确认发布。'],{label:['Publicar enlace…','Publish link…','发布链接…'],run:()=>route('client-link')?.click(),enabled:()=>!!route('client-link')&&!route('client-link').disabled},()=>tx('Requiere confirmación','Requires confirmation','需要确认'),[]],
  ['visita','cli',S,['Visita 3D interactiva','Interactive 3D visit','交互式三维参观'],['Prueba privada de cómo la verá tu cliente.','Private preview of how your client will see it.','私密预览客户将看到的效果。'],tx('3D interactiva (prueba privada)','Interactive 3D (private preview)','交互式三维（私密预览）'),['Un proyecto con estancias.','A project with rooms.','有房间的项目。'],{label:['Revisar como cliente','Review as client','以客户身份查看'],run:()=>$('#delivery3dPreview')?.click(),enabled:()=>!!$('#delivery3dPreview')},()=>tx('Prueba privada','Private preview','私密预览'),[]],
  ['proyecto','work',S,['Proyecto editable','Editable project','可编辑项目'],['Copia para seguir trabajando o compartir con otro profesional.','Copy to keep working or share with another professional.','用于继续工作或与其他专业人士共享的副本。'],'JSON',['Ninguno.','None.','无。'],{label:['Exportar proyecto','Export project','导出项目'],run:()=>$('#exportJson').click(),enabled:()=>!!$('#exportJson')},()=>tx('Listo','Ready','就绪'),[['JSON (también en Archivo ▾ del editor)','JSON (also in the editor File ▾ menu)','JSON（编辑器“文件”菜单中也有）']]],
  ['dxf','work',S,['DXF de la planta activa','Active floor DXF','当前楼层 DXF'],['Muros, huecos y estancias para CAD.','Walls, openings and rooms for CAD.','供 CAD 使用的墙体、洞口与房间。'],'DXF',['La planta activa con muros.','The active floor with walls.','有墙体的当前楼层。'],{label:['Exportar DXF','Export DXF','导出 DXF'],run:()=>$('#exportDxf').click(),enabled:()=>!!$('#exportDxf')},()=>tx('Se prepara al pulsar','Prepared on click','点击即生成'),[]],
  ['blender','work',S,['Escena para Blender','Scene for Blender','Blender 场景'],['La vivienda en 3D con medidas e identificadores, para render profesional; nunca lleva marca.','The home in 3D with dimensions and identifiers, for professional rendering; never branded.','带尺寸与标识的三维住宅，用于专业渲染；不含品牌。'],'ZIP · GLB',CARD_META['blender-scene'][1],{label:['Preparar escena…','Prepare scene…','准备场景…'],run:()=>$('#sceneExportOpen')?.click(),enabled:()=>!!$('#sceneExportOpen')},()=>tx('Herramienta de trabajo','Working tool','工作工具'),[]],
  ['e3','tools',A,['Preparar entregables','Prepare deliverables','准备交付物'],['Elige, previsualiza y prepara varios entregables a la vez.','Choose, preview and prepare several deliverables at once.','一次选择、预览并准备多个交付物。'],tx('Según lo elegido','Depends on the choice','取决于选择'),['Elegir, previsualizar y preparar.','Choose, preview and prepare.','选择、预览并准备。'],{label:['Preparar entregables','Prepare deliverables','准备交付物'],run:()=>route('e3-entregas')?.click(),enabled:()=>!!route('e3-entregas')},()=>tx('Acceso','Access','入口'),[]],
  ['presupuesto','tools',A,['Presupuesto','Budget','预算'],['Revisa precios y partidas en Presupuestar.','Review prices and items in Budget.','在“预算”中检查价格与条目。'],'—',['Ninguno.','None.','无。'],{label:['Revisar presupuesto','Review budget','检查预算'],run:()=>route('budget')?.click(),enabled:()=>!!route('budget')},()=>stateOf('budget'),[]],
  ['observaciones','tools',A,['Observaciones del cliente','Client comments','客户意见'],['Importa y gestiona lo que el cliente te devuelve.','Import and manage what the client sends back.','导入并处理客户反馈。'],'JSON',['Un archivo de observaciones del cliente.','A client comments file.','客户意见文件。'],{label:['Gestionar observaciones','Manage comments','管理意见'],run:()=>route('review')?.click(),enabled:()=>!!route('review')},()=>stateOf('review'),[]],
  ['revision-render','tools',A,['Revisión del render','Render review','渲染审核'],['Compara el render de Blender con el proyecto.','Compares the Blender render with the project.','将 Blender 渲染与项目对比。'],'—',['Un render importado.','An imported render.','已导入的渲染。'],{label:['Revisar render…','Review render…','审核渲染…'],run:()=>$('#blenderReviewOpen')?.click(),enabled:()=>!!$('#blenderReviewOpen')},()=>tx('Herramienta de trabajo','Working tool','工作工具'),[]],
  ['comparar','tools',A,['Comparar con el original','Compare with the original','与原方案比较'],['Variantes del proyecto frente al original.','Project variants against the original.','项目变体与原方案对比。'],'—',['Una variante guardada.','A saved variant.','已保存的变体。'],{label:['Abrir proyectos','Open projects','打开项目'],run:()=>route('compare-projects')?.click(),enabled:()=>!!route('compare-projects')},()=>stateOf('compare-projects'),[]],
  ['hero','tools',A,['Personalización HERO FINAL','HERO FINAL customisation','HERO FINAL 定制'],['El cierre de tus entregas, en Mi estudio.','The closing of your deliveries, in My studio.','在“我的事务所”中设置交付收尾。'],'—',['Ninguno.','None.','无。'],{label:['Personalizar en Mi estudio','Customise in My studio','在我的事务所中定制'],run:()=>route('studio-hero')?.click(),enabled:()=>!!route('studio-hero')},()=>stateOf('studio-hero'),[]],
  ['identidad','tools',A,['Identidad de la entrega','Delivery identity','交付身份'],['La firma con la que salen tus documentos.','The signature your documents carry.','文件所带的签名。'],'—',['Ninguno.','None.','无。'],{label:['Configurar Mi estudio','Set up My studio','设置我的事务所'],run:()=>route('studio')?.click(),enabled:()=>!!route('studio')},()=>stateOf('studio'),[]]];
 const GROUPS=()=>[['docs',tx('Documentación profesional','Professional documentation','专业文档')],['img',tx('Imágenes y render','Images and render','图像与渲染')],['anim',tx('Presentaciones y animaciones','Presentations and animations','演示与动画')],['cli',tx('Para tu cliente','For your client','给客户')],['work',tx('Exportaciones de trabajo','Working exports','工作导出')],['tools',tx('Herramientas y accesos (no son salidas)','Tools and access points (not outputs)','工具与入口（非输出）')]];
 // MV-4 · rótulo corto de cada filtro (el nombre completo del grupo va en el título del botón).
 const CHIP=()=>({docs:tx('Documentos','Documents','\u6587\u6863'),img:tx('Imágenes','Images','\u56fe\u50cf'),anim:tx('Presentaciones','Presentations','\u6f14\u793a'),cli:tx('Cliente','Client','\u5ba2\u6237'),work:tx('Exportar','Export','\u5bfc\u51fa'),tools:tx('Herramientas','Tools','\u5de5\u5177')});
 // Lo que hace falta ANTES de entrar (código o permiso), a la vista en la ficha y leído con su acción.
 const NEEDS={'render-ia':['Necesita el código de Render IA','Needs the Render AI code','\u9700\u8981 AI \u6e32\u67d3\u4ee3\u7801'],
  enlace:['Necesita tu permiso y el código de publicación','Needs your permission and the publishing code','\u9700\u8981\u4f60\u7684\u8bb8\u53ef\u548c\u53d1\u5e03\u4ee3\u7801']};
 // Imágenes reales del producto (las mismas portadas del índice; procedencia en assets/delivery/perla y assets/welcome).
 // Solo donde enseñan la salida: sin imagen para lo que no tiene una captura fiel (Render IA, DXF, JSON, PNG del plano…).
 const PP='assets/delivery/perla/',BW='assets/welcome/';
 const PIC={superficies:[PP+'d1-ficha.jpg',1],lamina:[PP+'d2-lamina.jpg',1],dossier:[PP+'d3-dossier.jpg',1],
  'bp-lamina':[BW+'demo-blueprint-3d.webp'],'dp-lamina':[BW+'demo-despiece-3d.webp'],vistas:[PP+'vista-salon.jpg'],moodboard:[PP+'p5-material-board.jpg',1],
  presentacion:[PP+'vista-general.jpg'],video:[PP+'fase-recorrer.jpg'],'bp-visor':[BW+'demo-blueprint-3d.webp'],'dp-visor':[BW+'demo-despiece-3d.webp'],
  'bp-video':[BW+'demo-blueprint-3d.webp'],'dp-video':[BW+'demo-despiece-3d.webp'],evolucion:[PP+'demo-evolucion.jpg'],
  'archivo-cliente':[PP+'p7-archivo-cliente.jpg',1],visita:[PP+'fase-recorrer.jpg'],blender:[PP+'t1-render-cycles.jpg'],
  e3:[PP+'d5-entregables.jpg',1],presupuesto:[PP+'s1-presupuesto.jpg',1],observaciones:[PP+'s2-observaciones.jpg',1],
  'revision-render':[PP+'t1-render-cycles.jpg'],comparar:[PP+'p10-historia.jpg'],hero:[PP+'fase-hero.jpg']};
 // AE · portadas reales de las entradas nuevas del catálogo.
 Object.assign(PIC,{peliculas:[PP+'p12-paisaje.jpg'],gestos:[PP+'p11-gestos.jpg'],villa:[PP+'p13-villa-linde.jpg'],historia:[PP+'p10-historia.jpg'],imagenes:[PP+'vista-dormitorio-principal.jpg'],fachada:[PP+'vista-general.jpg'],paleta:[PP+'p5-material-board.jpg']});
 window.FloorPlanPerlaCatalog=Object.freeze({entries:()=>CATX().map(([id,g,kind,name,que,format,req])=>({id,group:g,kind,name:T(name),format:T(format),requirements:T(req)}))});

 let catOpen=false,catFocus=null,catQuery='',catGroup='';
 function buildCatalog(index){
  let toggle=$('#perlaCatToggle'),panel=$('#perlaCatalog');
  const count=index.querySelector(':scope>.professional-count');
  if(!toggle){toggle=el('button','btn perla-cat-toggle');toggle.id='perlaCatToggle';toggle.type='button';toggle.setAttribute('aria-controls','perlaCatalog');
   toggle.onclick=()=>{catOpen=!catOpen;toggle._paint(true);};}
  // Delante del recuento: «arrange» de Entregar encadena recuento → grupos y movería lo que se ponga detrás.
  const head=index.querySelector(':scope>h2');if(head&&head.nextElementSibling!==toggle)head.after(toggle);
  if(!panel){panel=el('div','perla-catalog');panel.setAttribute('role','region');panel.id='perlaCatalog';panel.setAttribute('aria-labelledby','perlaCatTitle');}
  if(panel.previousElementSibling!==toggle)toggle.after(panel);
  function signature(items){return [catOpen,L(),...items.map(e=>{let s='',on=true;try{s=e[8]()||'';}catch{}try{on=e[7].enabled?e[7].enabled():true;}catch{on=false;}return e[0]+'|'+s+'|'+on;})].join('\n');}
  // MV-4 · el catálogo conserva a la vista la búsqueda, los filtros y «Cerrar» mientras se recorre (barra fija), dice ANTES de
  // entrar qué ficha necesita un código o un permiso y enseña la salida con una imagen real del producto donde ayuda.
  // La barra no se repinta con el catálogo: el texto de búsqueda y el foco sobreviven a los repintados de estado.
  function bar(){let b=panel.querySelector(':scope>.perla-cat-bar');if(b){b._label();return b;}
   b=el('div','perla-cat-bar',panel);b.setAttribute('role','search');
   const lab=el('label','perla-cat-search',b);const lt=el('span','perla-cat-search-label',lab);const q=el('input',undefined,lab);q.type='search';q.id='perlaCatSearch';q.value=catQuery;q.autocomplete='off';
   q.oninput=()=>{catQuery=q.value;filter(true);};
   const close=el('button','btn perla-cat-close',b);close.type='button';close.id='perlaCatClose';close.setAttribute('aria-controls','perlaCatalog');
   close.onclick=()=>{catOpen=false;paint(true);toggle.focus({preventScroll:false});toggle.scrollIntoView({block:'nearest'});};
   const chips=el('div','perla-cat-filters',b);chips.setAttribute('role','group');
   const res=el('p','perla-cat-results',b);res.setAttribute('aria-live','polite');
   b._label=()=>{lt.textContent=tx('Buscar en el catálogo','Search the catalogue','\u641c\u7d22\u76ee\u5f55');q.placeholder=tx('PDF, vídeo, cliente…','PDF, video, client…','PDF\u3001\u89c6\u9891\u3001\u5ba2\u6237…');
    close.textContent=tx('Cerrar catálogo','Close catalogue','\u5173\u95ed\u76ee\u5f55');chips.setAttribute('aria-label',tx('Filtrar por tipo','Filter by type','\u6309\u7c7b\u578b\u7b5b\u9009'));
    chips.replaceChildren();for(const[g,gname]of[['',tx('Todo','All','\u5168\u90e8')],...GROUPS()]){const c=el('button','perla-cat-chip',chips,g?CHIP()[g]||gname:gname);c.type='button';c.dataset.catFilter=g;if(g)c.title=gname;
     c.setAttribute('aria-pressed',String(catGroup===g));c.onclick=()=>{catGroup=g;for(const x of chips.children)x.setAttribute('aria-pressed',String(x===c));filter(true);};}};
   b._label();stick();return b;}
  // La barra se fija al borde visible del área con scroll (Entregar tiene relleno arriba: sin esto, las fichas asomarían encima).
  function stick(){const b=panel.querySelector(':scope>.perla-cat-bar'),sc=ws();if(!b||!sc)return;b.style.top=-(parseFloat(getComputedStyle(sc).paddingTop)||0)+'px';}
  if(!buildCatalog._resize){buildCatalog._resize=1;addEventListener('resize',()=>$('#perlaCatalog')?._stick?.());}
  panel._stick=stick;
  const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
  function filter(user){const body=panel.querySelector(':scope>.perla-cat-body');if(!body)return;const words=norm(catQuery).split(/\s+/).filter(Boolean);let n=0;
   for(const sec of body.querySelectorAll('.perla-cat-group')){let any=false;
    for(const it of sec.querySelectorAll('.perla-cat-item')){const hay=it._text||'';const ok=(!catGroup||sec.dataset.catGroup===catGroup)&&words.every(w=>hay.includes(w));it.hidden=!ok;if(ok){any=true;n++;}}
    sec.hidden=!any;}
   const res=panel.querySelector('.perla-cat-results');if(res)res.textContent=n?tx(`${n} resultados`,`${n} results`,`${n} \u4e2a\u7ed3\u679c`):tx('Nada coincide. Borra la búsqueda o elige «Todo».','Nothing matches. Clear the search or choose «All».','\u6ca1\u6709\u5339\u914d\u9879\u3002\u8bf7\u6e05\u9664\u641c\u7d22\u6216\u9009\u62e9“\u5168\u90e8”\u3002');
   body.dataset.empty=String(!n);
   // Al buscar o filtrar desde abajo, el primer resultado queda justo bajo la barra (no se ve solo el final de la lista).
   const sc=ws();if(user&&sc){const d=panel.getBoundingClientRect().top-sc.getBoundingClientRect().top;if(d<0)sc.scrollTop+=d;}}
  function paint(force){
   const items=CATX(),out=items.filter(e=>e[2]===S).length,acc=items.length-out;
   const sig=signature(items);if(!force&&panel._sig===sig&&(catOpen?panel.childElementCount>0:panel.hidden))return;panel._sig=sig;
   toggle.setAttribute('aria-expanded',String(catOpen));
   toggle.textContent=catOpen?tx('Ocultar el catálogo','Hide the catalogue','隐藏目录'):tx('Ver todos los documentos y entregables','View all documents and deliverables','查看全部文件与交付物');
   panel.hidden=!catOpen;if(!catOpen){panel.replaceChildren();return;}
   const keepFocus=document.activeElement&&panel.contains(document.activeElement)?document.activeElement.dataset.perlaAction:catFocus;
   let h=panel.querySelector(':scope>h3'),cnt=panel.querySelector(':scope>.perla-cat-count'),body=panel.querySelector(':scope>.perla-cat-body');
   if(!h||!cnt||!body){panel.replaceChildren();h=el('h3',undefined,panel);h.id='perlaCatTitle';cnt=el('p','perla-cat-count',panel);bar();body=el('div','perla-cat-body',panel);}else bar();
   h.textContent=tx('Todos los documentos y entregables','All documents and deliverables','\u5168\u90e8\u6587\u4ef6\u4e0e\u4ea4\u4ed8\u7269');
   cnt.textContent=tx(`${out} salidas · ${acc} herramientas y accesos`,`${out} outputs · ${acc} tools and access points`,`${out} \u9879\u8f93\u51fa · ${acc} \u4e2a\u5de5\u5177\u4e0e\u5165\u53e3`);
   body.replaceChildren();
   for(const[g,gname]of GROUPS()){const list=items.filter(e=>e[1]===g);if(!list.length)continue;
    const sec=el('div','perla-cat-group',body);sec.setAttribute('role','group');sec.dataset.catGroup=g;const gh=el('h4',undefined,sec,gname);gh.id='perlaCatG-'+g;sec.setAttribute('aria-labelledby',gh.id);
    const grid=el('div','perla-cat-grid',sec);grid.setAttribute('role','list');
    for(const[id,,kind,name,que,format,req,act,state,opts]of list){
     // Ficha PERLA, como las del índice: portada (imagen real o formato), título, una línea, estado con color y semáforo,
     // aviso de código o permiso, requisito si condiciona, y UNA acción con flecha.
     const it=el('article','perla-cat-item',grid);it.setAttribute('role','listitem');it.dataset.catId=id;it.dataset.kind=kind;
     const pic=PIC[id];const f=el('figure','perla-cat-thumb'+(pic?(pic[1]?' doc':''):' is-empty'),it);
     if(pic){const im=el('img',undefined,f);im.src=pic[0];im.alt='';im.loading='lazy';im.decoding='async';}else el('span','perla-cat-thumb-fmt',f,T(format));
     const fmt=el('span','perla-cat-format',f,T(format));if(opts?.length)fmt.title=opts.map(T).join(' · ');
     const bd=el('div','perla-cat-card',it);
     el('h5',undefined,bd,T(name));el('p','perla-cat-desc',bd,T(que));
     {const oc=OUT[CODE_OF[id]];if(oc&&id!=='villa')el('p','perla-cat-recibe',bd,T(oc[2]));if(opts?.length&&/^(presentacion|video|peliculas)$/.test(id))el('p','perla-cat-opts',bd,opts.map(T).join(' · '));}
     let enabled=true;try{enabled=act.enabled?act.enabled():true;}catch{enabled=false;}
     const needs=!enabled||/^bp-|^dp-/.test(id)&&bpNeeds3d(id.startsWith('bp')?'blueprint':'despiece');
     let s='';try{s=state()||'';}catch{}s=s||tx('Disponible','Available','\u53ef\u7528');const k=needs?'req':toneOf(s);it.dataset.sem=k;
     const meta=el('div','perla-cat-meta',bd);el('span','perla-pill '+k,meta,s);
     {const est=catEstado(id,k);it.dataset.estado=est;estadoChip(meta,est,s);}
     const need=NEEDS[id];let needEl=null;if(need){needEl=el('p','perla-cat-need',bd,T(need));idFor(needEl);}
     const desc=[];if(needEl)desc.push(needEl.id);
     // Requisito a la vista cuando condiciona la acción (no escondido en un detalle).
     if(needs){const r=el('p','perla-cat-req',bd,tx('Requisito: ','Requirement: ','\u8981\u6c42\uff1a')+T(req));desc.push(idFor(r));}
     const b=el('button','perla-cat-action',bd,T(act.label));b.type='button';b.dataset.perlaAction=id;b.disabled=!enabled;
     if(desc.length)b.setAttribute('aria-describedby',desc.join(' '));
     b.onclick=()=>{catFocus=id;launched=id;try{const r=act.run(b);if(r&&r.then)r.catch(e=>window.toast?.(e.message,6000));}catch(e){window.toast?.(e.message,6000);}};
     it._text=norm([T(name),T(que),T(format),T(req),gname,need?T(need):'',...(opts||[]).map(T),...(Array.isArray(name)?name.slice(0,2):[]),...(Array.isArray(que)?que.slice(0,2):[])].join(' '));
    }}
   filter();
   if(keepFocus)panel.querySelector(`[data-perla-action="${keepFocus}"]`)?.focus({preventScroll:true});
  }
  toggle._paint=paint;paint(false);
 }

 // ── Maqueta PERLA c96888ac (docs/qa/rubik-perla-premium-c96888ac en codex/rubik-perla-premium-c96888ac @ 87f8d7e9) ──
 // Ficha: portada, título, una línea, estado con color (listo / al pulsar / falta) y UNA acción a la vista; toda la ficha
 // abre el panel. El panel reúne descripción completa, estado, lo que necesita, formato, la imagen y TODAS las acciones de
 // la ficha (cada botón del panel pulsa el control real, que sigue en el DOM). No se elimina ningún entregable ni acción.
 const REF={
  D1:[['Superficie útil por estancia, lista para imprimir.','Usable area per room, ready to print.','各房间使用面积，可直接打印。'],['Ninguna','None','无'],['Ficha real de la vivienda de ejemplo','Real schedule of the example home','示例住宅的真实明细表']],
  D2:[['Plano de distribución con acabados, cotas y tu cajetín.','Layout plan with finishes, dimensions and your title block.','带饰面、尺寸和图签的布局图。'],['Firma (opcional) en Mi estudio','Signature (optional) in My studio','我的工作室中的签名（可选）'],['Lámina real de la vivienda de ejemplo','Real sheet of the example home','示例住宅的真实图纸']],
  D3:[['Portada, plano, superficies, orientación y exterior en un documento.','Cover, plan, areas, orientation and exterior in one document.','封面、平面、面积、朝向与外部合为一份文件。'],['Imágenes 3D y observaciones completan las secciones restantes','3D images and comments complete the remaining sections','三维图像与意见补全其余章节'],['Portada real del dossier','Real dossier cover','档案的真实封面']],
  D4:[['El presupuesto en versión para el cliente.','The budget in a client version.','客户版预算。'],['S1 Presupuesto con precios','S1 Budget with prices','S1 带价格的预算'],['Ejemplo de estructura · sin importes inventados','Structure example · no invented amounts','结构示例 · 无虚构金额']],
  D5:[['Paquete por pasos: elegir, previsualizar y preparar.','Step-by-step package: choose, preview and prepare.','分步打包：选择、预览、准备。'],['Según el entregable','Depends on the deliverable','取决于交付物'],['Configurador E3 real','Real E3 configurator','真实的 E3 配置器']],
  P1:[['Recorrido guiado por la vivienda, con «Grabar vídeo».','Guided tour of the home, with «Record video».','住宅导览，可“录制视频”。'],['Ninguna','None','无'],['Vista 3D real de la vivienda de ejemplo','Real 3D view of the example home','示例住宅的真实三维视图']],
  P2:[['Vista general y estancias a color, limpias o con tu firma.','Overview and rooms in colour, clean or with your signature.','彩色总览与房间，无标记或带签名。'],['La vista 3D para preparar las 5 vistas','The 3D view to prepare the 5 views','需三维视图来准备 5 个视图'],['Vistas reales generadas con «Preparar 5 vistas»','Real views made with «Prepare 5 views»','用“准备 5 个视图”生成的真实视图']],
  P3:[['Tu cliente recorre la vivienda a la altura de los ojos.','Your client walks the home at eye level.','客户以视线高度漫游住宅。'],['Publicar el enlace requiere tu consentimiento','Publishing the link requires your consent','发布链接需你同意'],['Recorrido real de la vivienda de ejemplo','Real walkthrough of the example home','示例住宅的真实漫游']],
  P4:[['La obra día a día, sincronizada con su plan.','The works day by day, synced with its plan.','逐日施工，与计划同步。'],['Plan de obra (Presupuestar → Plan de obra)','Construction plan (Budget → Construction plan)','施工计划（预算 → 施工计划）'],['Ejemplo: demo con el plan de la vivienda de ejemplo','Example: demo with the example home plan','示例：示例住宅计划的演示']],
  P5:[['Suelos y mobiliario reales del proyecto en una lámina.','Real project floors and furniture on one board.','项目真实地面与家具汇于一板。'],['Ninguna','None','无'],['Material board real','Real material board','真实材料板']],
  P6:[['Cómo termina tu presentación, con tu firma.','How your presentation ends, with your signature.','演示的结尾，带你的签名。'],['Firma en Mi estudio','Signature in My studio','我的工作室中的签名'],['Ejemplo: cierre con un estudio ficticio','Example: ending with a fictitious studio','示例：虚构工作室的结尾']],
  P7:[['Un HTML que abre sin conexión y le permite dejarte observaciones.','An HTML file that opens offline and lets them leave you comments.','可离线打开并可留下意见的 HTML。'],['Publicar el enlace requiere tu confirmación','Publishing the link requires your confirmation','发布链接需你确认'],['Portada real del archivo descargado','Real cover of the downloaded file','下载文件的真实封面']],
  P8:[['Planta, cotas, alzados y secciones sobre el 3D del proyecto.','Plan, dimensions, elevations and sections on the project 3D.','基于项目三维的平面、尺寸、立面与剖面。'],['La vista 3D abierta','The 3D view open','打开三维视图'],['Portada de la Home · captura real de Blueprint 3D','Home cover · real Blueprint 3D capture','首页封面 · Blueprint 3D 真实截图']],
  P9:[['Cómo se separa y se monta la vivienda, pieza a pieza.','How the home comes apart and goes together, piece by piece.','住宅如何逐件拆分与组装。'],['La vista 3D abierta','The 3D view open','打开三维视图'],['Portada de la Home · captura real de Despiece 3D','Home cover · real Exploded 3D capture','首页封面 · 拆解三维真实截图']],
  P10:[['Explica a tu cliente qué cambia entre el original y una variante guardada.','Explain to your client what changes between the original and a saved variant.','向客户说明原始方案与已保存变体之间的变化。'],['Una variante guardada con algún cambio','A saved variant with some change','一个已保存且有改动的变体'],['Comparación real de la vivienda de ejemplo (StoryLayers)','Real comparison of the example home (StoryLayers)','示例住宅的真实对比（StoryLayers）']],
  P11:[['Tu cliente despliega el plano con un gesto y pasa al 3D de la misma vivienda.','Your client unrolls the plan with a gesture and moves to the 3D of the same home.','客户用手势展开平面图并进入同一住宅的三维。'],['Una revisión guardada · cámara opcional (permiso, HTTPS)','One saved revision · optional camera (permission, HTTPS)','一个已保存的版本 · 可选摄像头'],['Plano real de la vivienda de ejemplo · en ensayo','Real plan of the example home · in trial','示例住宅真实平面 · 试验中']],
  P12:[['Desde el paisaje · del mapa al 3D, Maqueta abierta y Pieza a pieza.','From the landscape · map to 3D, Open model and Piece by piece.','从风景出发、打开模型和逐件组装。'],['El ejemplo se puede ver aquí. Tu película se renderiza en Blender.','Watch the example here. Your own film renders in Blender.','可在此观看示例，并在 Blender 中渲染自己的影片。'],['Fotograma del ejemplo sintético Desde el paisaje','Still from the synthetic From the landscape example','合成场景示例的画面']],
  P13:[['Villa Linde · prepara la entrega de un chalet de dos plantas.','Villa Linde · prepare the delivery for a two-storey house.','Villa Linde 两层住宅交付示例。'],['Se abre una copia local del edificio de ejemplo','Opens a local copy of the example building','打开示例建筑的本地副本'],['Planta baja de Villa Linde','Villa Linde ground floor','Villa Linde 底层']],
  S1:[['Partidas desde las cantidades del proyecto, con tus precios.','Items from the project quantities, with your prices.','根据项目数量与你的价格生成条目。'],['Tus precios','Your prices','你的价格'],['Presupuestar real','Real Budget area','真实的预算区']],
  S2:[['Lo que te devuelve el cliente, anclado al plano.','What your client sends back, pinned to the plan.','客户反馈，锚定在平面上。'],['El cliente responde desde P7','The client replies from P7','客户通过 P7 回复'],['Gestor real (sin comentarios inventados)','Real manager (no invented comments)','真实管理器（无虚构意见）']],
  T1:[['Paquete técnico ZIP con la escena 3D, medidas e identificadores. No es un vídeo.','Technical ZIP package with the 3D scene, dimensions and identifiers. It is not a video.','含三维场景、尺寸与标识的技术 ZIP 包。不是视频。'],['La vista 3D abierta','The 3D view open','打开三维视图'],['Render Cycles real de la vivienda de ejemplo','Real Cycles render of the example home','示例住宅的真实 Cycles 渲染']],
  T2:[['Antes y después, cambios reales y presupuesto de cada revisión.','Before and after, real changes and the budget of each revision.','前后对比、真实变更与每次修订的预算。'],['Crear una variante en Proyectos','Create a variant in Projects','在项目中创建变体'],['Original real · la variante aún no existe','Real original · the variant does not exist yet','真实原版 · 变体尚不存在']]};
 const GROUP_SUB={documentation:['Recibe: medición, plano, informe de visita y presupuesto','They receive: measurements, plan, visit report and budget','客户收到：测量、平面、勘查报告与预算'],experience:['Recibe: la vivienda en 3D, imágenes, acabados y planos','They receive: the home in 3D, images, finishes and drawings','客户收到：三维住宅、图像、饰面与图纸'],coordination:['Recibe: opciones para elegir y un canal para responder','They receive: options to choose from and a way to reply','客户收到：可选方案与回复渠道'],final:['Recibe: un archivo, una vista o un enlace, con tu firma','They receive: a file, a view or a link, with your signature','客户收到：文件、视图或链接，带你的签名'],tools:['No son para el cliente','Not for the client','不提供给客户']};
 const BPDP={blueprint:['P8','assets/welcome/demo-blueprint-3d.webp'],despiece:['P9','assets/welcome/demo-despiece-3d.webp']};
 const PRIMARY={P2:/5 vistas|5 views|5 个视图/,P12:/del mapa al 3D|map to 3D/};
 // ── AE-1/AE-2/AE-3 · Accesos, resultado visible y estados comunes (09/12/2026, Documento Maestro #339, «Auditoría de
 // visibilidad en Entregar»). Las fichas del índice y las entradas del catálogo que son la MISMA capacidad comparten código,
 // nombre, requisito, ruta y estado; lo que recibe el cliente se dice en la ficha, en el catálogo y en el detalle.
 // Cadenas nuevas sin chino literal: en ZH se muestra el inglés (Q es [es,en,en]).
 const Q=(es,en)=>[es,en,en];
 PRIMARY.P12=/^(Elegir efecto|Choose effect)$/;PRIMARY.R1=/^(Render por vista|Render by view)$/;PRIMARY.P5=/^(Ver material board|View material board)$/;
 // Fichas con varias acciones a la vista (cada una es el control real de la ficha, por su ruta).
 const MULTI={P12:['pelicula-efectos','pelicula-example','pelicula-lab'],P5:['moodboard','moodboard-palette'],R1:['render-flow','render-facade'],P7:['client-view','client-file','client-link','client-renovation']};
 // Estados comunes: Listo · Se prepara · Requiere · Ejemplo · En ensayo (y Simulación, rotulada como en la Home).
 const WORD={ok:Q('Listo','Ready'),pend:Q('Se prepara','Prepared on demand'),req:Q('Requiere','Requires'),example:Q('Ejemplo','Example'),trial:Q('En ensayo','In trial'),simulation:Q('Simulación','Simulation')};
 const FIXED={P11:'trial',P12:'example',P13:'example'};
 // Entrada del catálogo → ficha del índice que es la misma capacidad.
 const CODE_OF={superficies:'D1',lamina:'D2',dossier:'D3',economico:'D4',e3:'D5',presentacion:'P1',peliculas:'P12',gestos:'P11',villa:'P13',
  vistas:'P2',imagenes:'R1',fachada:'R1',visita:'P3',evolucion:'P4',moodboard:'P5',paleta:'P5',hero:'P6','archivo-cliente':'P7',enlace:'P7',
  'bp-visor':'P8','dp-visor':'P9',historia:'P10',presupuesto:'S1',observaciones:'S2',blender:'T1',comparar:'T2'};
 const CAT_FIXED={peliculas:'example',villa:'example',gestos:'trial',foto:'simulation'};
 const estadoOf=(code,tone)=>FIXED[code]||tone||'pend';
 // La palabra de estado solo se muestra si el texto del estado no empieza ya por ella (sin «Requiere · Requiere…»).
 function estadoChip(meta,key,txt){let e=meta.querySelector(':scope>.perla-estado');if(!e){e=el('span','perla-estado');meta.prepend(e);}
  const w=T(WORD[key]||WORD.pend);if(e.textContent!==w)e.textContent=w;e.dataset.estado=key;e.className='perla-estado is-'+key;
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();e.hidden=norm(txt).startsWith(norm(w));}
 // Qué recibe el cliente (o qué hace el profesional con ello) y formato; el siguiente paso es la acción principal de la ficha.
 const OUT={
  P5:[Q('Un material board con los acabados del proyecto y, si lo preparas, una paleta propuesta desde una referencia: lo que está en el modelo y lo que propone el estudio.','A material board with the project finishes and, if you prepare it, a palette proposed from a reference: what is in the model and what the studio proposes.'),Q('PNG · pieza del dossier (D3) y de la entrega (P7)','PNG · piece of the dossier (D3) and the delivery (P7)'),Q('Tu cliente recibe: material board y paleta propuesta (PNG).','Your client receives: material board and proposed palette (PNG).')],
  R1:[Q('Imágenes de las vistas que elijas y la fachada o el acceso que apruebes, con su revisión; van al dossier (D3) y a la entrega (P7).','Images of the views you choose and the façade or access you approve, with their revision; they go to the dossier (D3) and the delivery (P7).'),Q('PNG (captura del modelo) · ZIP para Blender · imagen con IA bajo sus requisitos','PNG (model capture) · ZIP for Blender · AI image under its requirements'),Q('Tu cliente recibe: las vistas y la fachada que apruebes (PNG).','Your client receives: the views and the façade you approve (PNG).')],
  P10:[Q('Una propuesta con opciones: qué cambia entre el original y la variante, con extras, imágenes y precio. Entiende qué partidas cambian el total.','A proposal with options: what changes between the original and the variant, with extras, images and price. They see which items change the total.'),Q('HTML interactivo dentro del ZIP de la propuesta','Interactive HTML inside the proposal ZIP'),Q('Tu cliente recibe: una propuesta con opciones y precio (HTML).','Your client receives: a proposal with options and price (HTML).')],
  P4:[Q('La obra por fases sobre el 3D y los hitos del plan. Puede leer los hitos aunque falte el vídeo y saltar a su momento si está incluido.','The works by phase on the 3D and the plan milestones. They can read the milestones even without the video and jump to each moment if included.'),Q('MP4 · presentación HTML con hitos','MP4 · HTML presentation with milestones'),Q('Tu cliente recibe: vídeo y presentación con los hitos (MP4 · HTML).','Your client receives: video and presentation with milestones (MP4 · HTML).')],
  P7:[Q('La vivienda en un archivo que abre sin conexión, o en un enlace que publicas tú, con vistas, lámina, superficies, vídeo y piezas anexas; puede devolverte observaciones.','The home in a file that opens offline, or in a link you publish, with views, sheet, areas, video and attached pieces; they can send you comments.'),Q('HTML sin conexión · enlace (URL) con tu confirmación · vista del cliente','Offline HTML · link (URL) with your confirmation · client view'),Q('Tu cliente recibe: archivo sin conexión, enlace o vista 3D (HTML · URL).','Your client receives: offline file, link or 3D view (HTML · URL).')],
  P12:[Q('Una película MP4 de su proyecto: Desde el paisaje (llegada y acceso), Maqueta abierta (distribución) o Pieza a pieza (cómo encajan muros, carpinterías y mobiliario).','An MP4 film of their project: From the landscape (arrival and access), Open model (layout) or Piece by piece (how walls, joinery and furniture fit).'),Q('ZIP para rodar en Blender → MP4 renderizado y revisado por ti','ZIP to shoot in Blender → MP4 rendered and reviewed by you'),Q('Tu cliente recibe: una película MP4 de su proyecto.','Your client receives: an MP4 film of their project.')],
  P11:[Q('Una sesión interactiva sobre una revisión guardada: despliegas el plano y giras la maqueta delante de él.','An interactive session on a saved revision: you unroll the plan and turn the model in front of them.'),Q('Sesión en vivo · sin archivo','Live session · no file'),Q('Tu cliente vive una sesión en directo con su maqueta.','Your client gets a live session with their model.')],
  P13:[Q('Nada todavía: abres una copia local de un chalet de dos plantas para recorrerla y preparar entregables con ella.','Nothing yet: you open a local copy of a two-storey house to explore it and prepare deliverables with it.'),Q('Proyecto de ejemplo (copia local)','Example project (local copy)'),Q('Para ti: un chalet de ejemplo que explorar; no es una salida.','For you: an example house to explore; not an output.')]};
 // Textos de las fichas que la auditoría pidió aclarar (se aplican sobre REF; nada se quita).
 REF.B6=[Q('Opciones A, B y C a partir del estado actual, con sus revisiones guardadas y la comparación entre dos de ellas.','Options A, B and C from the current state, with their saved revisions and a comparison between two of them.'),Q('El proyecto guardado; para comparar, dos revisiones','The saved project; to compare, two revisions'),Q('Material board real del proyecto','Real project material board')];
 OUT.B6=[Q('Las opciones A, B y C para que elija una; la elegida se entrega desde P7.','Options A, B and C to choose one; the chosen one is delivered from P7.'),Q('Revisiones guardadas en este navegador','Revisions saved in this browser'),Q('Tu cliente recibe: opciones para elegir.','Your client receives: options to choose from.')];
 MULTI.B6=['renovation-alternatives','renovation-compare'];
 REF.P5=[Q('Material board con los acabados del proyecto, o una paleta propuesta desde una referencia.','Material board with the project finishes, or a palette proposed from a reference.'),Q('Acabados asignados; la paleta, una imagen de referencia','Assigned finishes; the palette, a reference image'),Q('Material board real','Real material board')];
 REF.P7=[Q('Archivo para tu cliente (HTML sin conexión), enlace publicado y vista del cliente, juntos.','File for your client (offline HTML), published link and client view, together.'),Q('Publicar el enlace requiere tu confirmación','Publishing the link requires your confirmation'),Q('Portada real del archivo descargado','Real cover of the downloaded file')];
 REF.P9=[Q('Montaje por familias: cómo se separa y se monta la vivienda por sistemas.','Assembly by families: how the home comes apart and goes together by system.'),Q('La vista 3D abierta','The 3D view open'),Q('Portada de la Home · captura real de Despiece 3D','Home cover · real Exploded 3D capture')];
 REF.P12=[Q('Elige qué explicar: Desde el paisaje, Maqueta abierta o Pieza a pieza.','Choose what to explain: From the landscape, Open model or Piece by piece.'),Q('El 3D del proyecto; Desde el paisaje, además, el contexto territorial','The project 3D; From the landscape also needs the territorial context'),Q('Fotograma del ejemplo sintético Desde el paisaje','Still from the synthetic From the landscape example')];
 REF.P11=[Q('Despliega el plano y gira la maqueta con toque, teclado o cámara opcional.','Unroll the plan and turn the model with touch, keyboard or an optional camera.'),Q('Una revisión guardada · cámara opcional (permiso, HTTPS)','One saved revision · optional camera (permission, HTTPS)'),Q('Plano real de la vivienda de ejemplo · en ensayo','Real plan of the example home · in trial')];
 REF.P13=[Q('Villa Linde: explora un chalet de dos plantas y prepara sus entregables.','Villa Linde: explore a two-storey house and prepare its deliverables.'),Q('Se abre una copia local; tu proyecto se conserva','Opens a local copy; your project is kept'),Q('Planta baja de Villa Linde','Villa Linde ground floor')];
 REF.P10=[Q('Propuesta con opciones: lo que cambia entre el original y una variante, con extras, imágenes y precio.','Proposal with options: what changes between the original and a variant, with extras, images and price.'),Q('Una variante guardada con algún cambio','A saved variant with some change'),Q('Comparación real de la vivienda de ejemplo (StoryLayers)','Real comparison of the example home (StoryLayers)')];
 REF.P4=[Q('La obra por fases sobre su plan, en vídeo y presentación con hitos.','The works by phase on its plan, as a video and a presentation with milestones.'),Q('Plan de obra (Presupuestar → Plan de obra)','Construction plan (Budget → Construction plan)'),Q('Ejemplo: demo con el plan de la vivienda de ejemplo','Example: demo with the example home plan')];
 REF.R1=[Q('Render por vista y Fachada y acceso, desde la misma cámara del proyecto.','Render by view and Façade and access, from the same project camera.'),Q('La vista 3D del proyecto; la imagen con IA, su código','The project 3D view; the AI image, its code'),Q('Vistas reales de la vivienda de ejemplo','Real views of the example home')];
 REF.T1=[Q('Descargar escena → Renderizar en Blender → Revisar render en RUBIK. Paquete técnico ZIP; no es un vídeo.','Download scene → Render in Blender → Review the render in RUBIK. Technical ZIP package; it is not a video.'),Q('La vista 3D abierta','The 3D view open'),Q('Render Cycles real de la vivienda de ejemplo','Real Cycles render of the example home')];
 REF.P1=[Q('Recorrido guiado con «Grabar vídeo». Escenas: Dibujo vivo (experimental) y sección. Apertura del vídeo: De los dibujos a la maqueta.','Guided tour with «Record video». Scenes: Living drawing (experimental) and section. Video opening: From drawings to model.'),Q('Ninguna; la apertura, H.264 y respeta el movimiento reducido','None; the opening needs H.264 and respects reduced motion'),Q('Vista 3D real de la vivienda de ejemplo','Real 3D view of the example home')];
 CARD_META['render-flow']=[Q('PNG · ZIP para Blender · imagen con IA','PNG · ZIP for Blender · AI image'),Q('La vista 3D del proyecto.','The project 3D view.')];
 CARD_META['pelicula-efectos']=[Q('ZIP para Blender → MP4','ZIP for Blender → MP4'),Q('El 3D del proyecto.','The project 3D.')];
 CARD_META['gesture-presentation']=[Q('Sesión interactiva','Interactive session'),Q('Una revisión guardada.','A saved revision.')];
 CARD_META['villa-linde']=[Q('Proyecto de ejemplo','Example project'),Q('Ninguno.','None.')];
 CARD_META['story-layers']=[Q('HTML interactivo (ZIP de la propuesta)','Interactive HTML (proposal ZIP)'),Q('Una variante guardada.','A saved variant.')];
 // Catálogo: las capacidades que faltaban (P12, P11, P13, P10, Preparar imágenes, Fachada, Paleta, foto) y los textos aclarados.
 const clickRoute=r=>()=>{const b=route(r);if(!b)throw Error(tx('Abre Entregar para usar esta acción.','Open Deliver to use this action.','Open Deliver to use this action.'));b.click();};
 const routeLabel=(r,fallback)=>route(r)?.textContent.trim()||T(fallback);
 const EXTRA={
  vistas:[['imagenes','img',S,Q('Preparar imágenes para el cliente · Render por vista','Prepare images for the client · Render by view'),Q('Captura del modelo, escena para Blender o imagen con IA desde la misma cámara de una vista del proyecto.','Model capture, Blender scene or AI image from the same camera of a project view.'),'PNG · ZIP · IA',Q('La vista 3D del proyecto; la IA, su código.','The project 3D view; AI needs its code.'),{label:Q('Render por vista','Render by view'),run:clickRoute('render-flow'),enabled:()=>!!route('render-flow')},()=>stateOf('render-flow')],
   ['fachada','img',S,Q('Fachada y acceso','Façade and access'),Q('Una fachada de la planta (o la vista exterior actual en un edificio), aprobada por ti, para el dossier y la entrega.','A façade of the floor (or the current exterior view in a building), approved by you, for the dossier and the delivery.'),'PNG',Q('La vista 3D del proyecto; en un edificio, una vista exterior.','The project 3D view; in a building, an exterior view.'),{label:Q('Preparar fachada','Prepare façade'),run:clickRoute('render-facade'),enabled:()=>!!route('render-facade')},()=>stateOf('render-facade')]],
  'render-ia':[['foto','img',S,Q('Probar sobre una foto · Simulación','Try on a photo · Simulation'),Q('Reformar desde fotografía y Estudio de imágenes: una simulación rotulada sobre una foto autorizada.','Renovate from a photo and Image studio: a labelled simulation on an authorised photo.'),'PNG',Q('Una foto con permiso de uso; antes de enviar nada a un proveedor se indica el origen y el permiso.','A photo you may use; before anything is sent to a provider, its origin and permission are shown.'),{label:Q('Reformar desde fotografía','Renovate from a photo'),run:()=>call('RubikPhotoReform','open'),enabled:()=>typeof window.RubikPhotoReform?.open==='function'},()=>T(Q('Simulación rotulada','Labelled simulation'))]],
  moodboard:[['paleta','img',S,Q('Paleta desde una referencia','Palette from a reference'),Q('Propuesta de colores y materiales a partir de una imagen, junto a lo que ya está en el modelo.','A proposal of colours and materials from an image, next to what is already in the model.'),'PNG',Q('Una imagen de referencia.','A reference image.'),{label:Q('Crear paleta desde una referencia','Create a palette from a reference'),run:clickRoute('moodboard-palette'),enabled:()=>!!route('moodboard-palette')},()=>stateOf('moodboard')]],
  video:[['peliculas','anim',S,Q('Películas del proyecto','Project films'),Q('Desde el paisaje · del mapa al 3D, Maqueta abierta y Pieza a pieza. Eliges el efecto y descargas el ZIP para rodarla en Blender.','From the landscape · map to 3D, Open model and Piece by piece. Choose the effect and download the ZIP to shoot it in Blender.'),Q('ZIP para Blender → MP4','ZIP for Blender → MP4'),Q('El 3D del proyecto; Desde el paisaje, además, el contexto territorial.','The project 3D; From the landscape also needs the territorial context.'),{label:Q('Elegir efecto','Choose effect'),run:clickRoute('pelicula-efectos'),enabled:()=>!!route('pelicula-efectos')},()=>T(Q('Ejemplo disponible · tu película se rueda en Blender','Example available · your film is shot in Blender')),[Q('Desde el paisaje','From the landscape'),Q('Maqueta abierta','Open model'),Q('Pieza a pieza','Piece by piece')]],
   ['gestos','anim',S,Q('Presentación con gestos','Gesture presentation'),Q('Despliega el plano y gira la maqueta con toque, teclado o cámara opcional. Para enseñar en vivo una revisión guardada.','Unroll the plan and turn the model with touch, keyboard or an optional camera. To show a saved revision live.'),Q('Sesión interactiva','Interactive session'),Q('Una revisión guardada; la cámara es opcional (permiso, HTTPS).','A saved revision; the camera is optional (permission, HTTPS).'),{label:Q('Abrir presentación con gestos','Open gesture presentation'),run:clickRoute('gesture-presentation'),enabled:()=>!!route('gesture-presentation')},()=>T(Q('En ensayo','In trial'))]],
  visita:[['historia','cli',S,Q('Historia del cambio · propuesta con opciones','Story of the change · proposal with options'),Q('Qué cambia entre el original y una variante, con extras, imágenes y precio; el cliente ve qué partidas cambian el total.','What changes between the original and a variant, with extras, images and price; the client sees which items change the total.'),Q('HTML interactivo (ZIP de la propuesta)','Interactive HTML (proposal ZIP)'),Q('Una variante guardada con algún cambio.','A saved variant with some change.'),{label:Q('Historia del cambio','Story of the change'),run:clickRoute('story-layers'),enabled:()=>!!route('story-layers'),dynamic:()=>routeLabel('story-layers',Q('Historia del cambio','Story of the change'))},()=>stateOf('story-layers')]],
  e3:[['villa','tools',A,Q('Proyecto de ejemplo · chalet de dos plantas (Villa Linde)','Example project · two-storey house (Villa Linde)'),Q('Abre una copia local para recorrerla y preparar entregables con ella. Tu proyecto se conserva.','Open a local copy to explore it and prepare deliverables with it. Your project is kept.'),Q('Proyecto de ejemplo','Example project'),Q('Ninguno.','None.'),{label:Q('Abrir copia del chalet','Open a copy of the house'),run:clickRoute('villa-linde'),enabled:()=>!!route('villa-linde')},()=>T(Q('Ejemplo · 2 plantas','Example · 2 floors'))]]};
 const RENAME={moodboard:{name:Q('Materiales y acabados · Material board','Materials and finishes · Material board'),que:Q('Suelos, paredes y colores del proyecto en una lámina; la paleta propuesta se crea aparte.','Project floors, walls and colours on one board; the proposed palette is created separately.')},
  evolucion:{name:Q('Evolución y entrega de obra · vídeo, presentación e hitos','Construction evolution and handover · video, presentation and milestones'),que:Q('La obra avanza por fases sobre el 3D; el cliente lee los hitos aunque falte el vídeo.','The works progress by phase on the 3D; the client reads the milestones even without the video.'),format:'MP4 · HTML'},
  presentacion:{que:Q('Recorrido guiado. Escenas: Dibujo vivo (experimental, según el proyecto) y sección.','Guided tour. Scenes: Living drawing (experimental, depends on the project) and section.'),opts:[Q('Escenas: Dibujo vivo · sección','Scenes: Living drawing · section')]},
  video:{que:Q('Se graba desde la presentación con «Grabar vídeo». Apertura: De los dibujos a la maqueta (H.264; respeta el movimiento reducido).','Recorded from the presentation with «Record video». Opening: From drawings to model (H.264; respects reduced motion).'),opts:[Q('Apertura: De los dibujos a la maqueta','Opening: From drawings to model')]},
  'dp-visor':{que:Q('Montaje por familias: separa y vuelve a montar los componentes por sistemas.','Assembly by families: separates and reassembles the components by system.')},
  blender:{que:Q('Descargar escena → Renderizar en Blender → Revisar render en RUBIK. Medidas e identificadores; nunca lleva marca.','Download scene → Render in Blender → Review the render in RUBIK. Dimensions and identifiers; never branded.')},
  'revision-render':{que:Q('Último paso del ciclo de Blender: compara el render con el proyecto antes de entregarlo.','Last step of the Blender cycle: compares the render with the project before delivering it.')}};
 function CATX(){const out=[];for(const e of CAT()){const r=RENAME[e[0]];if(r){e[3]=r.name||e[3];e[4]=r.que||e[4];if(r.format)e[5]=r.format;if(r.opts)e[9]=[...(e[9]||[]),...r.opts];}
   if(e[0]==='e3')out.push(...EXTRA.e3);out.push(e);if(e[0]!=='e3'&&EXTRA[e[0]])out.push(...EXTRA[e[0]]);}
  for(const e of out){const a=e[7];if(a?.dynamic)a.label=a.dynamic();}return out;}
 // Estado del catálogo: el de su ficha del índice si es la misma capacidad (mismo significado en las dos superficies).
 function catEstado(id,tone){const code=CODE_OF[id];const card=code&&$(`#professionalWorkspace .professional-index [data-entrega-code="${code}"]`);
  return card?.dataset.perlaEstado||CAT_FIXED[id]||tone;}
 window.FloorPlanPerlaEstado=Object.freeze({CODE_OF,WORD:()=>Object.fromEntries(Object.entries(WORD).map(([k,v])=>[k,T(v)])),
  openCard:code=>{const s=$(`#professionalWorkspace .professional-index [data-entrega-code="${code}"] .perla-card-selector`);if(!s)return false;s.closest('.professional-card')?.scrollIntoView({block:'center'});if(s.getAttribute('aria-pressed')!=='true'||!$('#perlaPanelT')?.checkVisibility())s.click();return true;}});
 const narrow=()=>matchMedia('(max-width:1100px)').matches;
 const bodyOf=c=>c.querySelector(':scope>.body, :scope>.bpdp-card-body');
 // Todas las acciones de la ficha, también las que otros módulos añaden fuera de su cuerpo (Reformar desde fotografía, Estudio de imágenes…)
 const actionsOf=c=>$$('button, a[href]',c).filter(b=>!b.matches('.perla-card-selector,.perla-more-btn,.perla-p2-open')&&!b.closest('.thumb')&&!b.closest('[data-panel-extra]'));
 // Vistas del proyecto preparadas y vigentes (si el proyecto cambió después, no cuentan como listas)
 const viewsReady=()=>{try{const V=window.FloorPlanProjectViews;return !!(V?.current?.()||[]).length&&V?.status?.()!=='stale';}catch{return false;}};
 function pillOf(code,card){const st=(card.querySelector('.professional-state')?.textContent||'').trim();
  if(code==='D5'){let n=0;try{n=(window.RubikE3Entregables?.catalogo?.()||[]).filter(i=>i.disponible).length;}catch{}return ['ok',tx(`${n} entregables disponibles`,`${n} deliverables available`,`${n} 项交付物可用`)];}
  if(code==='P3')return ['pend',tx('Prueba privada · no se publica','Private test · not published','私密测试 · 不发布')];
  if(code==='T1'||code==='P8'||code==='P9'){const ok3d=document.body.classList.contains('m3d')&&!/Requiere la vista 3D|Requires the 3D/.test(st);return ['pend',ok3d?tx('Se prepara al pulsar','Prepared on demand','点击时准备'):tx('Requiere la vista 3D abierta','Requires the 3D view open','需要打开三维视图')];}
  // P2 · el estado informa («5 vistas preparadas»); la acción vive aparte («Ver imágenes y opciones»).
  if(code==='P2'){if(viewsReady()){let n=5;try{n=(window.FloorPlanProjectViews?.current?.()||[]).length||5;}catch{}return ['ok',tx(`${n} vistas preparadas`,`${n} views prepared`,`已准备 ${n} 个视图`)];}return ['pend',st];}
  return [toneOf(st),st];}
 // Tono del estado (listo / al pulsar / falta): el mismo para las fichas del índice y las del catálogo.
 const toneOf=st=>/Requiere|Necesita|Requires|Needs|Sin presupuesto|No budget|Sin firma|No signature|Sin variantes|No variants|^0 de|^0 of|no disponible|not available|sin precio|without price|unpriced|\u9700\u8981|\u6ca1\u6709|\u672a\u9009|\u5c1a\u672a\u51c6\u5907|\u5c1a\u672a\u9009\u62e9|\u65e0\u4ef7\u683c/i.test(st)?'req':/Lista|Listo|Ready|disponible|available|m²|estancias|rooms|suelos|floors|\u5c31\u7eea|\u623f\u95f4|\u53ef\u4f9b|\u53ef\u53d1\u9001|\u5355\u5c42|\u5730\u9762/i.test(st)?'ok':'pend';
 function tile(card){const code=card.dataset.entregaCode;if(!REF[code])return;card.classList.add('perla-ref');const body=bodyOf(card);if(!body)return;
  // Portada honesta: es una imagen de la vivienda de ejemplo; en otro proyecto (o en P2 sin vistas preparadas) lo dice.
  const th=card.querySelector(':scope>.thumb');if(th){let ex=false;try{ex=window.FloorPlanGuideUI?.state?.()?.kind==='example';}catch{}
   const noViews=code==='P2'&&!viewsReady();const need=!ex||noViews;
   let tag=th.querySelector(':scope>.tag-ej');if(need&&!tag){tag=el('span','tag-ej perla-tag-ej',th);}
   if(tag?.classList.contains('perla-tag-ej')){if(!need)tag.remove();else{const t=tx('Ejemplo','Example','示例');if(tag.textContent!==t)tag.textContent=t;}}}
  let [k,txt]=pillOf(code,card);if(/^(T1|P8|P9)$/.test(code)&&/Requiere la vista 3D|Requires the 3D/.test(txt))k='req';card.dataset.perlaPill=k;
  let desc=body.querySelector(':scope>.perla-desc');if(!desc)desc=el('p','perla-desc',body);const d=T(REF[code][0]);if(desc.textContent!==d)desc.textContent=d;
  let meta=body.querySelector(':scope>.perla-meta');if(!meta){meta=el('div','perla-meta',body);el('span','perla-pill',meta);}
  const pill=meta.querySelector(':scope>.perla-pill');if(pill.className!=='perla-pill '+k)pill.className='perla-pill '+k;if(pill.textContent!==txt)pill.textContent=txt;
  const est=estadoOf(code,k);card.dataset.perlaEstado=est;estadoChip(meta,est,txt);
  let rec=body.querySelector(':scope>.perla-recibe');if(OUT[code]){if(!rec){rec=el('p','perla-recibe',null);desc.after(rec);}const rt=T(OUT[code][2]);if(rec.textContent!==rt)rec.textContent=rt;}else rec?.remove();
  // U9 sin duplicados: si la cabecera ya ofrece esta acción como principal, la ficha muestra otra de las suyas.
  const heroT=new Set([...document.querySelectorAll('#professionalWorkspace .hero-ent .acciones button')].map(b=>b.textContent.trim()));
  const all=actionsOf(card),own=all.filter(b=>!heroT.has(b.textContent.trim())),acts=own.length?own:all;
  // P2 con vistas listas: la acción de la tarjeta abre su ficha (imágenes y opciones), con ratón, teclado o táctil.
  let p2o=code==='P2'?body.querySelector(':scope>.perla-p2-open'):null;
  // Foco: si «Preparar vistas» tiene el foco del teclado cuando terminan las vistas, sigue siendo la acción visible hasta que
  // la persona sale de ella (no se esconde el control enfocado; el foco no cae al documento). Al salir, la tarjeta cambia.
  const pv=code==='P2'?acts.find(b=>b.dataset.route==='prepare-views'):null,keepPv=!!pv&&document.activeElement===pv;
  if(keepPv&&!pv._perlaWait){pv._perlaWait=true;pv.addEventListener('focusout',()=>{pv._perlaWait=false;tile(card);},{once:true});}
  if(code==='P2'&&viewsReady()&&!keepPv){if(!p2o){p2o=el('button','btn perla-p2-open',body);p2o.type='button';p2o.onclick=e=>{e.stopPropagation();openPanel(card);};}const t=tx('Ver imágenes y opciones','See images and options','查看图像与选项');if(p2o.textContent!==t)p2o.textContent=t;}
  else if(p2o){p2o.hidden=true;p2o.classList.remove('perla-go');p2o=null;}
  if(p2o)p2o.hidden=false;
  const pri=p2o||acts.find(b=>code==='P2'&&b.dataset.route==='prepare-views')||acts.find(b=>PRIMARY[code]?.test(b.textContent))||acts[0];
  for(const b of all)b.classList.toggle('perla-go',b===pri||!!MULTI[code]?.includes(b.dataset.route));if(p2o)p2o.classList.add('perla-go');
  let sel=body.querySelector(':scope>.perla-card-selector');
  if(!sel){sel=el('button','btn perla-card-selector professional-card-details',body,tx('Ver detalles','View details','查看详情'));sel.type='button';}
  const label=tx('Ver detalles','View details','查看详情')+' · '+code+' '+(card.querySelector('h3')?.textContent||'')+': '+txt;if(sel.getAttribute('aria-label')!==label)sel.setAttribute('aria-label',label);
  if(!sel.hasAttribute('aria-pressed'))sel.setAttribute('aria-pressed',String(selCard===card));}
 function bpdpTile(card){const m=card.id.replace('bpdpCard-','');const b=BPDP[m];if(!b)return;card.dataset.entregaCode=b[0];card.classList.add('perla-tile');
  if(!card.querySelector(':scope>.thumb')){const th=el('div','thumb',null);const i=el('img',undefined,th);i.src=b[1];i.alt='';i.loading='lazy';el('span','code',th,b[0]);card.prepend(th);}
  tile(card);}
 document.addEventListener('rubik:bpdp-card-rendered',e=>{
  if(deliverOpen()&&e.target.matches('#professionalWorkspace .professional-index .bpdp-card'))bpdpTile(e.target);
 });
 function groupHeads(index){for(const g of $$(':scope>.professional-delivery-group',index)){const s=GROUP_SUB[g.dataset.group];if(!s)continue;
  let p=g.querySelector(':scope>.perla-group-sub');if(!p){p=el('p','perla-group-sub',null);(g.querySelector(':scope>.professional-count')||g.querySelector('h2'))?.after(p);}const t=T(s);if(p.textContent!==t)p.textContent=t;
  nextOf(g);}}
 // Corte 4 · acción siguiente de cada tarea: la primera ficha que falta (rojo) y, si no hay, la primera que se prepara al
 // pulsar. Lleva el foco a su acción principal sin ejecutarla. Las herramientas no son una tarea para el cliente.
 function nextOf(g){let n=g.querySelector(':scope>.perla-group-next');if(g.dataset.group==='tools'){n?.remove();return;}
  const cards=$$(':scope>.professional-group-items>.professional-card[data-entrega-code]',g);
  // «Requiere la vista 3D abierta» (P8, P9, T1) es una condición del momento, no una pieza que falte: cuenta como «se prepara».
  // Una ficha «lista» cuya lista de piezas tiene huecos (P7 sin vistas ni superficies) tampoco está lista para entregar.
  const only3d=x=>/^(T1|P8|P9)$/.test(x.dataset.entregaCode)&&/Requiere la vista 3D|Requires the 3D/.test(x.querySelector('.perla-pill')?.textContent||'');
  const tone=x=>{const k=x.dataset.perlaPill;if(k==='req')return only3d(x)?'pend':'req';if(k==='ok'&&x.querySelector('.dossier-checklist .is-missing'))return 'pend';return k;};
  const c=cards.find(x=>tone(x)==='req')||cards.find(x=>tone(x)==='pend');
  if(!n){n=el('button','btn perla-group-next',null);n.type='button';(g.querySelector(':scope>.perla-group-sub')||g.querySelector('h2'))?.after(n);
   n.onclick=()=>{const t=$(`#professionalWorkspace .professional-index [data-entrega-code="${n.dataset.code}"]`);if(!t)return;t.scrollIntoView({block:'center'});
    const a=t.querySelector('.perla-go:not(:disabled)')||t.querySelector('button[data-route]:not(:disabled)')||t.querySelector('.perla-card-selector');a?.focus({preventScroll:true});};}
  // P8/P9 llevan el título del módulo BPDP, que solo existe en español: el botón usa su nombre corto traducido.
  const name=c&&(NEXT_NAMES[c.dataset.entregaCode]?T(NEXT_NAMES[c.dataset.entregaCode]):c.querySelector('h3')?.textContent||'');
  const text=c?tx('Siguiente: ','Next: ','下一步：')+name+' · '+c.dataset.entregaCode:tx('Todo listo en esta tarea','Everything ready in this task','此任务已全部就绪');
  if(n.textContent!==text)n.textContent=text;n.disabled=!c;n.dataset.code=c?.dataset.entregaCode||'';n.dataset.tone=c?tone(c):'ok';}
 const NEXT_NAMES={P8:Q('Blueprint 3D','Blueprint 3D'),P9:Q('Despiece 3D','Exploded 3D')};
 const HERO_NAMES={D1:['ficha','area schedule','面积表'],D2:['lámina','sheet','图纸'],P1:['presentación 3D','3D presentation','三维演示'],P5:['material board','material board','材料板'],P7:['archivo para tu cliente','client file','客户文件'],P2:['imágenes','images','图像'],D3:['dossier del proyecto','project dossier','项目档案'],S1:['precios del presupuesto','budget prices','预算价格'],P4:['plan de obra','construction plan','施工计划']};
 const joinList=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+tx(' y ',' and ','和')+a[a.length-1];
 function heroList(){const ul=$('#professionalWorkspace .hero-ent .listo');if(!ul)return;const g={ok:[],pend:[],req:[]};
  for(const[code,n]of Object.entries(HERO_NAMES)){const c=$(`#professionalWorkspace .professional-index [data-entrega-code="${code}"]`);if(c)g[c.dataset.perlaPill||'pend'].push(T(n));}
  const rows=[['ok',tx('Listo','Ready','就绪')],['pend',tx('Al pulsar','On demand','点击时')],['req',tx('Falta','Missing','缺少')]].filter(([k])=>g[k].length);
  const sig=JSON.stringify([rows,g]);if(ul.dataset.sig===sig)return;ul.dataset.sig=sig;ul.replaceChildren();
  for(const[k,l]of rows){const li=el('li',undefined,ul);el('span','perla-pill '+k,li,l);const t=joinList(g[k]);el('span',undefined,li,t.charAt(0).toUpperCase()+t.slice(1));}}
 // Panel (escritorio: lateral fijo; teléfono y tableta: hoja inferior sobre un velo)
 let selCard=null,lastMirror=null,returnCard=null;
 const deskPanel=()=>$('#professionalWorkspace .mesa .panel');
 function velo(){const mesa=$('#professionalWorkspace .mesa');if(!mesa)return null;let v=mesa.querySelector(':scope>.perla-velo');if(!v){v=el('div','perla-velo',mesa);v.hidden=true;v.onclick=()=>closePanel(true);}return v;}
 function emptyPanel(p){p.replaceChildren();const h=el('h3','vacio-panel',p,tx('Elige un entregable','Choose a deliverable','选择交付物'));el('p','perla-vacio-txt',h,tx('Verás aquí qué recibirá tu cliente, su estado y sus opciones, sin salir de Entregar.','Here you will see what your client will receive, its status and its options, without leaving Deliver.','在此查看客户将收到的内容、其状态和选项，无需离开交付。'));p.removeAttribute('aria-labelledby');}
 function pressed(){for(const s of $$('#professionalWorkspace .perla-ref .perla-card-selector'))s.setAttribute('aria-pressed',String(s.closest('.perla-ref')===selCard));}
 // restore=true: la ficha vuelve a abrirse tras repintar Entregar (volver de un diálogo): se conserva la posición, sin desplazar.
 function openPanel(card,restore=false){const p=deskPanel();if(!p||!card)return;selCard=card;pressed();const code=card.dataset.entregaCode,r=REF[code]||[];
  const head=el('div','panel-h');el('span','code perla-panel-code',head,code);const h=el('h2',undefined,head,card.querySelector('h3')?.textContent||'');h.id='perlaPanelT';
  const x=el('button','panel-x',head,'✕');x.type='button';x.setAttribute('aria-label',tx('Volver al índice','Return to index','返回索引'));x.onclick=()=>closePanel(true);
  const b=el('div','panel-b');if(code==='P2')el('h3','perla-panel-sec',b,tx('Vistas del proyecto','Project views','项目视图'));const th=card.querySelector(':scope>.thumb');if(th){const prev=el('div','prev',b),c=th.cloneNode(true);c.querySelector('.code')?.remove();c.querySelectorAll('img').forEach(i=>i.loading='eager');prev.append(c);}
  if(r[0])el('p','perla-panel-desc',b,T(r[0]));
  const seen=new Set();const pillTxt=card.querySelector('.perla-pill')?.textContent.trim();for(const n of $$('p:not(.perla-desc):not(.perla-pill):not(.perla-recibe), figcaption, small',card)){const t=n.textContent.trim();if(!t||t===pillTxt||seen.has(t)||n.closest('.perla-meta,.thumb,[data-panel-extra]'))continue;if(code==='P2'&&(/^\d+ (vistas preparadas|views prepared)\.?$/.test(t)||/^\d+ (vistas reales preparadas|real views prepared) · /.test(t)||/^Propuesta visual|^Illustrative visual|^Visual proposal/.test(t)))continue;seen.add(t);el('p','perla-panel-more',b,t);}
  // Contenido propio de una tarjeta para su ficha (p. ej. §10 FOT-01: casos con su ejemplo): se copia entero, con imágenes;
  // sus botones funcionan por delegación en el módulo que los crea. Los id se pasan a data-panel-id (sin duplicados).
  if(code==='P2'&&$$('[data-panel-extra]',card).length)el('h3','perla-panel-sec',b,tx('Reformar desde fotografía','Renovate from a photo','从照片改造'));
  for(const x of $$('[data-panel-extra]',card)){const cl=x.cloneNode(true);for(const n of [cl,...cl.querySelectorAll('[id]')]){if(n.id){n.dataset.panelId=n.id;n.id='';}}if(cl.tagName==='DETAILS')cl.open=true;if(code==='P2'){const sm=cl.querySelector(':scope>summary');if(sm)sm.textContent=tx('Dos casos con ejemplo','Two cases with examples','两个示例');}b.append(cl);}
  const dl=el('dl',undefined,b);const row=(k,v,node)=>{el('dt',undefined,dl,k);const dd=el('dd',undefined,dl);node?dd.append(node):dd.textContent=v;};
  row(tx('Estado','Status','状态'),null,card.querySelector('.perla-pill')?.cloneNode(true));
  if(r[1])row(tx('Necesita','Needs','需要'),T(r[1]));
  if(OUT[code]){row(tx('Tu cliente recibe','Your client receives','Your client receives'),T(OUT[code][0]));if(!CARD_META[card.dataset.module||''])row(tx('Cómo lo recibe','How they receive it','How they receive it'),T(OUT[code][1]));}
  {const nx=$$('.perla-go',card).map(b=>b.textContent.trim()).filter(Boolean);if(nx.length)row(tx('Siguiente paso','Next step','Next step'),nx.join(' · '));}
  const m=CARD_META[card.dataset.module||''];if(m)row(tx('Formato','Format','格式'),T(m[0]));
  if(r[2])row(tx('Imagen','Image','图像'),T(r[2]));
  row(tx('Al cerrar','On close','关闭后'),tx('Vuelves a esta tarjeta del índice','You return to this index card','返回此索引卡片'));
  const f=el('div','panel-f');const acts=actionsOf(card);const p2r=code==='P2'&&viewsReady();
  const isPri=a=>p2r?a.dataset.route==='images':a.classList.contains('perla-go');acts.sort((a,c)=>(isPri(c)?1:0)-(isPri(a)?1:0));
  for(const a of acts){const label=p2r&&a.dataset.route==='prepare-views'?tx('Volver a preparar las vistas','Prepare the views again','重新准备视图'):a.textContent.trim();const mb=el('button','btn'+(isPri(a)?' primary':''),f,label);mb.type='button';mb.disabled=!!a.disabled;mb.dataset.perlaMirror=a.dataset.route||a.id||'';
   // En teléfono y tableta la hoja se cierra antes de lanzar la acción (no queda un velo encima); al volver, foco en la ficha.
   mb.onclick=()=>{lastMirror={text:mb.textContent,route:mb.dataset.perlaMirror};if(narrow()){returnCard=card;closePanel(false);}
   a.perlaActionOrigin=narrow()?card.querySelector('.perla-card-selector'):mb;
   try{a.click();}finally{delete a.perlaActionOrigin;}
  };}
  p.replaceChildren(head,b,f);p.setAttribute('aria-labelledby','perlaPanelT');p.tabIndex=-1;p.hidden=false;p.classList.add('perla-panel-open');
  const v=velo();if(v)v.hidden=!narrow();p.focus({preventScroll:true});if(!narrow()&&!restore)p.scrollIntoView({block:'nearest'});}
 function closePanel(focus){const p=deskPanel(),c=selCard;selCard=null;lastMirror=null;pressed();if(p){emptyPanel(p);p.classList.remove('perla-panel-open');}const v=velo();if(v)v.hidden=true;
  if(focus&&c?.isConnected)c.querySelector('.perla-card-selector')?.focus({preventScroll:true});}
 document.addEventListener('rubik:leave-deliver',()=>{closePanel(false);returnCard=null;catFocus=null;});
 // Toda la ficha (su selector cubre la tarjeta) abre el panel; el de Codex no llega a ejecutarse: este lo sustituye.
 document.addEventListener('click',e=>{const s=e.target.closest?.('#professionalWorkspace .perla-ref .perla-card-selector');if(!s)return;e.stopPropagation();e.preventDefault();
  const c=s.closest('.perla-ref');if(selCard===c&&deskPanel()?.classList.contains('perla-panel-open'))closePanel(true);else openPanel(c);},true);
 document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!selCard||document.querySelector('dialog[open]'))return;const p=deskPanel();
  if(narrow()||p?.contains(document.activeElement)||selCard.contains(document.activeElement)){e.preventDefault();e.stopPropagation();closePanel(true);}},true);
 // Al cerrar el generador, el panel se actualiza (el estado pudo cambiar) y el foco vuelve a su botón.
 document.addEventListener('close',()=>setTimeout(()=>{if(!selCard&&returnCard&&!document.querySelector('dialog[open]')){const c=returnCard,a=document.activeElement;returnCard=null;
   if(c.isConnected&&(!a||a===document.body||a.offsetParent===null||!a.isConnected))c.querySelector('.perla-card-selector')?.focus({preventScroll:true});return;}
  if(!selCard||!deliverOpen()||document.querySelector('dialog[open]'))return;
  // Entregar se repinta al cerrar algunos generadores (y lleva el foco a su título): se recupera la ficha por su código.
  if(!selCard.isConnected){const n=$(`#professionalWorkspace .professional-index [data-entrega-code="${selCard.dataset.entregaCode}"]`);if(n)selCard=n;}
  const a=document.activeElement;if(a&&a!==document.body&&a.id!=='professionalTitle'&&a!==deskPanel()&&a.offsetParent!==null&&a.isConnected)return;const t=lastMirror;
  if(selCard.isConnected)openPanel(selCard,true);const bs=[...(deskPanel()?.querySelectorAll('.panel-f .btn')||[])],mb=t&&(bs.find(b=>t.route&&b.dataset.perlaMirror===t.route)||bs.find(b=>b.textContent===t.text));(mb||deskPanel())?.focus({preventScroll:true});},60),true);
 // Barra inferior del teléfono: el producto ya tiene la suya (.professional-dock, mismo atajo de P7); solo cambia su color.
 function maqueta(index){
  for(const c of $$('#professionalWorkspace .professional-index .professional-card[data-entrega-code]'))if(c.querySelector(':scope>.thumb'))tile(c);
  for(const c of $$('#professionalWorkspace .professional-index .bpdp-card'))bpdpTile(c);
  groupHeads(index);heroList();
  const e3=index.querySelector(':scope>.professional-full-catalog>summary');if(e3){const t=tx('Preparación directa · entregables profesionales (E3)','Direct preparation · professional deliverables (E3)','直接准备 · 专业交付物 (E3)');if(e3.textContent!==t)e3.textContent=t;}
  const p=deskPanel();if(p&&!selCard&&!p.querySelector('.perla-vacio-txt'))emptyPanel(p);
  if(selCard&&!selCard.isConnected){const code=selCard.dataset.entregaCode;const n=$(`#professionalWorkspace .professional-index [data-entrega-code="${code}"]`);selCard=n||null;if(!n)closePanel(false);else pressed();}
  // Si Entregar se repintó con el panel abierto, el panel vuelve con su ficha (mismo contenido actualizado).
  if(selCard&&p&&!p.querySelector('.perla-panel-code'))openPanel(selCard,true);}

 // ── Aplicar al pintar Entregar (idempotente; no reordena lo que ya está en su sitio) ──
 let pending=false;
 function apply(){pending=false;if(!deliverOpen())return;const index=$('#professionalWorkspace .professional-index');if(!index)return;
  mo.disconnect();try{maqueta(index);compactIndex();buildCatalog(index);}finally{mo.observe(document.body,{childList:true,subtree:true});}}
 // Home · «Módulos para tu trabajo»: la misma ficha compacta. El detalle conserva qué es, qué no es y sus condiciones
 // (privacidad y créditos incluidos); estado, título, acción y el aviso que condiciona la acción siguen a la vista.
 let homePending=false;
 function compactHome(){homePending=false;const lis=$$('.welcome-modules-grid > li.ai-service:not([data-perla-compact])');if(!lis.length)return;
  mo.disconnect();try{for(const li of lis){const more=li.querySelector(':scope>.ai-service-more');const details=[li.querySelector(':scope>.ai-service-what'),...(more?$$(':scope>p',more):[])].filter(Boolean);
   compact(li,{details});if(more)more.hidden=true;}}finally{mo.observe(document.body,{childList:true,subtree:true});}}
 const mo=new MutationObserver(()=>{if(!pending&&deliverOpen()){pending=true;requestAnimationFrame(apply);}
  if(!homePending&&document.querySelector('.welcome-modules-grid > li.ai-service:not([data-perla-compact])')){homePending=true;requestAnimationFrame(compactHome);}});
 mo.observe(document.body,{childList:true,subtree:true});compactHome();
 // Al volver de un diálogo el foco regresa a la ficha del catálogo; si Entregar se repintó, se recupera por id.
 let launched=null;
 document.addEventListener('close',()=>setTimeout(()=>{if(!deliverOpen()||!catOpen||!catFocus)return;if(document.querySelector('dialog[open]'))return;
  const a=document.activeElement,mine=$(`[data-perla-action="${catFocus}"]`);
  if(mine&&(launched===catFocus||!a||a===document.body||!a.isConnected)){mine.focus({preventScroll:true});mine.scrollIntoView({block:'nearest'});}launched=null;},60),true);
 new MutationObserver(()=>setTimeout(()=>{$('#perlaCatToggle')?._paint?.(true);for(const t of $$('.perla-more-btn'))t._label?.();if(deliverOpen()){const i=$('#professionalWorkspace .professional-index');if(i){mo.disconnect();try{maqueta(i);if(selCard)openPanel(selCard);}finally{mo.observe(document.body,{childList:true,subtree:true});}}}},0)).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});

 // Revisión 27/11 · sin tarjetas aisladas: si la última fila de una cuadrícula queda incompleta, sus tarjetas se reparten el
 // ancho de la fila (con auto-fill las columnas dependen del ancho, por eso se mide la cuadrícula real y se recalcula al cambiar).
 // Solo se mide de nuevo si cambian el ancho o las tarjetas visibles: medir encoge un instante las últimas, y Firefox compensa ese
 // encogimiento desplazando la página bajo el puntero (el clic caía fuera del botón).
 const filled=new WeakMap();
 function fillRows(){for(const g of document.querySelectorAll('#professionalWorkspace[data-area=deliver] .cards')){
   const items=[...g.children].filter(c=>c.getClientRects().length&&getComputedStyle(c).display!=='none'),width=g.getBoundingClientRect().width+(g.closest('.mesa')?'m':''),seen=filled.get(g);
   if(seen&&seen.width===width&&seen.view===innerWidth&&seen.items.length===items.length&&seen.items.every((c,i)=>c===items[i]&&c.style.gridColumn===seen.spans[i]))continue;
   for(const c of items){c.style.gridColumn='';delete c.dataset.perlaFill;}
   const keep=()=>filled.set(g,{width,view:innerWidth,items,spans:items.map(c=>c.style.gridColumn)});keep();
   const cols=getComputedStyle(g).gridTemplateColumns.split(' ').filter(Boolean).length;if(cols<2||!items.length)continue;
   const r=items.length%cols;if(!r)continue;const last=items.slice(-r),base=Math.floor(cols/r);let extra=cols-base*r;
   for(const c of last){const span=base+(extra>0?1:0);if(extra>0)extra--;c.style.gridColumn='span '+span;c.dataset.perlaFill=String(span);}keep();}}
 let fillQ=0;const fillSoon=()=>{if(fillQ)return;fillQ=requestAnimationFrame(()=>{fillQ=0;fillRows();});};
 new MutationObserver(fillSoon).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class']});addEventListener('resize',fillSoon);
})();
