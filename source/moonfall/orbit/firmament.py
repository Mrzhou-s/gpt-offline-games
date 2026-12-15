"""Build the flight-deck sky plate. All light and dust are synthetic; no sky survey."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
dest=Path(__file__).parent
rng=np.random.default_rng(54423)
W,H=3072,1792
F=np.float32
y,x=np.mgrid[:H,:W].astype(F)/H
def noise(x,y,f):
    a=rng.standard_normal((int(f*1.2)+9,int(f*2)+9),dtype=F)
    return map_coordinates(a,[y*f,x*f],order=3,mode='wrap')
def field(x,y,n,f,g):
    return sum(g**k*noise(x,y,f*2.035**k) for k in range(n))
def sat(a):return np.clip(a,0,1)
def add(gray,col):
    for i,k in enumerate(col):rgb[:,:,i]+=gray*k
rgb=np.zeros((H,W,3),F);rgb[:]=[2,5,12]
bend=field(x,y,5,3,.5)
t=y+x*.42-.85
swirl=t+bend*.026
wide=np.exp(-(t/.27)**2)
cloud=field(x,y,9,6,.75)
whisp=field(x+swirl*.15,y+bend*.011,8,10,.76)
smoke=field(x,y,8,13,.83)
fine=field(x,y,6,88,.76)
halo=sat((.8+.14*cloud+.1*whisp)*np.exp(-np.abs(swirl)*7))
gold=np.exp(-((x-1.12)/.33)**2-((t-.01)/.124)**2)
add(wide**.8,[4,9,15])
add(halo*(.7+.17*whisp+.09*smoke),[19,43,82])
add(halo*sat(.46+.23*smoke+.1*whisp)*sat(.66+.4*cloud),[52,65,88])
add(halo**1.8*sat(.5+.16*whisp+.09*smoke),[49,55,69])
add(gold*halo*(.86+.28*whisp),[150,79,38])
add(np.exp(-((x-.43)/.44)**2)*halo**1.6,[35,9,7])
lane=swirl+.02*whisp+.012*smoke+.004*fine
dust=(.17+.77*sat(.62-.21*cloud-.18*whisp+.1*fine))*np.exp(-np.abs(lane/.072)**1.4)
dust+=.28*np.exp(-np.abs((lane-.078)/.034)**1.5)*sat(.55+.31*cloud)
rgb*=1-.91*sat(dust)[:,:,None]
add(halo*sat(.84+.16*whisp)*(.26*fine+.28*rng.standard_normal(x.shape,dtype=F)),[23,28,32])
add(halo**2*sat(.38+.31*cloud)*sat(.45+.28*fine+.3*smoke),[28,38,42])
for batch in range(2):
    n=120000 if batch else 14500
    X=rng.integers(0,W,n);Y=rng.integers(0,H,n)
    b=rng.random(n)**5
    a=(16+128*b) if not batch else (12+105*b)*halo[Y,X]*(1.-dust[Y,X])
    star=np.zeros((H,W),F);np.add.at(star,(Y,X),a)
    add(gaussian_filter(star,.42),[.81,.9,1.])
    add(gaussian_filter(star,1.65),[.55,.66,.85])
for i in range(3600):
    cy=rng.integers(30,H-30);cx=rng.integers(30,W-30)
    b=rng.random()**4;hi=i<115;flare=i<22
    k=26 if hi else 5
    v,u=np.mgrid[-k:k+1,-k:k+1]+rng.random()-.5
    r=u*u+v*v;size=.38+.54*b+hi*.42
    a=(65+230*b+hi*154)*(np.exp(-r/size**2)+.128*np.exp(-r/(9*size**2))+.022*np.exp(-r/(60*size**2)))
    if flare:a+=165*(np.exp(-u*u/48-v*v*4.8)+np.exp(-u*u*5-v*v/69)) + 18*np.exp(-r/220)
    col=rng.choice([[.59,.81,1.],[1.,.74,.43],[.69,.81,1.],[.95,.98,1.]])
    rgb[cy-k:cy+k+1,cx-k:cx+k+1]+=a[:,:,None]*col
fade=sat(np.minimum.reduce([x,W/H-x,y,1-y])*9)
image=Image.fromarray(np.clip([2,4,9]+(rgb-[2,4,9])*fade[:,:,None],0,255).astype('uint8'))
image.save(dest/'galaxy.webp',quality=92,method=5)
print('Sky plate:', (dest/'galaxy.webp').stat().st_size)
