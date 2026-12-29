import sys
from PIL import Image
out,cols,tw=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);ims=[Image.open(f).convert('RGB') for f in sys.argv[4:]]
ims=[i.resize((tw,int(i.height*tw/i.width))) for i in ims]
rows=[ims[i:i+cols] for i in range(0,len(ims),cols)]
W=Image.new('RGB',(cols*(tw+6),sum(max(i.height for i in r)+6 for r in rows)),'magenta');y=0
for r in rows:
  for k,i in enumerate(r):W.paste(i,(k*(tw+6),y))
  y+=max(i.height for i in r)+6
W.save(out)
