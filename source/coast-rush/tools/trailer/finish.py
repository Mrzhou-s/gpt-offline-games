"""Frame compositor. 'python tools/trailer/finish.py preview' renders the proof frames.
'python tools/trailer/finish.py film' renders the full-resolution H.264 master.
The movie is natively 2.35:1. A player can letterbox to any screen shape.
"""
from pathlib import Path
import sys, os, json, math, time, shutil, subprocess
from collections import deque
from functools import lru_cache
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFont, ImageChops, ImageFilter
import numpy as np
from math import exp, sin, cos, pi
out=Path('output/trailer')
src=out/'raw'
ff=os.environ.get('FFMPEG') or shutil.which('ffmpeg') or 'ffmpeg'
dest=Path('Coast-Rush-1.7.4-Trailer')
fonts=Path(os.environ.get('TRAILER_FONTS') or Path(os.environ.get('WINDIR', '.'))/'Fonts')
W,H=1920,816
fps=60
accent='#ffcf23'
cyan='#71faff'
white='#fffffb'
mark=Image.open(out/'mark.png').convert('RGBA')
mark.load()
plan=json.loads((out/'shots.json').read_text(encoding='utf8'))
reel={s['id']:s for s in plan}
cut=[s['id'] for s in plan for _ in range(round(60*(s['end']-s['start'])))]
log={s['id']:json.loads((src/(s['id']+'.json')).read_text()) for s in plan if s.get('hud')}
assert len(cut)==3600
def sat(x):
    return min(max(x,0.),1.)
def step(x):
    x=sat(x)
    return x*x*(3-2*x)
def cubic(x):
    return 1-(1-sat(x))**3
def over(base, patch, x, y, k=1):
    if k<=0:return
    mask=patch.getchannel('A')
    if k<.9999:mask=mask.point(lambda p:p*sat(k))
    base.paste(patch,(round(x),round(y)),mask)
def rgba(size):
    return Image.new('RGBA',size,(0,0,0,0))
@lru_cache(90)
def font(face, size, weight):
    folder={'cn':'NotoSansSC-VF.ttf','latin':'bahnschrift.ttf','fat':'seguibl.ttf','slim':'impact.ttf'}
    f=ImageFont.truetype(str(fonts/folder[face]),size)
    if face=='cn':f.set_variation_by_axes([weight])
    if face=='latin':f.set_variation_by_axes([min(weight,700),100])
    return f
@lru_cache(512)
def ink(text, size, color=white, spacing=0, face='cn', weight=850, tilt=0):
    # Hand spacing, optical trim and a subpixel oblique shear on a high-res mask.
    scale=2
    f=font(face,size*scale,weight)
    buf=Image.new('L', (int(f.getlength(text)+size*4+len(text)*(max(spacing,0)+2)*scale),size*4))
    d=ImageDraw.Draw(buf)
    xx=size*scale
    for ch in text:
        d.text((round(xx),round(size*2.72)),ch,font=f,anchor='ls',fill=255)
        xx+=f.getlength(ch)+spacing*scale
    if tilt:buf=buf.transform(buf.size,Image.Transform.AFFINE,(1,tilt,-size*2.5*tilt,0,1,0),Image.Resampling.BICUBIC)
    buf=buf.crop(buf.getbbox())
    buf=buf.resize((max(1,round(buf.width/scale)),max(1,round(buf.height/scale))),Image.Resampling.LANCZOS)
    art=Image.new('RGBA',buf.size,color)
    art.putalpha(buf)
    return art
def label(base,text,x,y,size,color=white,spacing=0,face='cn',weight=850,tilt=0,anchor='lt',k=1):
    item=ink(text,size,color,spacing,face,weight,tilt)
    offx={'l':0,'m':.5,'r':1}[anchor[0]]*item.width
    offy={'t':0,'m':.5,'b':1}[anchor[1]]*item.height
    over(base,item,x-offx,y-offy,k)
    return item.width
def quad(d,x,y,w,h,c,s=.3):
    r=s*h
    d.polygon([(x+r,y),(x+r+w,y),(x+w,y+h),(x,y+h)],fill=c)
def shadow(base,art,x,y,weight=.7,blur=10):
    sh=Image.new('L',(art.width+blur*6,art.height+blur*6))
    sh.paste(art.getchannel('A'),(3*blur,3*blur))
    sh=sh.filter(ImageFilter.GaussianBlur(blur)).point(lambda a:a*weight)
    base.paste((0,4,18),(round(x)-blur*3,round(y)-blur*3+5,round(x)+sh.width-blur*3,round(y)+sh.height-blur*3+5),sh)
