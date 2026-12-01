'use strict';

function setupSheetSearch({sheets, current, onCitation, download}) {
  const el=id=>document.getElementById(id);
  const dialog=el('sheetSearch'), query=el('sheetSearchQuery'), results=el('sheetSearchResults'), note=el('sheetSearchStatus');
  const copy=el('sheetSearchSave');
  let token=0, matched=null, worker;
  const normalized=value=>value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase();
  const words=value=>normalized(value).match(/[\p{L}\p{N}]+/gu)||[];
  const lib=()=>worker ||= import('/pdfjs/pdf.min.mjs').then(pdf=>{
    pdf.GlobalWorkerOptions.workerSrc='/pdfjs/pdf.worker.min.mjs';return pdf;
  });
  const cache=new Map();
  const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
    byte=>byte.toString(16).padStart(2,'0')).join('');

  function bounds(item, styles, viewport) {
    const [a,b,c,d,x,y]=item.transform, width=Math.hypot(a,b), height=Math.hypot(c,d);
    if(!width||!height)return null;
    const end=[x+a/width*item.width,y+b/width*item.width];
    const style=styles[item.fontName];
    const ascend=style?.ascent??0.8, descend=style?.descent??-0.2;
    const corners=[[x,y],end].flatMap(([px,py])=>[ascend,descend].map(f=>viewport.convertToViewportPoint(px+c*f,py+d*f)));
    const clamp=(v,max)=>Math.max(0,Math.min(v,max));
    const result=[Math.min(...corners.map(p=>p[0])),Math.min(...corners.map(p=>p[1])),
      Math.max(...corners.map(p=>p[0])),Math.max(...corners.map(p=>p[1]))].map((v,i)=>clamp(v,i%2?viewport.height:viewport.width));
    return result[2]>result[0]&&result[3]>result[1]?result:null;
  }
  async function index(sheet) {
    const pdfjs=await lib();
    const response=await fetch(sheet.pdf);
    if(!response.ok)throw Error('No se pudo leer el PDF fuente.');
    const bytes=await response.arrayBuffer();
    if(await digest(bytes)!==sheet.sourceSha256)throw Error('La huella del PDF cambió. Vuelve a abrir la hoja.');
    const task=pdfjs.getDocument({data:new Uint8Array(bytes),isEvalSupported:false});
    try {
      const page=await (await task.promise).getPage(sheet.page), viewport=page.getViewport({scale:1});
      const text=await page.getTextContent();
      const lines=[];
      let line=[];
      for (const item of text.items) {
        const bbox=item.str?.trim()&&bounds(item,text.styles,viewport);
        if(bbox)line.push({text:item.str.trim(),bbox});
        if(item.hasEOL&&line.length){lines.push(line);line=[];}
      }
      if(line.length)lines.push(line);
      return lines;
    } finally {await task.destroy();}
  }
  function pageIndex(sheet) {
    const key=sheet.sourceSha256+'#'+sheet.page;
    if(!cache.has(key))cache.set(key,index(sheet).catch(error=>{cache.delete(key);throw error;}));
    return cache.get(key);
  }
  const sameDocument=()=>{const sheet=current();return sheets().filter(candidate=>
    candidate.document===sheet.document&&candidate.revision===sheet.revision);};
  function find(lines, wanted, sheet) {
    const hits=[];
    for (const line of lines) {
      const indexed=line.flatMap((item,i)=>words(item.text).map(value=>({value,i})));
      const parts=new Set();
      for(let i=0;i<=indexed.length-wanted.length;i++){
        const span=indexed.slice(i,i+wanted.length);
        if(!wanted.every((word,j)=>word===span[j].value))continue;
        const from=span[0].i,to=span.at(-1).i;
        const key=from+'-'+to;
        if(parts.has(key))continue;
        parts.add(key);
        const elements=line.slice(from,to+1);
        const bbox=[0,1,2,3].map(i=>Math[i<2?'min':'max'](...elements.map(item=>item.bbox[i])));
        hits.push({key:sheet.key,sheet:sheet.id,page:sheet.page,revision:sheet.revision,sha256:sheet.sourceSha256,
          text:elements.map(item=>item.text).join(' '),bbox,source:'vector-text'});
      }
    }
    return hits;
  }
  function clear() {token++;matched=null;results.replaceChildren();copy.disabled=true;note.textContent='';}
  el('sheetSearchOpen').onclick=()=>{
    clear();
    query.value='';
    el('sheetSearchScope').textContent='Expediente actual · '+current().revision+' · '+sameDocument().length+' hoja(s)';
    dialog.showModal();
  };
  dialog.addEventListener('close',()=>{token++;});
  query.addEventListener('input',clear);
  el('sheetSearchForm').onsubmit=async event=>{
    event.preventDefault();
    clear();
    const ticket=token,wanted=words(query.value), scope=sameDocument(), noText=[], hits=[];
    if(!wanted.length){note.textContent='Introduce un término o código de acabado.';return;}
    note.textContent='Leyendo texto vectorial…';
    try {
      for(const sheet of scope) {
        const lines=await pageIndex(sheet);
        if(ticket!==token)return;
        if(!lines.length)noText.push(sheet.id);
        hits.push(...find(lines,wanted,sheet));
      }
      if(ticket!==token || !dialog.open)return;
      matched={query:query.value,total:hits.length,noTextSheets:noText,citations:hits.slice(0,40)};
      note.textContent=hits.length+' coincidencia(s)'+(hits.length>40?' · se muestran 40':'')
        +(noText.length?' · sin capa de texto en '+noText.join(', ') : '');
      for(const hit of matched.citations) {
        const li=document.createElement('li'),button=document.createElement('button');
        button.type='button';button.className='trace-link';
        button.textContent=hit.sheet+' · Hoja '+hit.page+' · '+hit.text;
        button.onclick=()=>{dialog.close();onCitation(hit);};
        li.append(button);results.append(li);
      }
      copy.disabled=!hits.length;
    }catch(error){if(ticket===token&&dialog.open)note.textContent=error.message;}
  };
  copy.onclick=()=>{if(matched)download(matched,'citas-del-plano.json');};
}
