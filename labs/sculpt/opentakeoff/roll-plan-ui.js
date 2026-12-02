'use strict';
(() => {
  const el=id=>document.getElementById(id);
  const canvas=el('rollMap'),ns='http://www.w3.org/2000/svg';
  const n=new Intl.NumberFormat('es-ES',{maximumFractionDigits:3});
  let report;
  const svg=(tag,attrs,text)=>{
    const node=document.createElementNS(ns,tag);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
    if(text)node.textContent=text;
    canvas.append(node);
  };
  el('rollOpen').onclick=async()=>{
    el('rollDialog').showModal();
    if(report)return;
    try {
      const response=await fetch('/api/roll');
      if(!response.ok)throw Error('No se pudo calcular el plan de cortes.');
      report=await response.json();
      const w=report.widthMm,l=report.purchaseLengthMm;
      canvas.setAttribute('viewBox','-30 -30 '+(l+60)+' '+(w+60));
      svg('rect',{x:0,y:0,width:l,height:w,fill:'#fff',stroke:'#324755','stroke-width':12});
      for(const band of report.bandLayout) {
        if(band.alignmentOffcutMm)svg('rect',{x:band.yMm-band.alignmentOffcutMm,y:0,width:band.alignmentOffcutMm,height:w,fill:'#f1ddae'});
        for(const piece of band.pieces) {
          svg('rect',{x:band.yMm,y:piece.xMm,width:piece.cutLengthMm,height:piece.cutWidthMm,
            fill:'#d6e7dc',stroke:'#35684c','stroke-width':9});
          svg('text',{x:band.yMm+50,y:piece.xMm+190,'font-size':155,fill:'#17362a'},piece.id);
          const row=el('rollRows').insertRow();
          for(const cell of [piece.id+' · '+piece.name,piece.cutWidthMm+' × '+piece.cutLengthMm+' mm',band.yMm+' mm'])
            row.insertCell().textContent=cell;
        }
      }
      el('rollTotal').textContent='Compra '+n.format(l/1000)+' m lineales · '+n.format(report.purchaseAreaM2)+' m² de rollo';
      el('rollLoss').textContent='Piezas netas '+n.format(report.netAreaM2)+' m² · diferencia '+n.format(report.differenceAreaM2)
        +' m² · margen por borde '+report.trimMm+' mm · repetición '+report.repeatMm+' mm';
      el('rollDownload').disabled=false;
    }catch(error){el('rollTotal').textContent=error.message;}
  };
  el('rollDownload').onclick=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='plan-rollo-sintetico.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
  };
})();
