// Local Manifold 4.0.0, Apache-2.0. The hull of each convex span retains its end heights.
import init from '../vendor/manifold/manifold.js';
let mod;
export async function wallUnion(project){
 const api=await (mod??=init().then(m=>{m.setup();return m;}));
 const solids=[];
 let result;
 try{
  for(const w of project.walls){
   if(w.status==='demolished')continue;
   const blocks=window.RubikModInspector.cells(project,w,[{name:'core',mm:w.thicknessMm}]);
   if(!blocks.length||solids.length+blocks.length>10000)throw Error('Unsupported wall geometry');
   for(const b of blocks)solids.push(api.Manifold.hull(b.vertices));
  }
  if(!solids.length)throw Error('Empty');
  result=api.Manifold.union(solids);
  if(result.status()!=='NoError'||!(result.volume()>0))throw Error('Invalid union');
  const mesh=result.getMesh();
  const lines=['# RUBIK mm Z-up'];
  for(let i=0;i<mesh.vertProperties.length;i+=mesh.numProp)lines.push('v '+mesh.vertProperties.slice(i,i+3).join(' '));
  for(let i=0;i<mesh.triVerts.length;i+=3)lines.push('f '+Array.from(mesh.triVerts.slice(i,i+3),v=>v+1).join(' '));
  return {volumeM3:result.volume()/1e9,obj:lines.join('\n')+'\n'};
 }finally{result?.delete();for(const s of solids)s.delete();}
}
