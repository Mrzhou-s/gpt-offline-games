"""泊月 | 此行有迹.  60 s, 1920 x 1080 / 30p. Original titles and telemetry.
Usage: python media-tools/moonfall/video/finish.py path/to/raw --proof
       python media-tools/moonfall/video/finish.py path/to/raw --ffmpeg path/to/ffmpeg.exe
"""
from pathlib import Path
from functools import lru_cache
import os,sys,math,json,subprocess,argparse,shutil
import numpy as np
from PIL import Image as I,ImageDraw as D,ImageFont as F,ImageChops as C,ImageFilter
from math import sin,cos,pi
opts=argparse.ArgumentParser()
opts.add_argument('dir',type=Path)
opts.add_argument('--proof',action='store_true')
opts.add_argument('--ffmpeg',default=shutil.which('ffmpeg'))
opts.add_argument('--title',default='Moonfall-A-Trace-of-Us')
opts.add_argument('--from-frame',type=int,default=0)
opts.add_argument('--to-frame',type=int,default=1800)
args=opts.parse_args()
base=args.dir;folder=base.parent/'post'
folder.mkdir(parents=True,exist_ok=True)
trace=json.loads((base/'trace.json').read_text())
assert len(trace)==1800 and all(row['frame']==i for i,row in enumerate(trace))
fontRoot=Path(os.environ.get('WINDIR',r'C:/Windows'))/'Fonts'
W,H=1920,960
warm=(255,191,121);white=(248,246,237);ice=(162,235,237)
def sat(x):return max(0,min(1,x))
def sm(a,b,t):
    x=sat((t-a)/(b-a));return x*x*(3-2*x)
def bell(t,a,b,r=.5,s=.45):return sm(a,a+r,t)*sm(b,b-s,t)
def poly(x):return 1-(1-sat(x))**3
def pos(x,y):return (round(x),round(y))
@lru_cache(128)
def font(kind,size,weight=430):
    name={'serif':'NotoSerifSC-VF.ttf','sans':'NotoSansSC-VF.ttf','mono':'consola.ttf','roman':'times.ttf',
          'caps':'arial.ttf','wide':'arialbd.ttf','display':'bahnschrift.ttf'}[kind]
    f=F.truetype(str(fontRoot/name),size)
    if kind in ['serif','sans']:f.set_variation_by_axes([weight])
    return f
@lru_cache(420)
def label(txt,sz,style='serif',space=0,weight=430):
    f=font(style,sz,weight);pad=int(sz*.8)
    mk=I.new('L',(round(sum(f.getlength(ch)+space for ch in txt))+pad*2,3*sz),0)
    d=D.Draw(mk);x=pad
    for ch in txt:
        d.text((round(x),round(1.6*sz)),ch,fill=255,font=f,anchor='ls')
        x+=f.getlength(ch)+space
    return mk.crop(mk.getbbox())
def fade(mask,alpha):return mask if alpha>.999 else mask.point([round(s*sat(alpha)) for s in range(256)])
def paint(img,mask,x,y,col,alpha=1,align=0):
    if alpha<=0:return
    x=round(x-mask.width*align);y=round(y-mask.height/2)
    img.paste(col,(x,y,x+mask.width,y+mask.height),fade(mask,alpha))
def txt(img,text,x,y,sz,alpha=1,col=white,style='serif',space=0,align=0,weight=430):
    if alpha>0:paint(img,label(text,sz,style,space,weight),x,y,col,alpha,align)
def line(img,pts,col=white,alpha=1,w=1):
    d=D.Draw(img,'RGBA')
    d.line([pos(x,y) for x,y in pts],tuple(col)+(int(255*sat(alpha)),),width=w,joint='curve')
def dot(img,x,y,r,col=white,alpha=1):
    D.Draw(img,'RGBA').ellipse((x-r,y-r,x+r,y+r),tuple(col)+(int(255*sat(alpha)),))
def color(rgb,f):return tuple(round(v*sat(f)) for v in rgb)
def ramp(x,a,b):
    u=np.clip((x-a)/(b-a),0,1)
    return u*u*(3-2*u)
