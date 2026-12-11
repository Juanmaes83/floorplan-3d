// Emplazamiento y extracto OSM SINTÉTICOS para las pruebas del entorno urbano (sin red ni datos reales).
// Parcela 30×20 m en EPSG:25830 (500000–500030, 4500000–4500020); calles y edificios vecinos generados alrededor.
const P=require('../../js/parcel-core.js'),T=require('../../js/terrain-core.js'),TA=require('../../js/terrain-site-adapter.js'),O=require('../../js/orthophoto-core.js');
const proj4=require('../../vendor/proj4/proj4.js');const UTM30='+proj=utm +zone=30 +ellps=GRS80 +units=m +no_defs';
const ll=(x,y)=>proj4(UTM30,'EPSG:4326',[x,y]);
function site(){
 const parcel={...P.normalizeParcel({reference:'1907401VK4810H',sourceCrs:'EPSG:25830',sourceGeometry:{type:'MultiPolygon',polygons:[{rings:[[[500000,4500000],[500030,4500000],[500030,4500020],[500000,4500020]]]}]}}),source:{providerId:'fixture-parcel',type:'derived',attribution:'Restricted cadastral fixture',license:{status:'restricted'}}};
 const e=T.extentFromParcel(parcel),grid=T.normalizeGrid({sourceCrs:parcel.sourceCrs,requestedExtent:e,coverageExtent:e,sampleDomain:{minX:500002.5,minY:4500002.5,maxX:500027.5,maxY:4500017.5},cols:6,rows:4,cellSizeX:5,cellSizeY:5,noData:null,values:Array.from({length:24},(_,i)=>98+i/6),verticalReference:'orthometric',sampleModel:'cell-center'},{sourceCrs:parcel.sourceCrs,extent:e});
 const source={providerId:'fixture-terrain',type:'derived',sourceName:'Synthetic terrain',sourceId:'synthetic-5m',retrievedAt:'2026-10-28T10:00:00Z',attribution:'Terrain fixture credit',license:{status:'verified',name:'Synthetic permission'}};
 const terrain=TA.toSiteTerrain({status:'available',providerId:'fixture-terrain',terrain:grid,provenance:source},parcel),{targetResolutionM,...ortho}=O.requestFromParcel(parcel);
 const orthophoto={...ortho,requestedResolutionM:targetResolutionM,mediaType:'image/jpeg',sourcePolicy:'latest-available',source:{...source,providerId:'fixture-orthophoto',sourceName:'Synthetic orthophoto',sourceId:'synthetic-image',attribution:'Orthophoto fixture credit'}};
 return {site:{parcel,northOffsetDeg:0,terrain,orthophoto},grid,source};
}
// Calles: «Calle Mayor» 15 m al norte (dos tramos), «Calle del Sur» a 70 m, y una calle con nombre en escritura china a 80 m
// (en ES/EN no debe verse); vecino al este (3 plantas), uno SOBRE la parcela (se retira).
function osm(){
 let id=1;const nodes=[],ways=[];const n=(x,y)=>{const [lon,lat]=ll(x,y);nodes.push(`<node id="${id}" lat="${lat.toFixed(8)}" lon="${lon.toFixed(8)}"/>`);return id++;};
 const w=(refs,tags)=>ways.push(`<way id="${id++}">${refs.map(r=>`<nd ref="${r}"/>`).join('')}${Object.entries(tags).map(([k,v])=>`<tag k="${k}" v="${v}"/>`).join('')}</way>`);
 const a=n(499880,4500035),b=n(500015,4500035),c=n(500150,4500035);w([a,b],{highway:'residential',name:'Calle Mayor'});w([b,c],{highway:'residential',name:'Calle Mayor'});
 w([n(499900,4499940),n(500130,4499940)],{highway:'residential',name:'Calle del Sur'});
 w([n(499900,4500090),n(500130,4500090)],{highway:'residential',name:'长安街'});
 const ring=(x0,y0,x1,y1,tags)=>{const r=[n(x0,y0),n(x1,y0),n(x1,y1),n(x0,y1)];w([...r,r[0]],tags);};
 ring(500045,4500000,500057,4500012,{building:'house','building:levels':'3'});ring(500010,4500005,500020,4500015,{building:'house'});ring(499970,4500000,499985,4500015,{building:'yes'});
 return `<?xml version="1.0" encoding="UTF-8"?>\n<osm version="0.6" generator="RUBIK test">${nodes.join('')}${ways.join('')}</osm>`;
}
module.exports={site,osm};
