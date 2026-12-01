"""Single-pattern probe for an explicitly bounded vector sheet in the laboratory."""
from math import dist

from sheet_sources import SHEETS, display_box

PLANT = (65,115,480,382)


def inside(point, bounds=PLANT):
    return bounds[0]<=point[0]<=bounds[2] and bounds[1]<=point[1]<=bounds[3]


def strokes(page):
    _, height = display_box(page)
    matrix = (1,0,0,1,0,0)
    stack, path, lines, circles = [], [], [], []
    curves=0

    def convert(x,y):
        a,b,c,d,e,f=matrix
        return (a*x+c*y+e, height-(b*x+d*y+f))

    for args,op in page.get_contents().operations:
        if op==b"q":
            stack.append(matrix)
        if op==b"Q":
            matrix=stack.pop()
        if op==b"cm":
            a,b,c,d,e,f=matrix
            u,v,w,z,s,t=map(float,args)
            matrix=(a*u+c*v,b*u+d*v,a*w+c*z,b*w+d*z,a*s+c*t+e,b*s+d*t+f)
        if op==b"m":
            path,curves=[convert(*map(float,args))],0
        if op in (b"l",b"c") and path:
            path.append(convert(*map(float,args[-2:])))
            curves+=op==b"c"
        if op in (b"S",b"s"):
            if len(path)==2 and not curves:
                lines.append(path)
            if len(path)==5 and curves==4 and dist(path[0],path[-1])<.01:
                center=tuple(sum(p[i] for p in path[:4])/4 for i in (0,1))
                radii=[dist(center,p) for p in path[:4]]
                radius=sum(radii)/4
                if 2<radius<30 and max(radii)-min(radii)<.03*radius and all(
                        abs(dist(path[i],path[i+1])/radius-2**.5)<.05 for i in range(4)):
                    circles.append((center,radius))
        if op in (b"S",b"s",b"n",b"f",b"f*",b"B",b"b",b"B*",b"b*"):
            path,curves=[],0
    return lines,circles


def candidates(page):
    lines,circles=strokes(page)
    out=[]
    for center,radius in circles:
        axes=[]
        for a,b in lines:
            length=dist(a,b)
            midpoint=tuple((a[i]+b[i])/2 for i in (0,1))
            if .7*radius<=length<=1.65*radius and dist(midpoint,center)<.22*radius:
                axes.append(((b[0]-a[0])/length,(b[1]-a[1])/length))
        if any(abs(x*u+y*v)<.22 for i,(x,y) in enumerate(axes) for u,v in axes[i+1:]):
            out.append((center,radius))
    return out


def sweep(payload):
    sheet=SHEETS["symbols"]
    if payload.get("plan")!="symbols" or payload.get("sourceSha256")!=sheet.hash():
        raise ValueError("El recuento asistido requiere la hoja vectorial de ensayo y su revisión original.")
    sample=payload.get("sample")
    if not isinstance(sample,list) or len(sample)!=2 or not all(type(v) in (float,int) for v in sample) or not inside(sample):
        raise ValueError("Selecciona una muestra dentro del área de planta.")
    symbols=candidates(sheet.reader_page())
    near=[(dist(sample,c),c,r) for c,r in symbols if inside(c) and dist(sample,c)<=r]
    if not near:
        raise ValueError("La muestra no corresponde al símbolo de círculo con dos ejes cruzados.")
    _,_,reference_radius=min(near)
    result,excluded=[],0
    for center,radius in symbols:
        if abs(radius/reference_radius-1)>.15:
            continue
        if not inside(center):
            excluded+=1
            continue
        result.append({"point":[round(v,3) for v in center],"radius":round(radius,3)})
    result.sort(key=lambda hit:(hit["point"][1],hit["point"][0]))
    return {"sheet":sheet.sheet,"page":sheet.page,"revision":sheet.revision,"sourceSha256":sheet.hash(),
            "scope":PLANT,"candidates":result,"outsideScope":excluded}