@lru_cache(20)
def mask(kind):
    y,x=np.mgrid[0:H:4,0:W:4].astype('f')
    if kind=='vignette':val=.12*(np.maximum(0,((x-960)/1280)**2+((y-460)/690)**2))**1.5
    if kind=='left':val=1-ramp(x,370,1050)
    if kind=='lead':val=1-ramp(x,115,1360)
    if kind=='shade':val=(1-ramp(x,230,1110))*ramp(y,345,940)
    if kind=='right':val=ramp(x,1260,1990)*ramp(y,330,880)
    if kind=='sky':val=1-ramp(y,140,825)
    if kind=='floor':val=ramp(y,330,875)
    if kind=='black':val=1+0*x
    if kind=='letter':val=1-ramp(x,220,1750)
    return I.fromarray(np.uint8(255*val)).resize((W,H),I.Resampling.BILINEAR)
def shadow(im,key,k,c=(1,5,13)):
    if k<=.002:return
    im.paste(c,(0,0,W,H),fade(mask(key),k))
def glow(im,x,y,v,rad=110,tint=warm,streak=True):
    if v<.01:return
    box=rad*(3 if streak else 1);rx=int(round(x-box));ry=int(round(y-rad))
    size=(box*2,rad*2)
    glowpic=flare(rad,tint,streak)
    clip=(rx,ry,rx+size[0],ry+size[1])
    src=im.crop(clip)
    im.paste(C.add(src,glowpic.point([int(i*v) for i in range(256)]*3)),(rx,ry))
@lru_cache(16)
def flare(r,tint,horizontal):
    w=r*(3 if horizontal else 1)
    y,x=np.mgrid[-r:r,-w:w].astype('f')
    d=np.hypot(x,y)/r
    light=.32*np.exp(-4.8*d)+1.1*np.exp(-25*d)+1.9*np.exp(-92*d)
    if horizontal:light+=.54*np.exp(-abs(y)/(r*.009)-abs(x)/(r*.72))+.12*np.exp(-abs(y)/(r*.046)-abs(x)/r)
    return I.fromarray(np.uint8(np.clip(light[:,:,None]*np.array(tint),0,255)))
def superline(im,pts,alpha,tint=warm,thick=1):
    # Oversample hairline artwork in a tight bounding box.
    if len(pts)<2 or alpha<.01:return
    x0,y0=np.floor(np.min(pts,axis=0)-4).astype(int);x1,y1=np.ceil(np.max(pts,axis=0)+4).astype(int)
    w=x1-x0;h=y1-y0
    p=I.new('L',(w*2,h*2))
    D.Draw(p).line([pos(2*(x-x0),2*(y-y0)) for x,y in pts],int(255*sat(alpha)),max(1,round(thick*2)))
    im.paste(tint,(x0,y0,x1,y1),p.resize((w,h),I.Resampling.LANCZOS))
def orbit(x,y,r,ry,tilt,phase):
    u=r*cos(phase);v=ry*sin(phase)
    return x+u*cos(tilt)-v*sin(tilt),y+u*sin(tilt)+v*cos(tilt)
def stars():
    rng=np.random.default_rng(12353)
    return [(int(rng.uniform(0,W)),int(rng.uniform(0,H)),rng.uniform(.36,1.15),rng.uniform(0,6.28)) for _ in range(330)]
dust=stars()
def motes(im,t,opacity,edge):
    d=D.Draw(im,'RGBA')
    for x,y,r,a in dust:
        u=(x+t*3*r)%W;v=(y-t*1.8*r)%H
        o=(.22+.15*sin(a+1.6*t))*r*opacity*sm(edge,edge-325,u)
        if o<.025:continue
        d.ellipse((u-r,v-r,u+r,v+r),fill=(218,233,255,round(o*255)))
