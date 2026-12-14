/* SC-01/02 · A site visit belongs to one library entry and one floor.
   It is never a geometry writer or a source of automatically priced quantities. */
(function(root, factory) {
  const api = factory(typeof module==='object'&&module.exports?require('./site-visit-surfaces.js'):root.RubikVisitSurfaces);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RubikSiteVisitCore = api;
})(globalThis, function(surfaces) {
  'use strict';
  const fields = ['openingWidth','openingHeight','reveal','width','height','depth'];
  const kinds=['radiator','window','door','cabinet','fixture','other'];
  function profile(item){
    const kind=item.kind===undefined?'radiator':item.kind, zone=item.zone||'';
    const label=(item.label??'').trim();
    check(kinds.includes(kind)&&['','inside','outside'].includes(zone)&&label.length<=70&&(kind!=='other'||label),'profile');
    const roomId=item.roomId??null,wall=item.wall??null;
    check(roomId===null||typeof roomId==='string'&&roomId.trim(),'profile');
    check(wall===null||wall.kind==='wall'&&surfaces.valid(wall,roomId),'profile');
    return {kind,zone,label,roomId,wall};
  }
  function details(item){
    return Object.fromEntries(['position','connections','obstacles'].map(k=>{
      const value=item[k]??'';
      check(typeof value==='string'&&value.length<=160,'invalid');
      return [k,value.trim()];
    }));
  }
  function confirmed(item,id,revision){
    const value=item.values[id];
    return item.revision===revision&&value.status==='verified'?value.raw:'';
  }
  function csv(rows){
    const cell=value=>{
      const text=String(value??'').replace(/[\r\n\t]/g,' ');
      return '"'+(/^\s*[=+@-]/.test(text)?"'":'')+text.replace(/"/g,'""')+'"';
    };
    return '\ufeff'+rows.map(row=>row.map(cell).join(';')).join('\r\n')+'\r\n';
  }
  const sources = ['manual','sketch','photo'];
  function check(condition, code) { if (!condition) throw Error(code); }
  function parseCm(value) {
    const raw = String(value ?? '').trim();
    if (!raw) return null;
    check(/^\d{1,5}(?:[.,]\d{1,2})?$/.test(raw), 'measure');
    const [whole, fraction=''] = raw.split(/[.,]/);
    const hundredths = Number(whole)*100 + Number(fraction.padEnd(2,'0'));
    check(hundredths>0, 'measure');
    return {raw, unit:'cm', mm:hundredths/10};
  }
  function scope(entryId, projectId) {
    check([entryId,projectId].every(v=>typeof v==='string' && v.length>0), 'identity');
    return JSON.stringify([entryId, projectId]);
  }
  function read(record, key) {
    if (record === undefined) return {version:1,key,sequence:0,items:[]};
    check(record?.version===1 && record.key===key && Number.isSafeInteger(record.sequence)
      && record.sequence>0 && Array.isArray(record.items) && (record.items.length>0 || record.notes?.length>0), 'invalid');
    check(record.notes===undefined || Array.isArray(record.notes),'invalid');
    if(record.originVisit!==undefined){
      const o=record.originVisit;
      check(o&&typeof o.entryId==='string'&&typeof o.projectId==='string'&&
        Number.isSafeInteger(o.sequence)&&o.sequence>0&&typeof o.revision==='string'&&/^[a-f0-9]{64}$/.test(o.revision),'invalid');
    }
    const seen = new Set();
    for (const item of record.items) {
      check(item?.id && !seen.has(item.id) && item.revision && item.room && item.date && item.author && item.files && item.values && Array.isArray(item.history), 'invalid');
      profile(item);details(item);
      seen.add(item.id);
      for (const name of fields) {
        const f = item.values[name];
        if (item.noOpening && fields.indexOf(name)<3) check(f?.status==='na', 'invalid');
        else if (f?.status==='pending') check(f.raw==='' && f.mm===undefined, 'invalid');
        else check(['entered','verified'].includes(f?.status) && f.unit==='cm'
          && parseCm(f.raw)?.mm===f.mm && sources.includes(f.source) && f.by && f.at
          && (f.source==='manual' || (f.evidenceId && f.evidenceId===item.files[f.source]?.id)), 'invalid');
      }
    }
    for(const n of record.notes||[]) {
      check(n && [n.id,n.room,n.revision,n.author,n.at].every(v=>typeof v==='string'&&v.trim())
        && !seen.has(n.id) && Number.isFinite(Date.parse(n.at)) && typeof n.highlight==='boolean'
        && (n.roomId===null || (typeof n.roomId==='string'&&n.roomId.trim()))
        && ['inside','outside'].includes(n.zone) && typeof n.text==='string' && n.text.length<=1000
        && (n.text.trim()||n.files?.audio) && n.files && Object.keys(n.files).every(k=>['audio','manufacturerPdf','offerPdf'].includes(k)), 'invalid');
      check(surfaces.valid(n.surface,n.roomId),'invalid');
      if(n.catalogRef!==undefined){
        const r=n.catalogRef;
        check(n.surface&&n.roomId&&r&&Object.keys(r).length===6&&
          ['studioId','catalogId','productId'].every(k=>typeof r[k]==='string'&&r[k].trim())&&
          (r.variantId===null||typeof r.variantId==='string'&&r.variantId.trim())&&
          Number.isSafeInteger(r.revision)&&r.revision>0&&typeof r.hash==='string'&&/^[a-f0-9]{64}$/.test(r.hash),'invalid');
      }
      if(n.commercialEvidence!==undefined){
        const {ref,values}=n.commercialEvidence||{};
        check(ref&&typeof ref.hash==='string'&&/^[a-f0-9]{64}$/.test(ref.hash)&&typeof ref.productId==='string'
          &&values&&Object.keys(values).length<=15&&Object.entries(values).every(([k,v])=>typeof v==='string'&&v.length<=(k==='manufacturerUrl'?1600:240)), 'invalid');
      }
      for(const field of ['manufacturerPdf','offerPdf']){
        const f=n.files[field];
        if(!f)continue;
        const size=f.blob instanceof Blob?f.blob.size:f.bytes instanceof ArrayBuffer?f.bytes.byteLength:0;
        check(n.commercialEvidence&&f.id&&size>0&&size<=10*1024*1024&&(f.blob?.type||f.type)==='application/pdf','invalid');
      }
      if(n.files.audio){
        const f=n.files.audio;
        const size=f.blob instanceof Blob?f.blob.size:f.bytes instanceof ArrayBuffer?f.bytes.byteLength:0;
        check(f.id&&size>0&&size<=10*1024*1024&&/^audio\//.test(f.blob?.type||f.type),'invalid');
      }
      seen.add(n.id);
    }
    const groups=record.bandGroups===undefined?[]:record.bandGroups;
    check(Array.isArray(groups),'invalid');
    const slots=new Set(),byId=new Map((record.notes||[]).map(n=>[n.id,n]));
    for(const g of groups){
      check(g&&Object.keys(g).every(k=>['slot','ids'].includes(k))&&['A','B','C'].includes(g.slot)&&
        Array.isArray(g.ids)&&g.ids.length>=2&&new Set(g.ids).size===g.ids.length,'invalid');
      const first=byId.get(g.ids[0]);
      check(['band','floorZone'].includes(first?.surface?.kind),'invalid');
      const key=bandKey(first,g.slot);
      check(!slots.has(key)&&g.ids.every(id=>{
        const n=byId.get(id);
        return n?.surface?.kind===first.surface.kind&&bandKey(n,g.slot)===key;
      }),'invalid');
      slots.add(key);
    }
    return record;
  }
  function bandKey(n,slot){return JSON.stringify([n.revision,n.roomId,n.surface.kind,n.surface.wallId,n.surface.face,slot]);}
  function saveBands(record,slot,ids){
    const first=record.notes?.find(n=>n.id===ids?.[0]);
    check(['band','floorZone'].includes(first?.surface?.kind),'invalid');
    const groups=(record.bandGroups||[]).filter(g=>bandKey(record.notes.find(n=>n.id===g.ids[0]),g.slot)!==bandKey(first,slot));
    return read({...record,sequence:record.sequence+1,bandGroups:[...groups,{slot,ids:[...ids]}]},record.key);
  }
  function linkProduct(record,id,ref,revision){
    const note=record.notes?.find(n=>n.id===id);
    check(note?.surface&&note.revision===revision,'changed');
    const next={...note};
    if(ref===null)delete next.catalogRef;
    else next.catalogRef={...ref};
    return read({...record,sequence:record.sequence+1,notes:record.notes.map(n=>n===note?next:n)},record.key);
  }
  // Two-column capture template. Keep the source text and let the reviewer choose each field.
  const offerFields=['issuer','offerRef','issued','expires','quantity','unit','amount','currency','taxes','discounts','scope'];
  function offerRows(text){
    check(typeof text==='string'&&text.length<=8192,'invalid');
    const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
    const header=lines.shift();
    const separator=header==='campo;valor'?';':header==='campo,valor'?',':null;
    check(separator&&lines.length>0&&lines.length<=offerFields.length,'invalid');
    const linePattern=separator===';'?/^([A-Za-z]+);(?:"((?:[^"]|"")*)"|([^";]*))$/:/^([A-Za-z]+),(?:"((?:[^"]|"")*)"|([^",]*))$/;
    const seen=new Set();
    const rows=lines.flatMap(line=>{
      const match=line.match(linePattern);
      check(match&&offerFields.includes(match[1])&&!seen.has(match[1]),'invalid');
      const id=match[1],value=(match[2]===undefined?match[3]:match[2].replace(/""/g,'"')).trim();
      seen.add(id);
      if(!value)return [];
      check(value.length<=240&&!/[\x00-\x1F\x7F]/.test(value),'invalid');
      if(['issued','expires'].includes(id)){
        const date=new Date(value+'T00:00:00Z');
        check(/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value,'invalid');
      }
      return [{id,value}];
    });
    check(rows.length>0,'invalid');
    return rows;
  }
  function offerPdfRows(pages){
    const labels={issuer:'emisor de la oferta',offerRef:'documento de oferta',issued:'fecha de emision',expires:'valida hasta',
      quantity:'cantidad ofertada',unit:'unidad de la oferta',amount:'importe segun oferta',currency:'moneda segun oferta',
      taxes:'impuestos segun oferta',discounts:'descuentos segun oferta',scope:'alcance de la oferta'};
    const norm=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
    const rows=[];
    for(const [index,text] of pages.entries()){
      for(const line of text.split('\n')){
        const match=line.match(/^\s*([^:]+):\s*(.+)$/);
        if(!match)continue;
        const id=offerFields.find(key=>norm(key)===norm(match[1])||labels[key]===norm(match[1]));
        if(!id)continue;
        try{
          const [row]=offerRows('campo;valor\n'+id+';"'+match[2].replace(/"/g,'""')+'"');
          rows.push({...row,page:index+1});
        }catch{/* Leave incomplete or ambiguous evidence out of suggestions. */}
      }
    }
    const counts=new Map();
    for(const {id} of rows)counts.set(id,(counts.get(id)||0)+1);
    return rows.filter(({id})=>counts.get(id)===1);
  }
  function saveCommercial(record,id,ref,values,files,revision){
    const note=record.notes?.find(n=>n.id===id);
    check(note?.revision===revision&&note.catalogRef&&Object.keys(ref).every(k=>note.catalogRef[k]===ref[k]),'changed');
    const next={...note,commercialEvidence:{ref:{...ref},values:{...values}},
      files:{...(note.files.audio?{audio:note.files.audio}:{}),...files}};
    return read({...record,sequence:record.sequence+1,notes:record.notes.map(n=>n===note?next:n)},record.key);
  }
  function addNote(record, input) {
    const next={...record,sequence:record.sequence+1,notes:[...(record.notes||[]),input]};
    return read(next,record.key);
  }
  function state(item, revision) {
    if (item.revision!==revision) return 'stale';
    return fields.every(name=>['na','verified'].includes(item.values[name].status)) ? 'verified' : 'draft';
  }
  // Corrections of confirmed values must be attributable and cannot silently inherit approval.
  function save(record, form, revision, now) {
    const old = record.items.find(item=>item.id===form.id);
    const author = form.author.trim(), room = form.room.trim();
    check(form.id && revision && room && form.date && author, 'required');
    check(/^\d{4}-\d{2}-\d{2}$/.test(form.date) && Number.isFinite(Date.parse(form.date))
      && new Date(form.date).toISOString().slice(0,10)===form.date,'date');
    const values = {};
    const meta=profile(form), changed=!!old&&JSON.stringify(profile(old))!==JSON.stringify(meta);
    let correction = changed || !!old && (old.revision!==revision || old.room!==room || old.date!==form.date || old.noOpening!==form.noOpening);
    for (const [i,name] of fields.entries()) {
      const field = form.values[name], before = old?.values[name];
      const na = i<3 && form.noOpening;
      const measure = na ? null : parseCm(field.raw);
      if (measure) check(sources.includes(field.source) && (field.source==='manual' || form.files[field.source]), 'source');
      const same = old && !changed && before.raw===measure?.raw && before.source===field.source &&
        old.revision===revision && old.room===room && old.date===form.date &&
        (field.source==='manual' || old.files[field.source]?.id===form.files[field.source]?.id);
      if (before?.status==='verified' && (!same || !field.checked)) correction=true;
      values[name] = na ? {status:'na'} : !measure ? {raw:'', status:'pending'} :
        same && before.status==='verified' && field.checked ? before :
        {...measure,source:field.source, evidenceId:form.files[field.source]?.id, status:field.checked?'verified':'entered', by:author, at:now};
    }
    check(!correction || form.reason.trim(), 'reason');
    const history = old ? [...old.history, {...profile(old),...details(old),files:old.files,notes:old.notes,at:old.at, by:old.author, room:old.room, date:old.date,
      revision:old.revision, values:old.values, reason:form.reason.trim(), changedBy:author, changedAt:now}] : [];
    const item = {...meta,...details(form),id:form.id, room, author, date:form.date, notes:form.notes.trim(),
      files:form.files, noOpening:!!form.noOpening, revision, values, history, at:now};
    return {...record, sequence:record.sequence+1, current:item.id,
      items:old ? record.items.map(o=>o.id===item.id ? item : o) : [...record.items,item]};
  }
  return {kinds, profile, confirmed, csv, fields, sources, parseCm, scope, read, save, state, addNote, saveBands, linkProduct, saveCommercial, offerRows, offerPdfRows};
});