def ramp(arr):
    a=np.clip(arr,0.,1.)
    return a*a*(3-2*a)
@lru_cache(16)
def field(name,size=(W,H)):
    w,h=size
    y,x=np.mgrid[0:168,0:400].astype('f')
    y/=167;x/=399
    if name=='lens':
        # Gentle optical falloff at the edges. No crop or aspect distortion.
        r2=(2.16*(x-.5))**2+(1.79*(y-.5))**2
        v=1-.061*r2**1.56
    elif name=='low':
        v=(.73*ramp((y-.28)/.7)+.09)*ramp((.56-x)/.49)
    elif name=='title':
        v=.77*ramp((.68-x)/.58)+.067
    elif name=='instruments':
        v=.69*ramp((y-.59)/.415)*ramp((abs(x-.5)-.205)/.245)
    elif name=='bottom':
        v=.86*ramp((y-.54)/.45)
    a=Image.fromarray(np.uint8(255*np.clip(v,0,1))).resize(size,Image.Resampling.BICUBIC)
    if name=='lens':return Image.merge('RGB',(a,a,a))
    return a
def shade(base, name, k):
    mask=field(name,base.size)
    if k<.9999:mask=mask.point(lambda a:a*sat(k))
    base.paste((4,12,28),(0,0,*base.size),mask)
@lru_cache(6)
def lut(kind):
    table=[]
    # Soft shoulder, a cool toe for the night streets, warmer whites in daylight.
    curves={
     'sea':[[4,18,56,132,202,242,254],[7,22,64,134,200,239,253],[13,32,73,138,198,232,249]],
     'blue':[[4,17,58,132,205,242,254],[6,22,63,132,203,241,254],[12,31,76,146,209,243,255]],
     'gold':[[6,21,65,139,206,241,255],[7,22,64,129,197,238,253],[14,31,68,128,192,230,247]],
     'pink':[[6,22,66,139,205,242,254],[9,25,65,135,202,240,252],[16,32,73,139,203,239,253]]}
    for curve in curves[kind]:
        table+=np.interp(np.arange(256),[0,26,64,128,194,236,255],curve).round().astype('int').tolist()
    return table
def grade(im,kind):
    return ImageChops.multiply(im.point(lut(kind)),field('lens',im.size))
def style(name):
    if name in ('aurora','wheel') or reel[name]['env'] in ('port','ice'):return 'blue'
    if reel[name]['env'] in ('mesa','maple'):return 'gold'
    if name in ('sakura','tea'):return 'pink'
    return 'sea'
def flags(draw,x,y,k=1,c=accent):
    for j in range(3):
        xx=x+13*j
        quad(draw,xx,y,9*k,18,c,.38)
def caption(base,t,start,end,title,kicker,line):
    a,b=t-start,end-t
    show=cubic(a/.51)*step(b/.31)
    if show<.001:return
    shade(base,'low',show)
    patch=rgba((737,243));d=ImageDraw.Draw(patch)
    x=34
    flags(d,x+9,23)
    label(patch,kicker,x+68,22,24,accent,4,'latin',700,.14)
    # Each ideograph settles separately, like the vanishing points of the road.
    for i,ch in enumerate(title):
        u=cubic((a-.046*i)/.47)
        label(patch,ch,x+103*i+31*(1-u),64+13*(1-u),90,white,0,'cn',900,.16,k=u)
    if line:
        u=cubic((a-.24)/.43)
        label(patch,line,x+3,188+8*(1-u),31,white,3,'cn',600,0,k=u)
    else:
        u=cubic((a-.21)/.48)
        label(patch,'实机预告',x+4,188,29,white,9,'cn',600,0,k=u)
    px=77-63*(1-show)+5*a
    py=485-11*(1-show)
    shadow(base,patch,px,py,.81*show,8)
    over(base,patch,px,py,show)
