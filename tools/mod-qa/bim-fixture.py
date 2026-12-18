"""Synthetic second storey for the real IFC file picker. Local lab only."""
from pathlib import Path
import ifcopenshell as ifc
import ifcopenshell.util.element as element
import ifcopenshell.util.placement as placement

model=ifc.open('tests/fixtures/intake/vivienda.ifc')
lower=model.by_type('IfcBuildingStorey')[0]
upper=element.copy(model,lower)
upper.Name='Planta alta'
upper.Elevation=3000.
rel=lower.Decomposes[0]
rel.RelatedObjects=(*rel.RelatedObjects,upper)
walls=[]
for wall in model.by_type('IfcWall'):
    clone=element.copy_deep(model,wall)
    point=clone.ObjectPlacement.RelativePlacement.Location
    x,y,z=point.Coordinates
    point.Coordinates=(x+420.,y+230.,z+3000.)
    walls.append(clone)
model.createIfcRelContainedInSpatialStructure(ifc.guid.new(),None,None,None,walls,upper)
prop=model.createIfcPropertySingleValue('Rating',None,model.createIfcLabel('EI60'),None)
def single(name,v):
    return model.createIfcPropertySingleValue(name,None,v,None)
flags=model.createIfcComplexProperty('Detail',None,'QA',[
    single('Count',model.createIfcInteger(4)),single('Active',model.createIfcBoolean(True)),
    single('Depth',model.createIfcLengthMeasure(125.5))])
series=model.createIfcPropertyListValue('Series',None,[model.createIfcReal(1.5),model.createIfcReal(2.5)],None)
choice=model.createIfcPropertyEnumeratedValue('Choice',None,[model.createIfcLabel('A')],None)
ps=model.createIfcPropertySet(ifc.guid.new(),None,'QA_Set',None,[prop,flags,series,choice])
model.createIfcRelDefinesByProperties(ifc.guid.new(),None,None,None,[walls[0]],ps)
dest=Path('output/bim')
dest.mkdir(exist_ok=True,parents=True)
model.write(str(dest/'two.ifc'))
check=ifc.open(str(dest/'two.ifc'))
assert len(check.by_type('IfcBuildingStorey'))==2
assert sorted(placement.get_local_placement(w.ObjectPlacement)[2,3] for w in check.by_type('IfcWall'))==[0]*5+[3000]*5
