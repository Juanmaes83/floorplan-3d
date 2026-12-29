// Examen Casa Almendro · los dos montajes de 3 a 5 minutos (EXAMEN.md, «Qué entregar»): «Casa Almendro en ordenador» y
// «Casa Almendro en móvil». Se montan con los vídeos de cada paso de la entrada 1 (JSON), ya rotulados con entrada y paso.
// Los pasos largos van acelerados y se dice en pantalla («×2», «×5»). El paseo va entero (las dos plantas). Sin sonido.
// Uso: node tools/mod-qa/casa-almendro/montaje.cjs <ordenador|movil>   (necesita ffmpeg)
const fs=require('fs'),path=require('path'),os=require('os'),{execFileSync}=require('child_process');
const V=path.join(__dirname,'resultados','videos'),DEV=process.argv[2];
const PLAN={
 ordenador:{titulo:'Casa Almendro en ordenador',dir:'e1-ordenador',tramos:[['p01',1],['p02',1.5],['p03',1],['p04',1.5],['p05-sin-bloqueo',1],['p06',1],['p07',2.5],['p08',2.5],['p09',5],['p10',1],['p11',1.5]]},
 movil:{titulo:'Casa Almendro en móvil (Android)',dir:'e1-android',tramos:[['p01',1],['p02',2],['p03',1],['p04',2],['p05',1],['p06',1],['p07',2.5],['p08',2.5],['p09',5],['p10',1.5],['p11',1.5]]}};
const P=PLAN[DEV];if(!P){console.log('uso: montaje.cjs <ordenador|movil>');process.exit(2);}
const FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',tmp=fs.mkdtempSync(path.join(os.tmpdir(),'montaje-'));
const ff=args=>execFileSync('ffmpeg',['-y','-loglevel','error',...args]);
const dur=f=>Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',f]).toString());
const probe=f=>execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','csv=p=0',f]).toString().trim().split(',').map(Number);
const first=path.join(V,P.dir,`${P.dir}-${P.tramos[0][0]}.mp4`),[W,H]=probe(first);
const partes=[];
// Portada de 3 s con el título.
const portada=path.join(tmp,'00.mp4');const esc=s=>s.replace(/[:']/g,m=>'\\'+m);
ff(['-f','lavfi','-i',`color=c=#1f2a2e:s=${W}x${H}:d=3:r=25`,'-vf',`drawtext=fontfile=${FONT}:text='${esc(P.titulo)}':fontcolor=white:fontsize=${Math.round(W/22)}:x=(w-text_w)/2:y=(h-text_h)/2-20,drawtext=fontfile=${FONT}:text='Examen Casa Almendro · vivienda ficticia':fontcolor=white@0.8:fontsize=${Math.round(W/40)}:x=(w-text_w)/2:y=(h/2)+30`,'-c:v','libx264','-pix_fmt','yuv420p',portada]);partes.push(portada);
P.tramos.forEach(([paso,k],i)=>{const src=path.join(V,P.dir,`${P.dir}-${paso}.mp4`),out=path.join(tmp,String(i+1).padStart(2,'0')+'.mp4');
 const vf=[`scale=${W}:${H}`,`setpts=PTS/${k}`,'fps=25'];if(k!==1)vf.push(`drawtext=fontfile=${FONT}:text='×${String(k).replace('.',',')}':x=w-text_w-14:y=14:fontsize=${Math.round(W/36)}:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=6`);
 ff(['-i',src,'-an','-vf',vf.join(','),'-c:v','libx264','-pix_fmt','yuv420p','-crf','24',out]);partes.push(out);});
const lista=path.join(tmp,'lista.txt');fs.writeFileSync(lista,partes.map(f=>`file '${f}'`).join('\n'));
const final=path.join(V,`casa-almendro-en-${DEV}.mp4`);ff(['-f','concat','-safe','0','-i',lista,'-c:v','libx264','-pix_fmt','yuv420p','-crf','24','-movflags','+faststart',final]);
fs.rmSync(tmp,{recursive:true,force:true});
const d=dur(final),mb=fs.statSync(final).size/1e6;console.log(`${path.basename(final)} · ${W}×${H} · ${Math.floor(d/60)}:${String(Math.round(d%60)).padStart(2,'0')} · ${mb.toFixed(1)} MB`);
if(d<180||d>300)console.log('AVISO: fuera de 3–5 minutos');if(mb>=40)console.log('AVISO: 40 MB o más');
