// ENT-13 · /api/render · modo de escena «fachada»: cerrado (sólo 'facade'), con su propia instrucción de servidor que
// conserva forma, huecos, escala, rótulos existentes y la relación con la acera, y sin las alternativas de acabado de
// interior. El interior no cambia. Proveedor simulado (fetch falso): sin red y sin gasto.
const test=require('node:test'),assert=require('node:assert/strict');
const Render=require('../api/render.js');
const env={OPENAI_API_KEY:'sk-test-secret',RUBIK_RENDER_TOKEN:'access-123',RUBIK_RENDER_ENABLED:'1'};
const png='data:image/png;base64,'+Buffer.from([0x89,0x50,0x4e,0x47,1,2,3]).toString('base64');
function res(){return {statusCode:0,headers:{},body:'',setHeader(k,v){this.headers[k.toLowerCase()]=v;},end(b){this.body=b;}};}
const req=body=>({method:'POST',headers:{'x-rubik-render-token':'access-123'},body});
async function call(r,opts){const out=res();await Render.handler(r,out,{meter:Render.createMeter(),log:()=>{},...opts});return {status:out.statusCode,json:JSON.parse(out.body)};}
test('the façade prompt keeps the exterior invariants; the interior prompt is unchanged',()=>{
 const f=Render.prompt('natural',{scene:'facade'}),i=Render.prompt('natural');
 assert.match(f,/building exterior \(facade, shop front or entrance\)/);
 for(const re of [/same camera angle/,/building volume and form/,/door, window and shop window with its position and size/,/scale and storey heights/,/relation of the building to the ground and the pavement/,/existing sign or lettering exactly as it is/,/do not add new text, signs, logos, brands or people/])assert.match(f,re);
 assert.match(i,/^Turn this 3D view of a home/);assert.doesNotMatch(i,/pavement/);
 assert.deepEqual(Object.keys(Render.SCENES),['facade']);
});
test('scene is a closed list and refuses interior finishes; the provider receives the façade prompt',async()=>{
 const none=()=>assert.fail('no provider call');
 assert.deepEqual((await call(req({style:'natural',image:png,scene:'street'}),{env,fetchImpl:none})).json,{error:'scene'});
 assert.deepEqual((await call(req({style:'natural',image:png,scene:'__proto__'}),{env,fetchImpl:none})).json,{error:'scene'});
 assert.deepEqual((await call(req({style:'natural',image:png,scene:'facade',floor:Object.keys(Render.FLOORS)[0]}),{env,fetchImpl:none})).json,{error:'finish'});
 const calls=[];const out=await call(req({style:'natural',image:png,scene:'facade'}),{env,fetchImpl:async(url,init)=>{calls.push(init);return {ok:true,status:200,json:async()=>({data:[{b64_json:'QUJD'}]})};}});
 assert.equal(out.status,200);assert.equal(out.json.scene,'facade');assert.equal(calls.length,1);
 assert.match(calls[0].body.get('prompt'),/relation of the building to the ground and the pavement/);
});
