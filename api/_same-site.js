/* Regla única de mismo sitio para las funciones de api/ (PSC-50, 23/12/2026).
   Antes había cuatro copias (_share-auth, assistant, photo-reform, render) y no eran iguales: solo photo-reform miraba
   Sec-Fetch-Site y ninguna comparaba el esquema, así que un «Origin: http://» del propio host pasaba.
   Reglas, en este orden:
   1. Sec-Fetch-Site, si viene, tiene que ser 'same-origin' (los navegadores actuales lo envían en cada fetch).
   2. Sin Origin (servidor a servidor, clientes antiguos) se admite: el código de acceso de cada función sigue mandando.
   3. Con Origin: tiene que ser https y su host igual al de la petición. http solo se admite para localhost, sus
      subdominios (*.localhost, que siempre son el propio equipo: RFC 6761), 127.0.0.1 y [::1], para el desarrollo local. Un Origin mal formado o 'null' se rechaza.
   El host de la petición se toma de x-forwarded-host y, si falta, de host. En Vercel x-forwarded-host es igual a host
   (vercel.com/docs/headers/request-headers); en otro alojamiento habría que revisarlo. */
'use strict';
const LOCAL=new Set(['localhost','127.0.0.1','[::1]']),isLocal=h=>LOCAL.has(h)||h.endsWith('.localhost');
function requestHost(req){const h=req.headers['x-forwarded-host']||req.headers.host;return h?String(h).split(',')[0].trim().toLowerCase():'';}
function sameSite(req){
 const site=req.headers['sec-fetch-site'];
 if(site!==undefined&&site!=='same-origin')return false;
 const origin=req.headers.origin;
 if(origin===undefined)return true;
 const host=requestHost(req);
 if(typeof origin!=='string'||!host)return false;
 let u;try{u=new URL(origin);}catch{return false;}
 if(u.protocol!=='https:'&&!(u.protocol==='http:'&&isLocal(u.hostname)))return false;
 return u.host===host;
}
module.exports={sameSite,requestHost};
