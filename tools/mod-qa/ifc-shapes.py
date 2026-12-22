import ifcopenshell as ifc, ifcopenshell.geom, ifcopenshell.util.shape, ifcopenshell.validate
import json, math
model=ifc.open('output/shapes.ifc')
logger=ifc.validate.json_logger()
ifc.validate.validate(model,logger)
assert not logger.statements, logger.statements
line=json.load(open('output/curve.json'))
length=sum(math.dist((a['x'],a['y']),(b['x'],b['y'])) for a,b in zip(line,line[1:]))
targets={'Slope':2.0,'Curve':length*.0006}
for wall in model.by_type('IfcWall'):
    shape=ifc.geom.create_shape(ifc.geom.settings(),wall)
    volume=ifc.util.shape.get_volume(shape.geometry)
    print(wall.Name,volume)
    assert abs(volume-targets.pop(wall.Name))<1e-6
assert not targets

for i in [0,1]:
    m=ifc.open(f'output/sloped{i}.ifc')
    log=ifc.validate.json_logger()
    ifc.validate.validate(m,log)
    assert not log.statements,log.statements
    assert len(m.by_type('IfcRelVoidsElement'))==len(m.by_type('IfcDoor'))==i
    shape=ifc.geom.create_shape(ifc.geom.settings(),m.by_type('IfcWall')[0])
    vol=ifc.util.shape.get_volume(shape.geometry)
    print(i,vol)

    # Independent reference from tools/mod-qa/union-check.cjs and a 1 x 2 m opening.
    assert abs(vol-(2.246819657213098-0.4*i))<1e-6
    if i:
        assert m.by_type('IfcDoor')[0].ObjectPlacement.RelativePlacement.Location.Coordinates[0]>1000
m=ifc.open('output/window.ifc')
log=ifc.validate.json_logger()
ifc.validate.validate(m,log)
assert not log.statements,log.statements
assert len(m.by_type('IfcWindow'))==len(m.by_type('IfcRelFillsElement'))==1
shape=ifc.geom.create_shape(ifc.geom.settings(),m.by_type('IfcWall')[0])
vol=ifc.util.shape.get_volume(shape.geometry)
print('Window',vol)
assert abs(vol-(length*.0006-.24))<1e-6
