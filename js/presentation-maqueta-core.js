/* Ferrow A · «De los dibujos a la maqueta» (apertura opcional de Cinematográfico). Núcleo puro: sin DOM ni Three.js.
   La apertura no tiene geometría ni cámara propias. Usa la narrativa «Del plano a la vivienda» de RUBIK (cámara,
   muros que suben desde la planta) y la lee como un dibujo que se convierte en maqueta:
   - dibujos: la planta de la escena (la propia vista desde arriba) entintada sobre papel; el alzado visual y la sección
     visual (capturas de la misma escena) se apoyan abatidos en el suelo, cada uno en la arista que describe;
   - contorno: los muros suben (narrativa de RUBIK) y las láminas giran sobre esa arista hasta quedar en su plano:
     el alzado sobre su fachada y la sección en su corte; la maqueta se ve en línea (tinta del render real);
   - acabado: un barrido pasa de la línea al render con los materiales de RUBIK sobre el mismo volumen;
   - recorrido: la narrativa termina en la vista general y el guion continúa sin salto de encuadre.
   Registro: todo se proyecta con la cámara real de cada fotograma (proyectar) y se compone con el mismo recorte que el
   vídeo (cubrir). Una esquina de fachada (A) y un hueco de esa fachada (B) se marcan en planta, alzado y maqueta.
   Las funciones son deterministas: el mismo progreso da siempre el mismo estado (vista previa = exportación). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FloorPlanPresentationMaqueta=api;})(typeof self!=='undefined'?self:this,function(){
 'use strict';
 const clamp01=v=>Math.min(1,Math.max(0,v));
 const smooth=t=>{t=clamp01(t);return t*t*(3-2*t);};
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=a=>{const l=Math.hypot(a[0],a[1],a[2]);return l>0?mul(a,1/l):[0,0,0];};
 // Segundos de lectura de los dibujos antes de que suban los muros, y segundos que se añaden a la propia narrativa
 // «Del plano a la vivienda» para que el pliegue y el acabado se lean (la narrativa no cambia: solo se reproduce más lenta).
 const INTRO_S=2.5,EXTRA_S=1.5;
 // Umbrales en el progreso p de la narrativa (muros completos en p = 0,6; la cámara se inclina hasta p = 1). Las láminas
 // terminan de levantarse cuando la cámara ya ve las fachadas en escorzo (p = 0,8) y entonces empieza el acabado.
 const T={sheetsIn:.25,markersIn:[.35,.55],foldStart:.15,foldEnd:.8,slideEnd:.6,sweepStart:.8,sweepEnd:.97,sheetsOut:[.84,.97],markersOut:[.97,.999],zoomEnd:.3};
 /** Estado de la apertura para el progreso u ∈ [0,1] de su plano. introFrac = INTRO_S / duración del plano. */
 function tiempo(u,introFrac){
  u=clamp01(Number(u)||0);const uI=Math.min(.9,Math.max(0,Number(introFrac)||0));
  const p=u<uI?0:(u-uI)/(1-uI),intro=uI>0?u/uI:1;
  const stage=u<uI?'dibujos':p<T.sweepStart?'contorno':p<T.sweepEnd?'acabado':'recorrido';
  const sheetsIn=uI>0?smooth(intro/T.sheetsIn):1;
  return {u,p,stage,
   fold:smooth((p-T.foldStart)/(T.foldEnd-T.foldStart)),slide:smooth(p/T.slideEnd),
   sweep:smooth((p-T.sweepStart)/(T.sweepEnd-T.sweepStart)),
   sheets:sheetsIn*(1-smooth((p-T.sheetsOut[0])/(T.sheetsOut[1]-T.sheetsOut[0]))),
   markers:(uI>0?smooth((intro-T.markersIn[0])/(T.markersIn[1]-T.markersIn[0])):1)*(1-smooth((p-T.markersOut[0])/(T.markersOut[1]-T.markersOut[0]))),
   zoom:1-smooth(p/T.zoomEnd)};
 }
 /** Cámara de RUBIK ({position, quaternion [x,y,z,w], fov vertical en grados, aspect}) → píxeles de un lienzo sw×sh.
  *  Devuelve [x, y, profundidad] o null si el punto queda detrás de la cámara. */
 function proyectar(cam,sw,sh,P){
  const [qx,qy,qz,qw]=cam.quaternion,v=sub(P,cam.position);
  // Rotación inversa (cuaternio conjugado): mundo → cámara. v' = v + 2w(u×v) + 2u×(u×v), con u = −(qx,qy,qz).
  const u=[-qx,-qy,-qz],c1=cross(u,v),c2=cross(u,c1);
  const x=v[0]+2*qw*c1[0]+2*c2[0],y=v[1]+2*qw*c1[1]+2*c2[1],z=v[2]+2*qw*c1[2]+2*c2[2];
  if(z>=-1e-4)return null;
  const f=1/Math.tan(cam.fov*Math.PI/360),aspect=cam.aspect||sw/sh;
  const nx=f/aspect*x/-z,ny=f*y/-z;
  return [(nx+1)/2*sw,(1-ny)/2*sh,-z];
 }
 /** El recorte del vídeo (cubrir: escala para llenar y centra) como transformación de píxeles de origen a salida. */
 function cubrir(sw,sh,w,h){const k=Math.max(w/sw,h/sh);return {k,ox:(sw-w/k)/2,oy:(sh-h/k)/2,map:([x,y])=>[(x-(sw-w/k)/2)*k,(y-(sh-h/k)/2)*k]};}
 /** Lámina que gira sobre su arista: en (s,t) ∈ [0,1]², pliegue 0 = abatida en el suelo hacia `fuera`, 1 = en su plano
  *  vertical (la fachada o el corte). `desliza` la aleja de la arista a lo largo de `fuera` (la sección empieza fuera). */
 function lamina({base,along,width,height,fuera},fold,desliza=0){
  const th=clamp01(fold)*Math.PI/2,o=norm([fuera[0],0,fuera[2]]),a=norm([along[0],0,along[2]]);
  const dir=add(mul([0,1,0],Math.sin(th)),mul(o,Math.cos(th))),b0=add(base,mul(o,desliza));
  return (s,t)=>add(add(b0,mul(a,s*width)),mul(dir,t*height));
 }
 /** Punto de la lámina (s,t) que corresponde a un punto P de su plano vertical (para llevar una marca con la lámina). */
 function enLamina({base,along,width,height},P){const a=norm([along[0],0,along[2]]),d=sub(P,base);return [dot(d,a)/width,d[1]/height];}
 /** Contorno «en tinta» del fotograma (Sobel de luminancia), sobre papel. rgba de entrada y salida w×h. */
 function tinta(src,w,h,dst,{papel=[242,241,233],tinta:ink=[23,68,74],umbral=34,lavado=.1}={}){
  const L=new Float32Array(w*h);
  for(let i=0,j=0;i<L.length;i++,j+=4)L[i]=.299*src[j]+.587*src[j+1]+.114*src[j+2];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,j=i*4;let g=0;
   if(x>0&&y>0&&x<w-1&&y<h-1){
    const gx=L[i-w+1]+2*L[i+1]+L[i+w+1]-L[i-w-1]-2*L[i-1]-L[i+w-1],gy=L[i+w-1]+2*L[i+w]+L[i+w+1]-L[i-w-1]-2*L[i-w]-L[i-w+1];
    g=Math.hypot(gx,gy);
   }
   const e=clamp01((g-umbral)/(umbral*3)),wash=lavado*(1-L[i]/255);
   for(let c=0;c<3;c++){const base=papel[c]*(1-wash)+ink[c]*wash;dst[j+c]=base*(1-e)+ink[c]*e;}
   dst[j+3]=255;
  }
  return dst;
 }
 /** Ajuste 2D que hace caber los dibujos abatidos (vista casi ortográfica desde arriba): escala ≤ 1 y desplazamiento
  *  para llevar el recuadro `caja` [x0,y0,x1,y1] dentro del lienzo w×h con un margen. */
 function encaje(caja,w,h,margen=.06){
  if(!caja||![...caja].every(Number.isFinite))return {s:1,tx:0,ty:0};
  const [x0,y0,x1,y1]=caja,bw=Math.max(1,x1-x0),bh=Math.max(1,y1-y0),s=Math.min(1,w*(1-2*margen)/bw,h*(1-2*margen)/bh);
  return {s,tx:w/2-s*(x0+x1)/2,ty:h/2-s*(y0+y1)/2};
 }
 return Object.freeze({INTRO_S,EXTRA_S,T,tiempo,proyectar,cubrir,lamina,enLamina,tinta,encaje,smooth});
});
