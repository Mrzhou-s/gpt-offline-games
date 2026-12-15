"""Alpha-cut spruces, twigs and flower sprays for the streamed ground cover."""
from pathlib import Path
import random, math
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parents[1]
random.seed(382)
rand=random.uniform
S=640
out=Image.new('RGBA',(S*4,S*2))
def tile(idx):
    global img,draw,pt,line
    img=Image.new('RGBA',(1280,1280))
    draw=ImageDraw.Draw(img)
    def pt(x,y):return (int(2*x),int(2*y))
    def line(a,b,c,r):draw.line([pt(*a),pt(*b)],fill=c,width=max(1,int(r*2)))
def done(i):
    out.paste(img.resize((S,S),Image.Resampling.LANCZOS),(i%4*S,i//4*S))
for j in range(4):
    tile(j)
    line((321,625),(320,41),'#513a31',19)
    for k in range(95):
        y=525-k*5.2
        side=-1 if k%2 else 1
        width=(y/524)**.82*rand(149,273)+14
        drop=rand(19,89)*(y/524)**.38
        slope=rand(-.18,.16)
        def stem(t):
            return 320+side*width*t,y+drop*(1-(1-t)**2.7)+width*slope*t-13*t**6
        line(stem(0),stem(.72),'#1a2a32',5)
        for l in range(45):
            t=l/46
            x,Y=stem(t)
            L=rand(21,67)*(1-t*.48)*(y/510)**.35
            a=rand(.18,1.39)
            end=x+L*math.cos(a)*side,Y+L*math.sin(a)
            line((x,Y),end,'#11212a',3)
            for m in range(21):
                t=m/20;xx=x+(end[0]-x)*t;yy=Y+(end[1]-Y)*t
                z=L*.22*(1.47-t)*rand(.72,1.52)
                ink=random.choice(['#183744','#1b3949','#264959','#2b485d'])
                line((xx,yy),(xx+z*side,yy+z*.41),ink,2.9)
                line((xx,yy),(xx-z*.65*side,yy+z*.61),ink,2.8)
            if j!=3 and rand(0,1)<.82:
                color=random.choice(['#a7cbda','#7799b6','#d1e2ef','#94b7d2']) if side>0 else random.choice(['#5f809d','#668fa3','#96b5c0'])
                size=L*rand(.11,.22)
                for m in range(7):
                    X=x+rand(-9,9);V=Y+rand(-7,5)
                    draw.ellipse([pt(X-size,V-size*.58),pt(X+size,V+size*.62)],fill=color)
    done(j)
for i,pal in enumerate([['#654191','#9363d2','#c797fd','#b888fa'],['#e6951d','#ffc341','#fff3ae','#fff9d3'],['#b81c4e','#e82c58','#ff9793','#ffe9c1'],['#648232','#839547','#bbac4d','#edd97e']]):
    tile(i+4)
    for k in range(670):
        x=rand(48,592);y=rand(251,586)
        dx=rand(-58,58)
        c=random.choice(['#355234','#3d6026','#8d9e48','#4d773a','#a9ad52'])
        draw.polygon([pt(x-9,636),pt(x+dx*.2-5,y*.53+294),pt(x+dx,y),pt(x+10,636)],fill=c)
    for k in range(160 if i==0 else 122):
        x=rand(76,564);y=rand(58,474)
        X=x+rand(-56,56)
        line((X,631),(x,y),random.choice(['#47773e','#637745','#699846']),rand(1.4,3.1))
        y+=12
        for m in range(4):
            d=rand(-41,41);v=rand(y+10,590);xx=x+(X-x)*(v-y)/(633-y)
            draw.polygon([pt(xx,v),pt(xx+d*.5,v-5),pt(xx+d,v-31)],fill=random.choice(['#39612e','#7b9a40','#abc858']))
        if i==0 or i==3:
            for m in range(19):
                Y=y+m*4.21;X=x+rand(-7,7)+m*.43;r=rand(3.8,7.8)
                draw.ellipse([pt(X-r,Y-r),pt(X+r,Y+r)],fill=random.choice(pal[:3] if m>7 else pal[1:]))
        else:
            for j in range(7):
                a=j*math.tau/7;r=rand(4,9);xx=x+r*math.cos(a);yy=y+r*math.sin(a)
                draw.ellipse([pt(xx-r,yy-r),pt(xx+r,yy+r)],fill=pal[k%4])
            draw.ellipse([pt(x-4,y-4),pt(x+4,y+4)],fill='#ffba21')
    done(i+4)
out.save(root/'art'/'botany.webp',quality=91,method=5)
p=Image.new('RGB',out.size,'#7d9aa7')
p.paste(out,mask=out.getchannel('A'))
p.thumbnail((1024,512))
(root/'output').mkdir(exist_ok=True)
p.save(root/'output'/'botany.jpg',quality=95)