def countdown(im,t):
    a,b=t-8.5,12-t
    show=cubic(a/.32)*step(b/.135)
    shade(im,'low',show)
    p=rgba((580,236));d=ImageDraw.Draw(p)
    x=28
    label(p,'九款座驾',x+3,112,44,white,3,'cn',850,.17)
    label(p,'八车竞速',x+230,112,44,white,3,'cn',850,.17)
    quad(d,x+201,115,4,37,accent,.34)
    for j in range(3):
        age=t-(9+j)
        v=cubic(age/.088)
        left=x+141*j
        quad(d,left,182,126,11,'#758597')
        if v>0:quad(d,left,182,126*v,11,accent)
        if 0<=age<.12:quad(d,left,182,126*v,11,white)
    if t>=9:
        u=t-int(t)
        label(p,str(12-int(t)),x+6+25*exp(-16*u),7,108,accent,1,'fat',900,.2,k=cubic(u/.06))
    px=77-41*(1-show)
    shadow(im,p,px,507,.94*show,8)
    over(im,p,px,507,show)
def hud(im,name,t,i):
    r=reel[name];u=t-r['start'];left=r['end']-t
    alpha=cubic(u/.28)*step(left/.19)
    k=i-round(r['start']*fps)
    speed,m,energy,pos,boost,slip=log[name][k]
    shade(im,'instruments',alpha)
    l=rgba((370,162));d=ImageDraw.Draw(l)
    flags(d,22,13)
    label(l,'晴岬海岸' if name=='overtake' else '星港飞驰',83,8,27,white,4,'cn',700,.13)
    label(l,str(pos),16,117,103,accent,1,'fat',900,.19,'lb')
    label(l,'/ 8',106,117,46,white,1,'latin',650,.16,'lb')
    label(l,'POS',202,116,25,white,3,'latin',700,.16,'lb')
    quad(d,15,135,259,3,'#777e91');quad(d,15,135,259*(9-pos)/8,3,accent)
    x=68-51*(1-alpha);y=602
    shadow(im,l,x,y,.97*alpha,5);over(im,l,x,y,alpha)
    p=rgba((402,174));d=ImageDraw.Draw(p)
    typ='DRIFT' if slip>.46 else 'BOOST' if boost>.53 else 'NITRO'
    col=accent if slip>.46 else cyan
    label(p,typ,378,3,24,col,4,'latin',700,.17,'rt')
    label(p,str(speed),293,120,113,white,-1,'fat',900,.19,'rb')
    label(p,'KM/H',381,117,28,white,1,'latin',700,.15,'rb')
    for j in range(22):
        x=45+j*15
        quad(d,x,136,12,11,'#536375',.32)
        amount=sat(energy*.22-j)
        if amount:quad(d,x,136,max(1,amount*12),11,col,.32)
    x=1458+65*(1-alpha);y=600
    shadow(im,p,x,y,.97*alpha,5);over(im,p,x,y,alpha)

@lru_cache(45)
def lockup(w):
    return mark.resize((w,round(w*mark.height/mark.width)),Image.Resampling.LANCZOS)
def title(base,u):
    k=cubic((u-.09)/.48)
    shade(base,'title',.86*cubic((u+.03)/.62))
    if k<=0:return
    width=round(774+58*(1-k)+14*step(u/6))
    x=104-261*(1-k)+8*step(u/6);y=151+23*(1-k)
    pattern=lockup(width)
    shadegap=pattern.height+61
    shadow(base,pattern,x,y,.85*k,17)
    if .57<u<1.54:
        # Light passes across the ink of the emblem only.
        yy,xx=np.mgrid[0:90,0:210].astype('f')
        m=xx*.00476+yy*.0016-(u-.58)*1.54+.18
        light=Image.fromarray(np.uint8(156*np.exp(-420*m*m)+52*np.exp(-85*m*m))).resize(pattern.size,Image.Resampling.BICUBIC)
        glow=pattern.convert('RGB')
        glow.paste((255,255,245),(0,0,*glow.size),light)
        glow.putalpha(pattern.getchannel('A'))
        pattern=glow
    over(base,pattern,x,y,k)
    tag=rgba((646,88));d=ImageDraw.Draw(tag)
    r=cubic((u-.65)/.63)
    quad(d,49,34,50*r,3,accent)
    quad(d,597-50*r,34,50*r,3,accent)
    label(tag,'单文件',260,34,38,white,7,'cn',700,.1,'rm')
    label(tag,'离线畅玩',338,34,38,white,7,'cn',700,.1,'lm')
    quad(d,292,22,6,25,accent,.38)
    tx=x+width/2-323;ty=y+shadegap-23+13*(1-r)
    shadow(base,tag,tx,ty,.88*r,7)
    over(base,tag,tx,ty,r)
