"""CIERRE-16. generar: modelos ajenos a RUBIK. revisar: esquema, volumen y relaciones de lo exportado por RUBIK."""
import sys,json,math,pathlib
import ifcopenshell as ifc, ifcopenshell.geom as geom, ifcopenshell.validate as val, ifcopenshell.util.shape as sh
D=pathlib.Path('output/ifc16')
def base(schema='IFC4',prefix='MILLI',floors=(0,)):
    m=ifc.file(schema=schema);k=1 if prefix else 1000   # k: mm por unidad
    p=lambda *v:m.createIfcCartesianPoint([float(x)/k for x in v]);d=lambda *v:m.createIfcDirection([float(x) for x in v])
    ax=lambda x=0,y=0,z=0,r=(1,0,0):m.createIfcAxis2Placement3D(p(x,y,z),d(0,0,1),d(*r))
    ctx=m.createIfcGeometricRepresentationContext(None,'Model',3,1e-5,ax(),None)
    hist=None
    if schema=='IFC2X3':
        o=m.createIfcOrganization(None,'QA',None,None,None);pe=m.createIfcPerson(None,'QA',None,None,None,None,None,None)
        hist=m.createIfcOwnerHistory(m.createIfcPersonAndOrganization(pe,o,None),m.createIfcApplication(o,'1','QA','QA'),None,'ADDED',None,None,None,0)
    g=ifc.guid.new;un=m.createIfcUnitAssignment([m.createIfcSIUnit(None,'LENGTHUNIT',prefix,'METRE')])
    pr=m.createIfcProject(g(),hist,'QA',None,None,None,None,[ctx],un)
    b=m.createIfcBuilding(g(),hist,'QA',None,None,None,None,'ELEMENT',None,None,None);m.createIfcRelAggregates(g(),hist,None,None,pr,[b])
    st=[m.createIfcBuildingStorey(g(),hist,f'P{i}',None,None,m.createIfcLocalPlacement(None,ax(0,0,z)),None,None,'ELEMENT',z/k) for i,z in enumerate(floors)]
    m.createIfcRelAggregates(g(),hist,None,None,b,st);els={s:[] for s in st}
    ax2=m.createIfcAxis2Placement2D(p(0,0),d(1,0))
    def solid(prof,h):return m.createIfcExtrudedAreaSolid(prof,ax(),d(0,0,1),h/k)
    def product(cls,name,item,s=0,x=0,y=0,z=0,r=(1,0,0),rel=None,kind='SweptSolid'):
        rep=m.createIfcProductDefinitionShape(None,None,[m.createIfcShapeRepresentation(ctx,'Body',kind,[item])]) if item else None
        pl=m.createIfcLocalPlacement(rel or st[s].ObjectPlacement,ax(x,y,z,r))
        e=m.create_entity(cls,GlobalId=g(),OwnerHistory=hist,Name=name,ObjectPlacement=pl,Representation=rep)
        if cls!='IfcOpeningElement':els[st[s]].append(e)
        return e
    def wall(name,l,t,h,**kw):return product('IfcWall',name,solid(m.createIfcRectangleProfileDef('AREA',None,ax2,l/k,t/k),h),**kw)
    def hole(w,cls,l,t,h,x,z):
        o=product('IfcOpeningElement','Hueco',solid(m.createIfcRectangleProfileDef('AREA',None,ax2,l/k,(t+100)/k),h),x=x,z=z,rel=w.ObjectPlacement)
        m.createIfcRelVoidsElement(g(),hist,None,None,w,o);f=product(cls,'Relleno',None,rel=o.ObjectPlacement);m.createIfcRelFillsElement(g(),hist,None,None,o,f);return o
    def save(n):
        for s,e in els.items():
            if e:m.createIfcRelContainedInSpatialStructure(g(),hist,None,None,e,s)
        m.write(str(D/(n+'.ifc')))
    return dict(m=m,p=p,k=k,g=g,h=hist,solid=solid,product=product,wall=wall,hole=hole,save=save,ax2=ax2,ax=ax,d=d)
