/* Auditoría UI-UX 14/12/2026 · corte 7.1 · Parte móvil de la primera visita (parte pura).
   Seis formularios, uno por perfil profesional (decisión 8 de Juanma). Son el CONTENIDO DE PARTIDA que se revisa con Juanma.
   Reglas: vídeo de 30 a 60 s (decisión 6); poca luz = no se acepta (vídeo y foto), con el motivo; todo dato es real y, si falta,
   la lista de comprobación dice qué falta y dónde completarlo, ANTES de enviar. El parte nunca toca el plano ni el presupuesto.
   UMD: window.RubikParteCore en el navegador, module.exports en las pruebas de Node. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikParteCore=api;})(typeof self!=='undefined'?self:this,function(){
 'use strict';
 const VIDEO={min:30,max:60},LIGHT={dark:40,warn:55},LIMITS={evidences:12,bytes:40*1024*1024,text:1000,short:120};
 // [id, es, en]
 const o=(...rows)=>rows.map(([id,es,en])=>({id,es,en}));
 const URG=o(['alta','Alta: hoy o mañana','High: today or tomorrow'],['media','Media: esta semana','Medium: this week'],['baja','Baja: se puede planificar','Low: can be planned']);
 const PROFILES=[
  {id:'renovation',es:'Reformas',en:'Renovation',title:['Parte de avería por oficios','Fault report by trade'],
   where:['Vivienda o planta (p. ej. piso de arriba)','Home or floor (e.g. upstairs flat)'],what:['Problema (p. ej. humedad en el techo)','Problem (e.g. damp on the ceiling)'],
   fields:[
    {id:'falla',type:'select',required:true,label:['Tipo de avería','Type of fault'],options:o(['humedad','Humedad o filtración','Damp or leak'],['fontaneria','Fontanería','Plumbing'],['electricidad','Electricidad','Electrical'],['albanileria','Albañilería','Masonry'],['carpinteria','Carpintería','Carpentry'],['pintura','Pintura','Painting'],['otra','Otra','Other'])},
    {id:'origen',type:'text',label:['Origen sospechado','Suspected source'],placeholder:['P. ej. bajante del piso de arriba','E.g. downpipe in the flat above']},
    {id:'oficios',type:'multi',required:true,label:['Oficios necesarios, en orden','Trades needed, in order'],options:o(['fontanero','Fontanero','Plumber'],['albanil','Albañil','Bricklayer'],['electricista','Electricista','Electrician'],['carpintero','Carpintero','Carpenter'],['pintor','Pintor','Painter'])},
    {id:'urgencia',type:'select',required:true,label:['Urgencia','Urgency'],options:URG},
    {id:'acceso',type:'text',label:['Acceso (llaves, vecino, horario)','Access (keys, neighbour, hours)']},
    {id:'solucion',type:'textarea',label:['Solución propuesta para el siguiente oficio','Proposed fix for the next trade']}]},
  {id:'interior',es:'Decoración',en:'Interior design',title:['Brief de necesidades y gustos','Needs and taste brief'],
   where:['Vivienda o estancia','Home or room'],what:['Qué quiere cambiar el cliente','What the client wants to change'],
   fields:[
    {id:'uso',type:'text',required:true,label:['Uso de la estancia y quién la usa','Use of the room and who uses it']},
    {id:'estilo',type:'select',required:true,label:['Estilo preferido','Preferred style'],options:o(['nordico','Nórdico','Nordic'],['mediterraneo','Mediterráneo','Mediterranean'],['industrial','Industrial','Industrial'],['clasico','Clásico','Classic'],['contemporaneo','Contemporáneo','Contemporary'],['sin-definir','Sin definir','Not defined'])},
    {id:'gusta',type:'text',label:['Colores y materiales que le gustan','Colours and materials they like']},
    {id:'evitar',type:'text',label:['Lo que quiere evitar','What they want to avoid']},
    {id:'conservar',type:'text',label:['Piezas que se conservan','Pieces to keep']},
    {id:'presupuesto',type:'select',required:true,label:['Presupuesto orientativo','Indicative budget'],options:o(['<5k','Menos de 5.000 €','Under €5,000'],['5-15k','5.000 – 15.000 €','€5,000 – 15,000'],['15-40k','15.000 – 40.000 €','€15,000 – 40,000'],['>40k','Más de 40.000 €','Over €40,000'],['nd','Sin decidir','Not decided'])},
    {id:'plazo',type:'text',label:['Plazo deseado','Desired timing']}]},
  {id:'architecture',es:'Arquitectura',en:'Architecture',title:['Toma de datos y programa de necesidades','Survey and brief of requirements'],
   where:['Inmueble o parcela','Property or plot'],what:['Encargo (p. ej. reforma integral)','Commission (e.g. full refurbishment)'],
   fields:[
    {id:'ocupantes',type:'number',required:true,label:['Personas que vivirán o usarán el espacio','People who will live in or use the space']},
    {id:'programa',type:'textarea',required:true,label:['Programa: estancias necesarias','Brief: rooms needed']},
    {id:'superficie',type:'number',label:['Superficie aproximada (m²)','Approximate area (m²)']},
    {id:'estructura',type:'select',required:true,label:['Estado estructural observado','Observed structural condition'],options:o(['bueno','Sin daños visibles','No visible damage'],['revisar','Fisuras o deformaciones: revisar','Cracks or deformation: review'],['grave','Daño grave: técnico urgente','Serious damage: urgent survey'])},
    {id:'licencias',type:'text',label:['Normativa o licencias a comprobar','Regulations or permits to check']},
    {id:'prioridades',type:'textarea',label:['Prioridades del cliente','Client priorities']}]},
  {id:'real-estate',es:'Inmobiliaria',en:'Real estate',title:['Estado del inmueble para la captación','Property condition for listing'],
   where:['Inmueble (calle, planta)','Property (street, floor)'],what:['Tipo de inmueble','Property type'],
   fields:[
    {id:'estado',type:'select',required:true,label:['Estado general','General condition'],options:o(['reformar','A reformar','Needs renovation'],['bueno','Buen estado','Good condition'],['reformado','Reformado','Renovated'],['nuevo','Obra nueva','New build'])},
    {id:'luz',type:'select',required:true,label:['Luz natural','Natural light'],options:o(['mucha','Mucha','Plenty'],['media','Media','Average'],['poca','Poca','Little'])},
    {id:'orientacion',type:'text',label:['Orientación','Orientation']},
    {id:'ascensor',type:'select',label:['Ascensor','Lift'],options:o(['si','Sí','Yes'],['no','No','No'])},
    {id:'destacar',type:'textarea',required:true,label:['Puntos a destacar','Selling points']},
    {id:'desperfectos',type:'textarea',label:['Desperfectos visibles','Visible defects']}]},
  {id:'developer',es:'Promotora',en:'Developer',title:['Incidencias de posventa por vivienda','After-sales issues by home'],
   where:['Vivienda (portal, planta, puerta)','Home (block, floor, door)'],what:['Incidencia','Issue'],
   fields:[
    {id:'tipo',type:'select',required:true,label:['Tipo de incidencia','Type of issue'],options:o(['acabados','Acabados','Finishes'],['carpinteria','Carpintería y cierres','Joinery and closures'],['instalaciones','Instalaciones','Building services'],['humedades','Humedades','Damp'],['otra','Otra','Other'])},
    {id:'gravedad',type:'select',required:true,label:['Gravedad','Severity'],options:o(['leve','Leve','Minor'],['media','Media','Moderate'],['grave','Grave: impide el uso','Severe: prevents use'])},
    {id:'garantia',type:'select',label:['¿En garantía?','Under warranty?'],options:o(['si','Sí','Yes'],['no','No','No'],['revisar','A revisar','To check'])},
    {id:'entrega',type:'text',label:['Fecha de entrega de la vivienda','Home handover date']},
    {id:'propietario',type:'text',label:['Disponibilidad del propietario','Owner availability']}]},
  {id:'construction',es:'Constructora',en:'Builder',title:['Parte diario de obra','Daily site report'],
   where:['Obra y tajo','Site and work area'],what:['Fase de obra','Works phase'],
   fields:[
    {id:'oficios',type:'multi',required:true,label:['Oficios presentes hoy','Trades on site today'],options:o(['encargado','Encargado','Site manager'],['albanil','Albañil','Bricklayer'],['fontanero','Fontanero','Plumber'],['electricista','Electricista','Electrician'],['carpintero','Carpintero','Carpenter'],['pintor','Pintor','Painter'])},
    {id:'hecho',type:'textarea',required:true,label:['Trabajos realizados','Work done']},
    {id:'incidencias',type:'textarea',label:['Incidencias','Issues']},
    {id:'materiales',type:'text',label:['Materiales recibidos','Materials received']},
    {id:'clima',type:'select',label:['Tiempo','Weather'],options:o(['bueno','Bueno','Good'],['lluvia','Lluvia','Rain'],['viento','Viento','Wind'],['calor','Calor extremo','Extreme heat'])}]}
 ];
 const byId=id=>PROFILES.find(p=>p.id===id)||null;
 const clean=(v,max)=>String(v??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,' ').trim().slice(0,max);
 // Brillo medio (0–255) de píxeles RGBA, con la luminancia de Rec. 601.
 function luminance(data){let sum=0,n=0;for(let i=0;i<data.length;i+=4){sum+=0.299*data[i]+0.587*data[i+1]+0.114*data[i+2];n++;}return n?sum/n:0;}
 const light=value=>value<LIGHT.dark?'dark':value<LIGHT.warn?'dim':'ok';
 // Vídeo: cuánto falta para poder usarlo, si ya se puede y si se debe parar.
 function videoState(seconds){const s=Math.max(0,seconds);return {usable:s>=VIDEO.min,missing:Math.max(0,Math.ceil(VIDEO.min-s)),stop:s>=VIDEO.max,left:Math.max(0,Math.ceil(VIDEO.max-s))};}
 function acceptVideo({seconds,light:lum}){
  if(!(seconds>=VIDEO.min))return {ok:false,reason:'short'};
  if(seconds>VIDEO.max+1)return {ok:false,reason:'long'};
  if(lum!=null&&light(lum)==='dark')return {ok:false,reason:'dark'};
  return {ok:true};
 }
 function acceptPhoto({light:lum}){return lum!=null&&light(lum)==='dark'?{ok:false,reason:'dark'}:{ok:true};}
 // Lista de comprobación: verde lo completo, rojo lo que falta, con el paso donde completarlo.
 function checklist(parte){
  const p=byId(parte?.profile),rows=[];
  const add=(id,step,done,es,en)=>rows.push({id,step,done:!!done,es,en});
  add('profile',1,p,'Perfil del parte','Report profile');
  add('where',1,clean(parte?.where,LIMITS.short),'Dónde: vivienda o planta','Where: home or floor');
  add('what',1,clean(parte?.what,LIMITS.short),'Qué: problema o necesidad','What: problem or need');
  add('author',1,clean(parte?.author,LIMITS.short),'Quién hace el parte','Who writes the report');
  const ev=parte?.evidences||[];
  add('evidence',2,ev.length,'Al menos una evidencia (foto, vídeo o audio)','At least one piece of evidence (photo, video or audio)');
  if(p)for(const f of p.fields.filter(f=>f.required)){const v=parte?.fields?.[f.id];add('field:'+f.id,3,Array.isArray(v)?v.length:clean(v,LIMITS.text),f.label[0],f.label[1]);}
  return {rows,complete:rows.every(r=>r.done),missing:rows.filter(r=>!r.done)};
 }
 function normalize(input){
  const p=byId(input?.profile);
  const fields={};
  if(p)for(const f of p.fields){const v=input?.fields?.[f.id];
   if(f.type==='multi')fields[f.id]=(Array.isArray(v)?v:[]).filter(x=>f.options.some(op=>op.id===x));
   else if(f.type==='select')fields[f.id]=f.options.some(op=>op.id===v)?v:'';
   else if(f.type==='number'){const n=Number(String(v??'').replace(',','.'));fields[f.id]=v===''||v==null||!Number.isFinite(n)||n<0?'':String(n);}
   else fields[f.id]=clean(v,f.type==='textarea'?LIMITS.text:LIMITS.short);}
  return {id:String(input?.id||''),profile:p?.id||'',where:clean(input?.where,LIMITS.short),what:clean(input?.what,LIMITS.short),author:clean(input?.author,LIMITS.short),
   roomId:typeof input?.roomId==='string'?input.roomId:'',fields,evidences:Array.isArray(input?.evidences)?input.evidences.slice(0,LIMITS.evidences):[],
   createdAt:input?.createdAt||null,updatedAt:input?.updatedAt||null};
 }
 // Texto de cada valor para la vista previa y el archivo que recibe el siguiente.
 function valueText(f,v,lang){const L=x=>lang==='en'?x.en:x.es;
  if(f.type==='multi')return (v||[]).map(id=>L(f.options.find(op=>op.id===id)||{es:id,en:id})).join(' → ');
  if(f.type==='select'){const op=f.options.find(x=>x.id===v);return op?L(op):'';}
  return String(v||'');}
 return Object.freeze({VIDEO,LIGHT,LIMITS,PROFILES,byId,luminance,light,videoState,acceptVideo,acceptPhoto,checklist,normalize,valueText});
});