def openring(im,t):
    k=t/5;cx=1318+12*k;cy=525-48*k
    # A shallow orbital ellipse shares its moving glint with the rover track.
    w=528+92*k;h=w*.256
    def p(a):return orbit(cx,cy,w,h,-.315+.043*k,a)
    a0=-.69;a1=-.69+4.74*sm(.22,5.38,t)
    base=bell(t,.15,5,.86,.49)
    for ang,end in [(a0,.36),(.36,pi-.36),(pi-.36,pi+.69)]:
        if a1>ang:
            superline(im,[p(a) for a in np.linspace(ang,min(a1,end),155)],.48*base,white,1.)
    for i in range(21):
        ph=pi*.65+.038*i
        if ph>a1:continue
        x,y=p(ph);d=2+(i%5==0)*5
        line(im,[(x,y-d),(x,y+d)],warm,base*.65)
    if a1<pi+.69:
        x,y=p(a1)
        superline(im,[p(a) for a in np.linspace(max(a0,a1-.20),a1,38)],base,warm,1.8)
        glow(im,x,y,base,96,warm)
        dot(im,x,y,3,white,base)
    # Fine pitch marks outside the lunar limb.
    for j in range(6):
        a=-.28+j*1.28;rr=400+75*k
        x=cx+cos(a)*rr;y=cy+sin(a)*rr
        line(im,[(x-5,y),(x+5,y)],ice,.56*base);line(im,[(x,y-5),(x,y+5)],ice,.56*base)
def phrase(im,s,x,y,t,start,end,size=66,sp=7):
    # Individually eased glyphs with a gentle upward settle and expanding tracking.
    center=x
    for i,ch in enumerate(s):
        u=t-start-.075*i
        a=sm(0,.63,u)*sm(end,end-.47,t)
        k=poly(u/.91)
        if ch in '。，？':center-=size*.24
        txt(im,ch,center,y+17*(1-k)+(.34*size if ch in '。，' else .065*size if ch=='？' else 0),size,a,white,'serif',0,.5,470)
        center+=size+sp+1.25*(t-start)-(.27*size if ch in '。，' else 0)
def chapter(im,t,start,end,cn,en,num):
    v=bell(t,start,end,.43,.36)
    if not v:return
    shadow(im,'shade',v*.75)
    x=126-18*(1-poly((t-start)/.61))
    q=sm(start,start+.58,t)
    line(im,[(x,677),(x+q*63,677)],warm,v,2)
    dot(im,x+q*63,677,3,warm,v)
    txt(im,f'{num}   /   '+en,x+87,677,21,v,warm,'mono',3)
    txt(im,cn,x,753+16*(1-q),67,v,white,'serif',7,weight=520)
def key(im,x,y,s,on,level=1):
    # Keyboard legend follows the recorded control states.
    d=D.Draw(im,'RGBA')
    w=max(49,len(s)*17+18)
    rect=(x,y,x+w,y+46)
    d.rounded_rectangle(rect,7,fill=(*(warm if on else (8,17,29)),int(242*level*(1 if on else .56))),
                        outline=(*(warm if on else white),int(176*level)),width=2)
    txt(im,s,x+w*.5,y+23,23,level,(23,23,25) if on else white,'wide',1,.5)
    return w
