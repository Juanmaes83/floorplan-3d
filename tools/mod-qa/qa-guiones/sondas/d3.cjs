const R=require('/tmp/claude-0/s/600793450675/scratchpad/piedras/js/room-from-walls-core.js'),C=require('/tmp/claude-0/s/600793450675/scratchpad/piedras/js/project-core.js');
const p=C.initial();console.time('t');const r=R.detect(p);console.timeEnd('t');
for(const s of r.spaces)console.log(s.key,s.areaM2.toFixed(2),s.holes.length,s.polygon.map(v=>v.x+','+v.y).join(' '));
for(const c of r.changes)console.log(c.kind,c.preselected,c.cause||'',c.roomId||c.room.name,c.removed||'',c.deviationMm||'',c.before?.areaM2.toFixed(2),c.after.areaM2.toFixed(2));
console.log(r.rooms.map(x=>x.roomId+':'+x.status).join(' '),JSON.stringify(r.gaps),r.loose);
const q=C.clone(p);q.rooms=[];const n=R.detect(q);console.log(n.changes.map(c=>c.kind+' '+c.room.name+' '+c.after.areaM2.toFixed(2)+' '+c.preselected));
const a=R.apply(q,n,n.changes.map(c=>c.id));console.log(a.project.rooms.length,R.detect(a.project).changes.length);
