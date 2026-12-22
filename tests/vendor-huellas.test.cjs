const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
// QA-01 · Las librerías servidas son exactamente las revisadas (three tiene su propio manifiesto y su prueba).
test('cada fichero ejecutable de vendor coincide con su huella y ninguno queda sin registrar',()=>{
 const root=path.resolve(__dirname,'../vendor'),known=require('../vendor/sha256.json'),found={};
 (function walk(dir){for(const e of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){const f=dir?dir+'/'+e.name:e.name;if(f==='three')continue;if(e.isDirectory())walk(f);else if(/\.(m?js|wasm|css)$/.test(f))found[f]=createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex');}})('');
 assert.deepEqual(found,known);
});
