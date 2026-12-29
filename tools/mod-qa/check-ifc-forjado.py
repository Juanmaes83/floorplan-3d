"""Casa Almendro exportada a IFC: esquema, forjado y escalera leídos con IfcOpenShell. Uso: check-ifc-forjado.py archivo.ifc"""
import sys
import ifcopenshell as ifc
import ifcopenshell.validate as schema
import ifcopenshell.geom as geom
import ifcopenshell.util.element as util
import ifcopenshell.util.shape as shape
m = ifc.open(sys.argv[1])
log = schema.json_logger()
schema.validate(m, log, express_rules=True)
assert not log.statements, log.statements[:3]
cfg = geom.settings()
cfg.set('use-world-coords', True)
def measure(e):
    g = geom.create_shape(cfg, e).geometry
    v = shape.get_vertices(g)
    return shape.get_volume(g), [round(float(x) * 1000) for x in v.min(0)], [round(float(x) * 1000) for x in v.max(0)]
count = {t: len(m.by_type(t)) for t in ('IfcWall', 'IfcDoor', 'IfcWindow', 'IfcSpace', 'IfcSlab', 'IfcStair', 'IfcStairFlight', 'IfcBuildingStorey')}
assert count == {'IfcWall': 58, 'IfcDoor': 14, 'IfcWindow': 17, 'IfcSpace': 16, 'IfcSlab': 1, 'IfcStair': 1, 'IfcStairFlight': 1, 'IfcBuildingStorey': 2}, count
slab, flight = m.by_type('IfcSlab')[0], m.by_type('IfcStairFlight')[0]
sv, slo, shi = measure(slab)
fv, flo, fhi = measure(flight)
assert abs(sv - 34.566) < .01 and (slo[2], shi[2]) == (2700, 3000), (sv, slo, shi)
assert flight.NumberOfRisers == 17 and (flo, fhi) == ([7710, -5300, 0], [8710, -1050, 3000]), (flo, fhi)
assert len(slab.HasOpenings) == 1 and 'Pset_SlabCommon' not in util.get_psets(slab)
low, high = sorted(m.by_type('IfcBuildingStorey'), key=lambda s: s.Elevation)
assert util.get_container(slab) == high and util.get_container(m.by_type('IfcStair')[0]) == low
print('OK', count, 'forjado', round(sv, 3), 'm3', round(sv / .3, 2), 'm2; escalera', round(fv, 3), 'm3')
