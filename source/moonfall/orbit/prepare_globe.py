"""Optional offline repack of the public LRO maps, NASA's Scientific Visualization Studio / Ernie Wright, CGI Moon Kit #4720.
Usage: python orbit/prepare_globe.py <dir containing original two TIFFs>. Not needed to play/rebuild.
"""
import hashlib,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageOps
from scipy.ndimage import gaussian_filter, gaussian_filter1d
inputs=Path(sys.argv[1]);dest=Path(__file__).resolve().parent
files={'ldem_16_uint.tif':'45a2b32d56e81ed30db07fead8abc842b249b6511219d9ca2c53f81bc2dc5d62','lroc_color_poles_4k.tif':'918649a7f8ed2f1329b2cd95bb0d25483befdcb60ae1a66db681a637cc21344f'}
for f,expected in files.items():assert hashlib.sha256((inputs/f).read_bytes()).hexdigest()==expected
W,H=4096,2048
scale=2*np.pi*1737.4/W
latitude=(np.arange(H,dtype='f')+.5)*np.pi/H
h=(np.asarray(Image.open(inputs/'ldem_16_uint.tif'),dtype='f')-20000)*.0005
assert h.shape==(2880,5760)
h=np.asarray(Image.fromarray(h).resize((W,H),Image.Resampling.LANCZOS)).copy()
for i in range(H):
 c=np.sin(latitude[i]);
 if c<.56:h[i]=gaussian_filter1d(h[i],min(52,.40/c),mode='wrap')
 if c<.012:h[i]=h[i].mean()+(h[i]-h[i].mean())*max(0,(c-.002)/.01)
h=gaussian_filter(h,.42,mode=['nearest','wrap'])
# R/G: eastward and southward surface derivatives, B: LRO brightness, A: height in km.
sx=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*scale*np.maximum(.04,np.sin(latitude))[:,None])
sy=np.gradient(h,axis=0)/scale
color=Image.open(inputs/'lroc_color_poles_4k.tif').convert('L');assert color.size==(W,H)
a=np.asarray(color,dtype='f')
# Encode slopes in chroma, preserve fine-scale reflected brightness in luminance.
r=sx*316;b=sy*316
packed=np.stack([128+r,a*.94-.299/.587*r-.114/.587*b,128+b,(h+11.)*255/23.],axis=2)
packed=np.clip(packed+.5,0,255).astype('uint8')
im=Image.fromarray(packed);im.save(dest/'moon.webp',method=5,quality=90,alpha_quality=100)
shade=np.clip(.93+.97*sx+.38*sy,.25,1.5)
canvas=np.clip((a*.86+11)*shade,0,255).astype('uint8');atlas=Image.fromarray(canvas).resize((1280,640),Image.Resampling.LANCZOS)
ImageOps.colorize(atlas,'#010711','#ecf1fd').save(dest/'atlas.webp',quality=91,method=6)
print('elevation km',float(h.min()),float(h.max()),'bytes',(dest/'moon.webp').stat().st_size,(dest/'atlas.webp').stat().st_size)
