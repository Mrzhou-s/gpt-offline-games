"""Build equirectangular sky strips, stitched on the zero meridian."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
from math import cos, sin, pi
root=Path(__file__).resolve().parents[1]
W=6144
H=W//4
D=W/360
Y=round(H*(1-.14444))
def noise(step,sy=None,h=H):
    rows=max(2,round(h/(sy or step)))
    cols=max(4,round(W/step))
    a=np.random.standard_normal((rows,cols)).astype('f')
    a=np.pad(a,((0,0),(2,2)),mode='wrap')
    return np.array(Image.fromarray(a).resize((W,h),Image.Resampling.BICUBIC,box=(2,0,cols+2,rows)))
def hue(c):
    return np.float32([c>>16,(c>>8)&255,c&255])
def grad(x,steps):
    return np.stack([np.interp(x,[t for t,c in steps],[hue(c)[i] for t,c in steps]) for i in range(3)],-1).astype('f')
def byte(x):return np.uint8(np.clip(x,0,255))
def blend(base,c,v):
    base+=np.clip(v,0,1)[:,:,None]*(c-base)
def skies(n):
    np.random.seed(1323+n)
    x=np.arange(W,dtype='f')/D
    y=(Y-np.arange(H,dtype='f')[:,None])/D
    a=x*pi/180
    palettes=[[(0,0xffecd4),(5,0xc3e4ed),(13,0x7bc4df),(25,0x2c89bd),(54,0x143878),(77,0x152349)],
     [(0,0xffce80),(6,0xff9f57),(13,0xef8867),(24,0x9a6784),(46,0x28345b),(77,0x172345)],
     [(0,0x636bad),(6,0x233c6e),(14,0x112849),(25,0x07142e),(77,0x050a17)]]
    img=np.tile(grad(y,palettes[n]),(1,W,1))
    sx,sy=[(52,19),(-13,10),(32,17)][n]
    dist=np.hypot((x-sx+180)%360-180,y-sy)
    img+=np.exp(-dist[:,:,None]/16)*hue([0x8b6533,0x97602e,0x2c476e][n])
    if n<2:
        # Sheared cloud shelves with bright silver linings.
        for h,step,stretch in [(20,94,22),(10,63,34),(6,24,14)]:
            band=noise(step*2,stretch*2)*.65+noise(step,stretch)*.34+noise(29,14)*.23+noise(11,8)*.15+noise(4)*.066
            band-=.45+((y-h-1.9*np.cos(5*a))/(h*.64))**2
            intensity=np.clip(.56+band*.25-.13*np.roll(band,8,axis=0)+noise(71,38)*.15,.1,1)
            base=hue(0xbacde7 if n==0 else 0x9c4c4d)
            high=hue(0xfffdf1 if n==0 else 0xffce81)
            blend(img,base+(high-base)*intensity[:,:,None],np.clip(band*4,0,1)*.83)
        img+=np.exp(-dist[:,:,None]**2/37)*hue(0x442f13)
        blend(img,hue(0xfff6cf),np.clip((2.23-dist)*8,0,1))
    else:
        # Nebula, dark dust lanes, a field of coloured pinpoints and a luminous curtain.
        f=noise(107)*.62+noise(47)*.41+noise(18)*.31+noise(7)*.21+noise(2)*.13
        mid=y-(17+17*np.sin(a*3-.6)+5*np.cos(a*2))
        band=np.exp(-((mid+f*1.9)/7.8)**2)*np.clip(.62+.44*f,0,1.75)
        band*=1-.7*np.exp(-((mid-1.34*f)/1.48)**2)
        img+=band[:,:,None]*hue(0x483f60)
        img+=np.exp(-((mid+f*4)/17.5)**2)[:,:,None]*hue(0x120e21)
        for i in range(2):
            # Vary optical depth along each field line. Both edges wrap.
            crest=7+5*i+3*np.sin(a*5+i)+2.2*np.sin(a*11-2*i)+.82*np.sin(17*a)
            k=y-crest
            col=np.clip(noise(45,H)[0]*.27+noise(10,H)[0]*.14+noise(3,H)[0]*.057+.82,0,1.4)
            idx=((x*D+1.8*y+.022*y*y).astype(int))%W
            base=np.exp(-np.maximum(0,k)/(6+3*np.cos(a*4))) * np.clip((k+.6)*.59,0,1)
            base*=.6+.38*np.cos(a*3-i)
            img+=hue([0x18ba8a,0x156f92][i])*(base*col[idx])[:,:,None]
            img+=hue(0x482377)*(base*col[idx]*np.clip(k/8,0,1))[:,:,None]
        for size,count in [(0,49500),(1,3700),(2,462)]:
            xx=np.random.randint(0,W,count)
            yy=np.random.randint(0,Y,count)
            lum=np.random.uniform(.16,.91,count)*(1+.75*band[yy,xx])
            color=np.array([[151,208,254],[255,228,210],[248,251,252]],dtype='f')[np.random.randint(0,3,count)]
            for dx in range(-size,size+1):
                for dy in range(-size,size+1):
                    light=lum*np.exp(-(dx*dx+dy*dy)/(size*.53+.1))
                    img[yy+dy,(xx+dx)%W]+=color*light[:,None]
        blend(img,hue(0xb3e4ff),np.clip((1.44-dist)*11,0,1))
    # Mountain ridgelines and the reflected strip for simpler car materials.
    dep=[.93,.72,.51,.29]
    for j,height in enumerate(dep):
        t=3.2+height*(9+4.7*np.sin(a*4+j)+1.8*np.cos(a*12-2*j))
        def ridge(step):return noise(step,h=2)[0]
        t+=1.26*ridge(128)+.66*ridge(49)+.26*ridge(14)+.105*ridge(3)
        if n==1:t=np.round(t*.51)*1.83+ridge(7)*.16
        if n==2:t*=.72
        if n==0:t*=.78
        if j==3:t*=.35
        depth=t-y
        base=[[0x9bb4c9,0x678f97,0x527a6c,0x3d6b56],[0xc87b6e,0xa95e55,0x763848,0x522d3d],[0x486495,0x283e6b,0x112b47,0x091832]][n][j]
        high=hue([0xd4e5ec,0xf5a469,0x739cce][n])
        g=noise(21,54)*.41+noise(6,14)*.2+noise(2)*.088
        u=(x*D+5*depth+g*5).astype(int)%W
        light=np.clip((t[(u+11)%W]-t[u])*.56+.38+g*.27,0,1)
        snow=np.clip((y-.67*t-2.46+g*1.23)*2.4,0,1)*(n!=1)
        face=hue(base)*(1+(.27*light-.11+.09*g)[:,:,None])
        face+=(high-face)*snow[:,:,None]*(.35+.63*light[:,:,None])
        if n==1:face+=hue(0x341304)*(light*(.68+.19*np.cos(y*3.8+g)))[:,:,None]
        blend(img,face,depth*10)
        blend(img,hue([0xc3d9de,0xffad75,0x444d87][n]),np.exp(-np.maximum(y,0)/3.)*.38)
    img[Y+1:]=img[Y:Y+1-(H-Y):-1]*.81
    sky=Image.fromarray(byte(img))
    sky.save(root/'art'/f'wild{n}.webp',quality=92,method=5)
    preview=Image.new('RGB',(1800,640))
    preview.paste(sky.crop((W-900,Y-540,W,Y+100)))
    preview.paste(sky.crop((0,Y-540,900,Y+100)),(900,0))
    preview.thumbnail((900,320))
    preview.save(root/'output'/f'wild{n}.jpg',quality=94)
if __name__=='__main__':
    (root/'output').mkdir(exist_ok=True)
    for n in [2,0,1]:skies(n)

