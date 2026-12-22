from PIL import Image,ImageDraw,ImageFont
import numpy as np
D='output/rooms17/';f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20);W=600
for k,n in (('slate','Pizarra'),('granite','Granito'),('terrazzo','Terrazo'),('marble','Mármol')):
    ims=[[Image.open(f'{D}{k}-{v}-{m}.png').convert('RGB') for m in('actual','propuesta')] for v in('estancia','detalle')]
    h=int(ims[0][0].height*W/ims[0][0].width);s=Image.new('RGB',(2*W+8,2*(h+34)),'white');d=ImageDraw.Draw(s)
    for r,row in enumerate(ims):
        for c,i in enumerate(row):
            s.paste(i.resize((W,h)),(c*(W+8),r*(h+34)+30));d.text((c*(W+8)+6,r*(h+34)+4),f"{n} · {['actual','propuesta'][c]} · {['estancia','detalle'][r]}",font=f,fill='black')
        a,b=[np.asarray(i,float) for i in row];M=np.abs(a-b).max(2)>3
        print(k,['estancia','detalle'][r],'cambia %.0f%%'%(100*M.mean()),'color',a[M].mean(0).round(),b[M].mean(0).round(),'contraste',a[M].mean(1).std().round(1),b[M].mean(1).std().round(1))
    s.save(f'{D}comparacion-{k}.png')
