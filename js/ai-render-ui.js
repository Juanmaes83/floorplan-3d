/* Phase B2: AI render from a real Rubik view. The professional picks one prepared view (FloorPlanProjectViews) and a
   style; the image alone goes to this deployment's /api/render, which calls OpenAI with a fixed prompt that keeps the
   view's geometry. The result is shown next to the real view and labelled as AI-generated everywhere. The project is
   never sent and never changed: Rubik's geometry stays the authority, the AI only changes one picture. Results live
   in memory for this session. Access token: stored only in this browser (it matches RUBIK_RENDER_TOKEN in Vercel). */
(function(){
 'use strict';
 const app=window.FloorPlanApp;if(!app||!window.FloorPlanProjectViews)return;
 const tx=(es,en,zh)=>({es,en,zh})[typeof LANG==='string'?LANG:'es']||es;
 const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;parent?.append(n);return n;};
 const TOKEN_KEY='rubik-render-token',ENDPOINT='api/render';
 // Catálogo canónico (js/render-styles.js): las etiquetas y los ids son los mismos que en la API y en Home.
 const STYLES=()=>window.RubikRenderStyles.STYLES.map(s=>[s.id,tx(s.es,s.en,s.zh)]);
 // B8: alternatives of finishes, from the server's closed lists (api/render.js FLOORS/WALLS). Empty = keep as is.
 const FLOORS=()=>[['',tx('Sin cambiar','Keep as is','保持不变')],['light-oak',tx('Roble claro','Light oak','浅色橡木')],['walnut',tx('Nogal','Walnut','胡桃木')],['microcement',tx('Microcemento','Microcement','微水泥')],['marble',tx('Mármol blanco','White marble','白色大理石')],['terrazzo',tx('Terrazo','Terrazzo','水磨石')],['large-tile',tx('Porcelánico gran formato','Large-format porcelain','大板瓷砖')]];
 const WALLS=()=>[['',tx('Sin cambiar','Keep as is','保持不变')],['white',tx('Blanco mate','Matte white','哑光白')],['warm-white',tx('Blanco cálido','Warm white','暖白')],['sage',tx('Verde salvia','Sage green','鼠尾草绿')],['sand-plaster',tx('Estuco arena','Sand plaster','沙色灰泥')],['grey-blue',tx('Gris azulado','Grey blue','灰蓝')]];
 const nameOf=(list,k)=>list().find(x=>x[0]===k)?.[1]||'';
 // IMG-02: what this image consumed, as the provider reported it; a cost only when the owner configured the tariff.
 const usageText=r=>{const n=v=>Number(v).toLocaleString('es-ES'),t=r?.usage?.totalTokens??((r?.usage?.inputTokens??0)+(r?.usage?.outputTokens??0)||null);
  if(!t)return tx('El proveedor no ha informado del consumo de esta imagen.','The provider did not report the usage of this image.','提供方未报告此图片的用量。');
  const c=r.cost&&Number.isFinite(r.cost.amount)?tx(' · coste estimado ',' · estimated cost ',' · 估算费用 ')+r.cost.amount.toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:4})+' US$ '+tx('(según la tarifa configurada)','(per the configured tariff)','（按配置的费率）'):'';
  return tx('Consumo de esta imagen: ','Usage of this image: ','此图片用量：')+n(t)+' tokens'+c;};
 const finishText=r=>[r.floor&&tx('Suelo: ','Floor: ','地面：')+nameOf(FLOORS,r.floor),r.walls&&tx('Paredes: ','Walls: ','墙面：')+nameOf(WALLS,r.walls)].filter(Boolean).join(' · ');
 const ERRORS=()=>({stale:tx('La vista ya no corresponde al proyecto abierto (cambió la revisión, la planta o el proyecto, o hay una captura más reciente): no se ha enviado nada. Vuelve a capturar la vista en Render.','The view no longer matches the open project (the revision, level or project changed, or there is a newer capture): nothing was sent. Capture the view again in Render.','视图已不再对应当前项目：未发送任何内容。'),
  'stale-use':tx('La vista ya no corresponde al proyecto abierto (cambió la revisión, la planta o el proyecto): esta imagen no se descarga ni se usa. Vuelve a capturar la vista en Render.','The view no longer matches the open project (the revision, level or project changed): this image is not downloaded or used. Capture the view again in Render.','视图已不再对应当前打开的项目（版本、楼层或项目已更改）：此图片不会被下载或使用。请在渲染中重新捕获视图。'),
  'stale-reply':tx('El proyecto cambió mientras se generaba la imagen: la respuesta no se guarda ni se compara. Vuelve a capturar la vista en Render.','The project changed while the image was generated: the reply is not kept or compared. Capture the view again in Render.','生成期间项目已更改：不保存该结果。'),disabled:tx('El Render IA está desactivado en este servidor. Lo activa el propietario cuando estén fijados los límites de gasto.','AI render is turned off on this server. The owner turns it on once spending limits are set.','此服务器已关闭 AI 渲染。'),origin:tx('Esta petición no viene de RUBIK y se ha rechazado.','This request does not come from RUBIK and was refused.','该请求并非来自 RUBIK，已被拒绝。'),limit:tx('Se ha alcanzado el límite de renders de este periodo. Vuelve a intentarlo más tarde.','The render limit for this period has been reached. Try again later.','已达到本时段的渲染上限，请稍后再试。'),finish:tx('Acabado no válido.','Invalid finish.','材料无效。'),'not-configured':tx('El Render IA no está configurado en este servidor. Añade OPENAI_API_KEY y RUBIK_RENDER_TOKEN en las variables de entorno de Vercel.','AI render is not configured on this server. Add OPENAI_API_KEY and RUBIK_RENDER_TOKEN to the Vercel environment variables.','此服务器未配置 AI 渲染。'),token:tx('El código de acceso no es correcto.','The access code is not correct.','访问码不正确。'),style:tx('Estilo no válido.','Invalid style.','风格无效。'),image:tx('La imagen de la vista no es válida.','The view image is not valid.','视图图片无效。'),'provider-rate-limit':tx('OpenAI ha limitado las peticiones. Espera un momento y vuelve a intentarlo.','OpenAI rate-limited the request. Wait a moment and try again.','OpenAI 限流，请稍后重试。'),'provider-rejected':tx('OpenAI ha rechazado esta imagen.','OpenAI rejected this image.','OpenAI 拒绝了此图片。'),'provider-unreachable':tx('No se pudo contactar con OpenAI.','OpenAI could not be reached.','无法连接 OpenAI。'),'provider-error':tx('OpenAI no pudo generar la imagen.','OpenAI could not generate the image.','OpenAI 无法生成图片。'),'provider-empty':tx('OpenAI no devolvió ninguna imagen.','OpenAI returned no image.','OpenAI 未返回图片。'),unavailable:tx('El Render IA no está disponible en este servidor (la función /api/render no existe aquí).','AI render is not available on this server (/api/render does not exist here).','此服务器不提供 AI 渲染。')});
 const results=new Map();let consent=false;
 // Corte 2 · disponibilidad: lo que respondió el servicio en ESTA sesión (nunca se sondea: una llamada sin código cuenta
 // como intento fallido en el servidor y una con código puede gastar). 'unknown' hasta el primer intento del usuario.
 let availability={state:'unknown',code:null,at:null};const seen=(state,code)=>{availability={state,code,at:new Date().toISOString()};};
 const token=()=>{try{return localStorage.getItem(TOKEN_KEY)||'';}catch{return '';}};
 const setToken=v=>{try{v?localStorage.setItem(TOKEN_KEY,v):localStorage.removeItem(TOKEN_KEY);}catch{}};
 const key=(viewId,style,floor='',walls='')=>[app.entryId,app.project.id,FloorPlanGuide.revision(app.project),viewId,style,floor||'',walls||''].join('|');
 async function jpeg(src){const img=new Image();img.src=src;await img.decode();const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0);return c.toDataURL('image/jpeg',.9);}
 // Only the image of the view and the style key leave the browser.
 async function render(view,style,{floor='',walls=''}={}){
  // Corte 2 · vigencia: quien abre el diálogo puede dar view.isCurrent() (entrada, proyecto, planta, revisión y captura
  // congeladas). Se comprueba al confirmar el envío y al recibir la respuesta: una fuente obsoleta no sale del navegador
  // y una respuesta que llega tarde no se guarda ni se compara.
  const stale=()=>typeof view.isCurrent==='function'&&!view.isCurrent();
  if(stale())throw Error(ERRORS().stale);
  const k=key(view.id,style,floor,walls);if(results.has(k))return results.get(k);
  // Only the image, the style and (when chosen) the finish keys leave the browser.
  const body={style,image:await jpeg(view.dataUrl)};if(stale())throw Error(ERRORS().stale);if(view.scene==='facade')body.scene='facade';else{if(floor)body.floor=floor;if(walls)body.walls=walls;} // ENT-13: fachada → prompt exterior cerrado del servidor
  let r;try{r=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','x-rubik-render-token':token()},body:JSON.stringify(body)});}
  catch{seen('error','provider-unreachable');throw Error(ERRORS()['provider-unreachable']);}
  if(r.status===404){seen('error','unavailable');throw Error(ERRORS().unavailable);}
  const out=await r.json().catch(()=>null);
  if(!r.ok||!out?.image?.startsWith('data:image/')){seen('error',out?.error||'provider-error');throw Error(ERRORS()[out?.error]||ERRORS()['provider-error']);}
  seen('ok',null);
  if(stale())throw Error(ERRORS()['stale-reply']);
  const result={viewId:view.id,label:view.label,style,floor:view.scene==='facade'?null:floor||null,walls:view.scene==='facade'?null:walls||null,scene:view.scene==='facade'?'facade':null,image:out.image,original:view.dataUrl,model:out.model||null,usage:out.usage||null,cost:out.cost||null,generatedAt:out.generatedAt||new Date().toISOString()};results.set(k,result);return result;
 }
 // Download: the AI image in the delivery format, saying in its own band that it is AI-generated and orientative.
 // valid (opcional): se comprueba DESPUÉS de componer y justo antes de entregar el archivo; si falla, no sale nada.
 async function download(result,valid){
  const snap=window.FloorPlanBrandUI?.snapshot()||null,p=snap?.profile;
  const data=FloorPlanDeliveryImage.content({title:snap?.title||(typeof nm==='function'?nm(app.project.name):app.project.name),view:tx('Render IA · ','AI render · ','AI 渲染 · ')+result.label,detail:finishText(result)||undefined,rooms:[],brand:p&&p.name?{name:p.name,logo:p.logo,contact:''}:null});
  data.note=tx('Imagen generada por IA a partir de la vista real del proyecto · orientativa, puede alterar detalles','AI-generated image from the project\'s real view · orientative, details may differ','根据项目真实视图生成的 AI 图片 · 仅供参考');
  const out=await FloorPlanDeliveryImage.compose({image:result.image,format:'landscape',layout:'band',data});
  if(typeof valid==='function'&&!valid())throw Error(ERRORS()['stale-use']);
  const a=document.createElement('a');a.href=out.dataUrl;a.download=`rubik-sota-render-ia-${String(result.label).normalize('NFD').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'').toLowerCase()||'vista'}.png`;a.click();return out;
 }
 // Dialog: what is sent and where, the access code, the style, then real view vs AI render side by side.
 const dialog=el('dialog',undefined,document.body,'ai-render-dialog');dialog.id='aiRenderDialog';dialog.setAttribute('aria-labelledby','aiRenderTitle');let current=null,returnFocus=null;
 // opts.style: estilo canónico con el que se abre (p. ej. el elegido en el flujo de Render); el usuario puede cambiarlo.
 // Corte 2 · vigencia al USAR un resultado (descargar, 2K/4K, volver a una alternativa): si la vista ya no es la del proyecto
 // abierto, el resultado se retira de la vista y no se descarga (la banda llevaría el título del proyecto abierto ahora).
 // Además, el resultado debe seguir registrado con la clave vigente (entrada, proyecto y revisión abiertos ahora).
 const vigente=r=>!r||results.get(key(r.viewId,r.style,r.floor,r.walls))===r;
 const usable=r=>{if((typeof current?.isCurrent==='function'&&!current.isCurrent())||!vigente(r)){draw(null,ERRORS()['stale-use']);return false;}return true;};
 // Carrera de la espera: componer o reescalar tarda. Cada apertura y cada cierre del diálogo abren una sesión nueva; una
 // operación recuerda al pulsar la vista y la sesión que la iniciaron y se vuelve a validar justo antes de entregar el
 // archivo (mismo diálogo abierto, misma vista vigente, resultado vigente). Si el diálogo ya es otro, no se toca su contenido.
 let session=0;
 const begin=r=>{const view=current,s=session,same=()=>s===session&&dialog.open&&current===view;
  return {same,ok:()=>same()&&(typeof view?.isCurrent!=='function'||view.isCurrent())&&vigente(r),refuse:()=>{if(same())draw(null,ERRORS()['stale-use']);}};};
 function open(view,opts={}){session++;current=view;returnFocus=document.activeElement;draw();const st=window.RubikRenderStyles?.canonical(opts.style);if(st)dialog.querySelector('#aiRenderStyle').value=st;dialog.showModal();dialog.querySelector('select,input,button')?.focus();}
 function draw(result=null,error=''){
  dialog.replaceChildren();const head=el('div',undefined,dialog,'ai-render-head');const h=el('h2',tx('Render IA · ','AI render · ','AI 渲染 · ')+current.label,head);h.id='aiRenderTitle';
  const close=el('button',tx('Cerrar','Close','关闭'),head,'btn');close.type='button';close.id='aiRenderClose';close.onclick=()=>dialog.close();
  const note=el('p',undefined,dialog,'ai-render-note');note.id='aiRenderConsent';note.textContent=tx('Se envía sólo la imagen de esta vista a OpenAI a través del servidor de Rubik para generar una versión fotorrealista. No se envían el proyecto, la ubicación ni tus datos. El coste se carga en la cuenta de OpenAI configurada. El resultado es orientativo y puede alterar detalles: la geometría válida es la del proyecto.','Only this view\'s image is sent to OpenAI through Rubik\'s server to create a photorealistic version. The project, location and your details are not sent. The cost is charged to the configured OpenAI account. The result is orientative and may alter details: the valid geometry is the project\'s.','仅将此视图图片经 Rubik 服务器发送给 OpenAI 生成写实版本，不发送项目、位置或您的数据。费用计入已配置的 OpenAI 账户。结果仅供参考。');
  const form=el('div',undefined,dialog,'ai-render-form');
  const tl=el('label',undefined,form);el('span',tx('Código de acceso','Access code','访问码'),tl);const ti=el('input',undefined,tl);ti.type='password';ti.id='aiRenderToken';ti.autocomplete='off';ti.value=token();ti.placeholder=tx('El valor de RUBIK_RENDER_TOKEN','The RUBIK_RENDER_TOKEN value','RUBIK_RENDER_TOKEN 的值');
  const sl=el('label',undefined,form);el('span',tx('Estilo','Style','风格'),sl);const ss=el('select',undefined,sl);ss.id='aiRenderStyle';for(const [k,l] of STYLES()){const o=el('option',l,ss);o.value=k;}if(result)ss.value=result.style;
  const fl=el('label',undefined,form);el('span',tx('Alternativa de suelo (opcional)','Floor alternative (optional)','地面替代（可选）'),fl);const fs=el('select',undefined,fl);fs.id='aiRenderFloor';for(const [k,l] of FLOORS()){const o=el('option',l,fs);o.value=k;}fs.value=result?.floor||'';
  const wl=el('label',undefined,form);el('span',tx('Alternativa de paredes (opcional)','Wall alternative (optional)','墙面替代（可选）'),wl);const ws=el('select',undefined,wl);ws.id='aiRenderWalls';for(const [k,l] of WALLS()){const o=el('option',l,ws);o.value=k;}ws.value=result?.walls||'';
  if(current?.scene==='facade'){fl.hidden=wl.hidden=true;fs.value=ws.value='';el('p',tx('Vista exterior (fachada o acceso): el servidor usa su instrucción cerrada de exterior, que conserva forma, huecos, escala, rótulos existentes y la relación con la acera. Las alternativas de suelo y paredes son de interior y no se aplican.','Exterior view (façade or access): the server uses its closed exterior instruction, which keeps form, openings, scale, existing signs and the relation to the pavement. Floor and wall alternatives are for interiors and do not apply.','\u5916\u90e8\u89c6\u56fe'),form,'ai-render-note').id='aiRenderFacadeNote';}
  const ok=el('label',undefined,form,'ai-render-consent');const cb=el('input',undefined,ok);cb.type='checkbox';cb.id='aiRenderAgree';cb.checked=consent;el('span',tx('Entiendo qué se envía y que el resultado es una imagen IA orientativa.','I understand what is sent and that the result is an orientative AI image.','我了解发送内容，且结果为参考性 AI 图片。'),ok);
  const go=el('button',tx('Generar render IA','Generate AI render','生成 AI 渲染'),form,'btn primary');go.type='button';go.id='aiRenderGo';
  const status=el('p',error,dialog,'ai-render-status');status.id='aiRenderStatus';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const compare=el('div',undefined,dialog,'ai-render-compare');
  const fig=(src,cap,cls)=>{const f=el('figure',undefined,compare,cls);const i=el('img',undefined,f);i.src=src;i.alt=cap;el('figcaption',cap,f);return f;};
  fig(current.dataUrl,tx('Vista real del proyecto','Real project view','项目真实视图'),'is-real');
  if(result){fig(result.image,tx('Render IA (orientativo)','AI render (orientative)','AI 渲染（参考）')+(finishText(result)?' · '+finishText(result):''),'is-ai');const u=el('p',usageText(result),dialog,'ai-render-usage');u.id='aiRenderUsage';const dl=el('button',tx('Descargar render IA','Download AI render','下载 AI 渲染'),dialog,'btn');dl.type='button';dl.id='aiRenderDownload';dl.onclick=async()=>{if(!usable(result))return;const op=begin(result);dl.disabled=true;try{await download(result,op.ok);}catch(e){if(op.same())draw(null,e.message);}finally{dl.disabled=false;}};
   // §3 · descargas 2K y 4K del render tal cual (sin banda), con su etiqueta nativa o reescalada y los píxeles reales del archivo.
   const hi=el('div',undefined,dialog,'ai-render-hires');hi.id='aiRenderHires';const note=el('p','',hi,'ai-render-hires-note');note.hidden=true;
   const img=new Image();img.onload=()=>{for(const o of RubikRenderResolution.options(img.naturalWidth,img.naturalHeight,typeof LANG==='string'?LANG:'es')){const b=el('button',tx('Descargar ','Download ','下载 ')+o.label,hi,'btn');b.type='button';b.id='aiRenderDownload-'+o.key;b.dataset.native=String(o.native);
    b.onclick=async()=>{if(!usable(result))return;const op=begin(result);b.disabled=true;try{const f=await RubikRenderResolution.exportPng(result.image,o);if(!op.ok()){op.refuse();return;}const a=document.createElement('a');a.href=URL.createObjectURL(f.blob);a.download=`rubik-sota-render-ia-${result.style}-${o.key}-${f.width}x${f.height}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
     note.hidden=false;note.textContent=tx('Archivo descargado: ','Downloaded file: ','已下载文件：')+`${f.width} × ${f.height} px · `+(f.native?tx('nativo','native','原生'):tx('reescalado desde ','upscaled from ','放大自 ')+`${img.naturalWidth} × ${img.naturalHeight}`)+'. '+tx('Los pequeños detalles de tu proyecto en alta resolución 2K–4K.','The small details of your project in 2K–4K high resolution.','以 2K–4K 高分辨率呈现项目细节。');}
     catch{note.hidden=false;note.textContent=tx('No se pudo preparar el archivo en esta resolución.','The file could not be prepared at this resolution.','无法以此分辨率准备文件。');}finally{b.disabled=false;}};}};img.src=result.image;}
  // Every alternative generated for this view in this session, to compare and go back to one.
  const others=[...results.entries()].filter(([k,r])=>r.viewId===current.id&&k===key(r.viewId,r.style,r.floor,r.walls));
  if(others.length>1||(others.length===1&&!result)){const alt=el('div',undefined,dialog,'ai-render-alternatives');alt.id='aiRenderAlternatives';el('p',tx('Alternativas generadas para esta vista (no cambian el proyecto; para usar un acabado, elígelo en Superficies):','Alternatives generated for this view (they do not change the project; to use a finish, choose it in Surfaces):','此视图已生成的替代方案（不更改项目）：'),alt);
   for(const [,r] of others){const b=el('button',undefined,alt,'ai-render-alt'+(r===result?' is-current':''));b.type='button';const i=el('img',undefined,b);i.src=r.image;i.alt='';el('span',[STYLES().find(x=>x[0]===r.style)?.[1],finishText(r)].filter(Boolean).join(' · '),b);b.setAttribute('aria-pressed',String(r===result));b.onclick=()=>{if(usable(r))draw(r,'');};}}
  go.onclick=async()=>{if(!cb.checked){status.textContent=tx('Confirma que entiendes qué se envía.','Confirm that you understand what is sent.','请确认您了解发送内容。');cb.focus();return;}
   if(!ti.value.trim()){status.textContent=tx('Introduce el código de acceso.','Enter the access code.','请输入访问码。');ti.focus();return;}
   consent=true;setToken(ti.value.trim());go.disabled=true;status.textContent=tx('Generando… puede tardar hasta un minuto.','Generating… it can take up to a minute.','正在生成…最多约一分钟。');
   const op=begin(null);
   try{const r=await render(current,ss.value,{floor:fs.value,walls:ws.value});if(!op.same())return;draw(r,tx('Render IA listo. Compáralo con la vista real antes de usarlo.','AI render ready. Compare it with the real view before using it.','AI 渲染完成，请先与真实视图比较。'));dialog.querySelector('#aiRenderDownload')?.focus();}
   catch(e){if(!op.same())return;draw(null,e.message);if(/código de acceso|access code/i.test(e.message))setToken('');}};
 }
 dialog.addEventListener('close',()=>{session++;returnFocus?.focus?.({preventScroll:true});});
 window.FloorPlanAIRender={open,render,download,hires:(result,key)=>{const i=new Image();return new Promise(r=>{i.onload=()=>r(RubikRenderResolution.exportPng(result.image,RubikRenderResolution.options(i.naturalWidth,i.naturalHeight).find(o=>o.key===key)));i.src=result.image;});},get availability(){return {...availability,message:availability.code?(ERRORS()[availability.code]||ERRORS()['provider-error']):null,tokenSaved:!!token()};},get results(){return [...results.entries()].filter(([k,r])=>k===key(r.viewId,r.style,r.floor,r.walls)).map(([,r])=>r);},STYLES:()=>STYLES().map(s=>s[0])};
})();
