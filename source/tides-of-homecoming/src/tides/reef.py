"""Layered open-water scattering and modeled surface caustics."""
from arttools import *
from scipy.ndimage import gaussian_filter
W,H=2400,1280
Y,X=np.indices((H,W),dtype=np.float32)
u,v=X/W,Y/H
rng=np.random.default_rng(334291)
shape=X.shape
depth=fbm(rng,shape,230,5,.53)
base=palette(v+.036*depth,[(0,'084b7d'),(.054,'188db1'),(.231,'047a9f'),(.545,'0a4378'),(.81,'14275c'),(1,'140f3c')])
rays=fbm(rng,(48,3328),95,8,.68)
dx=(u-.55)/(.53+v*.56)
volume=sample(rays,dx*1434+1664,np.ones_like(dx)*16)
bloom=np.exp(-dx**2*1.8-v*3)
rgb=base+colour('39eaf5')*(bloom*(.65+volume*.43))[...,None]
layer=fbm(rng,shape,42,5,.55,1.3)
w=fbm(rng,shape,132,6,.64,1.68)
qy=-H*.16/(v+.16)
qx=(X-W*.63)/(v*.46+.56)+W*.47
q=map_coordinates(w,[qy,qx+74*depth],order=1,mode='grid-wrap')
g=map_coordinates(layer,[qy,qx],order=1,mode='grid-wrap')
reflected=np.exp(-v*19)*(.31+v*2)*sat(.43+.37*q+.14*g)
caustic=(.86*np.exp(-np.abs(q*.7+g*.27)*7.8)+.36*sat(g*.46))*smooth(v,.166,.03)
rgb+=colour('98fbef')*(reflected+caustic*.64)[...,None]
rgb+=colour('10708e')*(np.exp(-5*v)*sat(.41+depth*.46))[...,None]
# Submerged ridges, separated by blue mist.
for i in range(4):
    line=.52+.112*i-.145*np.cos(7*u+1.27*i)+.043*depth+.036*w
    rgb=mix(rgb,colour(['104375','103462','0a235a','0d1948'][i]),smooth(v-line,-.013,.002)*.68)
    rgb+=colour('168eb9')*(np.exp(-abs(line+.06-v)*6)*.31)[...,None]
# Fine suspended plankton catch shafts of light.
dust=rng.uniform(0,1,shape)
rgb+=colour('afffff')*sat((dust-.9983)*505)[...,None]*.49
rgb*=np.array([.82,.84,.96])
rgb+=colour('612ea1')*(np.exp(-abs(v-.73)*5)*(.24+.13*depth))[...,None]
rgb+=(noise(rng,shape,1.2)*3.7)[...,None]
img=to_image(rgb)
store(img,'abyss',92)
img.resize((1080,576),Image.Resampling.LANCZOS).save(STUDIES/'abyss.png')
