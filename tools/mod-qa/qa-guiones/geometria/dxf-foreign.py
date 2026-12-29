# DXF ajeno mínimo (R12 ASCII, doble línea, bloque de puerta), girado y en m / cm
import math,sys
def dxf(units,k,ang,ox,oy,ins=True):
    r=math.radians(ang);T=lambda x,y:((x*math.cos(r)-y*math.sin(r))/k+ox/k,(x*math.sin(r)+y*math.cos(r))/k+oy/k)
    L=[]
    def ln(a,b,c,d,lay='MUROS'):
        p,q=T(a,b),T(c,d);L.append(f"0\nLINE\n8\n{lay}\n10\n{p[0]:.6f}\n20\n{p[1]:.6f}\n11\n{q[0]:.6f}\n21\n{q[1]:.6f}")
    # rect 6000x4000 a ejes, t=200, puerta 900 en sur entre 1050 y 1950, ventana 1200 en norte 2900-4100
    ln(-100,-100,1050,-100);ln(1950,-100,6100,-100);ln(100,100,1050,100);ln(1950,100,5900,100)
    ln(-100,4100,2900,4100);ln(4100,4100,6100,4100);ln(100,3900,2900,3900);ln(4100,3900,5900,3900)
    ln(-100,-100,-100,4100);ln(100,100,100,3900);ln(6100,-100,6100,4100);ln(5900,100,5900,3900)
    for x in(1050,1950):ln(x,-100,x,100)
    for x in(2900,4100):ln(x,3900,x,4100)
    ln(2900,4000,4100,4000,'VENTANAS')
    c=T(1050,100);L.append(f"0\nARC\n8\nPUERTAS\n10\n{c[0]:.6f}\n20\n{c[1]:.6f}\n40\n{900/k}\n50\n{ang}\n51\n{ang+90}")
    h=f"0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n{units}\n0\nENDSEC\n" if ins else ""
    return h+"0\nSECTION\n2\nENTITIES\n"+"\n".join(L)+"\n0\nENDSEC\n0\nEOF\n"
import os
for n,a in dict(mm0=(4,1,0,0,0),cm0=(5,10,0,0,0),m30=(6,1000,30,440000000,4474000000),m_sin=(0,1000,0,0,0,False)).items():open(f'output/qa/dxf-{n}.dxf','w').write(dxf(*a))
