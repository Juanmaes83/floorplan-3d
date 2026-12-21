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
