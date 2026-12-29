'use strict';
// Ninguna prueba espera con waitForFunction(async …): volvería sin comprobar nada. Se usa hasta() de tests/espera.cjs.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{hasta}=require('./espera.cjs');
test('ninguna prueba usa waitForFunction con una función asíncrona',()=>{
 const malas=[];(function ver(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory()){if(e.name!=='node_modules')ver(f);}
  else if(/\.[cm]?js$/.test(e.name)&&f!==__filename)fs.readFileSync(f,'utf8').split('\n').forEach((l,i)=>{if(/waitForFunction\(\s*async\b/.test(l))malas.push(`${path.relative(__dirname,f)}:${i+1}`);});}})(__dirname);
 assert.deepEqual(malas,[]);
});
test('hasta() espera el resultado y falla si no llega',async()=>{
 let n=0;const page={evaluate:async fn=>fn()};await hasta(page,async()=>++n===4);assert.equal(n,4);
 await assert.rejects(hasta(page,async()=>false,null,{timeout:60}),/No se cumplió en 60 ms/);
});
