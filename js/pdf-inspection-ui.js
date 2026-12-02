(function () {
  'use strict';
  const P=window.FloorPlanPdfInspection;
  if(!P)return;

  function create(host){
    const {el,button,t}=host;
    const clean=value=>t(String(value).replace(/[\u3400-\u9fff\uf900-\ufaff\u{20000}-\u{323af}]/gu,' '),
      String(value).replace(/[\u3400-\u9fff\uf900-\ufaff\u{20000}-\u{323af}]/gu,' '),String(value)).trim();
    const modal=el('dialog',document.body,{id:'pdfInspectionDialog',className:'ai-render-dialog pdfm-inspection'});
    const head=el('div',modal,{className:'ai-render-head'});
    const title=el('h2',head,{id:'pdfInspectionTitle'});
    modal.setAttribute('aria-labelledby',title.id);
    button(head,t('Cerrar','Close','关闭'),()=>modal.close(),'pdfInspectionClose');
    const status=el('p',modal,{id:'pdfInspectionStatus',className:'pdfm-status'});
    status.setAttribute('role','status');
    const body=el('div',modal,{className:'pdfm-inspection-body'});
    let citation, generation=0, sourceButton;
    const search=button(host.sourceRow,'',()=>open(search,'search',searchPanel),'pdfSearchOpen');
    const layers=button(host.sourceRow,'',()=>open(layers,'layers',layerPanel),'pdfLayersOpen');
    const symbols=button(host.sourceRow,'',()=>open(symbols,'symbols',symbolPanel),'pdfSymbolsOpen');
    const stitch=button(host.sourceRow,'',()=>open(stitch,'stitch',stitchPanel),'pdfStitchOpen');
    function update(){
      const state=host.state();
      search.textContent=t('Buscar en el plano','Find in drawing','在图纸中查找');
      layers.textContent=t('Capas PDF','PDF layers','PDF 图层');
      symbols.textContent=t('Recuento de símbolos','Count symbols','统计符号');
      stitch.textContent=t('Unir recortes','Join crops','拼接裁剪图');
      modal.querySelector('#pdfInspectionClose').textContent=t('Cerrar','Close','关闭');
      for(const control of [search,layers,symbols])control.disabled=!state.rendered||state.busy;
      stitch.disabled=state.busy;
    }
    function reset(){
      generation++;citation=null;
      if(modal.open)modal.close();
    }
    modal.addEventListener('close',()=>{
      if(modal.open)return;
      generation++;body.replaceChildren();
      if(host.state().open)sourceButton?.focus({preventScroll:true});
    });
    function note(value){status.textContent=value;}
    function failure(error){
      const messages={
        missing:t('Vuelve a adjuntar el PDF original desde este navegador.','Attach the original PDF again from this browser.','请在此浏览器重新附加原 PDF。'),
        dense:t('La hoja supera el límite de análisis vectorial. Puedes contar a mano.','This sheet exceeds the vector analysis limit. You can count manually.','页面超过矢量分析限制。可手动统计。'),
        sample:t('Marca el centro de un círculo con cruz dentro del ámbito.','Pick the centre of a circle with a cross inside the area.','请在范围内标出带十字圆形符号的中心。'),
        pair:t('Separa al menos 50 píxeles los dos puntos de ajuste en cada recorte.','Separate the two alignment points by at least 50 pixels in each crop.','每张裁剪图的两个对准点至少间隔 50 像素。'),
        control:t('El tercer punto debe estar separado de la línea que une los dos primeros.','The third point must be clear of the line through the first two.','第三点须远离前两点连线。'),
        canvas:t('Las dimensiones de la imagen superan el límite admitido.','The image dimensions exceed the supported limit.','图像尺寸超出限制。'),
        scale:t('Escala relativa fuera del intervalo admitido (0,25–4).','Relative scale outside the supported range (0.25–4).','相对比例超出范围（0.25–4）。'),
        file:t('Selecciona un PNG o JPEG válido de hasta 12 MB.','Choose a valid PNG or JPEG up to 12 MB.','请选择不超过 12 MB 的有效 PNG 或 JPEG。'),
      };
      note(messages[error.code||error.message]||t('No se pudo completar la comprobación.','The check could not be completed.','无法完成检查。'));
    }
    function field(parent,label,props){
      const node=el('input',null,props);
      const container=el('label',parent);
      container.append(el('span',null,{textContent:label}),node);
      return node;
    }
    function open(control,kind,panel){
      const state=host.state(), id=++generation;
      const isCurrent=()=>modal.open&&generation===id&&host.state().open&&host.state().owner===state.owner
        &&host.state().hash===state.hash&&host.state().page===state.page;
      const run=fn=>async(...args)=>{try{await fn(...args);}catch(error){if(isCurrent())failure(error);}};
      sourceButton=control;title.textContent=control.textContent;modal.dataset.mode=kind;
      body.replaceChildren();note('');modal.showModal();
      run(()=>panel(state,isCurrent,run))();
    }
    async function withPdf(state,use){
      const {loaded,lib}=await host.openPdf(state.hash);
      try{return await use(await loaded.promise,lib);}
      finally{await loaded.destroy();}
    }
    function rect(attrs,container){
      const node=document.createElementNS('http://www.w3.org/2000/svg','rect');
      for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
      container.append(node);
      return node;
    }
    function overlay(hash,page,svg){
      if(citation?.hash!==hash||citation.page!==page)return;
      const [x,y,right,bottom]=citation.bbox;
      rect({x,y,width:right-x,height:bottom-y,fill:'#f2a700','fill-opacity':'.32',stroke:'#9d5800',
        'stroke-width':2,'vector-effect':'non-scaling-stroke','data-pdf-citation':'1','pointer-events':'none'},svg);
    }
    function searchPanel(state,current,run){
      const form=el('form',body,{className:'pdfm-row'});
      const query=field(form,t('Texto o código','Text or code','文本或代码'),{id:'pdfSearchQuery',type:'search',maxLength:100,required:true});
      const submit=el('button',form,{id:'pdfSearchRun',type:'submit',textContent:t('Buscar','Search','搜索')});
      const entries=el('ol',body,{id:'pdfSearchResults'});
      const paper=el('p',body,{id:'pdfSearchTextless'});
      form.onsubmit=run(async event=>{
        event.preventDefault();
        const tokens=P.words(query.value);
        if(!tokens.length)return;
        submit.disabled=true;entries.replaceChildren();paper.textContent='';
        note(t('Leyendo las hojas de la revisión…','Reading sheets in this revision…','正在读取此修订的各页…'));
        const hits=[], noText=[];
        let truncated=false;
        try{
          await withPdf(state,async pdf=>{
            for(let page=1;current()&&page<=pdf.numPages;page++){
              const sheet=await pdf.getPage(page), content=await sheet.getTextContent();
              if(!content.items.some(item=>item.str?.trim()))noText.push(page);
              if(hits.length<100){
                const found=P.citations(content,sheet.getViewport({scale:1}),tokens);
                if(found.length>=100||found.length+hits.length>=100)truncated=true;
                hits.push(...found.slice(0,100-hits.length).map(hit=>({...hit,hash:state.hash,page})));
              }else truncated=true;
            }
          });
          if(!current())return;
          for(const hit of hits){
            const entry=el('li',entries);
            button(entry,'R'+state.revision+' · '+t('Hoja ','Sheet ','页 ')+hit.page+' · '+(clean(hit.text)||t('Texto encontrado','Matching text','匹配的文本')),()=>{
              citation=hit;modal.close();host.reveal(hit);
            });
          }
          note(hits.length
            ? hits.length+(truncated?'+':'')+' · '+t('Coincidencias','Matches','匹配')
            : t('Sin coincidencias en el texto extraíble.','No matches in extractable text.','可提取文本中无匹配。'));
          if(noText.length)paper.textContent=t('Hojas sin capa de texto extraíble (sin OCR): ','Sheets without extractable text (no OCR): ','无可提取文本层的页面（未做 OCR）：')+noText.join(', ');
        }finally{if(current())submit.disabled=false;}
      });
    }
    function pageCanvas(parent){
      const sheet=el('div',parent,{className:'pdfm-inspection-sheet'});
      const canvas=el('canvas',sheet);
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      sheet.append(svg);
      return {sheet,canvas,svg};
    }
    function view(target,viewport){
      target.svg.setAttribute('viewBox','0 0 '+viewport.width+' '+viewport.height);
      target.sheet.style.aspectRatio=viewport.width+'/'+viewport.height;
    }
    async function renderPage(page,target,optionalContentConfigPromise){
      const base=page.getViewport({scale:1});
      const vp=page.getViewport({scale:Math.min(2,1500/Math.max(base.width,base.height))});
      target.canvas.width=Math.ceil(vp.width);target.canvas.height=Math.ceil(vp.height);
      view(target,base);
      await page.render({canvasContext:target.canvas.getContext('2d'),viewport:vp,background:'#fff',optionalContentConfigPromise}).promise;
      return base;
    }
    async function layerPanel(state,current,run){
      el('p',body,{textContent:t('La visibilidad solo afecta a esta vista. Las mediciones guardadas conservan su hoja y trazado.',
        'Visibility affects only this view. Saved measurements retain their sheet and geometry.','可见性仅影响此视图。已保存的测量保留页码及几何信息。')});
      const controls=el('div',body,{className:'pdfm-row',id:'pdfLayerOptions'});
      const target=pageCanvas(body);target.canvas.id='pdfLayerCanvas';
      await withPdf(state,async pdf=>{
        const page=await pdf.getPage(state.page), config=await pdf.getOptionalContentConfig({intent:'display'});
        const ids=entries=>(entries||[]).flatMap(entry=>typeof entry==='string'?[entry]:ids(entry?.order));
        const groups=[...new Set(ids(config.getOrder()))].map(id=>[id,config.getGroup(id)]).filter(([,group])=>group);
        await renderPage(page,target,Promise.resolve(config));
        if(!current())return;
        if(!groups.length){
          note(t('Este PDF no contiene capas configurables.','This PDF has no configurable layers.','此 PDF 无可配置图层。'));
          return;
        }
        note(t('Vista de capas lista.','Layer view ready.','图层视图已就绪。'));
        await new Promise(resolve=>{
          const inputs=new Map();
          const onClose=()=>resolve();
          modal.addEventListener('close',onClose,{once:true});
          groups.forEach(([id,group],i)=>{
            const control=field(controls,clean(group.name)||t('Capa ','Layer ','图层 ')+(i+1),
              {type:'checkbox',checked:group.visible,disabled:!!group.locked});
            inputs.set(id,control);
            control.onchange=run(async()=>{
              for(const input of inputs.values())input.disabled=true;
              try{
                config.setVisibility(id,control.checked);
                await renderPage(page,target,Promise.resolve(config));
                if(current())note(t('Vista de capas actualizada.','Layer view updated.','图层视图已更新。'));
              }finally{
                if(current())for(const [key,input] of inputs){
                  const updated=config.getGroup(key);
                  input.disabled=!!updated.locked;input.checked=updated.visible;
                }
              }
            });
          });
        });
      });
    }
    function svgPoint(svg,event){
      const matrix=svg.getScreenCTM();
      if(!matrix)return null;
      const bounds=svg.viewBox.baseVal;
      const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
      return p.x>=0&&p.y>=0&&p.x<=bounds.width&&p.y<=bounds.height?[p.x,p.y]:null;
    }
    function dot(svg,[x,y],size,color){
      const point=document.createElementNS('http://www.w3.org/2000/svg','circle');
      for(const [key,value] of Object.entries({cx:x,cy:y,r:size,stroke:color,fill:'none','stroke-width':2,
        'vector-effect':'non-scaling-stroke'}))point.setAttribute(key,value);
      svg.append(point);
    }
    async function symbolPanel(state,current,run){
      el('p',body,{textContent:t('Círculo con cruz en PDF vectorial. Marca dos esquinas del ámbito y el centro de un símbolo. Confirma los candidatos uno a uno.',
        'Circle with cross in vector PDFs. Pick two corners of the search area and the centre of one symbol. Confirm candidates individually.',
        '在矢量 PDF 中查找带十字的圆。标出搜索区域的两个角和一个符号的中心，逐个确认候选。')});
      const tools=el('div',body,{className:'pdfm-row'});
      const target=pageCanvas(body);target.svg.id='pdfSymbolSheet';
      const results=el('div',body,{id:'pdfSymbolResults'});
      const points=[];
      let candidates, found=[], selected=new Set();
      const clear=button(tools,t('Reiniciar selección','Reset selection','重置选择'),()=>resetSelection(),'pdfSymbolReset');
      const apply=button(tools,t('Pasar a borrador de recuento','Send to count draft','转到计数草稿'),()=>{
        if(host.count(found.filter((_,i)=>selected.has(i)).map(hit=>hit.point),state))modal.close();
        else note(t('Calibra la hoja y termina o limpia el trazado abierto antes de pasar el recuento.',
          'Calibrate the sheet and finish or clear the current trace before transferring the count.','转移计数前，请校准页面并完成或清除当前轨迹。'));
      },'pdfSymbolDraft');
      clear.disabled=apply.disabled=true;
      const resetSelection=()=>{
        selected=new Set();found=[];points.length=0;target.svg.replaceChildren();results.replaceChildren();apply.disabled=true;
        note(t('Marca la primera esquina del ámbito.','Pick the first corner of the area.','标出区域第一个角。'));
      };
      await withPdf(state,async(pdf,lib)=>{
        const page=await pdf.getPage(state.page);
        const vp=await renderPage(page,target);
        const outlines=window.FloorPlanIntake.pdfVectorExtract(await page.getOperatorList(),lib.OPS);
        candidates=P.symbolCandidates(outlines,vp);
      });
      if(!current())return;
      if(!candidates.length){
        note(t('La hoja no contiene círculos con cruz reconocibles en su geometría vectorial.',
          'The sheet contains no recognisable circles with crosses in its vector geometry.','页面没有可识别的矢量带十字符号。'));
        return;
      }
      clear.disabled=false;resetSelection();
      function draw(){
        const {svg}=target;svg.replaceChildren();
        const [a,b]=points;
        if(b)rect({x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),width:Math.abs(a[0]-b[0]),height:Math.abs(a[1]-b[1]),
          fill:'none',stroke:'#196087','vector-effect':'non-scaling-stroke','stroke-dasharray':'4 4'},svg);
        else if(a)dot(svg,a,3,'#196087');
        found.forEach((hit,i)=>dot(svg,hit.point,hit.radius+3,selected.has(i)?'#08714d':'#ac5d00'));
      }
      target.svg.onclick=run(event=>{
        if(points.length>=3)return;
        const p=svgPoint(target.svg,event);if(!p)return;
        points.push(p);draw();
        if(points.length<3){
          note(points.length===1?t('Marca la esquina opuesta.','Pick the opposite corner.','标出对角。'):
            t('Marca el centro del símbolo de ejemplo.','Pick the centre of the sample symbol.','标出示例符号中心。'));
          return;
        }
        let match;
        try{match=P.sweep(candidates,...points);}catch(error){points.pop();throw error;}
        if(match.hits.length>80){
          resetSelection();
          note(t('Más de 80 candidatos. Divide el ámbito en zonas más pequeñas.','Over 80 candidates. Split the area into smaller zones.','超过 80 个候选，请缩小范围。'));
          return;
        }
        found=match.hits;draw();
        found.forEach((hit,i)=>{
          const label=t('Candidato ','Candidate ','候选 ')+(i+1)+' · '+hit.point.map(Math.round).join(', ');
          const check=field(results,label,{type:'checkbox'});
          check.onchange=()=>{
            if(check.checked)selected.add(i);else selected.delete(i);
            apply.disabled=selected.size===0;
            draw();
          };
        });
        note(found.length+' · '+t('Candidatos en el ámbito. Fuera del ámbito: ','Candidates inside the area. Outside the area: ','范围内候选。范围外：')+match.excluded);
      });
    }
    async function bitmap(file){
      if(!file||file.size>12*1024*1024||!/^image\/(?:png|jpeg)$/.test(file.type))throw Error('file');
      const object=URL.createObjectURL(file);
      const image=document.createElement('img');
      try{image.src=object;await image.decode();}
      catch{throw Error('file');}
      finally{URL.revokeObjectURL(object);}
      const {naturalWidth:w,naturalHeight:h}=image;
      if(Math.min(w,h)<50||Math.max(w,h)>6000||w*h>16000000)throw Error('canvas');
      const bytes=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
      return {image,w,h,sha256:[...new Uint8Array(bytes)].map(n=>n.toString(16).padStart(2,'0')).join('')};
    }
    function compose(a,b,matrix){
      const map=(x,y)=>[matrix[0]*x+matrix[2]*y+matrix[4],matrix[1]*x+matrix[3]*y+matrix[5]];
      const corners=[[0,0],[a.w,a.h],map(0,0),map(b.w,0),map(0,b.h),map(b.w,b.h)];
      const left=Math.floor(Math.min(...corners.map(p=>p[0]))), top=Math.floor(Math.min(...corners.map(p=>p[1])));
      const w=Math.ceil(Math.max(...corners.map(p=>p[0])))-left,h=Math.ceil(Math.max(...corners.map(p=>p[1])))-top;
      if(Math.max(w,h)>6500||w*h>16000000)throw Error('canvas');
      const result=document.createElement('canvas');result.width=w;result.height=h;
      const ctx=result.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
      ctx.setTransform(...matrix.slice(0,4),matrix[4]-left,matrix[5]-top);ctx.drawImage(b.image,0,0);
      ctx.resetTransform();ctx.drawImage(a.image,-left,-top);
      return result;
    }
    function stitchPanel(_,current,run){
      el('p',body,{textContent:t('Cortes de una misma hoja. Marca dos pares para alinear y un tercer par separado para comprobar. El recorte A manda en el solape.',
        'Crops from one sheet. Pick two matching pairs to align and one separate pair to check. Crop A takes precedence in the overlap.',
        '同一页面的裁剪图。标记两对点用于对准，另选一对用于校验。重叠处以 A 为准。')});
      const panels=el('div',body,{className:'pdfm-stitch-panels'});
      const tools=el('div',body,{className:'pdfm-row'});
      const preview=el('div',body,{id:'pdfStitchPreview'});
      const sides=[];
      let result, registration;
      button(tools,t('Restablecer puntos','Reset points','重置点'),resetPoints,'pdfStitchReset');
      const attach=button(tools,t('Adjuntar para calibrar','Attach for calibration','附加以校准'),run(async event=>{
        if(!result||!current())return;
        attach.disabled=true;
        try{
          const captured=result, metadata=registration;
          const jpeg=await new Promise(resolve=>captured.toBlob(resolve,'image/jpeg',.94));
          if(!jpeg||!current()||result!==captured)return;
          const bytes=new Uint8Array(await jpeg.arrayBuffer());
          if(!current()||result!==captured)return;
          const pixels=[captured.width,captured.height], scale=Math.min(1,1440/Math.max(...pixels));
          const output=window.FloorPlanPdfMeasurementExport.fromJpeg(bytes,pixels,pixels.map(p=>p*scale));
          modal.close();host.attach(new File([output],'rubik-recortes-unidos.pdf',{type:'application/pdf'}),event,metadata);
        }finally{if(current())attach.disabled=!result;}
      }),'pdfStitchAttach');
      attach.disabled=true;
      function invalidate(){
        result=registration=null;preview.replaceChildren();attach.disabled=true;
      }
      function resetPoints(){
        invalidate();
        for(const side of sides){side.points=[];side.target.svg.replaceChildren();}
        note(t('Marca el primer par de puntos.','Pick the first matching pair.','标记第一对点。'));
      }
      for(const name of ['A','B']){
        const box=el('section',panels);
        const input=field(box,t('Recorte ','Crop ','裁剪图 ')+name,{type:'file',accept:'image/png,image/jpeg',id:'pdfStitchFile'+name});
        const target=pageCanvas(box);target.svg.id='pdfStitch'+name;
        const side={target,picture:null,points:[],version:0};
        sides.push(side);
        input.onchange=run(async()=>{
          const id=++side.version;
          side.picture=null;target.canvas.width=target.canvas.height=0;resetPoints();
          const picture=await bitmap(input.files[0]);
          if(!current()||side.version!==id)return;
          side.picture=picture;target.canvas.width=picture.w;target.canvas.height=picture.h;
          target.canvas.getContext('2d').drawImage(picture.image,0,0);
          view(target,{width:picture.w,height:picture.h});
        });
        target.svg.onclick=run(event=>{
          if(!sides.every(value=>value.picture)||side.points.length>=3)return;
          const p=svgPoint(target.svg,event);if(!p)return;
          side.points.push(p);
          dot(target.svg,p,6,side.points.length===3?'#ac5d00':'#196087');
          if(!sides.every(value=>value.points.length===3)){
            const progress=sides.map((value,i)=>['A','B'][i]+' '+value.points.length+'/3').join(' · ');
            note(t('Referencias marcadas','References selected','已标记参考点')+' · '+progress);
            return;
          }
          const [a,b]=sides;
          const fit=P.align(a.points,b.points);
          const residual=new Intl.NumberFormat(t('es-ES','en-GB','zh-CN'),{maximumFractionDigits:2}).format(fit.residualPx);
          if(!fit.valid){
            note(t('Las referencias discrepan. Error de control: ','References disagree. Control error: ','参考点不一致。控制误差：')+residual+' px');
            return;
          }
          result=compose(a.picture,b.picture,fit.matrix);
          result.id='pdfStitchComposite';preview.append(result);
          registration={hashes:sides.map(value=>value.picture.sha256),matrix:fit.matrix,residualPx:fit.residualPx};
          attach.disabled=false;
          note(t('Error de control: ','Control error: ','控制误差：')+residual+' px · '+t('Calibración requerida tras adjuntar.','Calibration required after attaching.','附加后须校准。'));
        });
      }
    }
    return {update,reset,overlay};
  }
  window.FloorPlanPdfInspectionUI={create};
})();
