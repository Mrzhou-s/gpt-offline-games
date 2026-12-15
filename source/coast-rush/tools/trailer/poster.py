"""Standalone 16:9 key art from a high-resolution game render of Prism."""
from finish import (Image, ImageDraw, ImageFilter, ImageChops, grade, out, dest,
                    field, over, ink, shadow, lockup, accent, label, white, np, ramp)
from math import cos, sin, pi
from pathlib import Path
def poster():
    im=Image.open(out/'proof/art-midnight-1.jpg').convert('RGB')
    w,h=im.size
    k=w/1024
    im=grade(im,'blue')
    # Motion of distant buildings is shallower than the near road markings.
    wide=im.resize((w//2,h//2),Image.Resampling.LANCZOS)
    trail=wide
    for i in range(1,16):
        u=(i if i%2 else -i)*.00098
        m=wide.transform(wide.size,Image.Transform.AFFINE,
                         (1-u,0,u*20,0,1-u,u*h*.241),Image.Resampling.BILINEAR)
        trail=Image.blend(trail,m,1/(i+1))
    trail=trail.resize(im.size,Image.Resampling.BICUBIC)
    # Rotoscope the car to retain every highlight, rim and reflection in the bodywork.
    subject=Image.new('L',im.size)
    d=ImageDraw.Draw(subject)
    pts=[(402,374),(409,288),(457,269),(496,277),(550,264),(608,263),(680,277),(724,296),
         (770,305),(839,309),(876,316),(912,332),(955,383),(982,411),(953,458),
         (806,455),(739,442),(677,440),(612,429),(445,388)]
    d.polygon([(round(x*k),round(y*k)) for x,y in pts],255)
    subject=subject.filter(ImageFilter.GaussianBlur(10*k))
    im=Image.composite(im,trail,subject)
    # Exposure shaping toward the top-left leaves room for the original wordmark.
    Y,X=np.mgrid[0:288,0:512].astype('f')
    X/=512;Y/=288
    v=.29*ramp((Y-.80)/.2)+.86*ramp((.635-X-.115*Y)/.53)+.48*ramp((.415-Y)/.42)
    m=Image.fromarray(np.uint8(np.clip(v,0,.92)*255)).resize(im.size,Image.Resampling.BICUBIC)
    im.paste((2,8,29),(0,0,w,h),m)
    rng=np.random.default_rng(511)
    lights=Image.new('RGB',im.size)
    d=ImageDraw.Draw(lights)
    for j in range(640):
        x,y=rng.uniform(0,w),rng.uniform(0,h)
        if subject.getpixel((int(x),int(y)))>60:continue
        length=rng.uniform(2,41)
        power=rng.uniform(.09,.46)
        d.line((x,y,x-length,y+length*.45),tuple(int(i*power) for i in (97,198,255)),1 if j%8 else 2)
    for cx,cy,spread in [(840,397,158),(957,404,96),(409,303,56)]:
        for j in range(64):
            a=rng.normal(0,spread)*k
            b=rng.uniform(.2,.9)*a
            jitter=rng.normal(0,2)*k
            y=cy*k+jitter
            color=(74,176,248) if cx>430 else (255,55,108)
            d.line((cx*k+a,y+a*.055,cx*k+b,y+b*.055),tuple(round(r*.24) for r in color),rng.integers(1,5).item())
    glow=lights.filter(ImageFilter.GaussianBlur(k*2))
    im=ImageChops.screen(im,ImageChops.add(glow,lights.filter(ImageFilter.GaussianBlur(.8))))
    logo=lockup(round(w*.435))
    xx=round(w*.038); yy=round(h*.104)
    shadow(im,logo,xx,yy,.8,27);over(im,logo,xx,yy)
    typ=ink('风从海上来',round(w*.0395),white,round(k*5),'cn',900,.16)
    xx=round(w*.073);yy=round(h*.647)
    shadow(im,typ,xx,yy,.96,15)
    over(im,typ,xx,yy)
    d=ImageDraw.Draw(im)
    label(im,'实机预告',xx+3,yy+typ.height+round(23*k),round(16*k),accent,round(3.4*k),'cn',750,.125)
    d.line((xx+99*k,yy+typ.height+31*k,xx+116*k,yy+typ.height+31*k),fill=accent,width=round(1.52*k))
    label(im,'GAMEPLAY  TRAILER',xx+129*k,yy+typ.height+24*k,round(17*k),white,round(1.86*k),'latin',650,.13)
    im=im.resize((2560,1440),Image.Resampling.LANCZOS)
    im.save(str(dest)+'.jpg',quality=96,subsampling=0,optimize=True)
    im.resize((1120,630),Image.Resampling.LANCZOS).save(out/'cover-preview.jpg',quality=96)
if __name__=='__main__':poster()

