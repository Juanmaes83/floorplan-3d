'use strict';

const reference = require('../../js/reference-project.js');
const point = (x,y) => ({x,y});
const wall = (id,x,y,x2,y2) => ({
  id,start:point(x,y),end:point(x2,y2),thicknessMm:200,heightMm:2800,structure:'partition',status:'existing',
});
const room = (id,name,left,right,floorMaterialId) => ({
  id,name,floorMaterialId,countsTowardArea:true,
  polygon:[point(left,100),point(right,100),point(right,2900),point(left,2900)],
});

function project() {
  const {schema,schemaVersion,units,coordinateSystem,createdAt,updatedAt,defaults,materials}=structuredClone(reference);
  return {schema,schemaVersion,id:'prj_finish_qa',name:'Acabados · vivienda de ensayo',units,coordinateSystem,createdAt,updatedAt,defaults,
    scale:{confidence:'estimated',method:'template'},materials,objects:[],
    walls:[
      wall('wal_top',0,0,8000,0),wall('wal_right',8000,0,8000,3000),
      wall('wal_bottom',8000,3000,0,3000),wall('wal_left',0,3000,0,0),wall('wal_middle',4000,0,4000,3000),
    ],
    rooms:[room('rom_living','Salón',100,3900,'mat_wood'),room('rom_kitchen','Cocina',4100,7900,'mat_antislip')],
    openings:[
      {id:'opn_door',wallId:'wal_middle',kind:'door',offsetMm:600,widthMm:1200,heightMm:2100,sillHeightMm:0},
      {id:'opn_entrance',wallId:'wal_left',kind:'opening',offsetMm:700,widthMm:900,heightMm:2100,sillHeightMm:0},
      {id:'opn_window',wallId:'wal_top',kind:'window',offsetMm:500,widthMm:1000,heightMm:1200,sillHeightMm:900},
    ],
  };
}

module.exports={project};
