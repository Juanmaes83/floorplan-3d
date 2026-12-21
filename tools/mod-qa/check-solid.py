from pathlib import Path
from collections import Counter
for width in (1440,390,844,768,960):
    path=Path('output/roundtrip')/str(width)/'walls.obj'
    verts=[None]
    edges=Counter()
    volume=0
    for line in path.read_text().splitlines():
        if line.startswith('v '):
            verts.append(tuple(map(float,line.split()[1:])))
        elif line.startswith('f '):
            i,j,k=map(int,line.split()[1:])
            assert len({i,j,k})==3
            edges.update([(i,j),(j,k),(k,i)])
            (x,y,z),(a,b,c),(d,e,f)=verts[i],verts[j],verts[k]
            volume+=x*(b*f-c*e)-y*(a*f-c*d)+z*(a*e-b*d)
    assert edges and all(n==1 and edges[j,i]==1 for (i,j),n in edges.items())
    assert volume>0
    assert abs(float(path.with_name('volume.txt').read_text())-volume/6e9)<1e-5
    print(width,len(edges)//3,volume/6e9,'m3')
