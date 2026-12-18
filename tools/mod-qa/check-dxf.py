"""Audit exports from inspect.cjs --real-ifc with ezdxf."""
from pathlib import Path
import ezdxf
for width in (1440,390,844,768,960):
    for source in ('vivienda-mm.dxf','vivienda.ifc'):
        path=Path('output/bim')/f'{width}-{source}.dxf'
        doc=ezdxf.readfile(path)
        assert doc.units==4 and not doc.audit().errors,path
        polys=doc.modelspace().query('LWPOLYLINE')
        walls=[e for e in polys if e.dxf.layer=='RUBIK_WALL_FOOTPRINT']
        rooms=[e for e in polys if e.dxf.layer=='ROOMS']
        assert len(walls)==5 and len(rooms)==2 and all(e.closed for e in walls+rooms)
        if source.endswith('.ifc'):
            assert len(doc.modelspace().query('ARC[layer=="DOORS"]'))==2
            assert len(doc.modelspace().query('LINE[layer=="WINDOWS"]'))==2
        print(path,'PASS')
