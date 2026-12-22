# CIERRE-15 · Contraste de las puntas sin integrar con la candidata, por lineas anadidas (insensible a renombrados).
import csv,subprocess,sys,re,collections
from concurrent.futures import ThreadPoolExecutor
CAND,INV,OUT=sys.argv[1:4]
def g(*a,**k): return subprocess.run(['git',*a],capture_output=True,**k).stdout
CODE=re.compile(r'\.(js|mjs|cjs|ts|css|html|py|json|ya?ml|glsl|wasm)$'); SKIP=re.compile(r'(^|/)(vendor|node_modules|output)/|\.min\.|artifacts/|package-lock')
norm=lambda l:re.sub(r'\s+','',l)
have=set();blobs=set();names=set()
for r in g('ls-tree','-r','-z',CAND).decode('utf8','replace').split('\0'):
    if not r: continue
    m,p=r.split('\t',1);blobs.add(m.split()[2]);names.add(p)
    if CODE.search(p) and not SKIP.search(p): have.update(norm(l) for l in g('show',f'{CAND}:{p}').decode('utf8','replace').splitlines())
rows=[r for r in csv.DictReader(open(INV,encoding='utf-8-sig')) if r['estado'].startswith('revisar')]
heads=collections.OrderedDict()
for r in rows: heads.setdefault(r['sha'],[]).append(r)
def one(sha):
    mb=g('merge-base',CAND,sha).decode().strip()
    if not mb: return sha,None
    date=g('log','-1','--format=%cs',sha).decode().strip()
    ch=[x.split('\t') for x in g('diff','--raw','--abbrev=40','--no-renames','-r',mb,sha).decode('utf8','replace').splitlines()]
    files=[(c[0].split()[3],c[0].split()[4],c[1]) for c in ch]
    pend=[p for b,s,p in files if s!='D' and b not in blobs]
    code=[p for p in pend if CODE.search(p) and not SKIP.search(p)]
    add=miss=0;by=[]
    for p in code:
        L=[norm(l[1:]) for l in g('diff','-U0',mb,sha,'--',p).decode('utf8','replace').splitlines() if l.startswith('+') and not l.startswith('+++')]
        L=[l for l in L if len(l)>=16];n=sum(l not in have for l in L);add+=len(L);miss+=n
        if n: by.append((n,p,p in names))
    by.sort(reverse=True)
    return sha,dict(date=date,mb=mb[:8],files=len(files),pend=len(pend),nocode=len(pend)-len(code),add=add,miss=miss,by=by)
with ThreadPoolExecutor(4) as ex: res=dict(ex.map(one,heads))
w=csv.writer(open(OUT,'w',newline=''));w.writerow('ramas,PR,sha,fecha,base_comun,ficheros,ficheros_distintos,no_codigo_distintos,lineas_codigo,lineas_no_halladas,prod_no_halladas,test_no_halladas,lab_no_halladas,principales'.split(','))
def cls(p): return 'lab' if p.startswith(('labs/','spikes/')) or 'spike' in p else 'test' if re.match(r'(tests|tools|scripts|\.github|docs|e2e)/',p) else 'prod'
for sha,rs in heads.items():
    d=res[sha]
    if d is None: w.writerow([' '.join(r['rama'] for r in rs),'',sha,'','sin base comun']+['']*9);continue
    c=collections.Counter()
    for n,p,_ in d['by']: c[cls(p)]+=n
    w.writerow([' '.join(r['rama'] for r in rs),rs[0]['PR_SHA'],sha,d['date'],d['mb'],d['files'],d['pend'],d['nocode'],d['add'],d['miss'],c['prod'],c['test'],c['lab'],' '.join(f'{p}:{n}' for n,p,_ in d['by'][:6])])
print(len(heads),'puntas')