def blurcut(im, amount):
    # A brief exposure pull toward the vanishing point, weighted at the edges.
    if amount<.001:return im
    z=amount*.040
    box=(W*.5*z,H*.45*z,W-W*.5*z,H-H*.55*z)
    fg=im.resize((W,H),Image.Resampling.BILINEAR,box=box)
    for frac in (.34,.64):
        zz=z*frac
        fg=Image.blend(fg,im.resize((W,H),Image.Resampling.BILINEAR,box=(W*.5*zz,H*.45*zz,W-W*.5*zz,H-H*.55*zz)),.45)
    return Image.blend(im,fg,.76*amount)
def bloom(im, strength, warmth):
    if strength<.002:return im
    c=(255,236,196) if warmth else (184,240,255)
    tint=[round(255-(255-j)*(1-r/255*strength)) for r in c for j in range(256)]
    return im.point(tint)
def cutfx(im,t):
    for at,strength in [(3.5,.34),(8.5,.44),(12,.66),(20,.24),(36,.25),(40,.25),(54,.88)]:
        dt=t-at
        if -.115<dt<.34:
            k=strength*exp(-abs(dt)* (34 if dt<0 else 14.3))
            im=bloom(im,k,at in [8.5,12,20,54])
    for at in (12,40,49,50,51,54):
        if abs(t-at)<.12:
            im=blurcut(im,step(1-abs(t-at)/.12)*.77)
    return im
def frame(i):
    path=src/f'{i:04d}.jpg'
    with Image.open(path) as raw:
        assert raw.size==(W,H)
        name=cut[i]
        im=grade(raw,style(name))
    t=i/fps
    if t<3.5:
        caption(im,t,.23,3.32,'风从海上来','COAST RUSH',None)
    if 8.5<=t<12:countdown(im,t)
    if 26<=t<32:
        caption(im,t,26.17,31.68,'九境漫游','FREE DRIVE','145.9 公里路网   /   18 处地标')
    if name in log:hud(im,name,t,i)
    if t>=54:title(im,t-54)
    im=cutfx(im,t)
    fade=min(step(t/.73),step((60-t)/.93))
    if fade<1:
        im=im.point(lambda v:v*fade)
    return im
def preview():
    destdir=out/'preview';destdir.mkdir(exist_ok=True)
    ids=[1,31,90,180,209,210,365,484,520,551,610,690,718,720,724,898,1018,1549,1560,1588,1660,1810,1977,2091,2432,2467,2565,2944,3233,3240,3248,3262,3297,3385,3500,3560,3598]
    for i in ids:
        frame(i).save(destdir/f'{i:04d}.jpg',quality=94,subsampling=0)
def render():
    path=Path(str(dest)+'.mp4')
    temp=out/'encoded.mp4'
    cmd=[ff,'-nostdin','-v','warning','-y','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}',
         '-framerate','60','-i','pipe:0','-i',str(out/'master.wav'),'-map','0:v:0','-map','1:a:0',
         '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p,setsar=1',
         '-c:v','libx264','-preset','medium','-threads','12','-crf','16','-profile:v','high','-level:v','4.2',
         '-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
         '-force_key_frames',','.join(str(s['start']) for s in plan),'-g','120','-maxrate','48000k','-bufsize','58000k',
         '-c:a','aac','-b:a','320k','-ar','48000','-movflags','+faststart',
         '-metadata','title=疾风海岸 COAST RUSH ｜ 风从海上来','-metadata','comment=Game capture and cinematic replay • Original score • 1.7.4',str(temp)]
    process=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    start=time.monotonic()
    try:
        # Keep at most twelve frames in flight, always submit to x264 in presentation order.
        with ThreadPoolExecutor(6) as pool:
            q=deque()
            for i in range(len(cut)+11):
                if i<len(cut):q.append(pool.submit(frame,i))
                if i>=11:
                    process.stdin.write(q.popleft().result().tobytes())
                    if (i+1-11)%300==0:print(i-10,'frames',round(time.monotonic()-start,1),'s',flush=True)
    finally:
        process.stdin.close()
        status=process.wait()
    if status:raise RuntimeError(status)
    os.replace(temp,path)
    print(path,path.stat().st_size)
if __name__=='__main__':
    if sys.argv[1:] == ['film']:render()
    elif sys.argv[1:] == ['preview']:preview()
    else:raise SystemExit("usage: python tools/trailer/finish.py preview|film")

