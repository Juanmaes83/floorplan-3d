/* Minimal ZIP reader/writer. No third-party dependency. Stored and bounded raw DEFLATE input. */
(function(root){
 const TL=(es,en)=>typeof FloorPlanText==='function'?FloorPlanText(es,en):es;
 const C=typeof module==='object'?require('./project-core.js'):root.FloorPlanCore,T=typeof module==='object'?require('./tracing-core.js'):root.FloorPlanTracing;
 const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
 const table=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);return n>>>0;});
 function crc(bytes){let n=0xffffffff;for(const b of bytes)n=(n>>>8)^table[(n^b)&255];return (n^0xffffffff)>>>0;}
 function path(name){if(name!=='project.json'&&name!=='presentation.json'&&name!=='editable-project.zip'&&!/^views\/view-[0-9]{3}\.png$/.test(name)&&!/^images\/img_[A-Za-z0-9][A-Za-z0-9_-]{2,63}\.(png|jpg|webp)$/.test(name))throw Error(TL('Ruta ZIP no permitida: ','ZIP path not allowed: ')+name);return name;}
 // `check` validates each entry name; it defaults to the 1.x project layout. The building ZIP passes its own.
 function zip(entries,{check=path}={}){let offset=0;const locals=[],central=[];
  for(const [name,value]of entries){check(name);const filename=encoder.encode(name),bytes=new Uint8Array(value),checksum=crc(bytes),header=new Uint8Array(30+filename.length),v=new DataView(header.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,checksum,true);v.setUint32(18,bytes.length,true);v.setUint32(22,bytes.length,true);v.setUint16(26,filename.length,true);header.set(filename,30);locals.push(header,bytes);
   const c=new Uint8Array(46+filename.length),d=new DataView(c.buffer);d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x800,true);d.setUint32(16,checksum,true);d.setUint32(20,bytes.length,true);d.setUint32(24,bytes.length,true);d.setUint16(28,filename.length,true);d.setUint32(42,offset,true);c.set(filename,46);central.push(c);offset+=header.length+bytes.length;
  }
  const size=central.reduce((n,b)=>n+b.length,0),end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.size,true);v.setUint16(10,entries.size,true);v.setUint32(12,size,true);v.setUint32(16,offset,true);return new Blob([...locals,...central,end],{type:'application/zip'});
 }
 async function inflate(data,limit){if(typeof DecompressionStream!=='function')throw Error(TL('Este navegador no puede leer ZIP comprimidos; usa el ZIP exportado por esta app.','This browser cannot read compressed ZIPs; use the ZIP exported by this app.'));const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),parts=[];let size=0;try{while(true){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>limit){await reader.cancel();throw Error(TL('ZIP descomprimido supera el límite.','The uncompressed ZIP exceeds the limit.'));}parts.push(r.value);}}finally{reader.releaseLock();}const out=new Uint8Array(size);let at=0;for(const p of parts){out.set(p,at);at+=p.length;}return out;}
 async function unzip(buffer,{check=path,required='project.json',maxEntries=21,jsonNames=['project.json'],entryBytes=null,totalBytes=T.LIMITS.packageBytes}={}){const b=new Uint8Array(buffer),v=new DataView(b.buffer,b.byteOffset,b.byteLength),entries=new Map();
  if(b.length<22||b.length>totalBytes)throw Error(TL('ZIP vacío, corrupto o demasiado grande.','ZIP empty, damaged or too large.'));
  let end=-1;for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===b.length){end=i;break;}
  if(end<0)throw Error(TL('ZIP sin directorio válido.','ZIP without a valid directory.'));const count=v.getUint16(end+10,true),offset=v.getUint32(end+16,true),size=v.getUint32(end+12,true);
  if(v.getUint16(end+4,true)||v.getUint16(end+6,true)||v.getUint16(end+8,true)!==count||count<1||count>maxEntries||offset+size!==end)throw Error(TL('ZIP multipartes/ZIP64 o directorio no válido.','Multipart/ZIP64 ZIP or invalid directory.'));
  let at=offset,total=0;const intervals=[];
  for(let i=0;i<count;i++){
   if(at+46>end||v.getUint32(at,true)!==0x02014b50)throw Error(TL('Directorio ZIP corrupto.','Damaged ZIP directory.'));
   const flags=v.getUint16(at+8,true),method=v.getUint16(at+10,true),checksum=v.getUint32(at+16,true),compressed=v.getUint32(at+20,true),length=v.getUint32(at+24,true),n=v.getUint16(at+28,true),extra=v.getUint16(at+30,true),comment=v.getUint16(at+32,true),start=v.getUint32(at+42,true);
   if(at+46+n+extra+comment>end||v.getUint16(at+34,true)||flags&~0x808||![0,8].includes(method)||(v.getUint32(at+38,true)>>>16&0xf000)===0xa000)throw Error(TL('ZIP cifrado, enlace o método no compatible.','Encrypted ZIP, link or unsupported method.'));
   const name=check(decoder.decode(b.slice(at+46,at+46+n))),limit=entryBytes??(jsonNames.includes(name)?T.LIMITS.jsonBytes:T.LIMITS.bytes);
   if(entries.has(name)||length>limit||total+length>totalBytes||start+30>offset||v.getUint32(start,true)!==0x04034b50)throw Error(TL('ZIP duplicado, corrupto o excede los límites.','ZIP duplicated, damaged or over the limits.'));
   const ln=v.getUint16(start+26,true),le=v.getUint16(start+28,true),dataAt=start+30+ln+le,finish=dataAt+compressed;
   if(finish>offset||v.getUint16(start+6,true)!==flags||v.getUint16(start+8,true)!==method||decoder.decode(b.slice(start+30,start+30+ln))!==name)throw Error(TL('Cabecera ZIP incoherente.','Inconsistent ZIP header.'));
   if(!(flags&8)&&(v.getUint32(start+14,true)!==checksum||v.getUint32(start+18,true)!==compressed||v.getUint32(start+22,true)!==length))throw Error(TL('Longitudes ZIP incoherentes.','Inconsistent ZIP lengths.'));
   if(intervals.some(([a,z])=>start<z&&finish>a))throw Error(TL('Entradas ZIP solapadas.','Overlapping ZIP entries.'));intervals.push([start,finish]);
   const content=method===0?b.slice(dataAt,finish):await inflate(b.slice(dataAt,finish),length);
   if(content.length!==length||crc(content)!==checksum)throw Error(TL('CRC o tamaño ZIP incorrecto.','Wrong ZIP CRC or size.'));entries.set(name,content);total+=length;at+=46+n+extra+comment;
  }if(at!==end||!entries.has(required))throw Error(TL(`ZIP sin ${required} válido.`,`ZIP without a valid ${required}.`));return entries;
 }
 async function digest(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');}
 async function validateEntries(entries,decodeImage){const project=C.prepare(decoder.decode(entries.get('project.json'))).project,images=[];const used=new Set(['project.json']);
  for(const image of project.sourceImages||[]){
   if(image.storage.kind!=='sidecar-file'||!image.storage.ref)throw Error(TL('El ZIP requiere imágenes sidecar-file locales.','The ZIP needs local sidecar-file images.'));const ref=path(image.storage.ref),bytes=entries.get(ref);
   if(ref==='project.json'||used.has(ref)||!bytes)throw Error(TL('Falta una imagen o hay referencias duplicadas.','An image is missing or there are duplicated references.'));used.add(ref);
   const info=T.imageInfo(bytes,image.mediaType,ref);if(T.orientationAngle(info)===undefined)throw Error(TL('Orientación EXIF reflejada no compatible; convierte la imagen a PNG.','Mirrored EXIF orientation not supported; convert the image to PNG.'));if(info.widthPx!==image.widthPx||info.heightPx!==image.heightPx||image.bytes!==undefined&&image.bytes!==bytes.length||image.sha256!==undefined&&image.sha256!==await digest(bytes))throw Error(TL('La imagen no coincide con sus dimensiones, bytes o huella.','The image does not match its dimensions, bytes or fingerprint.'));
   if(decodeImage)await decodeImage(bytes,info);images.push({image,bytes,info});
  }if(used.size!==entries.size)throw Error(TL('El ZIP contiene entradas ajenas al proyecto.','The ZIP contains entries that do not belong to the project.'));return {project,images};
 }
 async function encode(project,get,{withProject=false}={}){C.validate(project);const p=C.clone(project),entries=new Map();for(const image of p.sourceImages||[]){const blob=await get(image.storage.ref||image.id);if(!blob)throw Error(TL('Imagen local no disponible: ','Local image not available: ')+image.id);const bytes=new Uint8Array(await blob.arrayBuffer()),info=T.imageInfo(bytes,image.mediaType);image.widthPx=info.widthPx;image.heightPx=info.heightPx;image.bytes=bytes.length;image.sha256=await digest(bytes);delete image.originalFileName;image.storage={kind:'sidecar-file',ref:`images/${image.id}.${{'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[image.mediaType]}`};entries.set(image.storage.ref,bytes);}entries.set('project.json',encoder.encode(JSON.stringify(p,null,2)));const archive=zip(entries);return withProject?{archive,project:p}:archive;}
 // `path` is exported so a wider layout (js/expediente-core.js) accepts exactly these names without copying the rule.
 const api={crc,zip,unzip,digest,validateEntries,encode,path};if(typeof module==='object')module.exports=api;else root.FloorPlanPackage=api;
})(globalThis);
