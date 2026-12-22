"""SCULPT PSC-37 · Validación independiente de los IFC del laboratorio con IfcOpenShell (no forma parte del producto).
   python3 -I labs/sculpt/psc-37/tests/validate-ifc.py fichero.ifc [...]
Requiere ifcopenshell (pip install ifcopenshell). Comprueba: esquema IFC4 (ifcopenshell.validate), que cada muro, hueco,
puerta, ventana y estancia tiene geometría que IfcOpenShell sabe construir, GUID únicos y la jerarquía espacial."""
import sys, json
import ifcopenshell, ifcopenshell.validate, ifcopenshell.geom

def check(path):
    m = ifcopenshell.open(path)
    log = ifcopenshell.validate.json_logger()
    ifcopenshell.validate.validate(m, log, express_rules=True)
    settings = ifcopenshell.geom.settings()
    shapes, failed = 0, []
    for t in ('IfcWall', 'IfcOpeningElement', 'IfcDoor', 'IfcWindow', 'IfcSpace'):
        for e in m.by_type(t):
            try:
                g = ifcopenshell.geom.create_shape(settings, e)
                if len(g.geometry.faces) == 0: failed.append(e.GlobalId)
                shapes += 1
            except Exception as ex:  # noqa: BLE001
                failed.append(f'{t} {e.GlobalId}: {ex}')
    guids = [e.GlobalId for e in m.by_type('IfcRoot')]
    storey = m.by_type('IfcBuildingStorey')[0]
    contained = [e for r in storey.ContainsElements for e in r.RelatedElements]
    spaces = [e for r in storey.IsDecomposedBy for e in r.RelatedObjects]
    out = {'file': path.split('/')[-1], 'schema': m.schema, 'errors': len(log.statements), 'first_error': (log.statements[:1] or [None])[0] and str(log.statements[0].get('message'))[:200],
           'shapes': shapes, 'shape_failures': failed, 'guids': len(guids), 'guids_unique': len(set(guids)) == len(guids),
           'site': len(m.by_type('IfcSite')), 'contained': len(contained), 'spaces': len(spaces),
           'ifcopenshell': ifcopenshell.version}
    return out

if __name__ == '__main__':
    res = [check(p) for p in sys.argv[1:]]
    print(json.dumps(res, ensure_ascii=False, indent=1))
    sys.exit(0 if all(r['errors'] == 0 and not r['shape_failures'] and r['guids_unique'] for r in res) else 1)
