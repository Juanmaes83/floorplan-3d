/* FloorPlanProjectV1 schema, synchronized with docs/contracts. */
(function(root){const schema = {
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://github.com/Juanmaes83/floorplan-3d/docs/contracts/FloorPlanProjectV1.schema.json",
  "title": "FloorPlanProjectV1",
  "description": "Contrato de datos implementado para Rubik Sota Floor Plan Designer, portable e independiente de la UI. Base F1a/F1b integrada en master; esta revisión incluye la ampliación compatible 1.4.0 de superficies: acabado mural opcional y repetición de textura; conserva WebP estático (1.2.0) y catálogo local opcional F3 (1.3.0). Su implementación no implica aprobar las decisiones de producto F0 que sigan pendientes. Unidad canónica: milímetros enteros. Las reglas semánticas (referencias, geometría imposible) están en FloorPlanProjectV1.md §6 y no se pueden expresar solo con JSON Schema.",
  "type": "object",
  "additionalProperties": false,
  "required": ["schema", "schemaVersion", "id", "name", "createdAt", "updatedAt", "units", "coordinateSystem", "scale", "defaults", "walls", "openings", "rooms", "materials", "objects"],
  "properties": {
    "schema": { "const": "rubik-sota.floorplan-project", "description": "Discriminador del tipo de documento. Permite detectar ficheros que no son proyectos." },
    "schemaVersion": { "type": "string", "pattern": "^(1|2)\\.(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)$", "description": "SemVer del contrato. Major 1 (FloorPlanProjectV1) o 2 (V1 hasta 1.12 + muros curvos e inclinados, OP-07; solo documentos que los usan). Ver política de versiones en el .md §3." },
    "id": { "$ref": "#/$defs/projectId" },
    "name": { "type": "string", "minLength": 1, "maxLength": 200 },
    "createdAt": { "type": "string", "format": "date-time" },
    "updatedAt": { "type": "string", "format": "date-time" },
    "units": { "const": "mm", "description": "Todas las longitudes del documento están en milímetros enteros." },
    "coordinateSystem": {
      "type": "object",
      "additionalProperties": false,
      "required": ["origin", "xAxis", "yAxis", "rotation"],
      "description": "Constantes declarativas: hacen explícito el convenio en el propio fichero.",
      "properties": {
        "origin": { "const": "plan-top-left", "description": "Origen arbitrario del plano; se recomienda la esquina superior izquierda de la envolvente." },
        "xAxis": { "const": "right" },
        "yAxis": { "const": "down", "description": "Igual que SVG y que la app actual. En 3D, y del plano se proyecta al eje Z del mundo." },
        "rotation": { "const": "degrees-clockwise", "description": "Rotación en planta vista desde arriba con y hacia abajo: positivo = horario en pantalla." }
      }
    },
    "scale": { "$ref": "#/$defs/scale" },
    "defaults": {
      "type": "object",
      "additionalProperties": false,
      "required": ["wallHeightMm", "wallThicknessMm"],
      "properties": {
        "wallHeightMm": { "$ref": "#/$defs/heightMm" },
        "wallThicknessMm": { "$ref": "#/$defs/thicknessMm" }
      }
    },
    "sourceImages": {
      "type": "array",
      "maxItems": 20,
      "items": { "$ref": "#/$defs/sourceImage" }
    },
    "walls": { "type": "array", "maxItems": 2000, "items": { "$ref": "#/$defs/wall" } },
    "openings": { "type": "array", "maxItems": 2000, "items": { "$ref": "#/$defs/opening" } },
    "rooms": { "type": "array", "maxItems": 500, "items": { "$ref": "#/$defs/room" } },
    "materials": { "type": "array", "maxItems": 500, "items": { "$ref": "#/$defs/material" } },
    "objects": { "type": "array", "maxItems": 5000, "items": { "$ref": "#/$defs/object" } },
    "measurements": { "type": "array", "maxItems": 1000, "items": { "$ref": "#/$defs/measurement" } },
    "app": {
      "type": "object",
      "additionalProperties": false,
      "required": ["name"],
      "description": "Informativo: qué versión de la app escribió el fichero. No se usa para decidir compatibilidad.",
      "properties": {
        "name": { "type": "string", "maxLength": 100 },
        "version": { "type": "string", "maxLength": 50 },
        "commit": { "type": "string", "pattern": "^[0-9a-f]{7,40}$" }
      }
    },
    "site": { "$ref": "#/$defs/site" },
    "roofParapet": { "$ref": "#/$defs/roofParapet" },
    "extensions": { "$ref": "#/$defs/extensions" }
  },
  "allOf": [
    {"if":{"properties":{"schemaVersion":{"pattern":"^1\\.(0|[1-9]|10|11)\\."}}},"then":{"properties":{"site":{"not":{"required":["buildingPlacement"]}}}}},
    {"if":{"properties":{"schemaVersion":{"pattern":"^1\\.[0-6]\\."}}},"then":{"not":{"required":["site"]}}},
    {"if":{"properties":{"schemaVersion":{"pattern":"^1\\.[0-7]\\."}}},"then":{"not":{"required":["roofParapet"]}}},
    {"if":{"properties":{"schemaVersion":{"pattern":"^1\\.(7|8)\\."}}},"then":{"properties":{"site":{"not":{"required":["parcel"]}}}}},
    {"if":{"properties":{"schemaVersion":{"pattern":"^1\\.(7|8|9)\\."}}},"then":{"properties":{"site":{"not":{"required":["orthophoto"]}}}}},
    {"if":{"properties":{"schemaVersion":{"pattern":"^1\\.(7|8|9|10)\\."}}},"then":{"properties":{"site":{"not":{"required":["terrain"]}}}}},
    {"if":{"properties":{"schemaVersion":{"pattern":"^1\\.[0-5]\\."}}},"then":{"properties":{"rooms":{"items":{"required":["name"],"properties":{"name":{"minLength":1}}}}}}},
    {"if":{"properties":{"schemaVersion":{"pattern":"^1\\.[0-6]\\."}}},"then":{"properties":{"rooms":{"items":{"properties":{"family":{"enum":["unspecified","living","dining","kitchen","bedroom","bathroom","toilet","office","hallway","storage","laundry","terrace","balcony","garage","utility","other"]}}}}}}}
  ],
  "$defs": {
    "buildingPlacement": {"type":"object","additionalProperties":false,"required":["horizontal"],"properties":{"horizontal":{"type":"object","additionalProperties":false,"required":["modelAnchorMm","parcelLocalAnchorMm","source"],"properties":{"modelAnchorMm":{"type":"object","additionalProperties":false,"required":["x","y"],"properties":{"x":{"type":"number"},"y":{"type":"number"}}},"parcelLocalAnchorMm":{"type":"object","additionalProperties":false,"required":["x","y"],"properties":{"x":{"type":"number"},"y":{"type":"number"}}},"source":{"type":"object","additionalProperties":false,"required":["type"],"properties":{"type":{"const":"user-entered"}}}}},"vertical":{"type":"object","additionalProperties":false,"required":["modelZeroElevationM","verticalReference","source"],"properties":{"modelZeroElevationM":{"type":"number"},"verticalReference":{"const":"orthometric"},"source":{"type":"object","additionalProperties":false,"required":["type"],"properties":{"type":{"enum":["user-entered","derived"]},"derivedFrom":{"const":"site.terrain"},"retrievedAt":{"type":"string","format":"date-time"},"sourceId":{"type":"string","minLength":1,"maxLength":200}}}}}}},
    "terrain": { "type":"object", "additionalProperties":false, "required":["sourceCrs","requestedExtent","coverageExtent","sampleDomain","cols","rows","cellSizeX","cellSizeY","verticalReference","sampleModel","resolutionM","productName","coverageId","source"], "properties": {"sourceCrs":{"enum":["EPSG:25829","EPSG:25830","EPSG:25831","EPSG:32628"]},"requestedExtent":{"$ref":"#/$defs/terrainExtent"},"coverageExtent":{"$ref":"#/$defs/terrainExtent"},"sampleDomain":{"$ref":"#/$defs/terrainExtent"},"cols":{"type":"integer","minimum":2,"maximum":160000},"rows":{"type":"integer","minimum":2,"maximum":160000},"cellSizeX":{"type":"number","exclusiveMinimum":0},"cellSizeY":{"type":"number","exclusiveMinimum":0},"verticalReference":{"const":"orthometric"},"sampleModel":{"const":"cell-center"},"resolutionM":{"const":5},"productName":{"type":"string","minLength":1,"maxLength":200},"coverageId":{"type":"string","minLength":1,"maxLength":200},"source":{"$ref":"#/$defs/parcelSource","required":["retrievedAt","attribution","license","sourceId"]}} },
    "terrainExtent": {"type":"object","additionalProperties":false,"required":["minX","minY","maxX","maxY"],"properties":{"minX":{"type":"number"},"minY":{"type":"number"},"maxX":{"type":"number"},"maxY":{"type":"number"}}},
    "orthophoto": { "type": "object", "additionalProperties": false, "required": ["sourceCrs", "extent", "widthPx", "heightPx", "requestedResolutionM", "resolutionXMPerPx", "resolutionYMPerPx", "mediaType", "sourcePolicy", "source"], "properties": { "sourceCrs": { "enum": ["EPSG:25829", "EPSG:25830", "EPSG:25831", "EPSG:32628"] }, "extent": { "type": "object", "additionalProperties": false, "required": ["minX", "minY", "maxX", "maxY"], "properties": { "minX": { "type": "number" }, "minY": { "type": "number" }, "maxX": { "type": "number" }, "maxY": { "type": "number" } } }, "widthPx": { "type": "integer", "minimum": 1, "maximum": 2048 }, "heightPx": { "type": "integer", "minimum": 1, "maximum": 2048 }, "requestedResolutionM": { "type": "number", "minimum": 0.05, "maximum": 1 }, "resolutionXMPerPx": { "type": "number", "exclusiveMinimum": 0, "maximum": 1 }, "resolutionYMPerPx": { "type": "number", "exclusiveMinimum": 0, "maximum": 1 }, "mediaType": { "const": "image/jpeg" }, "sourcePolicy": { "const": "latest-available" }, "source": { "$ref": "#/$defs/parcelSource", "required": ["retrievedAt", "attribution", "license"] } } },
    "parcel": {
      "type": "object", "additionalProperties": false,
      "required": ["reference", "sourceCrs", "sourceGeometry", "frame", "source"],
      "properties": {
        "reference": { "type": "string", "pattern": "^[A-Z0-9]{14}$" },
        "inspireId": { "type": "object", "additionalProperties": false, "required": ["localId", "namespace"], "properties": { "localId": { "type": "string", "minLength": 1, "maxLength": 200 }, "namespace": { "type": "string", "minLength": 1, "maxLength": 200 } } },
        "sourceCrs": { "enum": ["EPSG:25829", "EPSG:25830", "EPSG:25831", "EPSG:32628"] },
        "sourceGeometry": { "$ref": "#/$defs/parcelGeometry" },
        "frame": { "type": "object", "additionalProperties": false, "required": ["sourceCrs", "originX", "originY", "sourceUnits", "xAxis", "yAxis"], "properties": { "sourceCrs": { "enum": ["EPSG:25829", "EPSG:25830", "EPSG:25831", "EPSG:32628"] }, "originX": { "type": "number" }, "originY": { "type": "number" }, "sourceUnits": { "const": "m" }, "xAxis": { "const": "east" }, "yAxis": { "const": "north" } } },
        "source": { "$ref": "#/$defs/parcelSource" }
      }
    },
    "parcelGeometry": { "type": "object", "additionalProperties": false, "required": ["type", "polygons"], "properties": { "type": { "const": "MultiPolygon" }, "polygons": { "type": "array", "minItems": 1, "maxItems": 64, "items": { "type": "object", "additionalProperties": false, "required": ["rings"], "properties": { "rings": { "type": "array", "minItems": 1, "maxItems": 128, "items": { "type": "array", "minItems": 3, "maxItems": 4000, "items": { "type": "array", "minItems": 2, "maxItems": 2, "items": { "type": "number" } } } } } } } } },
    "parcelSource": { "type": "object", "additionalProperties": false, "required": ["providerId", "type"], "properties": { "providerId": { "type": "string", "minLength": 1, "maxLength": 80 }, "type": { "enum": ["user-entered", "official-source", "derived", "unknown"] }, "sourceName": { "type": "string", "maxLength": 200 }, "sourceUrl": { "type": "string", "maxLength": 500 }, "sourceId": { "type": "string", "maxLength": 200 }, "retrievedAt": { "type": "string", "format": "date-time" }, "version": { "type": "string", "maxLength": 100 }, "derivedFrom": { "type": "string", "maxLength": 200 }, "edition": { "type": "string", "maxLength": 100 }, "attribution": { "type": "string", "maxLength": 500 }, "license": { "type": "object", "additionalProperties": false, "required": ["status"], "properties": { "status": { "enum": ["not-applicable", "unknown", "verified", "restricted"] }, "name": { "type": "string", "maxLength": 500 }, "url": { "type": "string", "maxLength": 500 }, "note": { "type": "string", "maxLength": 500 } } } } },

    "roofParapet": {
      "type": "object", "additionalProperties": false, "required": ["enabled"],
      "description": "Optional 1.8.0 user-declared visual parapet for this level's supported outer roof boundary; never a regulatory claim or derived mesh.",
      "properties": {
        "enabled": { "type": "boolean" },
        "heightMm": { "type": "integer", "minimum": 100, "maximum": 3000 },
        "materialId": { "$ref": "#/$defs/materialId" }
      },
      "allOf": [
    {"if":{"properties":{"enabled":{"const":true}}},"then":{"required":["heightMm"]}}]
    },
    "site": {
      "type": "object", "additionalProperties": false,
      "dependentRequired": { "orthophoto": ["parcel"], "terrain": ["parcel"], "buildingPlacement": ["parcel", "northOffsetDeg"] },
      "description": "Optional internal site data. North is clockwise from plan-up, without rotating geometry. Absence means not configured.",
      "properties": {
        "northOffsetDeg": { "type": "number", "minimum": 0, "exclusiveMaximum": 360 },
        "parcel": { "$ref": "#/$defs/parcel" },
        "orthophoto": { "$ref": "#/$defs/orthophoto" },
        "terrain": { "$ref": "#/$defs/terrain" },
        "buildingPlacement": { "$ref": "#/$defs/buildingPlacement" },
        "location": {
          "type": "object", "additionalProperties": false, "required": ["latitude", "longitude", "timeZone", "source"],
          "properties": {
            "latitude": { "type": "number", "minimum": -90, "maximum": 90 },
            "longitude": { "type": "number", "minimum": -180, "maximum": 180 },
            "timeZone": { "type": "string", "minLength": 1, "maxLength": 100, "description": "IANA zone, checked by Intl in the reference validator." },
            "source": {
              "type": "object", "additionalProperties": false, "required": ["providerId", "type"],
              "properties": {
                "providerId": { "type": "string", "minLength": 1, "maxLength": 80 },
                "type": { "enum": ["user-entered", "official-source", "derived", "unknown"] },
                "sourceName": { "type": "string", "maxLength": 200 },
                "sourceUrl": { "type": "string", "maxLength": 500, "description": "Desde 1.13.0 solo http:// o https:// (PSC-50); el validador lo comprueba. Las versiones anteriores la conservan tal cual y ninguna pantalla la convierte en enlace sin validarla." },
                "sourceId": { "type": "string", "maxLength": 200 },
                "retrievedAt": { "type": "string", "format": "date-time" },
                "version": { "type": "string", "maxLength": 100 },
                "derivedFrom": { "type": "string", "maxLength": 200 }
              }
            }
          }
        }
      }
    },
    "idSuffix": { "type": "string", "pattern": "^[A-Za-z0-9][A-Za-z0-9_-]{2,63}$" },
    "projectId": { "type": "string", "pattern": "^prj_[A-Za-z0-9][A-Za-z0-9_-]{2,63}$" },
    "wallId": { "type": "string", "pattern": "^wal_[A-Za-z0-9][A-Za-z0-9_-]{2,63}$" },
    "openingId": { "type": "string", "pattern": "^opn_[A-Za-z0-9][A-Za-z0-9_-]{2,63}$" },
    "roomId": { "type": "string", "pattern": "^rom_[A-Za-z0-9][A-Za-z0-9_-]{2,63}$" },
    "materialId": { "type": "string", "pattern": "^mat_[A-Za-z0-9][A-Za-z0-9_-]{2,63}$" },
    "objectId": { "type": "string", "pattern": "^obj_[A-Za-z0-9][A-Za-z0-9_-]{2,63}$" },
    "imageId": { "type": "string", "pattern": "^img_[A-Za-z0-9][A-Za-z0-9_-]{2,63}$" },
    "measurementId": { "type": "string", "pattern": "^msr_[A-Za-z0-9][A-Za-z0-9_-]{2,63}$" },
    "coordMm": { "type": "integer", "minimum": -1000000, "maximum": 1000000, "description": "Milímetros enteros; límite ±1 km para detectar datos corruptos o unidades equivocadas." },
    "lengthMm": { "type": "integer", "minimum": 1, "maximum": 100000 },
    "thicknessMm": { "type": "integer", "minimum": 10, "maximum": 1500 },
    "heightMm": { "type": "integer", "minimum": 100, "maximum": 10000 },
    "point": {
      "type": "object",
      "additionalProperties": false,
      "required": ["x", "y"],
      "properties": { "x": { "$ref": "#/$defs/coordMm" }, "y": { "$ref": "#/$defs/coordMm" } }
    },
    "pixelPoint": {
      "type": "object",
      "additionalProperties": false,
      "required": ["x", "y"],
      "description": "Coordenadas en píxeles de la imagen fuente original (origen arriba-izquierda). Pueden ser decimales.",
      "properties": { "x": { "type": "number", "minimum": 0 }, "y": { "type": "number", "minimum": 0 } }
    },
    "colorHex": { "type": "string", "pattern": "^#[0-9a-fA-F]{6}$" },
    "geometrySource": {
      "type": "object",
      "additionalProperties": false,
      "required": ["method", "review"],
      "description": "De dónde viene un elemento geométrico y si una persona lo ha revisado. 'suggested' es EXPERIMENTAL (reservado para F2).",
      "properties": {
        "method": { "enum": ["template", "manual", "imported", "suggested"] },
        "review": { "enum": ["unreviewed", "confirmed"] }
      }
    },
    "scale": {
      "type": "object",
      "additionalProperties": false,
      "required": ["confidence", "method"],
      "description": "Grado de confianza de que las medidas en mm correspondan a la realidad. real = calibrado con una dimensión conocida y confirmado; estimated = derivado de una escala declarada, una plantilla o una cota no verificada; pending = sin calibrar (las medidas no deben mostrarse como reales).",
      "properties": {
        "confidence": { "enum": ["real", "estimated", "pending"] },
        "method": { "enum": ["known-dimension", "declared-ratio", "template", "none"] },
        "declaredRatio": { "type": "string", "pattern": "^1:[1-9][0-9]{0,4}$", "description": "Escala impresa en el plano (p. ej. 1:100). Solo informativa: no calibra una imagen digital." },
    "calibration": { "$ref": "#/$defs/calibration" },
        "note": { "type": "string", "maxLength": 500 },
        "verification": { "$ref": "#/$defs/verification" }
      },
      "allOf": [

        { "if": { "properties": { "method": { "const": "known-dimension" } } }, "then": { "required": ["calibration"] } },
        { "if": { "properties": { "confidence": { "const": "pending" } } }, "then": { "properties": { "method": { "const": "none" } } } },
        { "if": { "properties": { "method": { "const": "none" } } }, "then": { "properties": { "confidence": { "const": "pending" } } } },
        { "if": { "properties": { "confidence": { "const": "real" } } }, "then": { "properties": { "method": { "const": "known-dimension" } }, "required": ["calibration"] } }
      ]
    },
    "verification": {
      "type": "object", "additionalProperties": false,
      "required": ["sourceImageId", "pointA", "pointB", "knownLengthMm", "measuredLengthMm", "errorPercent", "thresholdPercent", "status", "verifiedAt"],
      "properties": {
        "sourceImageId": {"$ref": "#/$defs/imageId"},
        "pointA": {"$ref": "#/$defs/pixelPoint"},
        "pointB": {"$ref": "#/$defs/pixelPoint"},
        "knownLengthMm": {"$ref": "#/$defs/lengthMm"},
        "measuredLengthMm": {"type": "integer", "minimum": 1, "maximum": 2000000},
        "errorPercent": {"type": "number"},
        "thresholdPercent": {"const": 2, "description": "Umbral provisional de producto, no garantía de precisión."},
        "status": {"enum": ["consistent", "discrepant"]},
        "verifiedAt": {"type": "string", "format": "date-time"}
      }
    },
    "calibration": {
      "type": "object",
      "additionalProperties": false,
      "required": ["sourceImageId", "pointA", "pointB", "knownLengthMm", "mmPerPixel", "calibratedAt"],
      "properties": {
        "sourceImageId": { "$ref": "#/$defs/imageId" },
        "pointA": { "$ref": "#/$defs/pixelPoint" },
        "pointB": { "$ref": "#/$defs/pixelPoint" },
        "knownLengthMm": { "$ref": "#/$defs/lengthMm", "description": "Dimensión real conocida entre A y B introducida por la persona usuaria." },
        "mmPerPixel": { "type": "number", "exclusiveMinimum": 0, "maximum": 1000, "description": "knownLengthMm / distancia(A,B) en px. Se guarda para auditoría; debe coincidir con el cálculo (tolerancia 0,1 %)." },
        "calibratedAt": { "type": "string", "format": "date-time" },
        "confirmedByUser": { "type": "boolean", "default": false }
      }
    },
    "sourceImage": {
      "type": "object",
      "additionalProperties": false,
      "required": ["id", "mediaType", "widthPx", "heightPx", "storage"],
      "description": "Referencia a la imagen original del plano. El JSON nunca incrusta la imagen. La identidad es id + sha256, no la URL.",
      "properties": {
        "id": { "$ref": "#/$defs/imageId" },
        "role": { "enum": ["floor-plan"], "default": "floor-plan" },
        "mediaType": { "enum": ["image/png", "image/jpeg", "image/webp"], "description": "Raster PNG, JPEG y WebP estático. PDF y HEIC/HEIF no admitidos." },
        "widthPx": { "type": "integer", "minimum": 1, "maximum": 20000 },
        "heightPx": { "type": "integer", "minimum": 1, "maximum": 20000 },
        "bytes": { "type": "integer", "minimum": 1 },
        "sha256": { "type": "string", "pattern": "^[0-9a-f]{64}$" },
        "originalFileName": { "type": "string", "maxLength": 255, "description": "Puede contener datos personales (dirección, nombre); ver decisión D-08." },
        "storage": {
          "type": "object",
          "additionalProperties": false,
          "required": ["kind"],
          "properties": {
            "kind": { "enum": ["local-browser", "sidecar-file", "remote"], "description": "local-browser: guardada en el navegador (p. ej. IndexedDB) con clave = id. sidecar-file: fichero junto al JSON exportado. remote: servicio aprobado (EXPERIMENTAL, requiere D-06/D-08)." },
            "ref": { "type": "string", "maxLength": 1000, "pattern": "^(?!blob:)(?!data:)", "description": "Clave o ruta relativa estable. Prohibidas URLs blob: y data: y URLs firmadas temporales." }
          }
        },
        "placement": {
          "type": "object",
          "additionalProperties": false,
          "required": ["originMm", "rotationDeg", "mmPerPixel"],
          "description": "Cómo se superpone la imagen al plano en mm: el píxel (0,0) cae en originMm; rotación alrededor de ese punto.",
          "properties": {
            "originMm": { "$ref": "#/$defs/point" },
            "rotationDeg": { "type": "number", "minimum": -180, "maximum": 180 },
            "mmPerPixel": { "type": "number", "exclusiveMinimum": 0, "maximum": 1000 }
          }
        },
        "visible": { "type": "boolean", "default": true },
        "opacity": { "type": "number", "minimum": 0, "maximum": 1, "description": "Opacidad opcional, 1 si falta." }
      }
    },
    "wall": {
      "type": "object",
      "additionalProperties": false,
      "required": ["id", "start", "end", "thicknessMm", "heightMm", "structure", "status"],
      "description": "Muro como segmento de eje (línea central) con grosor simétrico. Los muros actuales, rectángulos alineados a ejes, se convierten tomando el lado largo como eje y el corto como grosor.",
      "properties": {
        "id": { "$ref": "#/$defs/wallId" },
        "start": { "$ref": "#/$defs/point" },
        "end": { "$ref": "#/$defs/point" },
        "thicknessMm": { "$ref": "#/$defs/thicknessMm" },
        "heightMm": { "$ref": "#/$defs/heightMm" },
        "surfaceMaterialId": { "$ref": "#/$defs/materialId", "description": "Opcional desde 1.4.0. Acabado de toda la pared, ambas caras; también afecta a estancias vecinas. Ausente conserva el acabado predeterminado." },
        "structure": { "enum": ["load-bearing", "exterior", "partition", "low", "unknown", "other"], "description": "Etiqueta declarada por la persona o la plantilla; NO es un dictamen técnico. 'other' desde 1.5.0." },
        "structureSource": { "enum": ["professional", "imported", "pending-review"], "description": "Opcional desde 1.5.0. Procedencia de la declaración de structure: la indicó una persona profesional, llegó en un archivo importado o queda pendiente de revisar. Ausente: no registrada. Nunca se deduce." },
        "status": { "enum": ["existing", "demolished", "new"] },
        "source": { "$ref": "#/$defs/geometrySource" },
        "curve": { "type": "object", "additionalProperties": false, "required": ["control"], "properties": { "control": { "$ref": "#/$defs/point" } }, "description": "Solo en 2.x (OP-07). Muro curvo: Bézier cuadrática con punto de control en mm. Ausente: muro recto." },
        "heightEndMm": { "$ref": "#/$defs/heightMm", "description": "Solo en 2.x (OP-07). Altura en el extremo end; heightMm es la altura en start. Ausente: muro a nivel." }
      }
    },
    "opening": {
      "type": "object",
      "additionalProperties": false,
      "required": ["id", "wallId", "kind", "offsetMm", "widthMm", "heightMm", "sillHeightMm"],
      "description": "Hueco vinculado a un muro. offsetMm = distancia a lo largo del eje desde wall.start hasta el borde del hueco más cercano a start.",
      "properties": {
        "id": { "$ref": "#/$defs/openingId" },
        "wallId": { "$ref": "#/$defs/wallId" },
        "kind": { "enum": ["door", "sliding-door", "window", "opening"] },
        "offsetMm": { "type": "integer", "minimum": 0, "maximum": 100000 },
        "widthMm": { "$ref": "#/$defs/lengthMm" },
        "heightMm": { "$ref": "#/$defs/heightMm" },
        "sillHeightMm": { "type": "integer", "minimum": 0, "maximum": 10000 },
        "swing": {
          "type": "object",
          "additionalProperties": false,
          "required": ["hinge", "side"],
          "description": "Solo para kind=door. hinge: extremo del hueco con bisagra; side: lado del muro hacia el que abre, mirando de start a end.",
          "properties": { "hinge": { "enum": ["start", "end"] }, "side": { "enum": ["left", "right"] } }
        },
        "isEntrance": { "type": "boolean", "default": false },
        "mark": { "type": "string", "pattern": "^[A-Za-z0-9][A-Za-z0-9._-]{0,15}$", "description": "Opcional desde 1.13.0 (PSC-36). Marca de carpintería que se dibuja en el plano y encabeza su fila del cuadro (P01, PC01, V01, H01…). En marcas por tipo, varios huecos comparten la marca. Una vez asignada no se reasigna; un hueco nuevo toma el siguiente número libre." },
        "source": { "$ref": "#/$defs/geometrySource" }
      }
    },
    "room": {
      "type": "object",
      "additionalProperties": false,
      "required": ["id", "polygon", "floorMaterialId", "countsTowardArea"],
      "description": "Estancia como polígono simple explícito (caras interiores), independiente de los muros. La coherencia con los muros se comprueba como aviso, no como error.",
      "properties": {
        "id": { "$ref": "#/$defs/roomId" },
        "name": { "type": "string", "maxLength": 100, "description": "Nombre libre de presentación. Opcional o vacío desde 1.6.0; con family explícita no se traduce. Sin family se conserva la traducción visual legacy. No determina family." },
        "family": { "type": "string", "description": "Clasificación opcional desde 1.6.0. Valores V1 conocidos: unspecified, living, dining, kitchen, bedroom, bathroom, toilet, office, hallway, storage, laundry, terrace, balcony, garage, utility, other. Un valor futuro desconocido se conserva en versiones V1 posteriores; la UI lo muestra como unspecified." },
        "polygon": { "type": "array", "minItems": 3, "maxItems": 200, "items": { "$ref": "#/$defs/point" }, "description": "Vértices en orden, sin repetir el primero al final." },
        "floorMaterialId": { "$ref": "#/$defs/materialId" },
        "countsTowardArea": { "type": "boolean", "description": "false para miradores, huecos técnicos, etc." },
        "labelAt": { "$ref": "#/$defs/point" },
        "source": { "$ref": "#/$defs/geometrySource" }
      }
    },
    "material": {
      "type": "object",
      "additionalProperties": false,
      "required": ["id", "name", "category", "appearance"],
      "description": "Material referenciado por ID. Sin binarios incrustados y SIN precio: los precios no forman parte de V1 (decisión D-05).",
      "properties": {
        "id": { "$ref": "#/$defs/materialId" },
        "name": { "type": "string", "minLength": 1, "maxLength": 100 },
        "category": { "enum": ["floor", "wall"] },
        "appearance": {
          "type": "object",
          "additionalProperties": false,
          "required": ["color"],
          "properties": {
            "color": { "$ref": "#/$defs/colorHex" },
            "preset": { "type": "string", "pattern": "^[a-z0-9-]{1,40}$", "description": "Preset procedimental o ID estable de superficie local. Los desconocidos caen a color liso." },
            "repeatMm": { "type": "object", "additionalProperties": false, "required": ["x", "y"], "description": "Opcional desde 1.4.0. Repetición horizontal/vertical de diseño en mm, no medida del producto. Sin binarios ni URL.", "properties": { "x": { "type": "integer", "minimum": 100, "maximum": 10000 }, "y": { "type": "integer", "minimum": 100, "maximum": 10000 } } }
          }
        }
      }
    },
    "assetRef": {
      "type": "object",
      "additionalProperties": false,
      "required": ["catalog", "assetId"],
      "description": "EXPERIMENTAL (F3). Referencia opcional a un asset de catálogo. No afirma disponibilidad, licencia ni precio; esos datos viven y se verifican en el catálogo.",
      "properties": {
        "catalog": { "enum": ["immersphere-asset-lab", "rubik-sota-local"] },
        "assetId": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]{2,127}$" },
        "catalogRevision": { "type": "string", "pattern": "^[0-9a-f]{7,40}$", "description": "Revisión inmutable: commit del manifest para Asset Lab; primeros 40 hex del SHA-256 del manifest para rubik-sota-local. Si falta, solo se resuelve un ID conocido del catálogo autorizado actual." }
      }
    },
    "object": {
      "type": "object",
      "additionalProperties": false,
      "required": ["id", "type", "name", "position", "rotationDeg", "size"],
      "description": "Mueble u objeto. position = centro de su huella en planta; size = anchura (eje x local), fondo (eje y local) y altura opcional.",
      "properties": {
        "id": { "$ref": "#/$defs/objectId" },
        "type": { "type": "string", "pattern": "^[a-z][a-z0-9-]{1,39}$", "description": "Tipo genérico (bed, sofa, wardrobe…). Los desconocidos se dibujan como caja." },
        "name": { "type": "string", "minLength": 1, "maxLength": 100 },
        "position": { "$ref": "#/$defs/point" },
        "elevationMm": { "type": "integer", "minimum": 0, "maximum": 10000, "default": 0 },
        "rotationDeg": { "type": "integer", "minimum": 0, "maximum": 359 },
        "size": {
          "type": "object",
          "additionalProperties": false,
          "required": ["widthMm", "depthMm"],
          "properties": {
            "widthMm": { "$ref": "#/$defs/lengthMm" },
            "depthMm": { "$ref": "#/$defs/lengthMm" },
            "heightMm": { "type": "integer", "minimum": 1, "maximum": 10000, "description": "Opcional: si falta, la app usa la altura por defecto del tipo." }
          }
        },
        "color": { "$ref": "#/$defs/colorHex" },
        "roomId": { "$ref": "#/$defs/roomId" },
        "assetRef": { "$ref": "#/$defs/assetRef" }
      }
    },
    "measurement": {
      "type": "object",
      "additionalProperties": false,
      "required": ["id", "a", "b"],
      "properties": {
        "id": { "$ref": "#/$defs/measurementId" },
        "a": { "$ref": "#/$defs/point" },
        "b": { "$ref": "#/$defs/point" },
        "label": { "type": "string", "maxLength": 100 }
      }
    },
    "extensions": {
      "type": "object",
      "description": "EXPERIMENTAL. Datos con espacio de nombres x-<nombre>. Los lectores deben conservarlos al reescribir y pueden ignorarlos.",
      "additionalProperties": false,
      "patternProperties": { "^x-[a-z0-9-]{1,40}$": {} }
    }
  }
}
; if(typeof module!=="undefined") module.exports=schema; else root.FloorPlanSchema=schema;})(globalThis);
