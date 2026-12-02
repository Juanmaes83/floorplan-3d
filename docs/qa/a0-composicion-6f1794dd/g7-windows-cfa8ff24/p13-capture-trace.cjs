const Module = require('node:module');
const load = Module._load;
Module._load = function(request, ...args) {
  const resolved = load.call(this, request, ...args);
  if (request !== 'playwright') return resolved;
  const launch = resolved.chromium.launch.bind(resolved.chromium);
  return {...resolved, chromium: {launch: async options => {
    const browser = await launch(options);
    const newPage = browser.newPage.bind(browser);
    browser.newPage = async pageOptions => {
      const page = await newPage(pageOptions);
      const setViewportSize = page.setViewportSize.bind(page);
      page.setViewportSize = async viewport => {
        await page.evaluate(() => {
          const stage=document.querySelector('#stage'), overlay=document.querySelector('#presentationOverlay');
          const capture=document.querySelector('#presentationCapture');
          const entries=[];
          const sample = reason => {
            const v=window.View3D, c=v.canvasState, p=v.cameraState;
            entries.push({reason,t:Math.round(performance.now()),stage:[stage.clientWidth,stage.clientHeight],
              canvas:[c.width,c.height,c.pixelRatio],aspect:p.aspect,moving:overlay.dataset.moving,
              disabled:capture.disabled,context:v.contextAvailable,light:v.presentationLight.status,
              detail:v.surfaceMetrics.map(({detailState})=>detailState),
              reveal:v.presentationRevealInfo?.status,route:v.presentationRouteInfo?.status,story:!!FloorPlanPresentation.story});
          };
          const dom=new MutationObserver(records=>sample(records.map(r=>r.attributeName).join(',')));
          dom.observe(capture,{attributes:true,attributeFilter:['disabled']});
          dom.observe(overlay,{attributes:true,attributeFilter:['data-moving']});
          const resize=new ResizeObserver(()=>sample('ResizeObserver'));
          resize.observe(stage);
          addEventListener('resize',()=>sample('window resize'));
          addEventListener('floorplan-asset-status',()=>sample('asset status'));
          const start=performance.now();
          let last;
          const frame=()=>{
            const v=window.View3D, b=v.canvasState;
            const key=[stage.clientWidth,stage.clientHeight,b.width,b.height,b.pixelRatio,v.cameraState.aspect,overlay.dataset.moving,capture.disabled,v.presentationLight.status,v.surfaceMetrics.map(m=>m.detailState).join(',')].join('|');
            if(key!==last){last=key;sample('frame');}
            if(performance.now()-start<18000)requestAnimationFrame(frame);
          };
          window.__codexCaptureTrace={entries,sample};
          sample('before resize');
          requestAnimationFrame(frame);
        });
        return setViewportSize(viewport);
      };
      return page;
    };
    const close = browser.close.bind(browser);
    browser.close = async (...closeArgs) => {
      for (const context of browser.contexts()) {
        for (const page of context.pages()) {
          const rows=await page.evaluate(()=>{const t=window.__codexCaptureTrace;if(!t)return null;t.sample('before close');return t.entries;}).catch(()=>null);
          if(rows)console.log('P13_CAPTURE_TRACE '+JSON.stringify(rows));
        }
      }
      return close(...closeArgs);
    };
    return browser;
  }}};
};
