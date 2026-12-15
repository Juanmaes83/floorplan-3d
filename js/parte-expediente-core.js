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
   - 7.3 y 7.4: el parte propone estancias y partidas con su origen; el profesional las acepta o descarta; cada cifra con su
     fuente (plano o medida en obra) o «pendiente».
   Nada de esto toca el plano ni el presupuesto: el expediente propone; el profesional decide. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikParteExpediente=api;})(typeof self!=='undefined'?self:this,function(){
 'use strict';
 const FORMAT='rubik-expediente',VERSION=1,STATES=['todo','doing','done'],SEM={todo:'req',doing:'pend',done:'ok'};
 const LIMITS={who:80,note:400,steps:30,title:120,proposals:40,text:160};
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
 function fromParte(parte,{id,now=new Date().toISOString(),title,rooms=[],entryId=''}={}){
  const p=parte||{},trades=Array.isArray(p.fields?.oficios)?p.fields.oficios.filter(t=>ROLES[t]):[];
  const sent=!!p.sentAt;
  const steps=[step('parte','profesional',{state:sent?'done':'doing',by:clean(p.author,LIMITS.who),at:sent?p.sentAt:null})];
  for(const t of trades)steps.push(step('oficio',t,{id:'oficio-'+t}));
  steps.push(step('propuesta','profesional'),step('presupuesto','profesional'),step('validacion','cliente'),step('entrega','profesional'));
  return normalize({id:id||('exp-'+(p.id||now)),entryId,title:clean(title||p.what||'',LIMITS.title),parteId:p.id||'',parteVersion:parteVersion(p),createdAt:now,updatedAt:now,steps,validation:null,proposals:suggest(p,{rooms})});
 }
 function normalize(input){
  const e=input||{},steps=(Array.isArray(e.steps)?e.steps:[]).slice(0,LIMITS.steps).map(s=>({id:clean(s.id,40)||clean(s.kind,20),kind:FIXED[s.kind]||s.kind==='oficio'?s.kind:'oficio',
   owner:clean(s.owner,LIMITS.who)||'profesional',state:STATES.includes(s.state)?s.state:'todo',by:clean(s.by,LIMITS.who),at:isStamp(s.at)?s.at:null,date:isDate(s.date)?s.date:null,note:clean(s.note,LIMITS.note)}));
  const v=e.validation;
  return {id:clean(e.id,80),title:clean(e.title,LIMITS.title),parteId:clean(e.parteId,80),entryId:clean(e.entryId,120),parteVersion:clean(e.parteVersion,16),createdAt:isStamp(e.createdAt)?e.createdAt:null,updatedAt:isStamp(e.updatedAt)?e.updatedAt:null,
   steps,validation:v&&clean(v.name,LIMITS.who)&&isStamp(v.at)?{name:clean(v.name,LIMITS.who),at:v.at,version:clean(v.version,16),verdict:v.verdict==='changes'?'changes':'conforme',note:clean(v.note,LIMITS.note)}:null,
   proposals:(Array.isArray(e.proposals)?e.proposals:[]).slice(0,LIMITS.proposals).map(normProposal).filter(Boolean)};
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
 // 7.3 · Del parte al proyecto: el parte PROPONE estancias y partidas; el profesional acepta o descarta cada una.
 // 7.4 · Cada cifra lleva su fuente y dice si la medida es real (plano o medida en obra) o está pendiente. Sin precios inventados.
 // Nada se escribe en el plano ni en el presupuesto: llevar lo aceptado a Presupuestar es un paso aparte, a mano.
 const DECISIONS=['pending','accepted','discarded'],UNITS=['m2','ud'],SOURCES=['plan','site'];
 // Partida que sugiere cada oficio. «area»: la superficie de la estancia del plano es su medida real (p. ej. pintar el techo).
 const TRADE_WORK={
  fontanero:{unit:'ud',text:f=>f==='humedad'||f==='fontaneria'?['Localizar y reparar la fuga','Find and repair the leak']:['Revisar la instalación de fontanería','Inspect the plumbing']},
  albanil:{unit:'m2',text:()=>['Reparar el soporte dañado','Repair the damaged substrate']},
  electricista:{unit:'ud',text:()=>['Revisar y reparar la instalación eléctrica afectada','Inspect and repair the affected wiring']},
  carpintero:{unit:'ud',text:()=>['Reparar o ajustar la carpintería afectada','Repair or adjust the affected joinery']},
  pintor:{unit:'m2',area:true,text:f=>f==='humedad'?['Sanear y pintar con pintura antihumedad','Treat and paint with anti-damp paint']:['Preparar y pintar la superficie','Prepare and paint the surface']}};
 const round2=n=>Math.round(n*100)/100;
 function normMeasure(m,unit){const u=UNITS.includes(m?.unit)?m.unit:UNITS.includes(unit)?unit:'ud',val=Number(m?.value);
  if(m?.status==='measured'&&Number.isFinite(val)&&val>0&&SOURCES.includes(m.source))return {unit:u,status:'measured',value:round2(val),source:m.source,by:clean(m.by,LIMITS.who),at:isStamp(m.at)?m.at:null};
  return {unit:u,status:'pending',value:null,source:'',by:'',at:null};}
 function normProposal(x){if(!x||!['estancia','partida'].includes(x.kind))return null;const id=clean(x.id,60);if(!id)return null;
  const t=Array.isArray(x.text)?x.text:[x.text,x.text],o=x.origin||{};
  return {id,kind:x.kind,trade:ROLES[x.trade]?x.trade:'',roomId:clean(x.roomId,80),roomName:clean(x.roomName,LIMITS.text),text:[clean(t[0],LIMITS.text),clean(t[1]??t[0],LIMITS.text)],
   origin:{field:clean(o.field,40),by:clean(o.by,LIMITS.who),quote:clean(o.quote,LIMITS.note)},decision:DECISIONS.includes(x.decision)?x.decision:'pending',
   decidedBy:clean(x.decidedBy,LIMITS.who),decidedAt:isStamp(x.decidedAt)?x.decidedAt:null,measure:normMeasure(x.measure,x.measure?.unit)};}
 // Sugerencias a partir del parte. rooms: [{id,name,areaM2}] del plano (la superficie sale de su polígono).
 function suggest(parte,{rooms=[]}={}){const p=parte||{},f=p.fields||{},by=clean(p.author,LIMITS.who),out=[];
  const room=p.roomId?(rooms||[]).find(r=>r&&r.id===p.roomId):null,area=room&&Number(room.areaM2)>0?round2(Number(room.areaM2)):null;
  const planArea=area?{unit:'m2',status:'measured',value:area,source:'plan',by:'',at:null}:{unit:'m2',status:'pending'};
  if(room)out.push({id:'estancia-'+clean(room.id,40),kind:'estancia',roomId:room.id,roomName:room.name,text:['',''],origin:{field:'roomId',by},measure:planArea});
  else if(clean(p.where,LIMITS.text))out.push({id:'estancia-parte',kind:'estancia',text:[p.where,p.where],origin:{field:'where',by,quote:p.where},measure:{unit:'m2',status:'pending'}});
  const trades=p.profile==='renovation'&&Array.isArray(f.oficios)?f.oficios.filter(t=>TRADE_WORK[t]):[];
  trades.forEach((t,i)=>{const w=TRADE_WORK[t],sol=i===1||(trades.length===1)?clean(f.solucion,LIMITS.note):'';
   out.push({id:'partida-'+t,kind:'partida',trade:t,roomId:room?.id||'',text:w.text(f.falla),origin:{field:'oficios',by,quote:sol||clean(f.origen,LIMITS.note)},
    measure:w.area?{...planArea}:{unit:w.unit,status:'pending'}});});
  if(!trades.length&&clean(p.what,LIMITS.text))out.push({id:'partida-parte',kind:'partida',roomId:room?.id||'',text:[p.what,p.what],origin:{field:'what',by,quote:p.what},measure:{unit:'ud',status:'pending'}});
  return out.map(normProposal).filter(Boolean);}
 // Añade las sugerencias nuevas sin tocar las decisiones ni las medidas ya puestas (p. ej. al vincular una estancia después).
 function withSuggestions(exp,parte,opts){const e=normalize(exp),have=new Set(e.proposals.map(x=>x.id));for(const x of suggest(parte,opts))if(!have.has(x.id))e.proposals.push(x);return e;}
 const findP=(e,id)=>{const x=e.proposals.find(q=>q.id===id);if(!x)throw Error('Propuesta no encontrada.');return x;};
 function decide(exp,id,decision,{by='',at=new Date().toISOString()}={}){if(!DECISIONS.includes(decision))throw Error('Decisión no válida.');
  const e=normalize(exp),x=findP(e,id);if(decision!=='pending'&&!clean(by,LIMITS.who))throw Error('Indica quién decide.');
  x.decision=decision;x.decidedBy=decision==='pending'?'':clean(by,LIMITS.who);x.decidedAt=decision==='pending'?null:at;
  const s=e.steps.find(q=>q.kind==='propuesta');if(s&&s.state==='todo'&&decision!=='pending'){s.state='doing';s.by=x.decidedBy;}
  e.updatedAt=at;return e;}
 // Medida real tomada en obra (fuente «site») o vuelta a pendiente. La del plano solo la pone suggest().
 function setMeasure(exp,id,{value,status='measured',by='',at=new Date().toISOString()}={}){const e=normalize(exp),x=findP(e,id);
  if(status==='pending'){x.measure=normMeasure({status:'pending'},x.measure.unit);}
  else{const v=Number(String(value??'').replace(',','.'));if(!Number.isFinite(v)||v<=0)throw Error('Escribe una medida mayor que cero.');
   if(!clean(by,LIMITS.who))throw Error('Indica quién ha medido.');x.measure=normMeasure({unit:x.measure.unit,status:'measured',value:v,source:'site',by,at},x.measure.unit);}
  const s=e.steps.find(q=>q.kind==='presupuesto');if(s&&s.state==='todo'){s.state='doing';s.by=clean(by,LIMITS.who);}
  e.updatedAt=at;return e;}
 function proposalCounts(exp){const c={pending:0,accepted:0,discarded:0,measured:0,unmeasured:0};for(const x of normalize(exp).proposals){c[x.decision]++;if(x.decision==='accepted')c[x.measure.status==='measured'?'measured':'unmeasured']++;}return c;}
 const unit=(u,lang)=>u==='m2'?'m²':lang==='en'?'unit':'ud';
 const FIELD={roomId:['estancia del plano','room on the plan'],where:['vivienda o planta','home or floor'],oficios:['oficios necesarios','trades needed'],what:['qué pasa','what happens']};
 // Texto de la propuesta. display(name,'room') traduce el nombre de la estancia (nunca chino en ES/EN); sin él, un genérico.
 function proposalLabel(x,lang='es',display){const i=lang==='en'?1:0;
  if(x.kind==='estancia'&&x.roomId){const n=display?display(x.roomName,'room'):'';return n||(lang==='en'?'Room linked on the plan':'Estancia vinculada del plano');}
  return x.text[i]||x.text[0];}
 const num=(v,lang)=>lang==='en'?String(v):String(v).replace('.',',');
 function originText(x,lang='es'){const f=FIELD[x.origin.field]?.[lang==='en'?1:0]||x.origin.field;
  return lang==='en'?`Source: report${x.origin.by?' by '+x.origin.by:''} · field «${f}»`:`Origen: parte${x.origin.by?' de '+x.origin.by:''} · campo «${f}»`;}
 function measureText(x,lang='es'){const m=x.measure,en=lang==='en';if(m.status!=='measured')return en?`Measurement pending (${unit(m.unit,'en')})`:`Medida pendiente (${unit(m.unit,'es')})`;
  const v=`${num(m.value,lang)} ${unit(m.unit,lang)}`;
  return m.source==='plan'?(en?`${v} · real measurement · source: plan (room floor area)`:`${v} · medida real · fuente: plano (superficie de la estancia)`)
   :(en?`${v} · real measurement · source: on site${m.by?' by '+m.by:''}`:`${v} · medida real · fuente: en obra${m.by?', '+m.by:''}`);}
 // 7.4 · Borrador de «presupuesto con origen»: solo lo aceptado; cantidades con fuente o pendientes. Sin importes.
 function budgetDraft(exp,lang='es',display){return normalize(exp).proposals.filter(x=>x.decision==='accepted'&&x.kind==='partida')
  .map(x=>({id:x.id,text:proposalLabel(x,lang,display),unit:unit(x.measure.unit,lang),value:x.measure.value,status:x.measure.status,source:x.measure.source,measure:measureText(x,lang),origin:originText(x,lang)}));}
 // Llevar a Presupuestar (con revisión): instantánea neutra de idioma de las partidas ACEPTADAS y su conversión a líneas
 // del borrador de presupuesto (misma forma que las de «Mis catálogos»: key, chapter, description, quantity, waste).
 // Cantidad medida → «measured» con su fuente en la etiqueta; pendiente → «unavailable», sin importe hasta medirla.
 const BUDGET_CHAPTER='expediente',BUDGET_UNIT={m2:'m2',ud:'unit'};
 function budgetSnapshot(exp,{display}={}){const e=normalize(exp);if(!e.parteId)return [];
  return e.proposals.filter(x=>x.kind==='partida'&&x.decision==='accepted').map(x=>({key:`exp:${e.parteId}:${x.id}`,parteId:e.parteId,proposalId:x.id,
   text:[proposalLabel(x,'es',display),proposalLabel(x,'en',display)],unit:x.measure.unit,value:x.measure.status==='measured'?x.measure.value:null,
   status:x.measure.status,source:x.measure.source,by:x.measure.by,originBy:x.origin.by,field:x.origin.field}));}
 function normSnap(l){if(!l||typeof l.key!=='string'||!/^exp:[^:]{1,80}:[^:]{1,60}$/.test(l.key))return null;const t=Array.isArray(l.text)?l.text:[];const text=[clean(t[0],LIMITS.text),clean(t[1]||t[0],LIMITS.text)];if(!text[0])return null;
  const m=normMeasure({unit:l.unit,status:l.status,value:l.value,source:l.source,by:l.by},l.unit);
  return {key:l.key,parteId:clean(l.parteId,80),proposalId:clean(l.proposalId,60),text,unit:m.unit,value:m.value,status:m.status,source:m.source,by:m.by,originBy:clean(l.originBy,LIMITS.who),field:clean(l.field,40)};}
 function budgetLine(l,lang='es'){const n=normSnap(l);if(!n)return null;const en=lang==='en',x={measure:{unit:n.unit,status:n.status,value:n.value,source:n.source,by:n.by},origin:{field:n.field,by:n.originBy}};
  const label=(en?'Case file · ':'Expediente · ')+(n.status==='measured'?measureText(x,lang).replace(/^[^·]*·\s*/,''):(en?'measurement pending':'medida pendiente'))+' · '+originText(x,lang).replace(/^(Origen|Source): /,'');
  const quantity=n.status==='measured'?{value:n.value,unit:BUDGET_UNIT[n.unit],status:'measured',complete:true,source:{type:'manual',label}}
   :{value:null,unit:BUDGET_UNIT[n.unit],status:'unavailable',complete:false,source:{type:'manual',label}};
  return {key:n.key,chapter:BUDGET_CHAPTER,description:n.text[en?1:0],quantity,waste:0};}
 // Qué cambiaría al llevar `next` (instantánea elegida) sobre lo que ya hay de ESE parte en el presupuesto (`current`).
 function budgetDiff(current,next,parteId){const cur=(current||[]).map(normSnap).filter(Boolean).filter(l=>l.parteId===parteId),nx=(next||[]).map(normSnap).filter(Boolean),old=new Map(cur.map(l=>[l.key,l]));
  const same=(a,b)=>a.value===b.value&&a.unit===b.unit&&a.status===b.status&&a.source===b.source&&a.text[0]===b.text[0];
  return {added:nx.filter(l=>!old.has(l.key)).map(l=>l.key),updated:nx.filter(l=>old.has(l.key)&&!same(old.get(l.key),l)).map(l=>l.key),
   kept:nx.filter(l=>old.has(l.key)&&same(old.get(l.key),l)).map(l=>l.key),removed:cur.filter(l=>!nx.some(n=>n.key===l.key)).map(l=>l.key)};}
 // Sustituye las líneas de ESE parte por las elegidas; las de otros partes no se tocan.
 function budgetMerge(current,next,parteId){return [...(current||[]).map(normSnap).filter(Boolean).filter(l=>l.parteId!==parteId),...(next||[]).map(normSnap).filter(Boolean).filter(l=>l.parteId===parteId)];}
 return Object.freeze({FORMAT,VERSION,STATES,SEM,ROLES,LIMITS,DECISIONS,TRADE_WORK,BUDGET_CHAPTER,budgetSnapshot,budgetLine,budgetDiff,budgetMerge,normSnap,role,label,fingerprint,parteVersion,fromParte,normalize,mark,setDate,setOwner,turn,counts,validate,validationState,toFile,fromFile,ics,timeline,
  suggest,withSuggestions,decide,setMeasure,proposalCounts,proposalLabel,originText,measureText,budgetDraft});
});
