'use strict';
// Deliberate, operator-only extraction. No inference from ambiguous room names.
const fs=require('node:fs'),path=require('node:path');
const building=require('../../js/building-core');
const {prepare}=require('./project_capture.cjs');
function extract(raw,levelId,room){
  if(!Buffer.isBuffer(raw)||!raw.length||raw.length>4*1024**2)throw Error('Size limit');
  const b=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
  building.validate(b);
  const level=b.levels.find(l=>l.id===levelId);
  if(!level)throw Error('Missing floor');
  const target=level.project.rooms.find(r=>r.id===room);
  if(!target||!['bedroom','living','dining','kitchen','bathroom'].includes(target.family))
    throw Error('Select an interior room on this floor');
  // Keep the native level coordinate system. Never transport the building site.
  const source=structuredClone(level.project);
  delete source.site;
  return prepare(Buffer.from(JSON.stringify(source)),room);
}
module.exports={extract};
if(require.main===module){
  const [file,id,room,out]=process.argv.slice(2);
  const dir=fs.realpathSync(path.dirname(out));
  const repo=fs.realpathSync(path.resolve(__dirname,'../..'));
  if(!path.relative(repo,dir).startsWith('..'+path.sep)&&!path.isAbsolute(path.relative(repo,dir)))
    throw Error('Choose a private directory outside the repository');
  if(fs.statSync(file).size>4*1024**2)throw Error('Size limit');
  const project=extract(fs.readFileSync(file),id,room);
  fs.writeFileSync(out,JSON.stringify(project),{flag:'wx',mode:0o600});
  console.log('Solo planta local. Se omiten entorno, escaleras entre plantas, huecos de escalera y elevación global. Revisa antes de entregar.');
}
