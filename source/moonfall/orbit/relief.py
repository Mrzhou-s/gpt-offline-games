"""Tileable multi-scale relief for the renderer. Output is a material, not a terrain map."""
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from PIL import Image
N=1024
r=np.random.default_rng(91537)
y,x=np.mgrid[0:N,0:N].astype('f')
def noise(scale):
    count=round(N/scale)
    return map_coordinates(r.standard_normal((count,count)),(y/N*count,x/N*count),mode='grid-wrap',order=3)
f=sum(noise(k)*(.54**i) for i,k in enumerate([128,64,32,16,8,4,2]))
a=sum(noise(k)*(.83**i) for i,k in enumerate([128,64,32,16,8,4,2]))
z=5.1*f+.30*noise(11)+.15*noise(5)+.106*noise(2)+r.standard_normal(x.shape)*.061
for j in range(11500):
    cx,cy=r.integers(0,N,2);rad=1.3+r.random()**10*(72 if j<230 else 18);l=int(1.6*rad+1)
    b,q=np.mgrid[-l:l+1,-l:l+1];v=(cy+b)%N;u=(cx+q)%N
    k=np.hypot(q,b*r.uniform(.83,1.1))/rad+.04*a[v,u]
    if j<3900:
        z[v,u]+=rad*r.uniform(.31,.92)*(.115*np.exp(-((k-1)/.23)**2)-.31*np.maximum(1-(k/.92)**2,0))
    else:z[v,u]+=.23*rad*np.maximum(1-k*1.95,0)**.68
lap=gaussian_filter(z,3,mode='wrap')-z
val=133+a*9-38*lap+r.standard_normal(x.shape)*8
hx=(np.roll(z,-1,1)-np.roll(z,1,1))*.5;hy=(np.roll(z,-1,0)-np.roll(z,1,0))*.5
out=np.clip(np.stack([127+hx*166,127+hy*166,val],2),0,255).astype('uint8')
Image.fromarray(out).save(Path(__file__).with_name('regolith.webp'),quality=94,method=6)