def live(im,t,f):
    a=max(bell(t,20,27.45,.32,.33),bell(t,30.17,34.96,.28,.28),bell(t,37.63,39.92,.31,.28),bell(t,47.56,49.96,.27,.27))
    if not a:return
    shadow(im,'shade',.74*a);shadow(im,'right',.66*a)
    car=f['mode']=='drive'
    x=123;y=788
    if car:
        val=f['distance'];unit='m';s=f'{val:04.1f}';cn='月面行程';en='ODOMETER'
        q=f['speed']/7.6
    else:
        h=f['alt']
        unit='km' if h>=1000 else 'm'
        val=h/1000 if h>=1000 else h
        s=f'{val:04.1f}'
        q=1-math.log(2+h)/math.log(42002)
        cn='离地高度';en='ALTITUDE'
    txt(im,cn,x,699,28,a,white,'sans',3,weight=510)
    txt(im,en,x+153,699,19,a,warm,'mono',3)
    valmask=label(s,72,'display',2,400)
    paint(im,valmask,x,y,white,a)
    txt(im,unit,x+valmask.width+18,y+9,33,a,ice,'mono')
    for j in range(39):
        xx=x+j*7
        high=(j%6==0)
        line(im,[(xx,851),(xx,851-(17 if high else 9))],warm if j<q*39 else white,a*(.97 if j<q*39 else .5),3 if high else 2)
    if car and t>=31.6:
        inputs=f['button']
        if inputs!='SPACE':
            for j,k in enumerate(['A','W','D']):key(im,1627+j*59,794,k,k in inputs,a)
        else:
            key(im,1684,794,'SPACE',True,a)
    else:
        text='下车驾驶' if car else '辅助下降' if t<28 else '升空返航'
        key(im,1571,786,'T' if t>=47.5 else 'B',t<20.54 or car or 47.5<=t<48.08,a)
        txt(im,text,1650,809,32,a,white,'sans',4,weight=470)
    if not car and t<27.5:
        # Discrete range brackets contract around the actual landing site.
        op=bell(t,22.8,27.4,.38,.41)
        for i in [-1,1]:
            x0=960+i*(408-84*q)
            for j in [-1,1]:
                y0=488+j*294
                line(im,[(x0-i*30,y0),(x0,y0),(x0,y0-j*16)],ice,.61*op,2)
        if op:
            txt(im,'%.2f° S     %.2f° W'%(-f['lat'],-f['lon']),960,101,22,op,white,'mono',3,.5)
def instruments(im,t):
    a=bell(t,40.06,42.53,.26,.21)
    if a:
        shadow(im,'shade',.7*a)
        txt(im,'布设设备',123,712,43,a,white,'serif',5,weight=560)
        key(im,123,774,'F',abs(t-40.5)<.16 or abs(t-41.23)<.16,a)
        for j,(name,at) in enumerate([('标旗',40.5),('信标',41.23)]):
            x=212+j*136
            u=sm(at,at+.12,t)
            txt(im,name,x,796,29,a*(.6+.4*u),white if u<.5 else ice,'sans',4)
            dot(im,x+79,796,5,ice if u else white,a*(.45+.55*u))
    if 42.52<t<44.36:
        a=bell(t,42.52,44.36,.28,.35)
        shadow(im,'shade',a*.67)
        key(im,124,756,'B',t<43.04,a)
        txt(im,'登船起飞',200,779,34,a,white,'sans',3,weight=490)
def ring(im,x,y,r,aspect,a,col=warm):
    if a>.005:
        superline(im,[(x+r*cos(q),y+r*aspect*sin(q)) for q in np.linspace(0,2*pi,70)],a,col,1.6)
def signature(im,t,f):
    # The same point of light as on the Moon's orbital ellipse follows
    # the line between the two tire imprints in the telephoto crane shot.
    for i,(x,y) in enumerate(f.get('marks',[])):
        u=(t-[40.5,41.23][i])/.94
        if 0<=u<=1:
            a=sm(1,0,u)
            col=[warm,ice][i]
            ring(im,x,y,24+110*poly(u),.37,a,col)
            ring(im,x,y,10+59*poly(u),.37,a*.67,col)
            glow(im,x,y,.74*a,98,col)
    if 44.16<=t<47.5:
        points=f['route'];q=sm(44.15,46.95,t)
        j=max(1,min(len(points)-1,round((len(points)-1)*q)))
        a=bell(t,44.16,47.48,.42,.46)
        trail=points[7:j+1]
        if not trail:return
        x,y=trail[-1]
        superline(im,trail,.38*a,(243,157,75),4.)
        superline(im,trail,.96*a,(255,211,140),1.7)
        superline(im,trail[-8:],.98*a,(255,249,203),3.)
        glow(im,x,y,.92*a,115,(255,169,78));dot(im,x,y,3.3,white,a)
        x,y=trail[0];ring(im,x,y,9,1,.92*a);dot(im,x,y,2.6,warm,a)
        if t>46.81:
            x,y=trail[-1];ring(im,x,y,10+64*sm(46.8,47.6,t),1,a)
