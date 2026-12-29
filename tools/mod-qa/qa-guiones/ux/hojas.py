import sys,glob,os
from PIL import Image,ImageDraw
b,o,w,cols,per=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
f=sorted(glob.glob(b+'/*.jpg'))
for k in range(0,len(f),per):
    ims=[]
    for p in f[k:k+per]:
        i=Image.open(p).convert('RGB');i=i.resize((w,int(i.height*w/i.width)),Image.LANCZOS);ims.append((os.path.basename(p)[:-4],i))
    h=max(i.height for _,i in ims)+16;rows=-(-len(ims)//cols)
    s=Image.new('RGB',(cols*(w+6),rows*h),'white');d=ImageDraw.Draw(s)
    for n,(t,i) in enumerate(ims):
        x,y=(n%cols)*(w+6),(n//cols)*h;d.text((x+2,y+2),t[:60],fill='red');s.paste(i,(x,y+14))
    s.save(f'{o}-{k//per:02}.jpg',quality=82)
print(len(f),Image.open(f[0]).size)