def room(B,s=0,W=6000,H=4000,t=200,h=2700,front=True):
    w=B['wall'];a=[w('Sur',W,t,h,s=s,x=W/2,y=0)] if front else []
    a+=[w('Norte',W,t,h,s=s,x=W/2,y=H),w('Oeste',H,t,h,s=s,x=0,y=H/2,r=(0,1,0)),w('Este',H,t,h,s=s,x=W,y=H/2,r=(0,1,0))];return a
def generar():
    D.mkdir(parents=True,exist_ok=True)
    B=base();w=room(B);B['hole'](w[0],'IfcDoor',900,200,2100,-1500,0);B['hole'](w[1],'IfcWindow',1200,200,1200,0,900)
    m=B['m'];mat=[m.createIfcMaterialLayer(m.createIfcMaterial(n),e,None) for n,e in (('Yeso',15.),('Ladrillo',170.),('Enfoscado',15.))]
    m.createIfcRelAssociatesMaterial(B['g'](),None,None,None,w,m.createIfcMaterialLayerSetUsage(m.createIfcMaterialLayerSet(mat,'Fachada'),'AXIS2','POSITIVE',-100.));B['save']('recto')
    B=base('IFC2X3',None);w=room(B);B['hole'](w[0],'IfcDoor',900,200,2100,-1500,0);B['save']('recto2x3m')
    B=base(floors=(0,3000));room(B);room(B,1);B['save']('plantas')
    # Arco de circunferencia: no es una curva de RUBIK
    B=base();room(B,front=False);m=B['m'];p=B['p'];c=(3000,3000);R=math.hypot(3000,3000);pt=lambda r,a:(c[0]+r*math.cos(a),c[1]+r*math.sin(a));a0,a1=math.radians(225),math.radians(315)
    n=48;an=[a0+(a1-a0)*i/n for i in range(n+1)];pl=[pt(R+100,a) for a in an]+[pt(R-100,a) for a in reversed(an)];pp=[p(*q) for q in pl]
    B['product']('IfcWall','Arco externo',B['solid'](m.createIfcArbitraryClosedProfileDef('AREA',None,m.createIfcPolyline(pp+[pp[0]])),2700));B['save']('arco')
    # Muro en L en una sola pieza
    B=base();m=B['m'];p=B['p'];room(B);pp=[p(*q) for q in ((8000,0),(12000,0),(12000,3000),(11800,3000),(11800,200),(8000,200))]
    B['product']('IfcWall','Muro en L',B['solid'](m.createIfcArbitraryClosedProfileDef('AREA',None,m.createIfcPolyline(pp+[pp[0]])),2700));B['save']('ele')
    # Hastial recortado por dos planos
    B=base();m=B['m'];p=B['p'];w=room(B);pr=m.createIfcArbitraryClosedProfileDef('AREA',None,m.createIfcPolyline([p(*q) for q in ((-3000,0),(3000,0),(3000,2700),(0,4200),(-3000,2700),(-3000,0))]))
    s=m.createIfcExtrudedAreaSolid(pr,m.createIfcAxis2Placement3D(p(0,100,0),B['d'](0,-1,0),B['d'](1,0,0)),B['d'](0,0,1),200.);B['product']('IfcWall','Hastial',s,x=3000,y=8000);B['save']('hastial')
def revisar():
    out={}
    for f in sorted(D.glob('rubik-*.ifc')):
        m=ifc.open(str(f));log=val.json_logger();val.validate(m,log);assert not log.statements,(f,log.statements[:1])
        vol={w.Tag:round(sh.get_volume(geom.create_shape(geom.settings(),w).geometry),6) for w in m.by_type('IfcWall')}
        out[f.stem]=dict(muros=len(vol),volumen=round(sum(vol.values()),4),huecos=len(m.by_type('IfcRelVoidsElement')),rellenos=len(m.by_type('IfcRelFillsElement')),plantas=[s.Elevation for s in m.by_type('IfcBuildingStorey')],vacios=[k for k,v in vol.items() if v<=0])
    json.dump(out,open(D/'lector-externo.json','w'),indent=1);print(json.dumps(out,indent=1))
{'generar':generar,'revisar':revisar}[sys.argv[1]]()