def sequence(im,t,f):
    if t<5:
        shift=round(358+12*t/5)
        bg=I.new('RGB',(W,H),(2,5,13))
        bg.paste(im,(shift,0))
        shadow(bg,'left',1,(2,5,13))
        shadow(bg,'lead',.30)
        im=bg
        motes(im,t,1,1010)
        openring(im,t)
        v=bell(t,.36,4.86,.93,.46)
        txt(im,'MOONFALL',149,348,23,v,warm,'wide',8)
        line(im,[(148,404),(148+132*sm(.26,1.5,t),404)],warm,.83*v,2)
        phrase(im,'月球上，没有风。',181,505,t,.69,4.87,67,5)
    elif t<10:
        a=bell(t,5.18,9.71,.87,.62)
        shadow(im,'lead',.48*a)
        phrase(im,'你会留下什么？',181,382,t,5.55,9.81,68,6)
        x=364-1.7*(t-5)
        glow(im,x,246-39.5*(t-5),.39,225,(255,170,91))
    elif t<15:
        chapter(im,t,10.2,14.83,'自由环月','LUNAR FLIGHT','MOONFALL')
    elif t<17.5:
        a=bell(t,15.06,17.44,.35,.28)
        shadow(im,'shade',a*.67)
        txt(im,'月球背面  /  星潮',123,796,36,a,white,'sans',3,weight=430)
    elif t<20:pass
    elif t<50:
        live(im,t,f);instruments(im,t);signature(im,t,f)
        if 28.48<=t<30.24:
            a=bell(t,28.48,30.24,.26,.32)
            shadow(im,'shade',.59*a)
            line(im,[(128,746),(128+121*sm(28.5,28.92,t),746)],ice,a,2)
            txt(im,'着陆完成',126,812,48,a,white,'serif',5,weight=550)
        if 44.37<t<47.5:
            a=bell(t,44.37,47.5,.58,.42)
            shadow(im,'shade',.82*a)
            txt(im,'TRAVERSE    /    %.2f M'%f['distance'],126,676,23,a,warm,'mono',3)
            phrase(im,'一条只属于你的路。',152,767,t,44.37,47.49,55,3)
    if t>=55:
        im=title(im,t)
    return im
def title(im,t):
    k=t-55;a=bell(k,.0,4.98,.66,.46)
    shadow(im,'letter',.88)
    motes(im,k,.85,1200)
    # Gold flight path passing between the two engraved title glyphs.
    cx=521;cy=389
    m=poly((k-.17)/1.4)
    for j,ch in enumerate('泊月'):
        u=sm(.14+j*.13,1.05+j*.13,k)
        x=cx+(j-.5)*(249+18*m+6*k)
        mk=label(ch,231,'serif',0,525)
        y=cy+(1-u)*19
        # Silvered foil with a warm glint running along each stroke.
        ly,lx=np.mgrid[:mk.height,:mk.width]
        h=ly/mk.height
        glint=np.exp(-((lx+x-mk.width*.5-.34*ly-(-115+467*k))/93)**2)
        silver=np.array([218.,224.,235.])+np.array([22.,17.,7.])*np.cos(4.7*h[:,:,None]-.8)
        silver+=glint[:,:,None]*np.array([56.,37.,9.])
        paint(im,mk,x,y,I.fromarray(np.uint8(np.clip(silver,0,255))),u,.5)
    def path(a):return orbit(cx,cy+5,419,82,-.26,a)
    q=poly((k-.15)/2.16)
    for start,end in [(-.64,.18),(.18,2.93),(2.93,3.48)]:
        p=-.64+4.12*q
        if p<=start:continue
        points=[path(v) for v in np.linspace(start,min(p,end),130)]
        superline(im,points,(.53 if start<0 else .79)*a,warm,1.5)
    if q>0:
        x,y=path(-.64+4.12*q)
        glow(im,x,y,.82*a,145,(255,179,96));dot(im,x,y,4,white,a)
    cap=sm(.62,1.53,k)
    txt(im,'MOONFALL',cx,607,41,cap,white,'caps',21,.5)
    s=sm(1.28,2.04,k)
    line(im,[(cx-172*s,682),(cx+172*s,682)],warm,.56*s)
    dot(im,cx,682,3,warm,s)
    txt(im,'你来过，月球记得。',cx,760,40,s,white,'serif',5,.5,490)
    return im
