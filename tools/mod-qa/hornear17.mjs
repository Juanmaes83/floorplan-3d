// CIERRE-17 · Genera los píxeles RGBA de una receta del laboratorio. Uso: node hornear17.mjs familia r g b salida.raw
import fs from 'node:fs';
import {bakeNoise} from '../../labs/ruido-procedural/recetas-ruido.mjs';
const [family,r,g,b,out]=process.argv.slice(2),bake=bakeNoise(family,[+r,+g,+b]);
fs.writeFileSync(out,bake.color);
let sum=0;for(let i=0;i<bake.roughness.length;i+=4)sum+=bake.roughness[i];
console.log(JSON.stringify({size:bake.size,roughness:Math.round(sum/(bake.roughness.length/4)/2.55)/100}));
