"""Paint the three cylindrical skies. All distances in degrees of azimuth / elevation."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter,ImageColor
import numpy as np, random, math
out=Path(__file__).resolve().parents[1]/'art'
(out.parent/'output').mkdir(exist_ok=True)
D=8192/360; W=8192; H=2048; Y=round(77*D)
def rgb(s):return np.float32(ImageColor.getrgb('#'+s))
def col(c):return tuple(np.uint8(np.clip(c,0,255)))
def mix(a,b,t):return a*(1-t)+b*t
def rnd(x,y):return random.uniform(x,y)
def gauss():return random.gauss(0,1)
def noise(w,h,sx,sy=None):
    return np.array(Image.fromarray(np.random.normal(size=(max(2,round(h/(sy or sx))),max(2,round(w/sx)))).astype('f')).resize((w,h),Image.Resampling.BICUBIC))
def curve(stops,values):
    return np.stack([np.interp(values,[x for x,_ in stops],[rgb(c)[i] for _,c in stops]) for i in range(3)],-1).astype('f')

def drawcloud(img,x,y,width,height,kind):
    # Model cloud banks as thousands of rounded overlapping volumes, then paint bands of light.
    w=int(D*width*1.5);h=int(D*(height*1.56+2)); base=int(h*.83)
    X0=int(D*x-w/2);Y0=int(Y-D*y-base)
    z=np.full((h,w),-1000,dtype='f'); centers=[]
    def add(x,y,r,sy,depth):
        x1,x2=max(0,int(x-r-1)),min(w,int(x+r+2));y1,y2=max(0,int(y-sy-1)),min(h,int(y+sy+2))
        if x1>=x2 or y1>=y2:return
        dx=(np.arange(x1,x2,dtype='f')-x)/r;dy=(np.arange(y1,y2,dtype='f')-y)/sy
        f=1-dx**2-dy[:,None]**2
        data=z[y1:y2,x1:x2];np.maximum(data,np.where(f>=0,depth+np.sqrt(np.maximum(0,f))*sy,-1000),out=data)
    tilt=rnd(-.27,.27);sigma=rnd(0.16,.3)
    for i in range(31):
        tx=rnd(-.5,.5);th=math.exp(-((tx-tilt)/sigma)**2)
        r=D*min(width*(.06+.08*th),height*rnd(.09,.24))*(.6+.45*th)
        cx=w/2+D*tx*width; cy=base-D*height*((.07+.81*th)*rnd(.55,1))
        while cy<base:
            zz=rnd(-.35,.8)*r+(cy-base)*.12
            centers.append((cx,cy,r,zz));add(cx,cy,r*1.25,r,zz)
            cy+=r*rnd(.6,1.4);cx+=r*rnd(-.4,.4);r*=rnd(.88,1.19)
    for gen in range(2):
        cent=[]
        for cx,cy,r,zz in centers:
            if r<4:continue
            for k in range(4 if gen==0 else 3):
                a=rnd(0,math.tau);dr=r*rnd(.5,1.1);rr=r*rnd(.17,.55)
                xc=cx+dr*math.cos(a);yc=cy+dr*math.sin(a);zc=zz+r*rnd(.05,.83)
                cent.append((xc,yc,rr,zc));add(xc,yc,rr*1.1,rr,zc)
        centers=cent
    for k in range(55):
        rr=rnd(.012,.102)*w;add(w*rnd(.16,.84),base-gauss()*h*.02,rr,rr*rnd(.04,.18),rnd(-.08,.05)*h)
    gy,gx=np.mgrid[0:h,0:w].astype('f')
    def warp():return (noise(w,h,44)*4+noise(w,h,11)*1.6+noise(w,h,4)*.95+noise(w,h,2)*.45)*min(1,height*.1)
    ii=np.clip((gy+warp()+noise(w,h,84,11)*np.clip((gy/base-.65)*30,0,10)).astype(int),0,h-1); jj=np.clip((gx+warp()).astype(int),0,w-1)
    inside=z>-999
    dz=np.where(inside,z,0)
    key=np.zeros_like(z)
    for off,t in [(3,.38),(9,.28),(22,.19),(55,.15)]:
        key+=np.clip((dz-np.roll(dz,(off,round(off*.7)),axis=(0,1)))/off,-1,1)*t
    shade=np.clip(.59+key*.28-.5*(gy/base)**2+noise(w,h,20)*.047+noise(w,h,6)*.018,0,1)
    # Retain continuous modelling light, down to the small turbulent edges.
    shade=np.clip(shade*.91+.084*(1-gy/base)+.045*noise(w,h,51),0,1)
    ramps=[[(0,'788fae'),(.23,'a2bbce'),(.45,'d4e0e7'),(.68,'fff8e4'),(1,'fffcef')],[(0,'714b8a'),(.25,'c75c81'),(.45,'ff9366'),(.7,'ffca78'),(1,'fff2bf')],[(0,'201e53'),(.29,'34347e'),(.65,'5b64b0'),(1,'e395db')]][kind]
    paint=curve(ramps,shade)[ii,jj]
    alpha=inside[ii,jj].astype('f')*np.clip((base-gy+h*.066)/(h*.085),0,1)*np.clip((base-gy)/h*.6+.84,0,1)
    alpha*= (1 if kind!=2 else .64)*np.clip(np.minimum(gx,w-1-gx)/(w*.16),0,1)*min(.97,height/5)
    alpha*=np.clip((Y-(gy+Y0))/(D*7),.42,1)
    alpha=alpha[:,:,None]
    rows=slice(max(-Y0,0),min(h,H-Y0)); selector=np.s_[max(0,Y0):min(Y0+h,H),np.arange(X0,X0+w)%W]
    img[selector]=mix(img[selector],paint[rows],alpha[rows])

def sky(n):
    random.seed(85+n);np.random.seed(50+n)
    y,x=np.ogrid[:H,:W];x=x.astype('f')/D;y=(Y-y.astype('f'))/D
    stops=[ [(-10,'fffcdf'),(0,'ffe8cd'),(4,'bfdfed'),(11,'7ecae6'),(21,'399adb'),(37,'1750a1'),(67,'192d68')], [(-10,'fc8892'),(0,'fff2b3'),(6,'ffa263'),(13,'e76566'),(23,'885088'),(39,'46449a'),(65,'171c62')], [(-10,'fc8aba'),(0,'fc74aa'),(5,'694982'),(14,'20376b'),(26,'122043'),(38,'09123f'),(65,'050b21')]][n]
    img=np.tile(curve(stops,y),(1,W,1));sx,sy=[(52,19),(-13,10),(32,17)][n]
    dx=(x-sx+180)%360-180
    rad=np.sqrt((dx*np.cos(np.radians(y)))**2+(y-sy)**2)
    img+=np.exp(-rad[:,:,None]/16)*np.array([[105,52,2],[110,98,5],[16,40,72]][n],'f')
    # ribbons of cirrus
    bands=noise(W,H,220,11)*.6+noise(W,H,45,3)*.27+noise(W,H,8,2)*.12+noise(W,H,380,70)*.54
    img+=(np.clip(bands-1.01,0,1)*np.clip(np.minimum(x,360-x)/10,0,1))[:,:,None]*[39,40,14][n]
    img=np.uint8(np.clip(img,0,255)).astype('f');del bands
    if n==2:
        for i in range(6400):
            a=random.randrange(2,W-2);b=random.randrange(0,Y-40);br=random.random()**4*155
            img[b,a]+=br
            if br>80:img[b-1:b+2,a]+=br*.32;img[b,a-1:a+2]+=br*.32
    img+=np.exp(-rad[:,:,None]**2/95)*np.float32([[50,53,22],[70,70,68],[23,31,78]][n]);img+=np.exp(-rad[:,:,None]/4)*48
    sz=[1.69,2.74,2.19][n]
    img=mix(img,rgb(['fffcd8','fffcc7','fffbea'][n]),np.clip((sz-rad)*13,0,1)[:,:,None])
    # airplane vapor trails
    if n!=2:
        for c,b,v in [(-12,15,.32),(71,22,-.48),(138,9,.23),(-44,26,.22)]:
            t=(x-c+180)%360-180;dist=y-t*v-b
            img+=((np.abs(t)<24)*np.clip(1-abs(dist)*15,0,1)*np.clip(1-abs(t/24),0,1))[:,:,None]*108
    for a in range(0,360,11):
        drawcloud(img,a+rnd(-5,5),rnd(0,3),rnd(14,24),rnd(3,8),n)
    for a,h in [(0,9),(19,9),(32,17),(54,11),(81,24),(118,14),(144,21),(173,13),(204,13),(243,26),(271,11),(298,19),(326,12),(340,4)]:
        drawcloud(img,a+rnd(-4,4),rnd(2.7,5),rnd(16,33),h*(.68 if n==1 else 1),n)
    for a in range(0,360,17):
        drawcloud(img,a+rnd(-6,6),rnd(5,16),rnd(6,18),rnd(1,3),n)
    img+=np.exp(-rad[:,:,None]/7)*38
    base=Image.fromarray(np.uint8(np.clip(img,0,255)));dr=ImageDraw.Draw(base)
    # Hand-placed distant volcanic peaks
    def profile(octaves):
        r=sum(np.tile(noise(W//2,2,b,2)[0],2)*a for a,b in octaves);return r-np.tile(np.linspace(r[0]-r[-1],0,W//2),2)*.5+np.tile(np.linspace(0,r[0]-r[-1],W//2),2)*.5
    for layer in range(4):
        ridge=profile([(1.25,290),(.49,102),(.19,32),(.106,12),(.052,4),(.025,1.5)])
        if layer==0:
            t=np.abs((np.arange(W)/D-50+180)%180-90) # reset below
            t=np.abs((np.arange(W)/D-49+90)%180-90)
            ridge=ridge*.42+noiseval*.083+10.15*np.exp(-np.power(t/10.7,1.39))+1.85
        else: ridge=ridge*(1.2 if n==1 else .73)+[0,3.0,1.96,.47][layer]
        angle=np.arange(W)/D
        def peak(at,w):
            return np.exp(-np.abs(((angle-at+180)%360-180)/w)**1.58)
        if n==0:
            ridge=ridge*(.86-.47*peak(52,24))+[5.9,4.1,2.83,1.33][layer]*peak(24,11)
            ridge+=peak(78,17)*[6.7,4.3,1.45,1.82][layer]
        elif n==1:
            ridge=ridge*(1.22-.39*peak(-13,17))+[8,5,4,1.6][layer]*(peak(16,19)+peak(-47,17))
        else:ridge*=.6
        c=[['74889f','5b81a2','35688a','214e6c'],['b57183','94455f','5a3756','32263d'],['55428c','433779','322d69','202359']][n]
        fog=[['ffe6cc','c3d9e6','8bb8d4','5291a5'],['ffd68b','f99788','e77782','b05b80'],['ea78ac','b45bb2','8152a6','39307b']][n]
        line=np.int32(Y-D*ridge)
        for px in range(W):
            py=line[px];foot=Y+int(D*.3)
            if py>foot:continue
            clr=rgb(c[layer]);shadow=max(-.4,min(.55,(line[px]-line[px-22])/25));cr=mix(clr,rgb(fog[layer]),.12-shadow*.2)
            dr.line((px,int(py),px,foot),fill=col(cr))
            if layer==0:
                d=Y-8.9*D+noiseval[px]*11
                if d>py:dr.line((px,int(py),px,int(d)),fill=col(mix(cr,rgb(['fff8ec','ffcfa6','a395cc'][n]),.5-shadow*.7)))
            if layer==3 and n==0 and random.random()<.4:
                dr.line((px,py-random.randint(0,5),px,py+2),fill=col(cr))
        # Layered ridgelines with angled gullies instead of flat cutouts.
        rows=slice(max(0,int(line.min())),Y+1)
        bed=np.asarray(base)[rows].astype('f')
        h,w=bed.shape[:2]
        dy=np.arange(rows.start,Y+1)[:,None]-line
        grain=noise(w,h,12,22)*.069+noise(w,h,3)*.047
        flow=(np.arange(w)+np.maximum(dy,0)*.38+noise(w,h,18)*4).astype(int)%w
        slope=np.clip((line[flow]-line[(flow-18)%w])/26,-1,1)
        foggy=np.clip(np.maximum(dy,0)/153,0,1)
        modulation=(grain+.13*slope)*(dy>=0)*(1-.62*foggy)
        bed*=1.+modulation[:,:,None]
        if n<2:
            veil=(np.exp(-np.abs(dx)/(26 if n==0 else 17))*(dy>=0)*(.16+foggy*.22))
            bed=mix(bed,rgb('ffdfae' if n==0 else 'ffa36b'),veil[:,:,None])
        base.paste(Image.fromarray(np.uint8(np.clip(bed,0,255))),(0,rows.start))
        dr=ImageDraw.Draw(base)
        # lakeside haze
        p=round(12*D);block=np.array(base.crop((0,Y-p,W,Y+10)))
        strength=np.clip((np.arange(p+10,dtype='f')[:,None,None]/p)**4*.52,0,.58)
        block=mix(block,rgb(fog[layer]),strength);base.paste(Image.fromarray(np.uint8(block)),(0,Y-p));dr=ImageDraw.Draw(base)
    if n!=1:
        for cluster in ([7,38,83,137,169,222,240,296,324] if n==0 else [3,28,71,135,169,222,240,309,341]):
            for i in range(140):
                a=gauss()*6;px=int(D*(cluster+a))%W;bw=random.randint(3,18);h=int((.17+abs(gauss())*.78)*D*(.39+1.85*math.exp(-a*a/13))*(2.34 if n==2 else 1))
                if n==0:h=round(h*.49)
                y=Y-h;f=rnd(.2,.95);b=col(mix(rgb(['55768c','111b32'][n//2]),rgb(['d7d6c4','403759'][n//2]),f));dr.rectangle((px,y,px+bw,Y+3),fill=b)
                dr.line((px+bw,y,px+bw,Y+2),fill=['d4edff','#ffc6f0'][n//2] if n==2 else '#d4edff')
                if h>54:dr.line((px+bw//2,y-15,px+bw//2,y),fill=b)
                if n==2:
                    for j in range(y+1,Y,4):
                        if random.random()<.6:dr.line((px+1,j,px+bw-3,j),fill=random.choice(['#a371c4','#ff9bd2','#7b8bff','#46318c']))
    if n==0:
        for centre in [10,17,19,31,56,61,64,82,107,131,217,291,327]:
            for i in range(270):
                a=gauss()*3.2;px=int((centre+a)*D)%W
                py=Y-int(abs(gauss())*13*math.exp(-a*a*.074))
                if py<Y-38:continue
                w=random.randint(2,8);h=random.randint(2,5)
                dr.rectangle((px,py-h,px+w,py),fill=random.choice(['#e6dcca','#b3c4ca','#c4bfac','#9daeb7']))
                dr.line((px,py-h,px+w,py-h),fill='#ac7f6f')
    if n==2:
        for px in range(0,W,5):
            dr.rectangle((px,Y-2,px+1,Y),fill=random.choice(['#ffd597','#409abf','#18254c']))
    # base of the islands and ocean; the foreground water is shaded in real time
    img=np.array(base).astype('f');yy=np.arange(H-Y-5)[:,None,None]/D
    ca,cb=[('65c4d5','176694'),('ffba80','9f568b'),('373e6c','142245')][n]
    img[Y+5:]=mix(rgb(ca),rgb(cb),1-np.exp(-yy*.46))+noise(W,H-Y-5,12,1)[:,:,None]*9
    img+=np.random.normal(0,.81,(H,W,1)).astype('f')
    final=Image.fromarray(np.uint8(np.clip(img,0,255)))
    final.save(out/f'sky{n}.webp',quality=91,method=5)
    view=Image.new('RGB',(1800,780));view.paste(final.crop((W-445,Y-630,W,Y+150)),(0,0));view.paste(final.crop((0,Y-630,1355,Y+150)),(445,0));view.save(out.parent/'output'/f'sky{n}.jpg',quality=93)
if __name__=='__main__':
    np.random.seed(98);noiseval=noise(W,2,33)[0]+noise(W,2,8)[0]*.52+noise(W,2,2)[0]*.27
    import sys
    for n in (list(map(int,sys.argv[1:])) or range(3)):sky(n)

