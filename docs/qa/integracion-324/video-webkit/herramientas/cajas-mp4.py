import struct,sys
CONT={b'moov',b'trak',b'mdia',b'minf',b'stbl',b'mvex',b'moof',b'traf',b'edts',b'dinf',b'udta'}
def walk(d,o,e,depth,out):
    while o+8<=e:
        size,typ=struct.unpack('>I4s',d[o:o+8]);hdr=8
        if size==1: size=struct.unpack('>Q',d[o+8:o+16])[0];hdr=16
        elif size==0: size=e-o
        info=''
        b=d[o+hdr:o+size]
        if typ==b'mvhd' or typ==b'mdhd':
            v=b[0]
            if v==1: ts,dur=struct.unpack('>IQ',b[20:32])
            else: ts,dur=struct.unpack('>II',b[12:20])
            info=f'timescale={ts} duration={dur}'
        if typ==b'tkhd':
            v=b[0];dur=struct.unpack('>Q',b[28:36])[0] if v==1 else struct.unpack('>I',b[20:24])[0];info=f'duration={dur}'
        if typ==b'mehd': info=f'fragment_duration={struct.unpack(">I",b[4:8])[0] if b[0]==0 else struct.unpack(">Q",b[4:12])[0]}'
        if typ==b'stsd':
            n=struct.unpack('>I',b[4:8])[0];ent=b[8:];esz,etyp=struct.unpack('>I4s',ent[:8]);w,h=struct.unpack('>HH',ent[32:36])
            info=f'entries={n} sample_entry={etyp.decode()} {w}x{h}'
            # child boxes of sample entry start at 8+78
            p=86;sub=[]
            while p+8<=esz:
                s,t=struct.unpack('>I4s',ent[p:p+8]);
                if t==b'avcC':
                    c=ent[p+8:p+s];prof,compat,lvl=c[1],c[2],c[3];nsps=c[5]&31;q=6;sps=[]
                    for _ in range(nsps):
                        l=struct.unpack('>H',c[q:q+2])[0];sps.append(c[q+2:q+2+l].hex());q+=2+l
                    npps=c[q];sub.append(f'avcC profile={prof} compat={compat} level={lvl} nSPS={nsps} nPPS={npps} sps={",".join(x[:16] for x in sps)}')
                else: sub.append(t.decode())
                p+=s
            info+=' ['+'; '.join(sub)+']'
        if typ in (b'stts',b'stsz',b'stco',b'stss'): info=f'entries={struct.unpack(">I",b[4:8])[0] if typ!=b"stsz" else struct.unpack(">I",b[8:12])[0]}'
        out.append(('  '*depth)+typ.decode(errors='replace')+f' size={size} '+info)
        if typ in CONT: walk(d,o+hdr,o+size,depth+1,out)
        elif typ==b'stsd': pass
        o+=size
d=open(sys.argv[1],'rb').read();out=[];walk(d,0,len(d),0,out)
top=[l for l in out if not l.startswith(' ')]
from collections import Counter
c=Counter(l.split()[0] for l in top)
print('TOP:',dict(c))
seen=set()
for l in out:
    k=l.strip().split()[0]
    if l.strip().startswith(('moof','mdat','traf','tfhd','tfdt','trun')) and k in seen: continue
    seen.add(k);print(l)
