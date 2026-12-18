/* Private snapshots for the working alternatives. The source project and its
   budget remain editable. A captured revision cannot be overwritten by a draft. */
(function(){
 'use strict';
 const DB='rubik-sculpt-revisions';
 const epoch=()=>window.FloorPlanSchemaEpoch.check();
 function connect(){
  return new Promise((resolve,reject)=>{
   const request=indexedDB.open(DB,1);
   request.onupgradeneeded=()=>{
    try{
     epoch();
     request.result.createObjectStore('revisions',{keyPath:'id'}).createIndex('entryId','entryId');
    }catch{request.transaction.abort();}
   };
   request.onerror=()=>reject(request.error);
   request.onblocked=()=>reject(Error('reload'));
   request.onsuccess=()=>{request.result.onversionchange=()=>request.result.close();resolve(request.result);};
  });
 }
 async function transaction(mode,work){
  epoch();
  const db=await connect();
  try{
   return await new Promise((resolve,reject)=>{
    const tx=db.transaction('revisions',mode);
    let result,error;
    tx.oncomplete=()=>{if(mode==='readwrite')window.FloorPlanSchemaEpoch.recordWriter();resolve(result);};
    tx.onabort=()=>reject(error||tx.error||Error('write'));
    const record=value=>{result=value;};
    try{epoch();work(tx.objectStore('revisions'),record);}
    catch(e){error=e;tx.abort();}
   });
  }finally{db.close();}
 }
 const list=entryId=>transaction('readonly',(store,record)=>{
  const items=[];
  const request=store.index('entryId').openCursor(entryId);
  request.onsuccess=()=>{
   const cursor=request.result;
   if(!cursor){record(items.sort((a,b)=>b.at.localeCompare(a.at)));return;}
   const {id,at,revision,visit,budget}=cursor.value;
   items.push({id,at,revision,notes:visit?.notes||0,items:visit?.items||0,budget:!!budget});
   cursor.continue();
  };
 });
 const get=id=>transaction('readonly',(store,record)=>{
  const request=store.get(id);request.onsuccess=()=>record(request.result);
 });
 async function copyVisit(isCurrent){
  const app=window.FloorPlanApp,visits=window.RubikSiteVisitStore,C=window.RubikSiteVisitCore;
  const source=app.sculptSource?.();
  const entry=app.entryId,projectId=app.project.id;
  if(!source)throw Error('changed');
  // Image, furniture and finishes are part of this comparison. Carry measurements
  // only from the same revision of the model to which they were bound.
  const signature=window.FloorPlanGuide.revision(app.project);
  const same=()=>isCurrent()&&entry===app.entryId&&projectId===app.project.id&&
   window.FloorPlanGuide.revision(app.project)===signature;
  if(window.FloorPlanGuide.revision(source.project)!==signature)throw Error('geometry');
  const targetKey=C.scope(entry,projectId),sourceKey=C.scope(source.id,source.project.id);
  const [original,previous]=await Promise.all([visits.read(sourceKey),visits.read(targetKey)]);
  if(previous.sequence)throw Error('existing');
  const revision=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(signature))),
   b=>b.toString(16).padStart(2,'0')).join('');
  const items=original.items.filter(item=>item.revision===revision);
  const notes=(original.notes||[]).filter(note=>note.revision===revision);
  if(!items.length&&!notes.length)throw Error('none');
  const ids=new Set(notes.map(note=>note.id));
  const next={version:1,key:targetKey,sequence:1,items,notes,
   bandGroups:(original.bandGroups||[]).filter(group=>group.ids.every(id=>ids.has(id))),
   originVisit:{entryId:source.id,projectId:source.project.id,sequence:original.sequence,revision}};
  if(!same()||!visits.matches(original,await visits.read(sourceKey)))throw Error('changed');
  await visits.write(next,previous,same);
  return {items:items.length,notes:notes.length};
 }
 const removeEntry=id=>transaction('readwrite',store=>{
  const cursor=store.index('entryId').openKeyCursor(id);
  cursor.onsuccess=()=>{const item=cursor.result;if(item){store.delete(item.primaryKey);item.continue();}};
 });
 async function save(board,{isCurrent=()=>true,roomId=null}={}){
  const app=window.FloorPlanApp,visits=window.RubikSiteVisitStore,C=window.RubikSiteVisitCore;
  const entryId=app.entryId,family=app.sculptAlternatives();
  const slot=family?.alternatives.find(a=>a.id===entryId)?.slot||(family?.alternatives.length&&family.original.id===entryId?'actual':null);
  if(!slot||!(board instanceof ArrayBuffer)||!board.byteLength||
    roomId!==null&&!app.project.rooms.some(room=>room.id===roomId))throw Error('changed');
  const capture=()=>window.FloorPlanBuildingUI?.snapshot?.()?.levels.map(l=>({name:l.name,project:l.project}))||null;
  const levels=capture();
  const project=JSON.stringify(app.project),scope=C.scope(entryId,app.project.id);
  const budget=window.FloorPlanBudgetUI?.savedSnapshot?.()||null;
  const budgetJson=JSON.stringify(budget);
  const keep=()=>isCurrent()&&entryId===app.entryId&&project===JSON.stringify(app.project)&&
    JSON.stringify(levels)===JSON.stringify(capture())&&budgetJson===JSON.stringify(window.FloorPlanBudgetUI?.savedSnapshot?.()||null);
  const serial=window.FloorPlanGuide.revision(JSON.parse(project));
  const revision=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(serial))),
   b=>b.toString(16).padStart(2,'0')).join('');
  const visit=await visits.read(scope);
  const packet=visit.sequence?await visits.backup(visit,revision):null;
  const zoneData=[];
  for(let i=0;i<localStorage.length;i++){
   const key=localStorage.key(i);
   try{
    const parts=JSON.parse(key);
    if(Array.isArray(parts)&&['rubik.colour-proposal.v1','rubik.coverage.v1'].includes(parts[0])&&
      parts[1]===app.project.id&&parts[2]===revision)zoneData.push([key,localStorage.getItem(key)]);
   }catch{}
  }
  const catalog=window.RubikCatalogProduct,studio=window.RubikCatalogUI?.studioId||'local';
  let catalogs=[];
  try{catalogs=catalog?.loadCatalogs(localStorage,studio)||[];}catch{/* Unavailable references stay marked as unavailable. */}
  const catalogRefs=(visit.notes||[]).filter(n=>n.revision===revision&&n.catalogRef).map(({id,catalogRef:ref})=>{
   const source=catalogs.find(c=>c.studioId===ref.studioId&&c.catalogId===ref.catalogId&&c.revision===ref.revision&&c.revisionHash===ref.hash);
   const item=source?.products.find(p=>p.productId===ref.productId&&(p.variantId??null)===ref.variantId);
   return {noteId:id,ref,item:item?{catalogue:source.name,product:item}:null};
  });
  const bytes=packet?await packet.blob.arrayBuffer():null;
  if(!visits.matches(visit,await visits.read(scope))||!keep())throw Error('changed');
  const record={
   id:crypto.randomUUID(),entryId,projectId:app.project.id,slot,at:new Date().toISOString(),revision,
   project,...(levels&&!roomId?{levels}:{}),board,budget,zoneData,catalogRefs,view:{roomId},visit:packet?{bytes,code:packet.code,notes:(visit.notes||[]).length,items:visit.items.length}:null
  };
  return transaction('readwrite',(store,done)=>{
   if(!keep())throw Error('changed');
   store.add(record);done({id:record.id,at:record.at,revision:record.revision});
  });
 }
 function recordResponse(entryId,revisionId,response,active){
  return transaction('readwrite',(store,done)=>{
   const request=store.get(revisionId);
   request.onsuccess=()=>{
    try{
     const revision=request.result;
     if(!active()||!revision||revision.entryId!==entryId||revision.revision!==response.revision||revision.slot!==response.slot)throw Error('changed');
     const responses=revision.responses||[];
     if(responses.some(item=>item.id===response.id)){done(false);return;}
     store.put({...revision,responses:[...responses,{...response,receivedAt:new Date().toISOString()}]});
     done(true);
    }catch{request.transaction.abort();}
   };
  });
 }
 function restoreRevision(id,entryId){
  return transaction('readwrite',(store,done)=>{
   const request=store.get(id);
   request.onsuccess=()=>{
    try{
     const source=request.result;
     if(!source||source.entryId!==entryId)throw Error('missing');
     const copy={...source,id:crypto.randomUUID(),at:new Date().toISOString(),restoredFrom:id,responses:[]};
     store.add(copy);
     done(copy.id);
    }catch{request.transaction.abort();}
   };
  });
 }
 window.RubikSculptRevisionStore=Object.freeze({restoreRevision,save,list,get,copyVisit,removeEntry,recordResponse});
})();
