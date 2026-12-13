// Independent of the editor UI. Choose a free standing position, including in concave rooms.
export function makePair(T,{floor,scene,renderer,materials,inside,furnG,height}){
  const bounds=new T.Box3().setFromObject(floor),center=bounds.getCenter(new T.Vector3());
  const eye=Math.min(1.55,height-.25);
  const obstacles=furnG.children.filter(o=>o.visible).map(o=>new T.Box3().setFromObject(o))
    .filter(b=>b.max.y>.35&&b.min.y<eye+.2).map(b=>b.expandByScalar(.18));
  let best,score=Infinity;
  for(let i=1;i<20;i++)for(let j=1;j<20;j++){
    const x=T.MathUtils.lerp(bounds.min.x,bounds.max.x,i/20);
    const z=T.MathUtils.lerp(bounds.min.z,bounds.max.z,j/20);
    const dist=(x-center.x)**2+(z-center.z)**2;
    if(dist>=score||obstacles.some(b=>x>b.min.x&&x<b.max.x&&z>b.min.z&&z<b.max.z))continue;
    if(![[0,0],[.22,0],[-.22,0],[0,.22],[0,-.22]].every(([a,b])=>inside(x+a,z+b)))continue;
    best=new T.Vector3(x,eye,z);score=dist;
  }
  if(!best)throw Error('No hay una posición libre para la cámara.');
  const w=3072,h=w/2;
  if(renderer.capabilities.maxTextureSize<w)throw Error('Resolución 360° no disponible.');
  const cube=new T.WebGLCubeRenderTarget(1024,{generateMipmaps:false});
  const camera=new T.CubeCamera(.025,300,cube);
  camera.position.copy(best);
  const rt=new T.WebGLRenderTarget(w,h,{depthBuffer:false});
  const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{env:{value:cube.texture}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 v;uniform samplerCube env;
    void main(){
      float a=(v.x-.5)*6.28318530718,b=(.5-v.y)*3.14159265359;
      vec3 rgb=textureCube(env,vec3(sin(a)*cos(b),sin(b),-cos(a)*cos(b))).rgb;
      gl_FragColor=vec4(pow(rgb,vec3(1./2.2)),1.);
    }`
  }));
  screen.add(quad);
  const prev=renderer.getRenderTarget(),old=floor.material;
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const ctx=cv.getContext('2d'),image=ctx.createImageData(w,h);
  const bytes=new Uint8Array(image.data.buffer);
  try{
    const out=materials.map(material=>{
      floor.material=material;
      camera.update(renderer,scene);
      renderer.setRenderTarget(rt);
      renderer.render(screen,ortho);
      renderer.readRenderTargetPixels(rt,0,0,w,h,bytes);
      ctx.putImageData(image,0,0);
      return cv.toDataURL('image/jpeg',.95);
    });
    if(out[0]===out[1])throw Error('No se distingue el suelo. Revisa la estancia y los materiales.');
    return {images:out,camera:best.toArray()};
  }finally{
    floor.material=old;renderer.setRenderTarget(prev);
    cube.dispose();rt.dispose();quad.geometry.dispose();quad.material.dispose();
  }
}
