'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {createHash}=require('node:crypto');
const K=require('./ux07/kit.cjs');

const fixtures=path.join(__dirname,'fixtures','pdf-inspection');
const labels=require('./fixtures/pdf-inspection/labels.json');
const output=process.env.PDF_INSPECTION_EVIDENCE;
const engine=process.env.PDF_INSPECTION_BROWSER||'chromium';
const mobile=process.env.PDF_INSPECTION_MOBILE==='1';
const viewport=mobile?{width:390,height:844}:{width:1440,height:960};
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const left=[[350*4/3,142*4/3],[350*4/3,322*4/3],[230*4/3,262*4/3]];
const right=left.map(([x,y])=>[.8*y,.8*(960-x)]);

test('PDF citations, native layers, confirmed symbols and crop calibration in RUBIK',{timeout:150000},async()=>{
  const env=await K.start({authority:true});
  const browser=engine==='chromium'?env.browser:await require('playwright')[engine].launch();
  let context;
  try{
    context=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile});
    const page=await context.newPage(), watch=K.watch(page,env.base);
    page.setDefaultTimeout(12000);
    const get=id=>page.locator('#'+id);
    const state=()=>page.evaluate(()=>FloorPlanPdfMeasurements.read(FloorPlanApp.project));
    const ready=async()=>{
      await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
      if(await page.locator('#welcomeDialog[open]').count())await page.keyboard.press('Escape');
      await get('workArea-analyze').click();
      await page.locator('[data-route="pdf-measurement"]').click();
    };
    const close=()=>get('pdfInspectionClose').click();
    const status=async(id,label)=>{
      try{await get(id).getByText(label).waitFor();}
      catch(error){throw new Error('Expected '+label+' in '+id+'; received '+await get(id).textContent(),{cause:error});}
    };
    const attach=async name=>{
      const source=path.join(fixtures,name);
      const hash=digest(await fs.readFile(source));
      await get('pdfMeasurementFile').setInputFiles(source);
      await page.waitForFunction(hash=>document.querySelector('#pdfMeasurementRevision').value===hash,hash);
      await status('pdfMeasurementStatus',/PDF guardado/);
      await get('pdfSearchOpen:enabled').waitFor();
    };
    const pick=async (id,point)=>{
      const svg=get(id);
      const screen=()=>svg.evaluate((svg,p)=>{
        const value=new DOMPoint(...p).matrixTransform(svg.getScreenCTM());
        return {x:value.x,y:value.y};
      },point);
      await svg.scrollIntoViewIfNeeded();
      if(mobile){
        await svg.evaluate((svg,p)=>{
          const at=new DOMPoint(...p).matrixTransform(svg.getScreenCTM()),frame=svg.closest('dialog');
          const bounds=frame.getBoundingClientRect();
          if(!svg.contains(document.elementFromPoint(at.x,at.y)) || at.y>bounds.bottom-56 || at.y<bounds.top+42)
            frame.scrollTop+=at.y-(bounds.top+bounds.bottom)/2;
        },point);
      }
      const {x,y}=await screen();
      if(mobile){
        const hit=await svg.evaluate((node,{x,y})=>{
          const top=document.elementFromPoint(x,y);
          return {inside:node.contains(top),target:top?.outerHTML.slice(0,100)};
        },{x,y});
        assert.ok(hit.inside,id+' at '+x+','+y+' hits '+hit.target);
        await page.touchscreen.tap(x,y);
      }
      else await page.mouse.click(x,y);
    };
    const trace=async(points,metres)=>{
      for(const point of points)await pick('pdfMeasurementSheet',point);
      if(metres)await get('pdfMeasurementMetres').fill(String(metres));
      await get('pdfMeasurementFinish').click();
    };
    const calibrate=async (first,last,metres1,metres2)=>{
      if(await get('pdfMeasurementSnap').isVisible())await get('pdfMeasurementSnap').uncheck();
      await get('pdfMeasurementTool').selectOption('primary');
      await trace(first,metres1);
      assert.equal(await get('pdfMeasurementTool').inputValue(),'check');
      await get('pdfMeasurementTool').selectOption('check');
      await trace(last,metres2);
      assert.equal(await get('pdfMeasurementTool').inputValue(),'area',await get('pdfMeasurementStatus').textContent());
    };
    const search=async(query,result)=>{
      await get('pdfSearchOpen').click();
      await get('pdfSearchQuery').fill(query);
      await get('pdfSearchRun').click();
      await status('pdfInspectionStatus',result);
    };
    const capture=async (name,selector)=>{
      if(!output)return;
      if(selector)await page.locator(selector).scrollIntoViewIfNeeded();
      await page.screenshot({path:path.join(output,name+'.png')});
    };
    if(output)await fs.mkdir(output,{recursive:true});
    await page.goto(env.base);await ready();

    await attach('acabados-index.pdf');
    const factHash=digest(await fs.readFile(path.join(fixtures,'acabados-index.pdf')));
    await search('salon',/2 · Coincidencias/);
    assert.equal(await get('pdfSearchResults').locator('li').count(),2);
    await close();
    await search('TAR-09',/1 · Coincidencias/);
    await get('pdfSearchResults').getByRole('button',{name:/R1 · Hoja 2/}).click();
    const citation=page.locator('#pdfMeasurementSheet [data-pdf-citation]');
    await citation.waitFor();
    assert.equal(await get('pdfMeasurementRevision').inputValue(),factHash);
    assert.equal(await get('pdfMeasurementPage').inputValue(),'2');
    const bbox=await citation.evaluate(node=>['x','y','width','height'].map(key=>+node.getAttribute(key)));
    assert.ok(bbox.slice(2).every(n=>n>0));
    await capture('cita-hoja-2');
    await attach('scan-rotado.pdf');
    await search('pavimento',/Sin coincidencias/);
    await status('pdfSearchTextless',/Hojas sin capa.*1/);
    assert.equal(await get('pdfSearchResults').locator('li').count(),0);
    await close();

    await attach('simbolos.pdf');
    await calibrate([[75,93],[375,93]],[[50,130],[50,310]],5,3);
    await get('pdfSymbolsOpen').click();
    await status('pdfInspectionStatus',/primera esquina/);
    await pick('pdfSymbolSheet',[65,115]);await pick('pdfSymbolSheet',[480,382]);await pick('pdfSymbolSheet',[115,300]);
    await status('pdfInspectionStatus',/círculo con cruz dentro del ámbito/);
    await pick('pdfSymbolSheet',[140,170]);
    await status('pdfInspectionStatus',/4 · Candidatos.*1/);
    const options=get('pdfSymbolResults').locator('input[type=checkbox]');
    assert.equal(await options.count(),4);
    assert.equal(await get('pdfSymbolDraft').isDisabled(),true);
    for(const i of [1,2,3])await options.nth(i).check();
    await capture('simbolos-confirmados','#pdfSymbolResults');
    await get('pdfSymbolDraft').click();
    await status('pdfMeasurementStatus',/Recuento en borrador/);
    assert.equal((await state()).measurements.length,0);
    assert.equal(await get('pdfMeasurementApply').isVisible(),false);
    await get('pdfMeasurementFinish').click();
    await status('pdfMeasurementStatus',/Medición guardada/);
    const measured=(await state()).measurements.at(-1);
    assert.deepEqual([measured.kind,measured.value,measured.page],['count',3,1]);
    assert.deepEqual(measured.points.map(p=>p.map(Math.round)),[[220,210],[315,275],[415,320]]);
    assert.equal((await state()).bindings.length,0);
    await get('pdfMeasurementItem').selectOption('new');
    await get('pdfMeasurementItemName').fill('Recuento comprobado');
    await get('pdfMeasurementApply').click();
    await status('pdfMeasurementStatus',/Cantidad vinculada/);
    assert.equal((await state()).bindings.length,1);

    const candidateCentres=()=>get('pdfSymbolResults').locator('label span').allTextContents().then(
      entries=>entries.map(entry=>entry.split(' · ').at(-1).split(', ').map(Number)));
    const sample=labels['instalaciones-vector.pdf'];
    await attach('instalaciones-vector.pdf');
    await get('pdfSymbolsOpen').click();
    await status('pdfInspectionStatus',/primera esquina/);
    for(const point of [...sample.area,sample.sample])await pick('pdfSymbolSheet',point);
    await status('pdfInspectionStatus',/5 · Candidatos.*2/);
    assert.deepEqual(await candidateCentres(),sample.positives);
    assert.ok(await get('pdfSymbolDraft').isDisabled());
    await close();
    await get('pdfMeasurementPage').selectOption(String(sample.negativePage));
    await status('pdfMeasurementStatus',/Hoja 2/);
    await get('pdfSymbolsOpen').click();
    await status('pdfInspectionStatus',/no contiene círculos con cruz/);
    assert.equal(await get('pdfSymbolResults').locator('input').count(),0);
    await close();

    await attach('capas.pdf');
    await calibrate([[103,140],[483,140]],[[103,140],[103,330]],3.8,1.9);
    await get('pdfMeasurementTool').selectOption('line');
    await trace([[103,140],[483,140]]);
    await status('pdfMeasurementStatus',/Medición guardada/);
    const before=await state();
    await get('pdfLayersOpen').click();
    await status('pdfInspectionStatus',/Vista de capas lista/);
    const layer=get('pdfLayerOptions').locator('input[type=checkbox]').last();
    const canvas=()=>get('pdfLayerCanvas').evaluate(node=>node.toDataURL());
    const pixels=await canvas();
    await capture('capas-activas','#pdfLayerOptions');
    await layer.uncheck();
    await status('pdfInspectionStatus',/Vista de capas actualizada/);
    assert.notEqual(await canvas(),pixels);
    await capture('capa-oculta','#pdfLayerOptions');
    await layer.check();
    await page.waitForFunction(before=>document.querySelector('#pdfLayerCanvas').toDataURL()===before,pixels);
    await close();
    assert.deepEqual(await state(),before);

    await attach('capas-instalaciones.pdf');
    const beforeNested=await state();
    await get('pdfLayersOpen').click();
    await status('pdfInspectionStatus',/Vista de capas lista/);
    const lights=get('pdfLayerOptions').getByRole('checkbox',{name:'Alumbrado'});
    assert.equal(await lights.isChecked(),false);
    const hidden=await canvas();
    await lights.check();
    await status('pdfInspectionStatus',/Vista de capas actualizada/);
    assert.notEqual(await canvas(),hidden);
    await close();
    assert.deepEqual(await state(),beforeNested);
    await get('pdfLayersOpen').click();
    await status('pdfInspectionStatus',/Vista de capas lista/);
    assert.equal(await lights.isChecked(),false);
    await close();

    await get('pdfStitchOpen').click();
    for(const [name,fixture] of [['A','recorte-a.png'],['B','recorte-b.png']]){
      await get('pdfStitchFile'+name).setInputFiles(path.join(fixtures,fixture));
      await page.waitForFunction(id=>document.getElementById(id).hasAttribute('viewBox'),'pdfStitch'+name);
    }
    const pairs=async second=>{
      for(let i=0;i<3;i++){
        for(const [id,point] of [['pdfStitchA',left[i]],['pdfStitchB',second[i]]]){
          await pick(id,point);
          assert.equal(await get(id).locator('circle').count(),i+1,id+' marker '+(i+1));
        }
      }
    };
    const wrong=right.map(([x,y],i)=>i===2?[x+20,y]:[x,y]);
    await pairs(wrong);
    await status('pdfInspectionStatus',/Las referencias discrepan/);
    assert.equal(await get('pdfStitchAttach').isDisabled(),true);
    await get('pdfStitchReset').click();
    await pairs(right);
    await status('pdfInspectionStatus',/Calibración requerida/);
    await capture('recortes-registrados','#pdfStitchComposite');
    await get('pdfStitchAttach').click();
    await page.waitForFunction(()=>FloorPlanPdfMeasurements.read(FloorPlanApp.project).revisions.at(-1)?.registration);
    await status('pdfMeasurementStatus',/PDF guardado/);
    await get('pdfSearchOpen:enabled').waitFor();
    assert.equal(await get('pdfMeasurementTool').inputValue(),'primary');
    const joined=(await state()).revisions.at(-1);
    const registration=joined.registration;
    assert.ok(registration.residualPx<=3);
    assert.deepEqual(registration.hashes,await Promise.all(['recorte-a.png','recorte-b.png'].map(async name=>digest(await fs.readFile(path.join(fixtures,name))))));
    const [a,b,c,d,e,f]=registration.matrix;
    const projected=[[0,0],[512,0],[0,608],[512,608]].map(([x,y])=>[a*x+c*y+e,b*x+d*y+f]);
    const [originX,originY]=[0,1].map(i=>Math.floor(Math.min(0,...projected.map(p=>p[i]))));
    const onComposite=([x,y])=>[x*4/3-originX,y*4/3-originY];
    const horizontal=[[110,112],[350,112]].map(onComposite);
    const vertical=[[80,142],[80,322]].map(onComposite);
    await calibrate(horizontal,vertical,4,3);
    await get('pdfMeasurementTool').selectOption('line');
    await trace([[110,142],[350,142]].map(onComposite));
    await status('pdfMeasurementStatus',/Medición guardada/);
    const recalibratedLength=(await state()).measurements.at(-1).value;
    assert.ok(Math.abs(recalibratedLength-4)<.06);
    await page.reload();await ready();
    assert.deepEqual((await state()).revisions.at(-1).registration,registration);
    assert.equal(await get('pdfMeasurementRevision').inputValue(),joined.hash);
    assert.deepEqual(watch.errors,[]);
    if(output)await fs.writeFile(path.join(output,'resultado.json'),JSON.stringify({
      engine,version:browser.version(),viewport,citation:{hash:factHash,revision:1,page:2,bbox},textless:true,
      symbols:{candidates:4,legendExcluded:1,confirmed:3,draftBeforeBinding:true,
        secondSheet:{candidates:5,legendExcluded:2,negativeControlCandidates:0}},
      layers:{changedPixels:true,ledgerIdentical:true,nestedAndInitiallyHidden:true},registration,rejectedWrongThirdPoint:true,recalibratedLength,reopened:true,
    },null,2));
  }finally{
    await context?.close();
    if(browser!==env.browser)await browser.close();
    await env.stop();
  }
});