# Grades operate on the game's actual pixels. The plate stays at a 2:1 aspect
# inside a standard 16:9 video; dark mattes keep text clear on mobile players.
def lut():
    levels=[0,15,42,95,166,220,255]
    curves=([3,11,38,98,176,232,255],[6,14,43,101,175,228,251],[11,23,54,111,181,229,249])
    return [round(k) for c in curves for k in np.interp(np.arange(256),levels,c)]
grade=lut()
def plate(i):
    with I.open(base/f'{i:04d}.jpg') as im:
        return im.resize((W,H),I.Resampling.LANCZOS).point(grade)
def frame(i):
    t=i/30;f=trace[i]
    im=plate(i)
    shadow(im,'vignette',1)
    # Short film burns and shutter pulls. No white strobing.
    for at in [10,15,17.5,18.75,20,27.5,35,37.5,40,47.5]:
        d=t-at
        if abs(d)<.203:
            a=math.exp(-abs(d)*19)
            k=.023 if d<0 else .031
            pad=round(W*k*a)
            if pad>0:im=im.crop((pad,pad//2,W-pad,H-pad//2)).resize((W,H),I.Resampling.BICUBIC)
            shadow(im,'lead',.16*a,(255,154,87) if at in [15,17.5,20] else (97,144,208))
    # Damped landing gear and launch recoil in the film camera, not the simulation.
    for hit,vel in [(trace[860]['hitFrame'],1),(42.5,.54)]:
        delta=t-hit
        if 0<=delta<.48:
            amp=vel*math.exp(-delta*9.8)
            dx=amp*4*math.sin(delta*57)
            dy=amp*13*math.sin(delta*41)
            pad=round(amp*18)
            im=im.crop((pad+round(dx),pad//2+round(dy),W-pad+round(dx),H-pad//2+round(dy))).resize((W,H),I.Resampling.BICUBIC)
    im=sequence(im,t,f)
    envelope=sm(0,.98,t)*sm(59.98,59.19,t)
    if 4.58<t<5.24:envelope*=.19+.81*sm(0,.35,abs(t-5))
    if 54.52<t<55.48:envelope*=sm(.01,.39,abs(t-55))
    if envelope<1:im=im.point([int(i*envelope) for i in range(256)]*3)
    result=I.new('RGB',(W,1080),(0,0,0))
    result.paste(im,(0,60))
    return result
def main():
    if args.proof:
        for n in [.45,1.72,3.6,5.85,7.85,10.89,13.71,15.98,17.79,19.54,20.72,23.83,25.72,27.9,29.43,30.64,32.32,33.61,35.94,38.41,39.18,41.84,43.1,45.86,46.96,48.44,50.99,52.17,54.06,55.46,56.22,57.5,58.8]:
            i=round(n*30);frame(i).save(folder/f'{i:04d}.jpg',quality=96,subsampling=0)
        return
    pipe=subprocess.Popen([args.ffmpeg,'-y','-hide_banner','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-framerate','30','-i','-',
      '-ss',str(args.from_frame/30),'-i',str(base/'mix.wav'),'-af','volume=-1.3dB','-c:a','aac','-b:a','256k','-ar','48000',
      '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-crf','16','-preset','medium','-threads','8',
      '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart','-shortest',
      '-metadata','title=泊月 · 此行有迹 | MOONFALL','-metadata','comment=Moonfall 3D v1.2.3 • Gameplay Trailer',args.title+'.mp4'],stdin=subprocess.PIPE)
    try:
        for i in range(args.from_frame,args.to_frame):
            im=frame(i)
            pipe.stdin.write(im.tobytes())
            if not i%90:print('master',i,flush=True)
    finally:pipe.stdin.close()
    assert pipe.wait()==0
if __name__=='__main__':main()
