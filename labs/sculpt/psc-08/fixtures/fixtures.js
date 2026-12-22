/* Generado por build.cjs: no editar a mano. */
window.RubikPsc08Fixtures = {
 "sin-tipos": {
  "schema": "rubik-sota.floorplan-project",
  "schemaVersion": "1.12.0",
  "id": "prj_psc08-vivienda",
  "name": "Vivienda de prueba · tipos de muro",
  "createdAt": "2026-12-22T00:00:00Z",
  "updatedAt": "2026-12-22T10:00:00.000Z",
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
    },
    "surfaceMaterialId": "mat_mortero"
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
    },
    "surfaceMaterialId": "mat_pintura"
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
    },
    "surfaceMaterialId": "mat_pintura"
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
    },
    "surfaceMaterialId": "mat_pintura"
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
    },
    "surfaceMaterialId": "mat_pintura"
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
    "floorMaterialId": "mat_tile",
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
    "floorMaterialId": "mat_tile-importado",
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
    "name": "Tarima de roble",
    "category": "floor",
    "appearance": {
     "color": "#b08a5a"
    }
   },
   {
    "id": "mat_tile",
    "name": "Porcelánico gris claro",
    "category": "floor",
    "appearance": {
     "color": "#d9d4c7",
     "repeatMm": {
      "x": 600,
      "y": 600
     }
    }
   },
   {
    "id": "mat_tile-importado",
    "name": "Porcelánico gris (importado)",
    "category": "floor",
    "appearance": {
     "repeatMm": {
      "y": 600,
      "x": 600
     },
     "color": "#D9D4C7"
    }
   },
   {
    "id": "mat_marmol",
    "name": "Mármol blanco",
    "category": "floor",
    "appearance": {
     "color": "#ecebe6"
    }
   },
   {
    "id": "mat_pintura",
    "name": "Pintura plástica blanca mate",
    "category": "wall",
    "appearance": {
     "color": "#f2f0ea"
    }
   },
   {
    "id": "mat_mortero",
    "name": "Mortero monocapa",
    "category": "wall",
    "appearance": {
     "color": "#d8cdb8"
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
   },
   {
    "id": "obj_aparador",
    "type": "dresser",
    "name": "Aparador Lumen 160 nogal · volumen genérico",
    "position": {
     "x": 5900,
     "y": 7600
    },
    "rotationDeg": 0,
    "size": {
     "widthMm": 1600,
     "depthMm": 450,
     "heightMm": 780
    }
   }
  ],
  "measurements": [],
  "roofParapet": {
   "enabled": true,
   "heightMm": 1000,
   "materialId": "mat_pintura"
  },
  "extensions": {
   "x-cat03-catalog-link": {
    "version": 1,
    "links": {
     "obj_aparador": {
      "catalogId": "piloto-sintetico-qa",
      "studioId": "local",
      "catalogRevision": 1,
      "revisionHash": "bc29947e0312dc17afe2b5c9f9e372f21e22b9f693a2a55ec63453eafeaba2aa",
      "productId": "aparador-lumen",
      "variantId": "nogal",
      "sku": "QA-LUMEN-160-NG",
      "productVersion": 1,
      "displayName": "Aparador Lumen 160 nogal",
      "representation": "generic-volume",
      "fallbackReason": "model-not-validated",
      "asset": null,
      "linkedAt": "2026-12-22T10:00:00.000Z"
     },
     "obj_lampara-retirada": {
      "catalogId": "piloto-sintetico-qa",
      "studioId": "local",
      "catalogRevision": 1,
      "revisionHash": "bc29947e0312dc17afe2b5c9f9e372f21e22b9f693a2a55ec63453eafeaba2aa",
      "productId": "lampara-orbe",
      "variantId": "ambar",
      "sku": "QA-ORBE-40-AM",
      "productVersion": 1,
      "displayName": "Lámpara colgante Orbe 40 ámbar",
      "representation": "generic-volume",
      "fallbackReason": "model-not-validated",
      "asset": null,
      "linkedAt": "2026-12-22T10:00:00.000Z"
     }
    }
   }
  }
 },
 "con-tipos": {
  "schema": "rubik-sota.floorplan-project",
  "schemaVersion": "1.12.0",
  "id": "prj_psc08-vivienda",
  "name": "Vivienda de prueba · tipos de muro",
  "createdAt": "2026-12-22T00:00:00Z",
  "updatedAt": "2026-12-22T10:00:00.000Z",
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
    },
    "surfaceMaterialId": "mat_mortero"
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
    },
    "surfaceMaterialId": "mat_pintura"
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
    },
    "surfaceMaterialId": "mat_pintura"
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
    },
    "surfaceMaterialId": "mat_pintura"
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
    },
    "surfaceMaterialId": "mat_pintura"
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
    "floorMaterialId": "mat_tile",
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
    "floorMaterialId": "mat_tile-importado",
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
    "name": "Tarima de roble",
    "category": "floor",
    "appearance": {
     "color": "#b08a5a"
    }
   },
   {
    "id": "mat_tile",
    "name": "Porcelánico gris claro",
    "category": "floor",
    "appearance": {
     "color": "#d9d4c7",
     "repeatMm": {
      "x": 600,
      "y": 600
     }
    }
   },
   {
    "id": "mat_tile-importado",
    "name": "Porcelánico gris (importado)",
    "category": "floor",
    "appearance": {
     "repeatMm": {
      "y": 600,
      "x": 600
     },
     "color": "#D9D4C7"
    }
   },
   {
    "id": "mat_marmol",
    "name": "Mármol blanco",
    "category": "floor",
    "appearance": {
     "color": "#ecebe6"
    }
   },
   {
    "id": "mat_pintura",
    "name": "Pintura plástica blanca mate",
    "category": "wall",
    "appearance": {
     "color": "#f2f0ea"
    }
   },
   {
    "id": "mat_mortero",
    "name": "Mortero monocapa",
    "category": "wall",
    "appearance": {
     "color": "#d8cdb8"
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
   },
   {
    "id": "obj_aparador",
    "type": "dresser",
    "name": "Aparador Lumen 160 nogal · volumen genérico",
    "position": {
     "x": 5900,
     "y": 7600
    },
    "rotationDeg": 0,
    "size": {
     "widthMm": 1600,
     "depthMm": 450,
     "heightMm": 780
    }
   }
  ],
  "measurements": [],
  "roofParapet": {
   "enabled": true,
   "heightMm": 1000,
   "materialId": "mat_pintura"
  },
  "extensions": {
   "x-cat03-catalog-link": {
    "version": 1,
    "links": {
     "obj_aparador": {
      "catalogId": "piloto-sintetico-qa",
      "studioId": "local",
      "catalogRevision": 1,
      "revisionHash": "bc29947e0312dc17afe2b5c9f9e372f21e22b9f693a2a55ec63453eafeaba2aa",
      "productId": "aparador-lumen",
      "variantId": "nogal",
      "sku": "QA-LUMEN-160-NG",
      "productVersion": 1,
      "displayName": "Aparador Lumen 160 nogal",
      "representation": "generic-volume",
      "fallbackReason": "model-not-validated",
      "asset": null,
      "linkedAt": "2026-12-22T10:00:00.000Z"
     },
     "obj_lampara-retirada": {
      "catalogId": "piloto-sintetico-qa",
      "studioId": "local",
      "catalogRevision": 1,
      "revisionHash": "bc29947e0312dc17afe2b5c9f9e372f21e22b9f693a2a55ec63453eafeaba2aa",
      "productId": "lampara-orbe",
      "variantId": "ambar",
      "sku": "QA-ORBE-40-AM",
      "productVersion": 1,
      "displayName": "Lámpara colgante Orbe 40 ámbar",
      "representation": "generic-volume",
      "fallbackReason": "model-not-validated",
      "asset": null,
      "linkedAt": "2026-12-22T10:00:00.000Z"
     }
    }
   },
   "x-psc08-wall-types": {
    "version": 1,
    "types": [
     {
      "id": "fachada-ladrillo-camara",
      "name": "Fachada de ladrillo con cámara y aislamiento",
      "use": "facade",
      "paint": {
       "exterior": false,
       "interior": true
      },
      "layers": [
       {
        "role": "exterior-finish",
        "material": "Mortero monocapa",
        "thicknessMm": 15
       },
       {
        "role": "leaf",
        "material": "Ladrillo perforado",
        "thicknessMm": 115
       },
       {
        "role": "insulation",
        "material": "Lana mineral",
        "thicknessMm": 50
       },
       {
        "role": "cavity",
        "material": "Cámara de aire",
        "thicknessMm": 30
       },
       {
        "role": "leaf",
        "material": "Ladrillo hueco doble",
        "thicknessMm": 70
       },
       {
        "role": "interior-finish",
        "material": "Enlucido de yeso",
        "thicknessMm": 15
       }
      ],
      "verified": false,
      "note": "Grosor nominal habitual de producto: sin verificar con la ficha del fabricante ni con el CTE."
     },
     {
      "id": "tabique-lhd",
      "name": "Tabique de ladrillo hueco doble",
      "use": "interior",
      "paint": {
       "exterior": true,
       "interior": true
      },
      "layers": [
       {
        "role": "interior-finish",
        "material": "Enlucido de yeso",
        "thicknessMm": 15
       },
       {
        "role": "leaf",
        "material": "Ladrillo hueco doble",
        "thicknessMm": 70
       },
       {
        "role": "interior-finish",
        "material": "Enlucido de yeso",
        "thicknessMm": 15
       }
      ],
      "verified": false,
      "note": "Grosor nominal habitual de producto: sin verificar con la ficha del fabricante ni con el CTE."
     },
     {
      "id": "tabique-pyl-100",
      "name": "Tabique de placa de yeso de 100 mm",
      "use": "interior",
      "paint": {
       "exterior": true,
       "interior": true
      },
      "layers": [
       {
        "role": "interior-finish",
        "material": "Placa de yeso laminado",
        "thicknessMm": 15
       },
       {
        "role": "leaf",
        "material": "Perfilería con lana mineral",
        "thicknessMm": 70
       },
       {
        "role": "interior-finish",
        "material": "Placa de yeso laminado",
        "thicknessMm": 15
       }
      ],
      "verified": false,
      "note": "Grosor nominal habitual de producto: sin verificar con la ficha del fabricante ni con el CTE."
     }
    ],
    "assign": {
     "wal_norte": {
      "type": "fachada-ladrillo-camara"
     },
     "wal_este": {
      "type": "fachada-ladrillo-camara"
     },
     "wal_sur": {
      "type": "fachada-ladrillo-camara"
     },
     "wal_oeste": {
      "type": "fachada-ladrillo-camara"
     },
     "wal_eje": {
      "type": "tabique-lhd"
     },
     "wal_oeste-medio": {
      "type": "tabique-lhd"
     },
     "wal_este-medio": {
      "type": "tabique-lhd"
     },
     "wal_tabique-viejo": {
      "type": "tabique-lhd"
     },
     "wal_armario": {
      "type": "tabique-pyl-100"
     }
    }
   }
  }
 },
 "obra-nueva": {
  "schema": "rubik-sota.floorplan-project",
  "schemaVersion": "1.12.0",
  "id": "prj_psc08-vivienda",
  "name": "Vivienda de prueba · tipos de muro",
  "createdAt": "2026-12-22T00:00:00Z",
  "updatedAt": "2026-12-22T10:00:00.000Z",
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
    "status": "new",
    "source": {
     "method": "manual",
     "review": "confirmed"
    },
    "surfaceMaterialId": "mat_mortero"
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
    "status": "new",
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
    "status": "new",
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
    "status": "new",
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
    "status": "new",
    "source": {
     "method": "manual",
     "review": "confirmed"
    },
    "surfaceMaterialId": "mat_pintura"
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
    "status": "new",
    "source": {
     "method": "manual",
     "review": "confirmed"
    },
    "surfaceMaterialId": "mat_pintura"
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
    "status": "new",
    "source": {
     "method": "manual",
     "review": "confirmed"
    },
    "surfaceMaterialId": "mat_pintura"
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
    },
    "surfaceMaterialId": "mat_pintura"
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
    "floorMaterialId": "mat_tile",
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
    "floorMaterialId": "mat_tile-importado",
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
    "name": "Tarima de roble",
    "category": "floor",
    "appearance": {
     "color": "#b08a5a"
    }
   },
   {
    "id": "mat_tile",
    "name": "Porcelánico gris claro",
    "category": "floor",
    "appearance": {
     "color": "#d9d4c7",
     "repeatMm": {
      "x": 600,
      "y": 600
     }
    }
   },
   {
    "id": "mat_tile-importado",
    "name": "Porcelánico gris (importado)",
    "category": "floor",
    "appearance": {
     "repeatMm": {
      "y": 600,
      "x": 600
     },
     "color": "#D9D4C7"
    }
   },
   {
    "id": "mat_marmol",
    "name": "Mármol blanco",
    "category": "floor",
    "appearance": {
     "color": "#ecebe6"
    }
   },
   {
    "id": "mat_pintura",
    "name": "Pintura plástica blanca mate",
    "category": "wall",
    "appearance": {
     "color": "#f2f0ea"
    }
   },
   {
    "id": "mat_mortero",
    "name": "Mortero monocapa",
    "category": "wall",
    "appearance": {
     "color": "#d8cdb8"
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
   },
   {
    "id": "obj_aparador",
    "type": "dresser",
    "name": "Aparador Lumen 160 nogal · volumen genérico",
    "position": {
     "x": 5900,
     "y": 7600
    },
    "rotationDeg": 0,
    "size": {
     "widthMm": 1600,
     "depthMm": 450,
     "heightMm": 780
    }
   }
  ],
  "measurements": [],
  "roofParapet": {
   "enabled": true,
   "heightMm": 1000,
   "materialId": "mat_pintura"
  },
  "extensions": {
   "x-cat03-catalog-link": {
    "version": 1,
    "links": {
     "obj_aparador": {
      "catalogId": "piloto-sintetico-qa",
      "studioId": "local",
      "catalogRevision": 1,
      "revisionHash": "bc29947e0312dc17afe2b5c9f9e372f21e22b9f693a2a55ec63453eafeaba2aa",
      "productId": "aparador-lumen",
      "variantId": "nogal",
      "sku": "QA-LUMEN-160-NG",
      "productVersion": 1,
      "displayName": "Aparador Lumen 160 nogal",
      "representation": "generic-volume",
      "fallbackReason": "model-not-validated",
      "asset": null,
      "linkedAt": "2026-12-22T10:00:00.000Z"
     },
     "obj_lampara-retirada": {
      "catalogId": "piloto-sintetico-qa",
      "studioId": "local",
      "catalogRevision": 1,
      "revisionHash": "bc29947e0312dc17afe2b5c9f9e372f21e22b9f693a2a55ec63453eafeaba2aa",
      "productId": "lampara-orbe",
      "variantId": "ambar",
      "sku": "QA-ORBE-40-AM",
      "productVersion": 1,
      "displayName": "Lámpara colgante Orbe 40 ámbar",
      "representation": "generic-volume",
      "fallbackReason": "model-not-validated",
      "asset": null,
      "linkedAt": "2026-12-22T10:00:00.000Z"
     }
    }
   },
   "x-psc08-wall-types": {
    "version": 1,
    "types": [
     {
      "id": "fachada-ladrillo-camara",
      "name": "Fachada de ladrillo con cámara y aislamiento",
      "use": "facade",
      "paint": {
       "exterior": false,
       "interior": true
      },
      "layers": [
       {
        "role": "exterior-finish",
        "material": "Mortero monocapa",
        "thicknessMm": 15
       },
       {
        "role": "leaf",
        "material": "Ladrillo perforado",
        "thicknessMm": 115
       },
       {
        "role": "insulation",
        "material": "Lana mineral",
        "thicknessMm": 50
       },
       {
        "role": "cavity",
        "material": "Cámara de aire",
        "thicknessMm": 30
       },
       {
        "role": "leaf",
        "material": "Ladrillo hueco doble",
        "thicknessMm": 70
       },
       {
        "role": "interior-finish",
        "material": "Enlucido de yeso",
        "thicknessMm": 15
       }
      ],
      "verified": false,
      "note": "Grosor nominal habitual de producto: sin verificar con la ficha del fabricante ni con el CTE."
     },
     {
      "id": "tabique-lhd",
      "name": "Tabique de ladrillo hueco doble",
      "use": "interior",
      "paint": {
       "exterior": true,
       "interior": true
      },
      "layers": [
       {
        "role": "interior-finish",
        "material": "Enlucido de yeso",
        "thicknessMm": 15
       },
       {
        "role": "leaf",
        "material": "Ladrillo hueco doble",
        "thicknessMm": 70
       },
       {
        "role": "interior-finish",
        "material": "Enlucido de yeso",
        "thicknessMm": 15
       }
      ],
      "verified": false,
      "note": "Grosor nominal habitual de producto: sin verificar con la ficha del fabricante ni con el CTE."
     },
     {
      "id": "tabique-pyl-100",
      "name": "Tabique de placa de yeso de 100 mm",
      "use": "interior",
      "paint": {
       "exterior": true,
       "interior": true
      },
      "layers": [
       {
        "role": "interior-finish",
        "material": "Placa de yeso laminado",
        "thicknessMm": 15
       },
       {
        "role": "leaf",
        "material": "Perfilería con lana mineral",
        "thicknessMm": 70
       },
       {
        "role": "interior-finish",
        "material": "Placa de yeso laminado",
        "thicknessMm": 15
       }
      ],
      "verified": false,
      "note": "Grosor nominal habitual de producto: sin verificar con la ficha del fabricante ni con el CTE."
     }
    ],
    "assign": {
     "wal_norte": {
      "type": "fachada-ladrillo-camara"
     },
     "wal_este": {
      "type": "fachada-ladrillo-camara"
     },
     "wal_sur": {
      "type": "fachada-ladrillo-camara"
     },
     "wal_oeste": {
      "type": "fachada-ladrillo-camara"
     },
     "wal_eje": {
      "type": "tabique-lhd"
     },
     "wal_oeste-medio": {
      "type": "tabique-lhd"
     },
     "wal_este-medio": {
      "type": "tabique-lhd"
     },
     "wal_armario": {
      "type": "tabique-pyl-100"
     }
    }
   }
  }
 },
 "reforma": {
  "schema": "rubik-sota.floorplan-project",
  "schemaVersion": "1.12.0",
  "id": "prj_psc08-vivienda",
  "name": "Vivienda de prueba · tipos de muro",
  "createdAt": "2026-12-22T00:00:00Z",
  "updatedAt": "2026-12-22T10:00:00.000Z",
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
    },
    "surfaceMaterialId": "mat_mortero"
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
    },
    "surfaceMaterialId": "mat_pintura"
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
    },
    "surfaceMaterialId": "mat_pintura"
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
    "status": "demolished",
    "source": {
     "method": "manual",
     "review": "confirmed"
    },
    "surfaceMaterialId": "mat_pintura"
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
    },
    "surfaceMaterialId": "mat_pintura"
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
   },
   {
    "id": "wal_armario-frente",
    "start": {
     "x": 3600,
     "y": 6000
    },
    "end": {
     "x": 5000,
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
    "floorMaterialId": "mat_tile",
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
    "floorMaterialId": "mat_tile-importado",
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
    "name": "Tarima de roble",
    "category": "floor",
    "appearance": {
     "color": "#b08a5a"
    }
   },
   {
    "id": "mat_tile",
    "name": "Porcelánico gris claro",
    "category": "floor",
    "appearance": {
     "color": "#d9d4c7",
     "repeatMm": {
      "x": 600,
      "y": 600
     }
    }
   },
   {
    "id": "mat_tile-importado",
    "name": "Porcelánico gris (importado)",
    "category": "floor",
    "appearance": {
     "repeatMm": {
      "y": 600,
      "x": 600
     },
     "color": "#D9D4C7"
    }
   },
   {
    "id": "mat_marmol",
    "name": "Mármol blanco",
    "category": "floor",
    "appearance": {
     "color": "#ecebe6"
    }
   },
   {
    "id": "mat_pintura",
    "name": "Pintura plástica blanca mate",
    "category": "wall",
    "appearance": {
     "color": "#f2f0ea"
    }
   },
   {
    "id": "mat_mortero",
    "name": "Mortero monocapa",
    "category": "wall",
    "appearance": {
     "color": "#d8cdb8"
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
   },
   {
    "id": "obj_aparador",
    "type": "dresser",
    "name": "Aparador Lumen 160 nogal · volumen genérico",
    "position": {
     "x": 5900,
     "y": 7600
    },
    "rotationDeg": 0,
    "size": {
     "widthMm": 1600,
     "depthMm": 450,
     "heightMm": 780
    }
   }
  ],
  "measurements": [],
  "roofParapet": {
   "enabled": true,
   "heightMm": 1000,
   "materialId": "mat_pintura"
  },
  "extensions": {
   "x-cat03-catalog-link": {
    "version": 1,
    "links": {
     "obj_aparador": {
      "catalogId": "piloto-sintetico-qa",
      "studioId": "local",
      "catalogRevision": 1,
      "revisionHash": "bc29947e0312dc17afe2b5c9f9e372f21e22b9f693a2a55ec63453eafeaba2aa",
      "productId": "aparador-lumen",
      "variantId": "nogal",
      "sku": "QA-LUMEN-160-NG",
      "productVersion": 1,
      "displayName": "Aparador Lumen 160 nogal",
      "representation": "generic-volume",
      "fallbackReason": "model-not-validated",
      "asset": null,
      "linkedAt": "2026-12-22T10:00:00.000Z"
     },
     "obj_lampara-retirada": {
      "catalogId": "piloto-sintetico-qa",
      "studioId": "local",
      "catalogRevision": 1,
      "revisionHash": "bc29947e0312dc17afe2b5c9f9e372f21e22b9f693a2a55ec63453eafeaba2aa",
      "productId": "lampara-orbe",
      "variantId": "ambar",
      "sku": "QA-ORBE-40-AM",
      "productVersion": 1,
      "displayName": "Lámpara colgante Orbe 40 ámbar",
      "representation": "generic-volume",
      "fallbackReason": "model-not-validated",
      "asset": null,
      "linkedAt": "2026-12-22T10:00:00.000Z"
     }
    }
   },
   "x-psc08-wall-types": {
    "version": 1,
    "types": [
     {
      "id": "fachada-ladrillo-camara",
      "name": "Fachada de ladrillo con cámara y aislamiento",
      "use": "facade",
      "paint": {
       "exterior": false,
       "interior": true
      },
      "layers": [
       {
        "role": "exterior-finish",
        "material": "Mortero monocapa",
        "thicknessMm": 15
       },
       {
        "role": "leaf",
        "material": "Ladrillo perforado",
        "thicknessMm": 115
       },
       {
        "role": "insulation",
        "material": "Lana mineral",
        "thicknessMm": 50
       },
       {
        "role": "cavity",
        "material": "Cámara de aire",
        "thicknessMm": 30
       },
       {
        "role": "leaf",
        "material": "Ladrillo hueco doble",
        "thicknessMm": 70
       },
       {
        "role": "interior-finish",
        "material": "Enlucido de yeso",
        "thicknessMm": 15
       }
      ],
      "verified": false,
      "note": "Grosor nominal habitual de producto: sin verificar con la ficha del fabricante ni con el CTE."
     },
     {
      "id": "tabique-lhd",
      "name": "Tabique de ladrillo hueco doble",
      "use": "interior",
      "paint": {
       "exterior": true,
       "interior": true
      },
      "layers": [
       {
        "role": "interior-finish",
        "material": "Enlucido de yeso",
        "thicknessMm": 15
       },
       {
        "role": "leaf",
        "material": "Ladrillo hueco doble",
        "thicknessMm": 70
       },
       {
        "role": "interior-finish",
        "material": "Enlucido de yeso",
        "thicknessMm": 15
       }
      ],
      "verified": false,
      "note": "Grosor nominal habitual de producto: sin verificar con la ficha del fabricante ni con el CTE."
     },
     {
      "id": "tabique-pyl-100",
      "name": "Tabique de placa de yeso de 100 mm",
      "use": "interior",
      "paint": {
       "exterior": true,
       "interior": true
      },
      "layers": [
       {
        "role": "interior-finish",
        "material": "Placa de yeso laminado",
        "thicknessMm": 15
       },
       {
        "role": "leaf",
        "material": "Perfilería con lana mineral",
        "thicknessMm": 70
       },
       {
        "role": "interior-finish",
        "material": "Placa de yeso laminado",
        "thicknessMm": 15
       }
      ],
      "verified": false,
      "note": "Grosor nominal habitual de producto: sin verificar con la ficha del fabricante ni con el CTE."
     }
    ],
    "assign": {
     "wal_norte": {
      "type": "fachada-ladrillo-camara"
     },
     "wal_este": {
      "type": "fachada-ladrillo-camara"
     },
     "wal_sur": {
      "type": "fachada-ladrillo-camara"
     },
     "wal_oeste": {
      "type": "fachada-ladrillo-camara"
     },
     "wal_eje": {
      "type": "tabique-lhd"
     },
     "wal_oeste-medio": {
      "type": "tabique-lhd"
     },
     "wal_este-medio": {
      "type": "tabique-lhd"
     },
     "wal_tabique-viejo": {
      "type": "tabique-lhd"
     },
     "wal_armario": {
      "type": "tabique-pyl-100"
     },
     "wal_armario-frente": {
      "type": "tabique-pyl-100"
     }
    }
   }
  }
 },
 "errores": {
  "schema": "rubik-sota.floorplan-project",
  "schemaVersion": "1.12.0",
  "id": "prj_psc08-vivienda",
  "name": "Vivienda de prueba · tipos de muro",
  "createdAt": "2026-12-22T00:00:00Z",
  "updatedAt": "2026-12-22T10:00:00.000Z",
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
    },
    "surfaceMaterialId": "mat_mortero"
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
    },
    "surfaceMaterialId": "mat_pintura"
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
    },
    "surfaceMaterialId": "mat_pintura"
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
    },
    "surfaceMaterialId": "mat_pintura"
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
    },
    "surfaceMaterialId": "mat_pintura"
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
    "floorMaterialId": "mat_tile",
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
    "floorMaterialId": "mat_tile-importado",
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
    "name": "Tarima de roble",
    "category": "floor",
    "appearance": {
     "color": "#b08a5a"
    }
   },
   {
    "id": "mat_tile",
    "name": "Porcelánico gris claro",
    "category": "floor",
    "appearance": {
     "color": "#d9d4c7",
     "repeatMm": {
      "x": 600,
      "y": 600
     }
    }
   },
   {
    "id": "mat_tile-importado",
    "name": "Porcelánico gris (importado)",
    "category": "floor",
    "appearance": {
     "repeatMm": {
      "y": 600,
      "x": 600
     },
     "color": "#D9D4C7"
    }
   },
   {
    "id": "mat_marmol",
    "name": "Mármol blanco",
    "category": "floor",
    "appearance": {
     "color": "#ecebe6"
    }
   },
   {
    "id": "mat_pintura",
    "name": "Pintura plástica blanca mate",
    "category": "wall",
    "appearance": {
     "color": "#f2f0ea"
    }
   },
   {
    "id": "mat_mortero",
    "name": "Mortero monocapa",
    "category": "wall",
    "appearance": {
     "color": "#d8cdb8"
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
   },
   {
    "id": "obj_aparador",
    "type": "dresser",
    "name": "Aparador Lumen 160 nogal · volumen genérico",
    "position": {
     "x": 5900,
     "y": 7600
    },
    "rotationDeg": 0,
    "size": {
     "widthMm": 1600,
     "depthMm": 450,
     "heightMm": 780
    }
   }
  ],
  "measurements": [],
  "roofParapet": {
   "enabled": true,
   "heightMm": 1000,
   "materialId": "mat_pintura"
  },
  "extensions": {
   "x-cat03-catalog-link": {
    "version": 1,
    "links": {
     "obj_aparador": {
      "catalogId": "piloto-sintetico-qa",
      "studioId": "local",
      "catalogRevision": 1,
      "revisionHash": "bc29947e0312dc17afe2b5c9f9e372f21e22b9f693a2a55ec63453eafeaba2aa",
      "productId": "aparador-lumen",
      "variantId": "nogal",
      "sku": "QA-LUMEN-160-NG",
      "productVersion": 1,
      "displayName": "Aparador Lumen 160 nogal",
      "representation": "generic-volume",
      "fallbackReason": "model-not-validated",
      "asset": null,
      "linkedAt": "2026-12-22T10:00:00.000Z"
     },
     "obj_lampara-retirada": {
      "catalogId": "piloto-sintetico-qa",
      "studioId": "local",
      "catalogRevision": 1,
      "revisionHash": "bc29947e0312dc17afe2b5c9f9e372f21e22b9f693a2a55ec63453eafeaba2aa",
      "productId": "lampara-orbe",
      "variantId": "ambar",
      "sku": "QA-ORBE-40-AM",
      "productVersion": 1,
      "displayName": "Lámpara colgante Orbe 40 ámbar",
      "representation": "generic-volume",
      "fallbackReason": "model-not-validated",
      "asset": null,
      "linkedAt": "2026-12-22T10:00:00.000Z"
     }
    }
   },
   "x-psc08-wall-types": {
    "version": 1,
    "types": [
     {
      "id": "fachada-ladrillo-camara",
      "name": "Fachada de ladrillo con cámara y aislamiento",
      "use": "facade",
      "paint": {
       "exterior": false,
       "interior": true
      },
      "layers": [
       {
        "role": "exterior-finish",
        "material": "Mortero monocapa",
        "thicknessMm": 15
       },
       {
        "role": "leaf",
        "material": "Ladrillo perforado",
        "thicknessMm": 115
       },
       {
        "role": "insulation",
        "material": "Lana mineral",
        "thicknessMm": 50
       },
       {
        "role": "cavity",
        "material": "Cámara de aire",
        "thicknessMm": 30
       },
       {
        "role": "leaf",
        "material": "Ladrillo hueco doble",
        "thicknessMm": 70
       },
       {
        "role": "interior-finish",
        "material": "Enlucido de yeso",
        "thicknessMm": 15
       }
      ],
      "verified": false,
      "note": "Grosor nominal habitual de producto: sin verificar con la ficha del fabricante ni con el CTE."
     },
     {
      "id": "tabique-lhd",
      "name": "Tabique de ladrillo hueco doble",
      "use": "interior",
      "paint": {
       "exterior": true,
       "interior": true
      },
      "layers": [
       {
        "role": "interior-finish",
        "material": "Enlucido de yeso",
        "thicknessMm": 15
       },
       {
        "role": "leaf",
        "material": "Ladrillo hueco doble",
        "thicknessMm": 70
       },
       {
        "role": "interior-finish",
        "material": "Enlucido de yeso",
        "thicknessMm": 15
       }
      ],
      "verified": false,
      "note": "Grosor nominal habitual de producto: sin verificar con la ficha del fabricante ni con el CTE."
     },
     {
      "id": "tabique-pyl-100",
      "name": "Tabique de placa de yeso de 100 mm",
      "use": "interior",
      "paint": {
       "exterior": true,
       "interior": true
      },
      "layers": [
       {
        "role": "interior-finish",
        "material": "Placa de yeso laminado",
        "thicknessMm": 15
       },
       {
        "role": "leaf",
        "material": "Perfilería con lana mineral",
        "thicknessMm": 70
       },
       {
        "role": "interior-finish",
        "material": "Placa de yeso laminado",
        "thicknessMm": 15
       }
      ],
      "verified": false,
      "note": "Grosor nominal habitual de producto: sin verificar con la ficha del fabricante ni con el CTE."
     },
     {
      "id": "fachada-bloque",
      "name": "Fachada de bloque de hormigón",
      "use": "facade",
      "paint": {
       "exterior": true,
       "interior": true
      },
      "layers": [
       {
        "role": "exterior-finish",
        "material": "Enfoscado de mortero",
        "thicknessMm": 15
       },
       {
        "role": "leaf",
        "material": "Bloque de hormigón",
        "thicknessMm": 200
       },
       {
        "role": "interior-finish",
        "material": "Enlucido de yeso",
        "thicknessMm": 15
       }
      ],
      "verified": false,
      "note": "Grosor nominal habitual de producto: sin verificar con la ficha del fabricante ni con el CTE."
     }
    ],
    "assign": {
     "wal_norte": {
      "type": "fachada-bloque"
     },
     "wal_este": {
      "type": "tabique-pyl-100"
     },
     "wal_sur": {
      "type": "fachada-ladrillo-camara"
     },
     "wal_oeste": {
      "type": "fachada-ladrillo-camara"
     },
     "wal_eje": {
      "type": "fachada-ladrillo-camara"
     },
     "wal_este-medio": {
      "type": "tabique-lhd"
     },
     "wal_tabique-viejo": {
      "type": "tabique-lhd"
     },
     "wal_armario": {
      "type": "tabique-pyl-100"
     }
    }
   }
  }
 }
};
