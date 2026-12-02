'use strict';

let labPdfLibrary;
async function openVerifiedSheet(sheet) {
  const lib=await (labPdfLibrary ||= import('/pdfjs/pdf.min.mjs').then(pdf=>{
    pdf.GlobalWorkerOptions.workerSrc='/pdfjs/pdf.worker.min.mjs';return pdf;
  }));
  const response=await fetch(sheet.pdf);
  if(!response.ok)throw Error('No se pudo leer el PDF fuente.');
  const bytes=await response.arrayBuffer();
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
    byte=>byte.toString(16).padStart(2,'0')).join('');
  if(hash!==sheet.sourceSha256)throw Error('La huella del PDF cambió. Vuelve a abrir la hoja.');
  return lib.getDocument({data:new Uint8Array(bytes),isEvalSupported:false});
}
