"""Create key art from an unaltered frame of the hero pass."""
from finish import *
def poster(index=1544):
    with I.open(base/f'{index:04d}.jpg') as src:
        orig=src.resize((2160,1080),I.Resampling.LANCZOS).point(grade)
    im=I.new('RGB',(1920,1080),(2,5,13))
    im.paste(orig,(347,0))
    alpha=I.fromarray(np.uint8(255*ramp(np.arange(1920)[None,:],350,850))).resize(im.size)
    im=I.composite(im,I.new('RGB',im.size,(2,5,13)),alpha)
    W,H=im.size
    im=im.resize((W,960))
    shadow(im,'left',.26)
    image=im.resize((W,H),I.Resampling.LANCZOS)
    motes(image,.36,1,1090)
    cx=503
    txt(image,'泊',cx-137,399,243,1,white,'serif',0,.5,520)
    txt(image,'月',cx+137,399,243,1,white,'serif',0,.5,520)
    path=lambda a:orbit(cx,413,412,88,-.269,a)
    superline(image,[path(a) for a in np.linspace(-.56,3.48,280)],.86,warm,1.5)
    x,y=path(3.48);glow(image,x,y,.89,149,(255,162,91));dot(image,x,y,4,white)
    txt(image,'MOONFALL',cx,627,41,1,white,'caps',23,.5)
    line(image,[(cx-188,718),(cx+188,718)],warm,.58)
    dot(image,cx,718,3,warm)
    txt(image,'此行有迹',cx,810,50,1,white,'serif',17,.5,470)
    txt(image,'GAMEPLAY TRAILER',cx,894,19,.89,warm,'caps',6,.5)
    return image
if __name__=='__main__':
    for n in [1522,1536,1544,1565]:
        poster(n).save(folder/f'cover{n}.jpg',quality=97,subsampling=0)
