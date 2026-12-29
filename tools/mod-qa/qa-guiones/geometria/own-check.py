import ifcopenshell as I, ifcopenshell.geom as G, ifcopenshell.util.shape as S, ifcopenshell.validate as V, sys
m=I.file.from_string(open('output/qa/own-edificio.txt').read());l=V.json_logger();V.validate(m,l);print('valid',l.statements[:2])
s=G.settings();s.set('use-world-coords',True)
for t in('IfcWall','IfcOpeningElement','IfcSpace'):
  for w in m.by_type(t):
    v=S.get_vertices(G.create_shape(s,w).geometry)*1000;print(t,ascii(w.Name),v.min(0).round(2),v.max(0).round(2))
print([(ascii(x.Name),x.Elevation) for x in m.by_type('IfcBuildingStorey')])
