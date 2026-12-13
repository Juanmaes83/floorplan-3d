'use strict';
// Each entry is the worst floor visibility across orientations, halves and formats.
// Pick the least steep tested angle with margin over the independent pixel gate.
function choose(scores){
  if(!Array.isArray(scores)||scores.length!==7||
    !scores.every(n=>Number.isInteger(n)&&n>=0&&n<=192))throw Error('Invalid floor profile');
  const index=scores.findIndex(n=>n/192>=.28);
  return index<0?null:index+5;
}
module.exports=function steps(project){
  const saved=require('./furnished-qa/'+project+'.json');
  if(process.env.P12_PROFILE_OUT){
    const file=require('node:path').join(process.env.P12_PROFILE_OUT,project+'.json');
    const fresh=JSON.parse(require('node:fs').readFileSync(file,'utf8'));
    require('node:assert/strict').deepEqual(fresh,saved,'Floor geometry changed');
  }
  const n=choose(saved);
  if(n===null)throw Error('Insufficient floor visibility');
  return n;
};
if(require.main===module){
  const assert=require('node:assert/strict');
  assert.equal(choose([53,54,60,78,79,80,81]),6);
  assert.equal(choose([54,54,55,56,56,54,55]),5);
  assert.equal(choose([0,5,8,2,3,4,0]),null);
  for(const bad of [null,[],[1,2,3,4,5,6,193],[0,1,2,3,4,5,-1]])assert.throws(()=>choose(bad));
  console.log('PASS profile');
}
