/* Auditoría UI-UX 14/12/2026 · corte 7.2 (y base de 7.5 y 7.6): EXPEDIENTE único del primer contacto a la entrega.
   Lógica pura (sin DOM), probada con node:test. UMD: window.RubikParteExpediente en el navegador, module.exports en Node.
   - Un expediente nace de un parte (corte 7.1): el parte, un paso por oficio en el orden elegido (fontanero → albañil →
     pintor), «Convertir en propuesta», «Presupuesto», «Validación del cliente» y «Entrega».
   - Cada paso tiene responsable, estado (todo · doing · done → semáforo rojo · naranja · verde), quién lo hizo y cuándo,
     y una fecha prevista (calendario).
   - «Le toca a»: el primer paso sin terminar dice a quién le toca y qué terminó el anterior («el albañil terminó el 12/01»).
   - Traspaso entre personas por archivo (decisión 1 de Juanma: archivo o enlace en el MVP; Supabase después, aparte).
   - Validación «Conforme» con nombre y fecha sobre la versión EXACTA del parte (huella del contenido).
   - Calendario: archivo .ics con un evento por paso con fecha.
   Nada de esto toca el plano ni el presupuesto: el expediente propone; el profesional decide. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikParteExpediente=api;})(typeof self!=='undefined'?self:this,function(){
 'use strict';
 const FORMAT='rubik-expediente',VERSION=1,STATES=['todo','doing','done'],SEM={todo:'req',doing:'pend',done:'ok'};
 const LIMITS={who:80,note:400,steps:30,title:120};
 // Responsables por defecto de los pasos fijos; los oficios vienen del parte (ids de parte-core).
 const ROLES={profesional:['Profesional','Professional'],cliente:['Cliente','Client'],
  fontanero:['Fontanero','Plumber'],albanil:['Albañil','Bricklayer'],electricista:['Electricista','Electrician'],carpintero:['Carpintero','Carpenter'],pintor:['Pintor','Painter'],
  encargado:['Encargado','Site manager']};
 const FIXED={parte:['Parte de la primera visita','First-visit report'],propuesta:['Convertir el parte en propuesta','Turn the report into a proposal'],
  presupuesto:['Presupuesto con origen','Budget with sources'],validacion:['Validación del cliente','Client validation'],entrega:['Entrega','Delivery']};
 const clean=(v,max)=>String(v??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
 const isDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T00:00:00Z'));
 const isStamp=v=>typeof v==='string'&&!Number.isNaN(Date.parse(v));
 const role=(id,lang)=>{const r=ROLES[id];return r?(lang==='en'?r[1]:r[0]):clean(id,LIMITS.who);};
 // Huella estable del contenido validado (FNV-1a de 32 bits sobre JSON con claves ordenadas). No es seguridad: identifica la versión.
 function stable(v){if(Array.isArray(v))return '['+v.map(stable).join(',')+']';if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}';return JSON.stringify(v??null);}
 function fingerprint(obj){let h=0x811c9dc5;const s=stable(obj);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return h.toString(16).padStart(8,'0');}
 // Lo que se valida del parte: el contenido, no las fechas de guardado ni los binarios (de las evidencias, tipo y duración).
 function parteVersion(parte){const p=parte||{};return fingerprint({profile:p.profile||'',where:p.where||'',what:p.what||'',author:p.author||'',roomId:p.roomId||'',fields:p.fields||{},
  evidences:(p.evidences||[]).map(e=>({kind:e.kind||'',seconds:Math.round(e.seconds||0),name:e.name||''}))});}

 function step(kind,owner,extra={}){return {id:extra.id||kind,kind,owner,state:'todo',by:'',at:null,date:null,note:'',...extra};}
 // Crea el expediente a partir de un parte. Los oficios salen del campo «oficios» en el orden marcado.
 function fromParte(parte,{id,now=new Date().toISOString(),title}={}){
  const p=parte||{},trades=Array.isArray(p.fields?.oficios)?p.fields.oficios.filter(t=>ROLES[t]):[];
  const sent=!!p.sentAt;
  const steps=[step('parte','profesional',{state:sent?'done':'doing',by:clean(p.author,LIMITS.who),at:sent?p.sentAt:null})];
  for(const t of trades)steps.push(step('oficio',t,{id:'oficio-'+t}));
  steps.push(step('propuesta','profesional'),step('presupuesto','profesional'),step('validacion','cliente'),step('entrega','profesional'));
  return normalize({id:id||('exp-'+(p.id||now)),title:clean(title||p.what||'',LIMITS.title),parteId:p.id||'',parteVersion:parteVersion(p),createdAt:now,updatedAt:now,steps,validation:null});
 }
 function normalize(input){
  const e=input||{},steps=(Array.isArray(e.steps)?e.steps:[]).slice(0,LIMITS.steps).map(s=>({id:clean(s.id,40)||clean(s.kind,20),kind:FIXED[s.kind]||s.kind==='oficio'?s.kind:'oficio',
   owner:clean(s.owner,LIMITS.who)||'profesional',state:STATES.includes(s.state)?s.state:'todo',by:clean(s.by,LIMITS.who),at:isStamp(s.at)?s.at:null,date:isDate(s.date)?s.date:null,note:clean(s.note,LIMITS.note)}));
  const v=e.validation;
  return {id:clean(e.id,80),title:clean(e.title,LIMITS.title),parteId:clean(e.parteId,80),parteVersion:clean(e.parteVersion,16),createdAt:isStamp(e.createdAt)?e.createdAt:null,updatedAt:isStamp(e.updatedAt)?e.updatedAt:null,
   steps,validation:v&&clean(v.name,LIMITS.who)&&isStamp(v.at)?{name:clean(v.name,LIMITS.who),at:v.at,version:clean(v.version,16),verdict:v.verdict==='changes'?'changes':'conforme',note:clean(v.note,LIMITS.note)}:null};
 }
 const label=(s,lang)=>s.kind==='oficio'?(lang==='en'?`${role(s.owner,'en')} work`:`Trabajo del ${role(s.owner,'es').toLowerCase()}`):(FIXED[s.kind]?.[lang==='en'?1:0]||s.id);
 // Cambia el estado de un paso. «done» exige quién; guarda cuándo. Devuelve un expediente nuevo (no muta).
 function mark(exp,stepId,state,{by='',at=new Date().toISOString()}={}){
  if(!STATES.includes(state))throw Error('Estado no válido.');
  const e=normalize(exp),s=e.steps.find(x=>x.id===stepId);if(!s)throw Error('Paso no encontrado.');
  if(state==='done'&&!clean(by,LIMITS.who))throw Error('Indica quién lo ha hecho.');
  s.state=state;s.by=state==='todo'?'':clean(by,LIMITS.who)||s.by;s.at=state==='done'?at:null;e.updatedAt=at;return e;}
 function setDate(exp,stepId,date){const e=normalize(exp),s=e.steps.find(x=>x.id===stepId);if(!s)throw Error('Paso no encontrado.');if(date&&!isDate(date))throw Error('Fecha no válida.');s.date=date||null;return e;}
 function setOwner(exp,stepId,owner){const e=normalize(exp),s=e.steps.find(x=>x.id===stepId);if(!s)throw Error('Paso no encontrado.');s.owner=clean(owner,LIMITS.who)||s.owner;return e;}
 const fmt=iso=>{const d=new Date(iso);return isNaN(d)?'':String(d.getUTCDate()).padStart(2,'0')+'/'+String(d.getUTCMonth()+1).padStart(2,'0');};
 // A quién le toca: el primer paso sin terminar y el último terminado antes que él.
 function turn(exp,lang='es'){const e=normalize(exp),i=e.steps.findIndex(s=>s.state!=='done');
  if(i<0)return {done:true,text:lang==='en'?'Everything done: the file is closed.':'Todo hecho: el expediente está cerrado.'};
  const s=e.steps[i],prev=e.steps.slice(0,i).reverse().find(x=>x.state==='done'),who=role(s.owner,lang);
  const what=label(s,lang),after=prev?(lang==='en'?`: ${prev.by||role(prev.owner,'en')} finished on ${fmt(prev.at,'en')}`:`: ${prev.by||role(prev.owner,'es')} terminó el ${fmt(prev.at,'es')}`):'';
  const text=lang==='en'?`It's the ${who.toLowerCase()}'s turn (${what})${after}.`:`Le toca ${s.owner==='cliente'?'al cliente':'al '+who.toLowerCase()} (${what.charAt(0).toLowerCase()+what.slice(1)})${after}.`;
  return {done:false,stepId:s.id,owner:s.owner,state:s.state,text};}
 function counts(exp){const c={ok:0,pend:0,req:0};for(const s of normalize(exp).steps)c[SEM[s.state]]++;return c;}
 // 7.5 · Validación del cliente sobre la versión exacta del parte. Si el parte cambia después, la validación caduca.
 function validate(exp,parte,{name,verdict='conforme',note='',at=new Date().toISOString()}={}){
  const n=clean(name,LIMITS.who);if(!n)throw Error('Escribe tu nombre para validar.');
  let e=normalize(exp);const version=parteVersion(parte);
  if(version!==e.parteVersion)throw Error('El parte ha cambiado desde que se preparó el expediente: revisa la versión nueva.');
  e.validation={name:n,at,version,verdict:verdict==='changes'?'changes':'conforme',note:clean(note,LIMITS.note)};
  const s=e.steps.find(x=>x.kind==='validacion');if(s){s.state=verdict==='changes'?'doing':'done';s.by=n;s.at=verdict==='changes'?null:at;s.note=e.validation.note;}
  e.updatedAt=at;return e;}
 function validationState(exp,parte){const e=normalize(exp);if(!e.validation)return 'none';return e.validation.version===parteVersion(parte)?e.validation.verdict:'stale';}
 // Traspaso: archivo JSON que el siguiente abre en su RUBIK. Lleva el expediente y el parte (sin binarios si se pide).
 function toFile(exp,parte,{withMedia=false}={}){const p=parte?{...parte,evidences:(parte.evidences||[]).map(e=>withMedia?e:{kind:e.kind,seconds:e.seconds,name:e.name,lum:e.lum})}:null;
  return JSON.stringify({format:FORMAT,version:VERSION,expediente:normalize(exp),parte:p},null,1);}
 function fromFile(text){let o;try{o=JSON.parse(text);}catch{throw Error('El archivo no es un expediente de RUBIK.');}
  if(o?.format!==FORMAT)throw Error('El archivo no es un expediente de RUBIK.');if(o.version>VERSION)throw Error('El expediente es de una versión más nueva de RUBIK.');
  return {expediente:normalize(o.expediente),parte:o.parte||null};}
 // 7.6 · Calendario .ics (RFC 5545): un evento de día completo por paso con fecha. Texto escapado; líneas CRLF.
 const esc=s=>String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
 function ics(exp,{lang='es',now=new Date().toISOString()}={}){const e=normalize(exp),stamp=now.replace(/[-:]/g,'').replace(/\.\d+/,'').replace(/Z?$/,'Z');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//RUBIK SOTA//Expediente//'+(lang==='en'?'EN':'ES'),'CALSCALE:GREGORIAN','METHOD:PUBLISH'];
  for(const s of e.steps.filter(x=>x.date)){const d=s.date.replace(/-/g,''),next=new Date(Date.parse(s.date+'T00:00:00Z')+864e5).toISOString().slice(0,10).replace(/-/g,'');
   lines.push('BEGIN:VEVENT','UID:'+esc(e.id+'-'+s.id)+'@rubik-sota','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+d,'DTEND;VALUE=DATE:'+next,
    'SUMMARY:'+esc((e.title?e.title+' · ':'')+label(s,lang)),'DESCRIPTION:'+esc((lang==='en'?'Responsible: ':'Responsable: ')+role(s.owner,lang)),'END:VEVENT');}
  lines.push('END:VCALENDAR');return lines.join('\r\n')+'\r\n';}
 // Línea de tiempo para el cliente: pasos con fecha, ordenados, con su estado.
 function timeline(exp,lang='es'){return normalize(exp).steps.map((s,i)=>({id:s.id,i,label:label(s,lang),owner:role(s.owner,lang),state:s.state,sem:SEM[s.state],date:s.date,at:s.at,by:s.by}))
  .sort((a,b)=>(a.date||'9999')<(b.date||'9999')?-1:(a.date||'9999')>(b.date||'9999')?1:a.i-b.i);}
 return Object.freeze({FORMAT,VERSION,STATES,SEM,ROLES,LIMITS,role,label,fingerprint,parteVersion,fromParte,normalize,mark,setDate,setOwner,turn,counts,validate,validationState,toFile,fromFile,ics,timeline});
});
