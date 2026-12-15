"""Original procedural scenery for Moonfall. Run offline with Python, Pillow, scipy, numpy, numba."""
from pathlib import Path
import sys
import numpy as np
from scipy.ndimage import map_coordinates as sample, gaussian_filter as soften, zoom
from PIL import Image, ImageDraw, ImageFilter
from numba import njit
ROOT=Path(__file__).resolve().parent
F=np.float32
rng=np.random.default_rng(4217)
def normal(shape): return rng.standard_normal(shape,dtype=F)
def sat(v): return np.clip(v,0,1)
def noise(shape,scale,sy=None):
    h,w=shape; sy=sy or scale
    arr=normal((max(3,int(h/sy)+3),max(3,int(w/scale)+3)))
    return zoom(arr,(h/arr.shape[0],w/arr.shape[1]),order=3,mode='reflect')
def fb(shape,scale,gain=.53,n=6,yr=1.):
    return sum(noise(shape,scale/2**i,scale*yr/2**i)*gain**i for i in range(n))
def save(a,name,q=93):
    im=Image.fromarray(np.clip(a,0,255).astype('uint8'))
    im.save(ROOT/(name+'.webp'),quality=q,method=6)
def sky():
    global rng
    rng=np.random.default_rng(87)
    w,h=2400,1400
    yy,xx=np.mgrid[0:h,0:w].astype(F); x=xx/w; y=yy/h
    cloud=fb(x.shape,310,.70,8)
    t=(x+y*.72-.97+cloud*.018)*2.4
    haze=sat((.57+.17*cloud+.09*fb(x.shape,95,.69,7))*np.exp(-t*t*4))
    a=np.zeros((h,w,3),F)
    a[:]=[2,4,8]
    a+=(y**1.5*(.6+.5*np.sin(x*np.pi)))[:,:,None]*[7,12,20]
    a+=haze[:,:,None]*[6,10,15]
    a+=normal((h,w))[:,:,None]*.83
    # Stars: density follows a dust lane. Only a few stars are bright enough for diffraction rays.
    for i in range(8400):
        x0,y0=rng.integers(12,w-12),rng.integers(12,h-12)
        if i>3050 and rng.random()>.88*haze[y0,x0]:continue
        br=rng.random()**4; sz=rng.uniform(.32,.65)+.32*br
        b=24+br*192 if i<3050 else 15+br*56
        if i<80: sz=rng.uniform(1.,1.45); b=270
        k=11; region=np.s_[y0-k:y0+k+1,x0-k:x0+k+1]
        u=xx[region]-x0+rng.random()-.5; v=yy[region]-y0+rng.random()-.5
        r=(u*u+v*v)/sz**2
        p=np.exp(-r*1.2)+.073*np.exp(-r*.069)
        if i<30:p+=.26*np.exp(-(u*u*.022+v*v*3))+.26*np.exp(-(v*v*.025+u*u*3))
        tint=rng.choice([[.78,.86,1],[1,.92,.83],[.95,.98,1],[.75,.84,1]])
        a[region]+=p[:,:,None]*b*tint
    save(a,'stars',93)

