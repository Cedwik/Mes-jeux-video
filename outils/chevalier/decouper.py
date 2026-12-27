from PIL import Image, ImageFilter
import numpy as np
from scipy import ndimage as nd
im=Image.open('/mnt/user-data/uploads/84661c74-1798397272187.jpg').convert('RGB');print(im.size)
K=im.width/1344
B=dict(idle=(48,88,252,356),run=(268,100,472,356),jump=(486,40,706,330),slash=(674,98,922,356),hurt=(912,104,1108,356),win=(1084,88,1298,356),
island=(298,444,424,556),bridge=(309,578,450,722),stone=(456,612,554,718),cube=(48,608,143,714),
crate=(606,438,694,528),crate2=(702,438,790,528),broken=(792,450,890,530),spring=(612,538,680,634),spring2=(698,564,764,634),spikeT=(776,560,850,630),spike1=(608,642,684,718),spikes=(698,650,830,718),barrel=(846,620,920,716),ladder=(920,570,990,720),flag=(898,438,994,564),
coin=(1044,454,1096,516),coin2=(1106,454,1144,516),coin3=(1153,454,1184,516),coin4=(1195,454,1230,516),coinS=(1240,454,1290,516),
heart=(1042,540,1118,610),heartH=(1129,540,1206,610),heart0=(1216,540,1294,610),gem=(1054,626,1104,710),key=(1118,632,1188,708),chest=(1200,628,1294,714))
for n,b in B.items():
    c=im.crop([int(v*K) for v in b]).resize((int((b[2]-b[0])*3),int((b[3]-b[1])*3)),Image.LANCZOS)
    a=np.asarray(c).astype(int);mx=a.max(2);mn=a.min(2);L=a.mean(2);sat=mx-mn
    bg=(L>135)&(sat<42)
    if n=='flag': bg|=(a[...,1]>150)&(a[...,1]-a[...,0]>12)&(a[...,1]-a[...,2]>5)
    if n=='gem': bg=(L>150)&(a[...,0]>95)|((a[...,0]>120)&(L>170))
    if n.startswith('coin'): bg=(L>190)&(sat<70)
    if n=='flag':
        from PIL import ImageDraw
        m=Image.new('L',c.size);ImageDraw.Draw(m).polygon([(x*.3,y*.3) for x,y in[(212,195),(290,165),(380,160),(470,185),(560,235),(660,268),(760,260),(855,215),(838,340),(840,480),(870,675),(790,722),(690,732),(590,705),(500,655),(420,638),(330,645),(245,680),(262,560),(260,420),(240,290)]],fill=1);bg&=np.asarray(m)==0
    if n=='island': bg[int(72*3):,int(107*3):]=True
    l,k=nd.label(bg);edge=set(np.r_[l[0],l[-1],l[:,0],l[:,-1]])-{0}
    out=np.isin(l,list(edge))
    # enclosed paper holes
    cream=(L>228)&(sat<16)&(a[...,0]>=a[...,2]-1)
    for i in range(1,k+1):
        if i in edge: continue
        m=l==i
        if m.sum()>250 and cream[m].mean()>.55 and n not in('hurt','gem','chest','flag') and not n.startswith('heart'): out|=m
    fg=nd.binary_opening(~out,iterations=2)
    l,k=nd.label(fg);sz=nd.sum(fg,l,range(1,k+1));fg=np.isin(l,[i+1 for i,s in enumerate(sz) if s>=sz.max()*(.004 if n in('broken','island') else .3)])
    fg=nd.binary_erosion(fg,iterations=2)
    al=Image.fromarray((fg*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.3))
    c=c.filter(ImageFilter.UnsharpMask(3,70,2));c.putalpha(al);c=c.crop(al.getbbox());c.save(f's/{n}.png');B[n]=c.size
W=Image.new('RGB',(2400,1900),(230,60,200));x=y=h=0
for n in B:
    s=Image.open(f's/{n}.png');s=s.resize((s.width//2+1,s.height//2+1))
    if x+s.width>2400:x=0;y+=h+8;h=0
    W.paste(s,(x,y),s);x+=s.width+10;h=max(h,s.height)
W.crop((0,0,2400,y+h)).save('sheet.png');print(B)
