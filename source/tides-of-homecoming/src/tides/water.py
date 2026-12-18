"""Bake the scattering, wind streaks and foam of each sea. The runtime
refracts narrow rows of this map with two independent travelling swells."""
from arttools import *
import sys
from scipy.ndimage import gaussian_filter

W,H=2560,690
y,x=np.indices((H,W), dtype=np.float32)
u,v=x/W,y/H
shape=(H,W)
seas=[
 ('ffa275 d77986 815c85 414d78 235278 156987 154562 0d1c3c',
  'ffeb8a ffa344 f6694d 298dad 46d6da','0b3766','fff59c'),
 ('8edfe6 55c7de 379fc2 1883ad 126591 0b6884 135774 0a2c53',
  'fefdcf feefd0 45dbef 44ecdc b2ffc0','132e68','ffffd4'),
 ('bda1d2 7080cd 53589a 393984 293775 20527b 123561 0c1242',
  'f4eeff 99cdff 577dec 3599c6 65ffec','17164a','e1fafb'),
 ('237689 134676 143269 0b1e44 053353 084657 0a364a 030b22',
  '9aceed 40c6d8 37bdde 50dacf 7dffe4','020f25','a1ffed')
]
def render(i):
    rng=np.random.default_rng(422+i)
    colors, highlights,deep,glint=seas[i]
    depths=[0,.037,.116,.235,.425,.63,.81,1.02]
    # Perspective projection: large waves near the camera break up into tiny
    # facets at the horizon. Diagonal directions prevent mechanical tiling.
    j=noise(rng,shape,125,3.6)
    sky=fbm(rng,shape,160,6,.65,10)
    wind=fbm(rng,shape,66,5,.655,5.8)
    tiny=fbm(rng,shape,22,4,.565,6.3)
    z=(v+.17)
    wx=(x+np.sin(22*v)*23+26*j)/z**.25
    wy=H*1.35*np.log(z)+np.sin(u*9+v*7)*26*v+21*v*j + 5*wind*(v+.14)
    def surf(field,addx=0,addy=0):
        return map_coordinates(field,[wy+addy,wx+addx],order=1,mode='grid-wrap')
    L=surf(sky)
    D=surf(wind)
    R=surf(tiny)
    ripples=L*.66+D*.33+R*.19
    folds=v+ripples*(.045+.16*v)
    base=palette(folds,list(zip(depths,colors.split())))
    base=mix(base,colour(deep),sat((.2-L-D*.45)*.33)*smooth(v,.02,.84))
    # Coupled Fresnel lobe and highlights along the forward scattering cone.
    near=1-np.exp(-v*3)
    sunbeam=(u-(.5 if i==3 else .557)) / (.049+v*.18)
    falloff=np.exp(-.81*sunbeam**2)
    reflect=palette(v,list(zip([0,.14,.38,.65,1],highlights.split())))
    shimmer=L*.26+D*.52+R*.4
    slopes=np.gradient(gaussian_filter(ripples, .64),axis=0)
    glitz=smooth(shimmer+slopes*.46,.11,1.05)
    shadow=sat((abs(u-.557)-.21)*3.9)
    base=mix(base,colour(deep),shadow*(.48-v*.34))
    base=mix(base,reflect,falloff*(.36+.5*glitz)*np.exp(-v*2.4))
    fresnel=(.02+falloff**.44*.83)*np.exp(-v*3.1)
    base+=reflect*(fresnel*(.22+glitz*.84))[...,None]
    skyglitter=glitz*smooth(shimmer+slopes*.9,.22,1.11)
    base+=colour(glint)*(skyglitter*falloff*(1.32-v*1.15))[...,None]
    foam=smooth(slopes+.31*shimmer,.18,.62)
    spray=smooth(-D*.4+abs(v-.38)*.7+L*.6+R*.12,.46,.89)
    base=mix(base,reflect,.53*foam*spray)
    foamcolour=colour(highlights.split()[-1])
    base+=foamcolour*(foam*(.15+spray*.26)*near)[...,None]
    # Underwater caustic streaks in the lower corners.
    caustic=np.exp(-np.abs(L+.31*D+.05*R)*8)*smooth(v,.38,.72)
    base+=foamcolour*((.055+.1*foam)*caustic)[...,None]
    base=mix(base,colour(deep)*.44,smooth(v,.57,1)*.73)
    base+=(noise(rng,shape,1.55)*2.9)[...,None]
    img=to_image(base)
    store(img,'sea'+str(i),91)
    img.resize((1280,345),Image.Resampling.LANCZOS).save(STUDIES/('sea'+str(i)+'.png'))

if __name__=='__main__':
    for idx in map(int,sys.argv[1:] or range(3)):
        render(idx)
