import ifcopenshell as ifc
import ifcopenshell.validate as schema
import ifcopenshell.geom as geom
import sys
for file in sys.argv[1:]:
    m=ifc.open(file)
    log=schema.json_logger()
    schema.validate(m,log)
    assert not log.statements,log.statements[:1]
    assert sorted(x.Elevation for x in m.by_type('IfcBuildingStorey'))==[0,3000]
    upper=max(m.by_type('IfcBuildingStorey'),key=lambda x:x.Elevation)
    assert upper.ObjectPlacement.RelativePlacement.Location.Coordinates==(420.,230.,3000.)
    walls=m.by_type('IfcWall')
    assert len(walls)==10 and len(m.by_type('IfcOpeningElement'))==3
    assert any(p.NominalValue.wrappedValue=='EI60' for p in m.by_type('IfcPropertySingleValue'))
    props={p.Name:p.NominalValue for p in m.by_type('IfcPropertySingleValue')}
    for k,t,x in [('Rating','IfcLabel','EI60'),('Active','IfcBoolean',True),('Count','IfcInteger',4),('Depth','IfcLengthMeasure',125.5)]:
        assert props[k].is_a(t) and props[k].wrappedValue==x,(k,props[k])
    assert len(m.by_type('IfcComplexProperty')[0].HasProperties)==3
    assert [v.wrappedValue for v in m.by_type('IfcPropertyListValue')[0].ListValues]==[1.5,2.5]
    assert m.by_type('IfcPropertyEnumeratedValue')[0].EnumerationValues[0].wrappedValue=='A'
    for w in walls:
        assert geom.create_shape(geom.settings(),w).geometry.faces
    print(file,'OK',len(walls),'walls')