def earth(unlit=False):
    global rng
    rng=np.random.default_rng(97442)
    n=720
    y,x=np.mgrid[-1.2:1.2:complex(0,n),-1.2:1.2:complex(0,n)].astype(F)
    rad=np.hypot(x,y); z=np.sqrt(sat(1.-rad**2)); edge=1-z
    lat=np.arcsin(np.clip(-.39*x+.911*y+.13*z,-1,1)); lng=np.arctan2(.91*x+.39*y,z*.992-.13*y)
    u=lng*200; v=lat*205
    def field(u,v,f):return sample(normal((int(1700/f)+8,)*2),((v+800)/f,(u+800)/f), order=3,mode='reflect')
    continents=sum(field(u,v,t)*.56**j for j,t in enumerate([95,48,25,13,6,3,2]))
    islands=sat((continents-.75)*16)
    dry=sat(.4+.35*field(u,v,37)+.12*continents)
    land=([40,56,53]+dry[:,:,None]*[98,72,43])*(1+.12*field(u,v,4))[:,:,None]
    water=([10,50,107]+field(u,v,56)[:,:,None]*[1,6,12]+sat(1-np.abs(continents-.78)*8)[:,:,None]*[4,23,27])
    base=water*(1-islands[:,:,None])+land*islands[:,:,None]
    # Give each cloud band independent shear and eddies in latitude-longitude coordinates.
    for cx,cy,rr,power in [(-83,36,65,4),(-36,-120,60,4.8),(-170,-45,38,-5),(90,-44,88,3.7),(-14,155,62,-3.9),(140,-181,71,4)]:
        dx=u-cx;dy=v-cy; r=np.hypot(dx,dy); a=.44*power*np.exp(-r*r/(rr*rr))
        u=dx*np.cos(a)-dy*np.sin(a)+cx; v=dx*np.sin(a)+dy*np.cos(a)+cy
    v+=np.sin(u/65+v/34)*12+field(u,v,24)*5+field(u,v,10)*2
    u+=np.sin(v/33)*17
    clouds=sum(field(u*.83,v*1.1,t)*.88**j for j,t in enumerate([40,21,11,5.5,2.7,1.35,.72]))
    clouds+=.44*field(u,v,58)+.6*np.abs(lat)+.28*normal(x.shape)
    white=sat(.135+clouds*.32)**1.2
    white=np.maximum(white,sat((np.abs(lat)-1.23)*7+field(u,v,19)*.3))
    cloudlit=(.88+.12*white+.045*field(u,v,3))[:,:,None]
    base=base*(1-white[:,:,None]) + white[:,:,None]*[232,242,252]*cloudlit
    if unlit:
        save(base,'../orbit/earth-albedo',95)
        return
    light=-.825*x-.505*y-.195*z
    sun=sat(light*1.18)**.68
    spec=sat(-.77*x-.47*y+.46*z)**33
    atm=sat(1-z)**2.3
    base=base*sun[:,:,None]*1.12 + (spec*sun*.58)[:,:,None]*[150,184,216]
    base+= (sat(light*2.5+.1)*(.14+.86*atm))[:,:,None]*[42,116,204]
    base+= (sat(light*4)*sat(edge)**11)[:,:,None]*[104,104,133]
    base+= [1.6,3.1,6.2]
    glow=np.exp(-np.maximum(rad-1,0)*37)*(.03+.95*sat(light+.15))
    out=np.zeros((*x.shape,4),F)
    out[:,:,:3]=np.where((rad<=1)[:,:,None],base,[59,137,240]*np.ones_like(base))
    out[:,:,3]=np.where(rad<=1,255,glow*192)
    save(out,'earth',95)

@njit
def paint(buf,y,grey,tint,air):
    h,w=buf.shape[0:2]; nr=y.shape[0]
    for x in range(w):
        btm=h-1
        for j in range(nr-1,0,-1):
            top=max(0,int(y[j,x]+.5))
            if top<=btm:
                for p in range(top,btm+1):
                    t=min(1.,max(0.,(p-y[j,x])/max(.01,y[min(nr-1,j+1),x]-y[j,x])))
                    c=grey[j,x]*(1.-t)+grey[min(nr-1,j+1),x]*t
                    buf[p,x,0]=max(0.,c*tint[0]+air[0]);buf[p,x,1]=max(0.,c*tint[1]+air[1]);buf[p,x,2]=max(0.,c*tint[2]+air[2]);buf[p,x,3]=255
                btm=top-1
                if btm<0:break

def pits(a,count,rmin,rmax,deep=1):
    h,w=a.shape
    for i in range(count):
        x0,y0=rng.integers(0,w),rng.integers(0,h)
        r=rmin+(rmax-rmin)*rng.random()**4.5; rad=int(1.7*r+1)
        box=np.s_[max(0,y0-rad):min(h,y0+rad+1),max(0,x0-rad):min(w,x0+rad+1)]
        v,u=np.mgrid[box].astype(F)
        d=np.hypot((u-x0)*rng.uniform(.87,1.1),v-y0)/r
        a[box]+=deep*r*(.11*np.exp(-((d-1.)/.237)**2)-.29*sat(1.-(d*1.13)**2))

def light(a,h,shadow=.185):
    dy,dx=np.gradient(a)
    # Sun just above the left horizon. Accumulate self-shadow on each scanline.
    rise=np.arange(a.shape[1],dtype=F)*shadow
    blocker=np.maximum.accumulate(a+rise,axis=1)-rise-a
    direct=sat((dx+.13*dy+shadow)/np.sqrt(1+dx*dx+dy*dy))
    occ=sat(1.-blocker/1.55)
    return (direct**.77)*occ

