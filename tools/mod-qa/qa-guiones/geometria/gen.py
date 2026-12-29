import sys,types,math,pathlib
src=pathlib.Path('tools/mod-qa/ifc16.py').read_text().rsplit("{'generar'",1)[0]
ns={};exec(src,ns);base,room=ns['base'],ns['room'];ns['D']=pathlib.Path('output/qa/ifc')
import ifcopenshell as ifc
# 1 ventana encima de puerta en muro de 2 plantas (6 m), 2 cotas
def dos(prefix='MILLI',schema='IFC4',n='multiplanta'):
    B=base(schema,prefix,floors=(0,3000));w=room(B,0,h=6000);k=1
    B['hole'](w[0],'IfcDoor',900,200,2100,-1500,0);B['hole'](w[0],'IfcWindow',1200,200,1200,-1500,3900)
    B['wall']('Tabique 1',4000,100,2700,s=0,x=3000,y=2000,r=(0,1,0));B['wall']('Tabique 2',4000,100,2700,s=1,x=2000,y=2000,r=(0,1,0));B['save'](n)
dos()
# 2 muros colineales separados 1,5 m con alturas 2400/3500 (sin hueco dibujado)
B=base();w=B['wall'];w('A',3000,200,3500,x=1500,y=0);w('B',3000,200,3500,x=6000,y=0);w('N',7500,200,3500,x=3750,y=4000);w('O',4000,200,3500,x=0,y=2000,r=(0,1,0));w('E',4000,200,3500,x=7500,y=2000,r=(0,1,0));B['save']('separados')
# 3 ventanal 4 m y ventanuco 250
B=base();w=room(B);B['hole'](w[0],'IfcWindow',4000,200,2100,0,0);B['hole'](w[1],'IfcWindow',250,200,600,0,1500);B['save']('ventanal')
# 4 emplazamiento girado 30 grados + desplazado, en metros
def rot(n,prefix,dx,dy,dz,ang=30,schema='IFC4',h=2700,floors=(0,3000)):
    B=base(schema,prefix,floors=floors);m=B['m']
    for s in range(len(floors)):
        w=room(B,s,h=h);B['hole'](w[0],'IfcDoor',900,200,2100,-1500,0);B['hole'](w[1],'IfcWindow',1200,200,1200,500,900);B['hole'](w[3],'IfcWindow',1000,200,1200,700,900)
    r=math.radians(ang);site=m.createIfcLocalPlacement(None,B['ax'](dx,dy,dz,(math.cos(r),math.sin(r),0)))
    for st in m.by_type('IfcBuildingStorey'):st.ObjectPlacement.PlacementRelTo=site
    B['save'](n)
rot('rot30',None,12345,-6789,0);rot('rot30-2x3','MILLI',12345,-6789,0,schema='IFC2X3')
rot('utm',None,440000000,4474000000,667000);rot('cota2750',None,0,0,0,ang=17,floors=(0,2750,5500,8250));rot('cota250',None,0,0,250,ang=17,floors=(0,3000))
# 5 geometria escrita directamente en UTM (sin placement)
B=base('IFC4',None);p=B['p'];m=B['m']
for i,(a,b,c,d) in enumerate(((0,-100,6000,100),(0,3900,6000,4100),(-100,0,100,4000),(5900,0,6100,4000))):
    X,Y=440000000,4474000000;pp=[p(X+x,Y+y) for x,y in ((a,b),(c,b),(c,d),(a,d))]
    B['product']('IfcWall',f'U{i}',B['solid'](m.createIfcArbitraryClosedProfileDef('AREA',None,m.createIfcPolyline(pp+[pp[0]])),2700))
B['save']('utm-directo')
# 6 IfcOpeningStandardCase y IfcWallElementedCase
B=base();w=room(B);o=B['hole'](w[0],'IfcDoor',900,200,2100,-1500,0);B['save']('x')
t=pathlib.Path('output/qa/ifc/x.ifc');pathlib.Path('output/qa/ifc/std.ifc').write_text(t.read_text().replace('IFCOPENINGELEMENT(','IFCOPENINGSTANDARDCASE('));t.unlink()
# 7 hueco de altura total en un extremo de muro ajeno
B=base();w=room(B);B['hole'](w[0],'IfcDoor',1000,200,2700,-2500,0);B['save']('extremo')
# 8 murete 900 y peto 400
B=base();w=room(B);B['wall']('Peto',2000,100,400,x=3000,y=2000);B['save']('peto')
