/* Generado por build.cjs: no editar a mano. */
window.RubikPsc59Fixtures = {
 "vivienda": {
  "schema": "rubik-sota.floorplan-project",
  "schemaVersion": "1.6.0",
  "id": "prj_psc59-vivienda",
  "name": "Vivienda de prueba · cotas motrices",
  "createdAt": "2026-12-22T00:00:00Z",
  "updatedAt": "2026-12-22T00:00:00Z",
  "units": "mm",
  "coordinateSystem": {
   "origin": "plan-top-left",
   "xAxis": "right",
   "yAxis": "down",
   "rotation": "degrees-clockwise"
  },
  "scale": {
   "confidence": "estimated",
   "method": "template",
   "declaredRatio": "1:50"
  },
  "defaults": {
   "wallHeightMm": 2700,
   "wallThicknessMm": 300
  },
  "walls": [
   {
    "id": "wal_norte",
    "start": {
     "x": 0,
     "y": 0
    },
    "end": {
     "x": 10000,
     "y": 0
    },
    "thicknessMm": 300,
    "heightMm": 2700,
    "structure": "exterior",
    "status": "existing",
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "wal_este",
    "start": {
     "x": 10000,
     "y": 0
    },
    "end": {
     "x": 10000,
     "y": 8000
    },
    "thicknessMm": 300,
    "heightMm": 2700,
    "structure": "exterior",
    "status": "existing",
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "wal_sur",
    "start": {
     "x": 10000,
     "y": 8000
    },
    "end": {
     "x": 0,
     "y": 8000
    },
    "thicknessMm": 300,
    "heightMm": 2700,
    "structure": "exterior",
    "status": "existing",
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "wal_oeste",
    "start": {
     "x": 0,
     "y": 8000
    },
    "end": {
     "x": 0,
     "y": 0
    },
    "thicknessMm": 300,
    "heightMm": 2700,
    "structure": "exterior",
    "status": "existing",
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "wal_eje",
    "start": {
     "x": 5000,
     "y": 0
    },
    "end": {
     "x": 5000,
     "y": 8000
    },
    "thicknessMm": 100,
    "heightMm": 2700,
    "structure": "partition",
    "status": "existing",
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "wal_oeste-medio",
    "start": {
     "x": 0,
     "y": 4000
    },
    "end": {
     "x": 5000,
     "y": 4000
    },
    "thicknessMm": 100,
    "heightMm": 2700,
    "structure": "partition",
    "status": "existing",
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "wal_este-medio",
    "start": {
     "x": 5000,
     "y": 4000
    },
    "end": {
     "x": 10000,
     "y": 4000
    },
    "thicknessMm": 100,
    "heightMm": 2700,
    "structure": "partition",
    "status": "existing",
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "wal_armario",
    "start": {
     "x": 3600,
     "y": 4000
    },
    "end": {
     "x": 3600,
     "y": 6000
    },
    "thicknessMm": 100,
    "heightMm": 2700,
    "structure": "partition",
    "status": "new",
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "wal_tabique-viejo",
    "start": {
     "x": 1500,
     "y": 0
    },
    "end": {
     "x": 1500,
     "y": 1800
    },
    "thicknessMm": 100,
    "heightMm": 2700,
    "structure": "partition",
    "status": "demolished",
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   }
  ],
  "openings": [
   {
    "id": "opn_v-salon",
    "wallId": "wal_norte",
    "kind": "window",
    "offsetMm": 1800,
    "widthMm": 1500,
    "heightMm": 1200,
    "sillHeightMm": 900,
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "opn_v-cocina",
    "wallId": "wal_norte",
    "kind": "window",
    "offsetMm": 6800,
    "widthMm": 1500,
    "heightMm": 1200,
    "sillHeightMm": 900,
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "opn_v-comedor",
    "wallId": "wal_este",
    "kind": "window",
    "offsetMm": 5200,
    "widthMm": 1200,
    "heightMm": 1200,
    "sillHeightMm": 900,
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "opn_acceso",
    "wallId": "wal_sur",
    "kind": "door",
    "offsetMm": 1500,
    "widthMm": 900,
    "heightMm": 2100,
    "sillHeightMm": 0,
    "source": {
     "method": "manual",
     "review": "confirmed"
    },
    "isEntrance": true,
    "swing": {
     "hinge": "start",
     "side": "right"
    }
   },
   {
    "id": "opn_balconera",
    "wallId": "wal_sur",
    "kind": "window",
    "offsetMm": 6000,
    "widthMm": 900,
    "heightMm": 2100,
    "sillHeightMm": 0,
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "opn_v-dormitorio",
    "wallId": "wal_oeste",
    "kind": "window",
    "offsetMm": 1500,
    "widthMm": 1200,
    "heightMm": 1200,
    "sillHeightMm": 900,
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "opn_p-salon-cocina",
    "wallId": "wal_eje",
    "kind": "door",
    "offsetMm": 1500,
    "widthMm": 800,
    "heightMm": 2100,
    "sillHeightMm": 0,
    "source": {
     "method": "manual",
     "review": "confirmed"
    },
    "swing": {
     "hinge": "start",
     "side": "left"
    }
   },
   {
    "id": "opn_p-sin-giro",
    "wallId": "wal_eje",
    "kind": "door",
    "offsetMm": 5500,
    "widthMm": 800,
    "heightMm": 2100,
    "sillHeightMm": 0,
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "opn_corredera",
    "wallId": "wal_oeste-medio",
    "kind": "sliding-door",
    "offsetMm": 1000,
    "widthMm": 1600,
    "heightMm": 2100,
    "sillHeightMm": 0,
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "opn_hueco-paso",
    "wallId": "wal_este-medio",
    "kind": "opening",
    "offsetMm": 2000,
    "widthMm": 1200,
    "heightMm": 2100,
    "sillHeightMm": 0,
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "opn_p-armario",
    "wallId": "wal_armario",
    "kind": "door",
    "offsetMm": 500,
    "widthMm": 700,
    "heightMm": 2100,
    "sillHeightMm": 0,
    "source": {
     "method": "manual",
     "review": "confirmed"
    },
    "swing": {
     "hinge": "end",
     "side": "right"
    }
   },
   {
    "id": "opn_p-demolida",
    "wallId": "wal_tabique-viejo",
    "kind": "door",
    "offsetMm": 500,
    "widthMm": 800,
    "heightMm": 2100,
    "sillHeightMm": 0,
    "source": {
     "method": "manual",
     "review": "confirmed"
    },
    "swing": {
     "hinge": "start",
     "side": "left"
    }
   }
  ],
  "rooms": [
   {
    "id": "rom_salon",
    "name": "Salón",
    "family": "living",
    "polygon": [
     {
      "x": 150,
      "y": 150
     },
     {
      "x": 4950,
      "y": 150
     },
     {
      "x": 4950,
      "y": 3950
     },
     {
      "x": 150,
      "y": 3950
     }
    ],
    "floorMaterialId": "mat_wood",
    "countsTowardArea": true,
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "rom_cocina",
    "name": "Cocina",
    "family": "kitchen",
    "polygon": [
     {
      "x": 5050,
      "y": 150
     },
     {
      "x": 9850,
      "y": 150
     },
     {
      "x": 9850,
      "y": 3950
     },
     {
      "x": 5050,
      "y": 3950
     }
    ],
    "floorMaterialId": "mat_wood",
    "countsTowardArea": true,
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "rom_comedor",
    "name": "Comedor",
    "family": "dining",
    "polygon": [
     {
      "x": 5050,
      "y": 4050
     },
     {
      "x": 9850,
      "y": 4050
     },
     {
      "x": 9850,
      "y": 7850
     },
     {
      "x": 5050,
      "y": 7850
     }
    ],
    "floorMaterialId": "mat_wood",
    "countsTowardArea": true,
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   },
   {
    "id": "rom_dormitorio",
    "name": "Dormitorio",
    "family": "bedroom",
    "polygon": [
     {
      "x": 150,
      "y": 4050
     },
     {
      "x": 4950,
      "y": 4050
     },
     {
      "x": 4950,
      "y": 7850
     },
     {
      "x": 150,
      "y": 7850
     }
    ],
    "floorMaterialId": "mat_wood",
    "countsTowardArea": true,
    "source": {
     "method": "manual",
     "review": "confirmed"
    }
   }
  ],
  "materials": [
   {
    "id": "mat_wood",
    "name": "Madera",
    "category": "floor",
    "appearance": {
     "color": "#b08a5a"
    }
   },
   {
    "id": "mat_tile",
    "name": "Baldosa clara",
    "category": "floor",
    "appearance": {
     "color": "#d9d4c7"
    }
   }
  ],
  "objects": [
   {
    "id": "obj_sofa",
    "type": "sofa",
    "name": "Sofá",
    "position": {
     "x": 2300,
     "y": 2900
    },
    "rotationDeg": 0,
    "size": {
     "widthMm": 2000,
     "depthMm": 900
    }
   },
   {
    "id": "obj_mesa-centro",
    "type": "table",
    "name": "Mesa de centro",
    "position": {
     "x": 2300,
     "y": 1900
    },
    "rotationDeg": 0,
    "size": {
     "widthMm": 1000,
     "depthMm": 600
    }
   },
   {
    "id": "obj_mesa-comedor",
    "type": "table",
    "name": "Mesa de comedor",
    "position": {
     "x": 7500,
     "y": 6000
    },
    "rotationDeg": 0,
    "size": {
     "widthMm": 1600,
     "depthMm": 900
    }
   },
   {
    "id": "obj_cama",
    "type": "bed",
    "name": "Cama",
    "position": {
     "x": 1700,
     "y": 6500
    },
    "rotationDeg": 90,
    "size": {
     "widthMm": 1500,
     "depthMm": 2000
    }
   }
  ],
  "measurements": []
 }
};