def rocks(buf):
    # Irregular angular stones, faceted by a small height field; shadow points away from sunlight.
    h,w=buf.shape[:2]
    for i in range(5200):
        x0=int(rng.random()*w); y0=int(385+rng.random()*(h-385))
        if .46<x0/w<.72 and 420<y0<486: continue
        scale=(y0-333)/390
        r=.8+scale*(1.65+rng.pareto(1.7)*2)
        if rng.random()<.009:r+=15*scale
        r=min(44,r); sy=r*rng.uniform(.36,.95); width=int(r+1); depth=int(sy+1)
        b=np.s_[max(0,y0-depth):min(h,y0+depth+1),max(0,x0-width):min(w,x0+width*6+1)]
        v,u=np.mgrid[b].astype(F);u=(u-x0)/r;v=(v-y0)/sy
        dot=sat((1.-v*v*6.5-((u-1.5)/2.65)**2)*3)
        patch=buf[b][:,:,:3]; patch*=1-.91*dot[:,:,None]
        shape=sat(np.minimum(1-np.abs(u*.77+v*.35),1-np.abs(v+.23-u*.18))*3)
        mask=(u*u+v*v*1.4+v*.5+.13*normal(u.shape)<1)&(v<.22)&(shape>.03)
        value=(sat((-u*.87-v*.54-.03+.19*normal(u.shape))*1.33)*rng.uniform(112,218)+6)[:,:,None]*[.93,.96,1.02]
        patch[mask]=value[mask]

def ground():
    global rng
    rng=np.random.default_rng(8048)
    w,h=3000,880
    buf=np.zeros((h,w,4),F)
    # Successive real relief maps, each projected from a shallow grazing angle.
    for j,(floor,ht,peaks) in enumerate([
        (362,158,[.46,.8,.58,.67,.40,.49,.32,.41,.17,.36,.42,.63,.6,1,.68,.77]),
        (423,143,[.75,.76,1.13,.72,.53,.29,.56,.37,.24,.25,.31,.47,.71,.66,.44,.55]),
        (462,123,[1.12,1.08,.72,.63,.32,.29,.08,.26,.14,.085,.18,.55,.67,1.02,1.22,1.23])]):
        d=660;sh=(d,w); x=np.arange(w,dtype=F)[None,:]; depth=np.arange(d,dtype=F)[:,None]
        prof=np.interp(x,np.linspace(0,w,len(peaks)),peaks).astype(F)
        center=268+42*np.sin(x/164+2*j)+23*np.sin(x/80)
        broad=np.exp(-((depth-center)/218)**2)
        alt=ht*prof*broad
        base=fb(sh,169,.51,8,1.6)
        detail=fb(sh,45,.53,6,1.56)
        z=alt+(base*15+6*detail+.8*noise(sh,7))*np.minimum(1,alt/90)
        z+= (14-np.abs(fb(sh,88,.53,7,1.86))*10)*np.minimum(1,alt/73)
        z+= fb(sh,21,.48,5)*1.35
        pits(z,460,2,33,.6)
        # Denoise some slopes so broad sunlit patches break up the rock detail.
        z=soften(z,2.45)*.88+z*.12
        y=floor+(depth-380)*.117-z
        lum=light(z,ht,.34)
        alb=1+.085*fb(sh,97,.65,6)+.08*normal(sh)
        grey=4+9*sat((z+37)/125)+(154+14*j)*lum*alb
        grey*=1-(.16 if j==0 else .03)*sat((depth-310)/250)
        paint(buf,y,grey,[(.67,.76,.9),(.81,.87,.97),(.86,.91,1.)][j],[(23,29,39),(11,15,24),(3,6,10)][j])
    d=1560; sh=(d,w); depth=np.arange(d,dtype=F)[:,None]; x=np.arange(w,dtype=F)[None,:]
    rr=depth/d; scale=.26+rr*.84
    z=fb(sh,196,.48,8)*4+fb(sh,47,.49,6)*.54
    pits(z,1100,2,26,.65);pits(z,89,14,91,.57);pits(z,13,55,156,.66)
    z=soften(z,1.45)*.88+.12*z
    z+=.062*normal(sh)
    z+=sat((np.abs(x/w-.56)-.28)*5)*np.exp(-((rr-.29)/.16)**2)*21
    y=406+530*rr**1.83-z*scale
    lum=light(z,0,.235)
    albedo=.88+.067*fb(sh,100,.69,7)+.098*normal(sh)
    grey=(7+215*lum)*albedo+5*(1-rr)
    paint(buf,y,grey,(.896,.933,1.),(1.7,3.1,6.3))
    rocks(buf)
    yy=np.arange(h)[:,None]; buf[:,:,:3]*=(1-.24*sat((yy-590)/300))[:,:,None]
    save(buf,'terrain',94)
    bg=Image.new('RGB',(w,h),'#05080f'); fg=Image.open(ROOT/'terrain.webp'); bg.paste(fg,mask=fg.getchannel('A'));bg.resize((1500,440),Image.Resampling.LANCZOS).save(ROOT.parent/'checks'/'surface.png')

if __name__=='__main__':
    if 'albedo' in sys.argv:earth(True)
    for name,fn in [('earth',earth),('sky',sky),('ground',ground)]:
        if len(sys.argv)==1 or name in sys.argv:fn();print('Rendered',name,flush=True)
