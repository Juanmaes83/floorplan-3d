/* One local, fixed revision per report. Only explicitly selected image pixels
   go through the existing PDF encoder, never original files, EXIF, notes or audio. */
'use strict';
window.RubikSiteVisitPdf=async function(record,{quote,kindOf,describe,t,display,dimensions,status,sources,name,partial,permissions}) {
  const pages=[],canvas=document.createElement('canvas');
  canvas.width=1240;canvas.height=1754;
  const ctx=canvas.getContext('2d');
  const ink='#242e31',teal='#195662',muted='#526368',wine='#793b4b';
  function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
  function text(value,x,y,size=26,color=ink,weight=400,max=1070) {
    ctx.fillStyle=color;ctx.font=weight+' '+size+'px Arial, sans-serif';
    ctx.fillText(value,x,y,max);
  }
  // The relative position and wall clearance have not been surveyed. Show
  // separate elevations only, never infer a placement in a recess.
  function elevation(x,title,width,height,scale) {
    if(width.status!=='verified'||height.status!=='verified')return;
    text(title,x,1102,22,teal,600,237);
    const w=width.mm*scale,h=height.mm*scale;
    const left=x+(234-w)/2,top=1240-h/2;
    rect(left,top,w,h,'#e9f0f0');
    ctx.strokeStyle=teal;ctx.lineWidth=2;ctx.strokeRect(left,top,w,h);
    text(width.raw+' × '+height.raw+' cm',x,1370,22,ink,600,237);
  }
  async function evidence(item) {
    const {openingWidth,openingHeight,width,height}=item.values;
    const checked=(a,b)=>a.status==='verified'&&b.status==='verified';
    const sketch=checked(openingWidth,openingHeight)||checked(width,height);
    if(sketch){
      const scale=Math.min(...[[openingWidth,openingHeight],[width,height]].filter(([w,h])=>checked(w,h)).map(([w,h])=>Math.min(209/w.mm,162/h.mm)));
      elevation(80,t('Hueco','Recess'),openingWidth,openingHeight,scale);
      elevation(checked(openingWidth,openingHeight)?350:80,kindOf(item),width,height,scale);
      text(t('Alzados independientes, sin escala.','Separate elevations, not to scale.'),80,1446,22,muted,400,509);
      text(t('Posición sin medir.','Placement not measured.'),80,1479,22,muted,400,509);
    }else{
      text(t('Alzados pendientes','Elevations pending'),80,1102,23,wine,600,505);
      text(t('Falta comprobar ancho y alto.','Width and height need confirmation.'),80,1143,22,muted,400,510);
    }
    const images=['photo','detailPhoto','sketch'].filter(k=>item.files[k]&&permissions.has(item.files[k].id));
    const col=540/Math.max(1,images.length)-20;
    let n=0;
    for(const kind of images){
      const f=item.files[kind];
      const image=await createImageBitmap(f.blob);
      const ratio=Math.min(col/image.width,365/image.height);
      const w=image.width*ratio,h=image.height*ratio,x=640+n++*(col+20);
      text(kind==='photo'?t('Fotografía','Photograph'):kind==='detailPhoto'?t('Detalle','Detail'):sources.sketch,x,1102,22,teal,600,col);
      ctx.drawImage(image,x+(col-w)/2,1126+(365-h)/2,w,h);image.close();
    }
    if(!n)text(t('Sin imágenes seleccionadas para esta copia.','No images selected for this copy.'),640,1102,22,muted,400,515);
  }
  for(const [i,item] of record.items.entries()){
    rect(0,0,1240,1754,'#fff');rect(80,76,1080,6,teal);
    text('RUBIK SOTA    /    '+t('VISITA DE OBRA','SITE VISIT'),80,138,26,teal,700);
    text('v'+record.sequence+'     ·     '+(i+1)+' / '+record.items.length,930,138,23,muted);
    text(quote?t('Solicitud de oferta','Request for quotation'):partial?t('Borrador parcial','Partial draft'):t('Informe de visita','Visit report'),80,221,49,!quote&&partial?wine:ink,700);
    text(name,80,278,31,ink,500);
    if(quote)text(quote,80,319,25,ink,600);
    text((i+1)+'   /   '+display(item.room)+'   /   '+describe(item),80,375,34,teal,700);
    text(item.date+'    ·    '+display(item.author),80,425,26,muted);
    rect(80,472,1080,62,'#e9f0f0');
    for(const [x,label] of [[100,t('Cota','Dimension')],[426,'cm'],[590,t('Estado','Status')],[870,t('Origen','Source')]])text(label,x,513,23,teal,700);
    for(const [j,id] of window.RubikSiteVisitCore.fields.entries()){
      const y=587+79*j,field=item.values[id];
      text((j>=3?kindOf(item)+' · ':'')+dimensions[j],100,y,24,ink,400,310);
      text(field.status==='verified'?field.raw:'—',426,y,26,ink,700,151);
      text(status[field.status],590,y,24,['entered','pending'].includes(field.status)?wine:teal,500,266);
      text(sources[field.source]||'—',870,y,22,muted,400,270);
      if(field.by)text(display(field.by)+' · '+field.at.slice(0,10)+' UTC',590,y+26,17,muted,400,545);
      rect(80,y+37,1080,1,'#c7d2d3');
    }
    try{await evidence(item);}catch{throw Error('pdf');}
    rect(80,1532,1080,2,'#ced8d8');
    text(quote?t('Por ficha, desglosar suministro, transporte, retirada e instalación. Indicar exclusiones.','Itemise supply, transport, removal and installation per record. State exclusions.'):(item.kind||'radiator')!=='radiator'?t('Estado actual. Verificar compatibilidad antes del encargo.','Existing condition. Confirm compatibility before ordering.'):t('Estado actual. Verificar compatibilidad y potencia con el instalador.','Existing condition. Confirm compatibility and heat output with the installer.'),80,1580,24,ink);
    text(quote?t('¿Qué referencia, moneda, impuestos, plazo y vigencia se ofrecen? ¿Qué falta confirmar?','Which reference, currency, taxes, lead time and validity apply? What needs checking?'):t('Una medida pendiente no equivale a cero.','A missing measurement is not zero.'),80,1621,23,muted);
    text(t('Revisión del plano','Plan revision')+'   '+item.revision.slice(0,16)+'    ·    '+t('Ficha','Record')+'   '+item.id.slice(0,8),80,1674,21,teal);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.92));
    if(!blob)throw Error('pdf');
    pages.push({jpeg:new Uint8Array(await blob.arrayBuffer()),pixels:[1240,1754],size:[595.28,841.89]});
  }
  return window.FloorPlanPdfMeasurementExport.fromJpegs(pages);
};
